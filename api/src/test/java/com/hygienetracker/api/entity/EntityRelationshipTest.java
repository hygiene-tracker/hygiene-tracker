
package com.hygienetracker.api.entity;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import com.hygienetracker.api.service.AccountService;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class EntityRelationshipTest {

    @Autowired
    private AccountService accountService;

    @Autowired
    private EntityManager entityManager;

    @Test
    void entitiesCanBeSavedAndUserDeletionCascades() {
        // Create and save a user
        User user = new User();
        user.setEmail("test@example.com");
        user.setDisplayName("Test User");
        user.setAvatar("test-avatar.png");

        entityManager.persist(user);

        // Use the SHOWER activity type the V2 migration seeds
        ActivityType type = entityManager
                .createQuery("SELECT t FROM ActivityType t WHERE t.name = 'SHOWER'", ActivityType.class)
                .getSingleResult();

        // Create an activity log
        ActivityLog log = new ActivityLog();
        log.setUser(user);
        log.setType(type);
        log.setLoggedAt(java.time.Instant.now());
        log.setLocalDate(java.time.LocalDate.now());
        log.setMinutes(15);

        entityManager.persist(log);

        // Create shower details
        ShowerDetail detail = new ShowerDetail();
        detail.setActivityLog(log);
        detail.setShampoo(true);
        detail.setConditioner(true);
        detail.setBodyWash(false);
        detail.setExfoliant(false);

        entityManager.persist(detail);
        entityManager.flush();

        // Verify relationships were saved
        Long userId = user.getId();
        Long logId = log.getId();
        Long detailId = detail.getId();

        entityManager.clear();

        ActivityLog savedLog =
                entityManager.find(ActivityLog.class, logId);

        assertNotNull(savedLog);
        assertEquals(userId, savedLog.getUser().getId());
        assertEquals("SHOWER", savedLog.getType().getName());
        assertEquals(15, savedLog.getMinutes());
        assertTrue(savedLog.getShowerDetail().getShampoo());
        assertEquals("test@example.com", savedLog.getUser().getEmail());
        assertEquals("USER", savedLog.getUser().getRole());

        // Delete the user through the actual account deletion service
        accountService.deleteAccount(userId);
        entityManager.flush();
        entityManager.clear();

        // Verify associated records were deleted
        assertNull(entityManager.find(User.class, userId));
        assertNull(entityManager.find(ActivityLog.class, logId));
        assertNull(entityManager.find(ShowerDetail.class, detailId));

        // Activity types should remain
        assertNotNull(entityManager.find(ActivityType.class, type.getId()));
    }
}
