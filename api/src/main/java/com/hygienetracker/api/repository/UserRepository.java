package com.hygienetracker.api.repository;

import java.util.List;
import java.util.Optional;

import com.hygienetracker.api.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Page<User> findAllByIdNot(Long id, Pageable pageable);

    /** Every user without a ban (PRD-7): the users the leaderboard ranks. */
    @Query("SELECT u FROM User u WHERE NOT EXISTS (SELECT b FROM Ban b WHERE b.user = u)")
    List<User> findAllNotBanned();
}
