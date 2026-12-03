package com.hygienetracker.api.controller;

import com.hygienetracker.api.dto.LeaderboardResponse;
import com.hygienetracker.api.service.LeaderboardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/leaderboard")
public class LeaderboardController {

    private final LeaderboardService leaderboardService;

    public LeaderboardController(LeaderboardService leaderboardService) {
        this.leaderboardService = leaderboardService;
    }

    @GetMapping
    public LeaderboardResponse getLeaderboard() {
        return leaderboardService.leaderboard();
    }
}
