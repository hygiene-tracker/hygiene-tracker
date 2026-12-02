
package com.hygienetracker.api.repository;

import java.util.Optional;

import com.hygienetracker.api.entity.ActivityType;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ActivityTypeRepository extends JpaRepository<ActivityType, Long> {

    Optional<ActivityType> findByName(String name);
}
