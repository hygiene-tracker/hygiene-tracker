package com.hygienetracker.api.service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import com.hygienetracker.api.dto.ShowerPageResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import com.hygienetracker.api.dto.LogShowerRequest;
import com.hygienetracker.api.dto.LogShowerResponse;
import com.hygienetracker.api.entity.ActivityLog;
import com.hygienetracker.api.entity.ActivityType;
import com.hygienetracker.api.entity.ShowerDetail;
import com.hygienetracker.api.entity.User;
import com.hygienetracker.api.repository.ActivityLogRepository;
import com.hygienetracker.api.repository.ActivityTypeRepository;
import com.hygienetracker.api.repository.UserRepository;
import com.hygienetracker.api.error.InvalidShowerDateException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Logs showers and reads a user's shower history (PRD-4). */
@Service
public class ShowerService {

    private final ActivityLogRepository activityLogs;
    private final ActivityTypeRepository activityTypes;
    private final UserRepository users;
    private final StatsService statsService;
    private final Clock clock;

    public ShowerService(
            ActivityLogRepository activityLogs,
            ActivityTypeRepository activityTypes,
            UserRepository users,
            StatsService statsService,
            Clock clock) {
        this.activityLogs = activityLogs;
        this.activityTypes = activityTypes;
        this.users = users;
        this.statsService = statsService;
        this.clock = clock;
    }

    /**
     * Logs a shower for the user and returns it with their recalculated stats.
     *
     * @param userId  the signed-in user's ID
     * @param request the shower to log; its date must be within one day of today
     * @return the saved shower and the user's updated stats
     * @throws InvalidShowerDateException if the date is more than a day from today
     * @throws IllegalArgumentException   if the user doesn't exist
     */
    @Transactional
    public LogShowerResponse logShower(Long userId, LogShowerRequest request) {
        LocalDate today = LocalDate.now(clock);
        LocalDate showerDate = request.localDate();

        if (showerDate == null
                || showerDate.isBefore(today.minusDays(1))
                || showerDate.isAfter(today.plusDays(1))) {
            throw new InvalidShowerDateException("Shower date must be within one day of today");
        }

        User user = users.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User account not found"));

        ActivityType showerType = activityTypes.findByName("SHOWER")
                .orElseThrow(() -> new IllegalStateException("SHOWER activity type not found"));

        ActivityLog log = new ActivityLog();
        log.setUser(user);
        log.setType(showerType);
        log.setLoggedAt(Instant.now(clock));
        log.setLocalDate(showerDate);
        log.setMinutes(request.minutes());

        ShowerDetail detail = new ShowerDetail();
        detail.setActivityLog(log);
        detail.setShampoo(Boolean.TRUE.equals(request.shampoo()));
        detail.setConditioner(Boolean.TRUE.equals(request.conditioner()));
        detail.setBodyWash(Boolean.TRUE.equals(request.bodyWash()));
        detail.setExfoliant(Boolean.TRUE.equals(request.exfoliant()));

        log.setShowerDetail(detail);

        ActivityLog savedLog = activityLogs.save(log);

        Stats updatedStats = statsService.statsFor(userId);

        LogShowerResponse.Shower shower = new LogShowerResponse.Shower(
                savedLog.getId(),
                savedLog.getMinutes(),
                savedLog.getLocalDate(),
                savedLog.getLoggedAt(),
                detail.getShampoo(),
                detail.getConditioner(),
                detail.getBodyWash(),
                detail.getExfoliant());

        return new LogShowerResponse(shower, updatedStats);
    }

    /**
     * One page of the user's showers, newest first (by date, then time logged).
     *
     * @param userId the signed-in user's ID
     * @param page   the page, starting at 0
     * @param size   showers per page
     * @return the page of showers
     */
    @Transactional(readOnly = true)
    public ShowerPageResponse getMyShowers(Long userId, int page, int size) {
        Sort sort = Sort.by(
                Sort.Order.desc("localDate"),
                Sort.Order.desc("loggedAt"),
                Sort.Order.desc("id"));

        Page<ActivityLog> showerPage = activityLogs.findShowersByUserId(
                userId,
                PageRequest.of(page, size, sort));

        List<LogShowerResponse.Shower> showers = showerPage.getContent()
                .stream()
                .map(ShowerService::toShower)
                .toList();

        return new ShowerPageResponse(
                showers,
                showerPage.getNumber(),
                showerPage.getSize(),
                showerPage.getTotalElements(),
                showerPage.getTotalPages());
    }

    /**
     * One of the user's own showers (PRD-4). Another user's shower is treated as missing.
     *
     * @param userId   the authenticated user's ID
     * @param showerId the shower's ID
     * @return the shower, or empty if it doesn't exist or belongs to another user
     */
    @Transactional(readOnly = true)
    public Optional<LogShowerResponse.Shower> getMyShower(long userId, long showerId) {
        return activityLogs.findShowerByIdAndUserId(showerId, userId)
                .map(ShowerService::toShower);
    }

    private static LogShowerResponse.Shower toShower(ActivityLog log) {
        ShowerDetail detail = log.getShowerDetail();

        return new LogShowerResponse.Shower(
                log.getId(),
                log.getMinutes(),
                log.getLocalDate(),
                log.getLoggedAt(),
                detail != null && detail.getShampoo(),
                detail != null && detail.getConditioner(),
                detail != null && detail.getBodyWash(),
                detail != null && detail.getExfoliant());
    }
}