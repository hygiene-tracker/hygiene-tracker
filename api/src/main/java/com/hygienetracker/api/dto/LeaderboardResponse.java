package com.hygienetracker.api.dto;

import java.util.List;

public record LeaderboardResponse(List<LeaderboardEntry> top, List<LeaderboardEntry> losers) {}
