package com.hygienetracker.api.repository;

import java.util.List;
import java.util.Optional;

import com.hygienetracker.api.entity.Identity;
import org.springframework.data.jpa.repository.JpaRepository;

/** Reads and saves sign-in identities. */
public interface IdentityRepository extends JpaRepository<Identity, Long> {
    /** The identity for this provider account, if it has signed in before. */
    Optional<Identity> findByProviderAndProviderUserId(String provider, String providerUserId);

    /** Every identity linked to the user. */
    List<Identity> findByUser_Id(Long userId);
}
