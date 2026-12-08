package com.hygienetracker.api.service;

import java.util.List;
import java.util.stream.LongStream;

import com.hygienetracker.api.dto.LeaderboardEntry;
import com.hygienetracker.api.dto.LeaderboardResponse;
import com.hygienetracker.api.entity.User;
import com.hygienetracker.api.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;

@ExtendWith(MockitoExtension.class)
class LeaderboardServiceTest {

    @Mock
    private UserRepository users;

    @Mock
    private StatsService statsService;

    @InjectMocks
    private LeaderboardService leaderboardService;

    @Test
    void loserOfMonthThrowsExpectedExceptionWhenNoUsersAreAvailable() {
        given(users.findAllNotBanned()).willReturn(List.of());

        assertThatThrownBy(() -> leaderboardService.loserOfMonth())
                .isInstanceOf(IllegalStateException.class)
                .hasMessage("Cannot retrieve loser of the month: no users available");
    }

    @Test
    void loserOfMonthOnlyRanksUsersReturnedByRepository() {
        User remainingUser = mock(User.class);

        given(users.findAllNotBanned()).willReturn(List.of(remainingUser));

        User result = leaderboardService.loserOfMonth();

        assertThat(result).isSameAs(remainingUser);
    }

    @Test
    void leaderboardReturnsTheTenHighestScores() {
        List<User> allUsers = LongStream.rangeClosed(1, 11).mapToObj(LeaderboardServiceTest::user).toList();
        given(users.findAllNotBanned()).willReturn(allUsers);
        allUsers.forEach(user -> {
            long id = user.getId();
            given(statsService.statsFor(id)).willReturn(stats((int) id, (int) id * 10));
        });

        LeaderboardResponse response = leaderboardService.leaderboard();

        assertThat(response.top()).hasSize(10);
        assertThat(response.top()).extracting(LeaderboardEntry::userId)
                .containsExactly(11L, 10L, 9L, 8L, 7L, 6L, 5L, 4L, 3L, 2L);
        assertThat(response.losers()).extracting(LeaderboardEntry::userId).containsExactly(1L);
    }

    @Test
    void loserCanBeOutsideTheTopTen() {
        List<User> allUsers = LongStream.rangeClosed(1, 11).mapToObj(LeaderboardServiceTest::user).toList();
        given(users.findAllNotBanned()).willReturn(allUsers);
        allUsers.forEach(user -> {
            long id = user.getId();
            given(statsService.statsFor(id)).willReturn(stats(1, id == 11 ? -20 : 100));
        });

        LeaderboardResponse response = leaderboardService.leaderboard();

        assertThat(response.top()).hasSize(10);
        assertThat(response.top()).extracting(LeaderboardEntry::userId).doesNotContain(11L);
        assertThat(response.losers()).extracting(LeaderboardEntry::userId).containsExactly(11L);
    }

    @Test
    void leaderboardReturnsAllUsersTiedForTheLowestScore() {
        User first = user(1);
        User second = user(2);
        User third = user(3);
        given(users.findAllNotBanned()).willReturn(List.of(first, second, third));
        given(statsService.statsFor(1L)).willReturn(stats(2, -5));
        given(statsService.statsFor(2L)).willReturn(stats(3, 12));
        given(statsService.statsFor(3L)).willReturn(stats(1, -5));

        LeaderboardResponse response = leaderboardService.leaderboard();

        assertThat(response.losers()).extracting(LeaderboardEntry::userId).containsExactly(1L, 3L);
    }

    @Test
    void leaderboardKeepsUsersWithNoActivityButDoesNotMakeThemLosers() {
        User active = user(1);
        User inactive = user(2);
        given(users.findAllNotBanned()).willReturn(List.of(active, inactive));
        given(statsService.statsFor(1L)).willReturn(stats(4, 8));
        given(statsService.statsFor(2L)).willReturn(new Stats(0, 0, null, 0));

        LeaderboardResponse response = leaderboardService.leaderboard();

        assertThat(response.top()).extracting(LeaderboardEntry::userId).containsExactly(1L, 2L);
        assertThat(response.top().get(1).score()).isNull();
        assertThat(response.top().get(1).streak()).isNull();
        assertThat(response.losers()).extracting(LeaderboardEntry::userId).containsExactly(1L);
    }

    @Test
    void singleUserHasNoLoser() {
        User onlyUser = user(1);
        given(users.findAllNotBanned()).willReturn(List.of(onlyUser));
        given(statsService.statsFor(1L)).willReturn(stats(1, 10));

        assertThat(leaderboardService.leaderboard().losers()).isEmpty();
    }

    private static User user(long id) {
        User user = mock(User.class);
        given(user.getId()).willReturn(id);
        given(user.getDisplayName()).willReturn(null);
        given(user.getAvatar()).willReturn(null);
        return user;
    }

    private static Stats stats(int streak, int score) {
        return new Stats(streak, score, 0, 0);
    }
}
