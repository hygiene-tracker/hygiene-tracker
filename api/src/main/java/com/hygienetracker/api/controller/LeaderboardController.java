package com.hygienetracker.api.controller;

import com.hygienetracker.api.dto.LeaderboardResponse;
import com.hygienetracker.api.service.LeaderboardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The leaderboard of 30-day scores (PRD-6). */
@RestController
@RequestMapping("/api/leaderboard")
public class LeaderboardController {

    private final LeaderboardService leaderboardService;

    public LeaderboardController(LeaderboardService leaderboardService) {
        this.leaderboardService = leaderboardService;
    }

    /**
     * {@code GET /api/leaderboard}: the top 10 by 30-day score and every user tied for the lowest
     * score. Banned users are left out, and emails are never included.
     *
     * @return the leaderboard
     */
    @GetMapping
    public LeaderboardResponse getLeaderboard() {
        return leaderboardService.leaderboard();
    }
}
