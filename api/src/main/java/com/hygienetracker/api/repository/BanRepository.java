package com.hygienetracker.api.repository;

import com.hygienetracker.api.entity.Ban;
import org.springframework.data.jpa.repository.JpaRepository;

/** Reads and saves bans (PRD-7). */
public interface BanRepository extends JpaRepository<Ban, Long> {
    /** Whether the user is currently banned. */
    boolean existsByUser_Id(Long userId);
}
