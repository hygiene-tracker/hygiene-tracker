package com.hygienetracker.api.service;

import com.hygienetracker.api.dto.AdminUserPageResponse;
import com.hygienetracker.api.dto.AdminUserResponse;
import com.hygienetracker.api.entity.User;
import com.hygienetracker.api.repository.BanRepository;
import com.hygienetracker.api.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminService {

    private final UserRepository users;
    private final BanRepository bans;

    public AdminService(UserRepository users, BanRepository bans) {
        this.users = users;
        this.bans = bans;
    }

    @Transactional(readOnly = true)
    public AdminUserPageResponse listUsers(int page, int size, long excludedUserId) {
        Page<User> userPage = users.findAllByIdNot(
                excludedUserId,
                PageRequest.of(page, size, Sort.by(Sort.Direction.ASC, "id")));
        Page<AdminUserResponse> responsePage = userPage.map(user ->
                AdminUserResponse.from(user, bans.existsByUser_Id(user.getId())));

        return new AdminUserPageResponse(
                responsePage.getContent(),
                responsePage.getNumber(),
                responsePage.getSize(),
                responsePage.getTotalElements(),
                responsePage.getTotalPages());
    }
}
