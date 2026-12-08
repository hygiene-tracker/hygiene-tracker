package com.hygienetracker.api.service;

import java.util.Comparator;
import java.util.List;
import java.util.stream.IntStream;

import com.hygienetracker.api.dto.LeaderboardEntry;
import com.hygienetracker.api.dto.LeaderboardResponse;
import com.hygienetracker.api.entity.User;
import com.hygienetracker.api.repository.UserRepository;
import org.springframework.stereotype.Service;

/** The monthly leaderboard. Banned users are left out (PRD-7) until they are unbanned. */
@Service
public class LeaderboardService {

    private final UserRepository users;
    private final StatsService statsService;

    public LeaderboardService(UserRepository users, StatsService statsService) {
        this.users = users;
        this.statsService = statsService;
    }

    /**
     * Returns the user with the lowest score. Scores are allowed to be negative.
     *
     * @throws IllegalStateException when there are no users to rank yet
     */
    public User loserOfMonth() {
        return users.findAllNotBanned().stream()
                .min(Comparator.comparingInt(user -> statsService.statsFor(user.getId()).score()))
                .orElseThrow(() -> new IllegalStateException("Cannot retrieve loser of the month: no users available"));
    }

    /** Returns the highest-scoring ten users, plus every user tied for the lowest score. */
    public LeaderboardResponse leaderboard() {
        List<LeaderboardEntry> ranked = users.findAllNotBanned().stream()
                .map(this::entryWithoutRank)
                .sorted(Comparator
                        .comparing(LeaderboardEntry::score, Comparator.nullsLast(Comparator.reverseOrder()))
                        .thenComparingLong(LeaderboardEntry::userId))
                .collect(java.util.stream.Collectors.toList());

        List<LeaderboardEntry> rankedWithRanks = IntStream.range(0, ranked.size())
                .mapToObj(index -> withRank(ranked.get(index), index + 1))
                .toList();

        // The loser is selected from every available user, including users outside the top 10.
        // A single-user leaderboard has no meaningful loser.
        List<LeaderboardEntry> scoredEntries = rankedWithRanks.stream()
                .filter(entry -> entry.score() != null)
                .toList();
        List<LeaderboardEntry> losers = List.of();
        if (rankedWithRanks.size() > 1 && !scoredEntries.isEmpty()) {
            int lowestScore = scoredEntries.stream()
                    .mapToInt(LeaderboardEntry::score)
                    .min()
                    .orElseThrow();
            losers = scoredEntries.stream()
                    .filter(entry -> entry.score() == lowestScore)
                    .toList();
        }

        return new LeaderboardResponse(rankedWithRanks.stream().limit(10).toList(), losers);
    }

    /** Returns every user who isn't banned, for callers that need the unbounded list. */
    public List<LeaderboardEntry> entries() {
        List<User> allUsers = users.findAllNotBanned();
        return IntStream.range(0, allUsers.size())
                .mapToObj(index -> entry(allUsers.get(index), index + 1))
                .toList();
    }

    private LeaderboardEntry entryWithoutRank(User user) {
        Stats stats = statsService.statsFor(user.getId());
        boolean hasActivity = stats.daysSinceLastShower() != null;
        return new LeaderboardEntry(
                user.getId(),
                0,
                user.getDisplayName(),
                user.getAvatar(),
                hasActivity ? stats.score() : null,
                hasActivity ? stats.streak() : null);
    }

    private LeaderboardEntry entry(User user, int rank) {
        return withRank(entryWithoutRank(user), rank);
    }

    private static LeaderboardEntry withRank(LeaderboardEntry entry, int rank) {
        return new LeaderboardEntry(
                entry.userId(),
                rank,
                entry.displayName(),
                entry.avatar(),
                entry.score(),
                entry.streak());
    }
}
