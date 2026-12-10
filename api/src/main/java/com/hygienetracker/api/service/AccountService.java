
package com.hygienetracker.api.service;

import com.hygienetracker.api.repository.IdentityRepository;
import com.hygienetracker.api.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Account deletion (PRD-3). */
@Service
public class AccountService {

    private final UserRepository users;
    private final IdentityRepository identities;

    public AccountService(
            UserRepository users,
            IdentityRepository identities) {
        this.users = users;
        this.identities = identities;
    }

    /**
     * Deletes the user, their sign-in identities and, through the database cascade, their showers,
     * all in one transaction. Their tokens stop working because {@code JwtConfig} rejects tokens of
     * users who no longer exist.
     *
     * @param userId the user to delete
     * @throws IllegalArgumentException if the user doesn't exist
     */
    @Transactional
    public void deleteAccount(Long userId) {
        if (!users.existsById(userId)) {
            throw new IllegalArgumentException("User account not found");
        }

        identities.deleteAll(identities.findByUser_Id(userId));
        users.deleteById(userId);
    }
}
