package com.example.apimonitor.monitor;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MonitorRepository extends JpaRepository<Monitor, UUID> {

    List<Monitor> findByArchivedAtIsNull();

    Optional<Monitor> findByIdAndArchivedAtIsNull(UUID id);
}
