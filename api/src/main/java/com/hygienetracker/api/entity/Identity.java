package com.hygienetracker.api.entity;

import jakarta.persistence.*;
import java.time.Instant;

/**
 * One sign-in account (GitHub or Google) linked to a {@link User}. The provider and the provider's
 * own user ID are unique together, so the same GitHub or Google account always maps to one user.
 */
@Entity
@Table(
        name = "identities",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_identities_provider_user",
                columnNames = {"provider", "provider_user_id"}))
public class Identity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 16)
    private String provider;

    @Column(name = "provider_user_id", nullable = false, length = 255)
    private String providerUserId;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    public Long getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public String getProvider() {
        return provider;
    }

    public void setProvider(String provider) {
        this.provider = provider;
    }

    public String getProviderUserId() {
        return providerUserId;
    }

    public void setProviderUserId(String providerUserId) {
        this.providerUserId = providerUserId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
