package com.hygienetracker.api.dto;

/** Public leaderboard data. User fields and calculated stats may be null until populated. */
public record LeaderboardEntry(
        long userId,
        int rank,
        String displayName,
        String avatar,
        Integer score,
        Integer streak) {}
