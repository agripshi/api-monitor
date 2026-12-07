package com.example.apimonitor.check;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CheckResultRepository extends JpaRepository<CheckResult, UUID> {

    /** Newest first, tie-break by id ascending. The caller bounds the result with a Pageable. */
    @Query("""
            select c from CheckResult c
            where c.monitorId = :monitorId and c.checkedAt >= :from and c.checkedAt < :to
            order by c.checkedAt desc, c.id asc
            """)
    List<CheckResult> findInRange(
            @Param("monitorId") UUID monitorId, @Param("from") Instant from, @Param("to") Instant to, Pageable pageable);

    /** Latest check of each given monitor (may return several rows on a timestamp tie). */
    @Query("""
            select c from CheckResult c
            where c.monitorId in :monitorIds
              and c.checkedAt = (select max(c2.checkedAt) from CheckResult c2 where c2.monitorId = c.monitorId)
            """)
    List<CheckResult> findLatestPerMonitor(@Param("monitorIds") Collection<UUID> monitorIds);

    /** Checks of the given monitors inside [from, to), used by dashboard aggregations. */
    @Query("""
            select c from CheckResult c
            where c.monitorId in :monitorIds and c.checkedAt >= :from and c.checkedAt < :to
            """)
    List<CheckResult> findAllInRange(
            @Param("monitorIds") Collection<UUID> monitorIds, @Param("from") Instant from, @Param("to") Instant to);

    /** Most recent check of one monitor, used to decide whether the status transitioned. */
    @Query("""
            select c from CheckResult c
            where c.monitorId = :monitorId
            order by c.checkedAt desc, c.id asc
            """)
    List<CheckResult> findRecent(@Param("monitorId") UUID monitorId, Pageable pageable);
}
