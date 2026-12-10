package com.hygienetracker.api.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import com.hygienetracker.api.entity.ActivityLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Reads and saves logged activities. Showers are activities of type {@code SHOWER}. */
public interface ActivityLogRepository extends JpaRepository<ActivityLog, Long> {

    /**
     * The local date of each of a user's showers, one entry per shower (two showers on one day
     * give that date twice), which is what {@code ScoreCalculator} expects.
     *
     * @param userId the user whose showers to read
     * @return the dates, in no particular order; empty if the user has never showered
     */
    @Query("""
            SELECT log.localDate FROM ActivityLog log
            WHERE log.user.id = :userId AND log.type.name = 'SHOWER'
            """)
    List<LocalDate> findShowerDatesByUserId(@Param("userId") long userId);

    /**
     * Finds a user's showers with their associated details, using pagination.
     *
     * @param userId the authenticated user's ID
     * @param pageable pagination and sorting information
     * @return the requested page of that user's showers
     */
    @EntityGraph(attributePaths = "showerDetail")
    @Query(
            value = """
                    SELECT log FROM ActivityLog log
                    WHERE log.user.id = :userId AND log.type.name = 'SHOWER'
                    """,
            countQuery = """
                    SELECT COUNT(log) FROM ActivityLog log
                    WHERE log.user.id = :userId AND log.type.name = 'SHOWER'
                    """
    )
    Page<ActivityLog> findShowersByUserId(
            @Param("userId") long userId,
            Pageable pageable);

    /**
     * Finds one shower by its ID, but only if it belongs to the given user. Another user's shower
     * is not found, the same as one that doesn't exist, so IDs can't be probed.
     *
     * @param id     the shower's ID
     * @param userId the authenticated user's ID
     * @return the shower with its details, or empty if it doesn't exist or isn't the user's
     */
    @EntityGraph(attributePaths = "showerDetail")
    @Query("""
            SELECT log FROM ActivityLog log
            WHERE log.id = :id AND log.user.id = :userId AND log.type.name = 'SHOWER'
            """)
    Optional<ActivityLog> findShowerByIdAndUserId(
            @Param("id") long id,
            @Param("userId") long userId);
}