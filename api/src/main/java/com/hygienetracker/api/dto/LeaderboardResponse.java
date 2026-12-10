package com.hygienetracker.api.dto;

import java.util.List;

/**
 * The response to {@code GET /api/leaderboard}.
 *
 * @param top    up to 10 users, highest 30-day score first
 * @param losers every user tied for the lowest score; empty with fewer than two users
 */
public record LeaderboardResponse(List<LeaderboardEntry> top, List<LeaderboardEntry> losers) {}
