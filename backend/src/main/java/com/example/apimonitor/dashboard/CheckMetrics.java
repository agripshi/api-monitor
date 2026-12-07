package com.example.apimonitor.dashboard;

import com.example.apimonitor.check.CheckResult;
import com.example.apimonitor.check.CheckStatus;
import java.util.Collection;
import java.util.List;

/** Availability and latency statistics for a set of checks (spec §5.2). Null when no data. */
public record CheckMetrics(
        int checkCount,
        int downCount,
        Double availabilityPercent,
        Double errorRatePercent,
        Double avgResponseTimeMs,
        Integer p95ResponseTimeMs) {

    public static CheckMetrics of(Collection<CheckResult> checks) {
        int total = checks.size();
        int down = (int) checks.stream().filter(c -> c.getStatus() == CheckStatus.DOWN).count();
        // Latency stats ignore DOWN checks and checks without latency (e.g. timeouts).
        List<Integer> latencies = checks.stream()
                .filter(c -> c.getStatus() != CheckStatus.DOWN && c.getResponseTimeMs() != null)
                .map(CheckResult::getResponseTimeMs)
                .sorted()
                .toList();

        Double avg = latencies.isEmpty()
                ? null
                : round1(latencies.stream().mapToLong(Integer::longValue).sum() / (double) latencies.size());
        return new CheckMetrics(
                total,
                down,
                total == 0 ? null : round1((total - down) * 100.0 / total),
                total == 0 ? null : round1(down * 100.0 / total),
                avg,
                nearestRank(latencies, 0.95));
    }

    /** Nearest-rank percentile on an ascending list: sorted[ceil(p * N) - 1]. */
    static Integer nearestRank(List<Integer> sortedAsc, double percentile) {
        if (sortedAsc.isEmpty()) {
            return null;
        }
        int rank = (int) Math.ceil(percentile * sortedAsc.size());
        return sortedAsc.get(Math.max(rank, 1) - 1);
    }

    static double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}
