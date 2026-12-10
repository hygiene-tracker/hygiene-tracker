package com.hygienetracker.api.repository;

import java.util.Optional;

import com.hygienetracker.api.entity.ActivityType;
import org.springframework.data.jpa.repository.JpaRepository;

/** Reads activity types, e.g. {@code SHOWER}. */
public interface ActivityTypeRepository extends JpaRepository<ActivityType, Long> {

    /** The activity type with this name, e.g. {@code SHOWER}. */
    Optional<ActivityType> findByName(String name);
}