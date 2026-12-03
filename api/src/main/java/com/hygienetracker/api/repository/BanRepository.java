package com.hygienetracker.api.repository;

import com.hygienetracker.api.entity.Ban;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BanRepository extends JpaRepository<Ban, Long> {
    boolean existsByUser_Id(Long userId);
}
