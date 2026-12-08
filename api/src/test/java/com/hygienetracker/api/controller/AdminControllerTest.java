package com.hygienetracker.api.controller;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import com.hygienetracker.api.config.JwtConfig;
import com.hygienetracker.api.config.SecurityConfig;
import com.hygienetracker.api.dto.AdminUserPage;
import com.hygienetracker.api.entity.User;
import com.hygienetracker.api.repository.UserRepository;
import com.hygienetracker.api.service.AdminService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(AdminController.class)
@Import(SecurityConfig.class)
class AdminControllerTest {

    @MockitoBean
    private AdminService adminService;

    @MockitoBean
    private UserRepository userRepository;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtEncoder jwtEncoder;

    @Test
    void adminCanListUsers() throws Exception {
        User admin = mock(User.class);
        when(admin.getRole()).thenReturn("ADMIN");
        when(userRepository.existsById(1L)).thenReturn(true);
        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));
        when(adminService.listUsers(0, 20, null))
                .thenReturn(new AdminUserPage(List.of(), 0, 20, 0, 0));

        mockMvc.perform(get("/api/admin/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + createToken("1", "ADMIN")))
                .andExpect(status().isOk());
    }

    @Test
    void regularUserCannotListUsers() throws Exception {
        when(userRepository.existsById(2L)).thenReturn(true);

        mockMvc.perform(get("/api/admin/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + createToken("2", "USER")))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanUnbanAUser() throws Exception {
        User admin = mock(User.class);
        when(admin.getRole()).thenReturn("ADMIN");
        when(userRepository.existsById(1L)).thenReturn(true);
        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));

        mockMvc.perform(delete("/api/admin/users/2/ban")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + createToken("1", "ADMIN")))
                .andExpect(status().isNoContent());

        org.mockito.Mockito.verify(adminService).unbanUser(1L, 2L);
    }

    @Test
    void revokedAdminCannotListUsers() throws Exception {
        User revokedAdmin = mock(User.class);
        when(revokedAdmin.getRole()).thenReturn("USER");
        when(userRepository.existsById(3L)).thenReturn(true);
        when(userRepository.findById(3L)).thenReturn(Optional.of(revokedAdmin));

        mockMvc.perform(get("/api/admin/users")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + createToken("3", "ADMIN")))
                .andExpect(status().isForbidden());
    }

    private String createToken(String subject, String role) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(JwtConfig.ISSUER)
                .issuedAt(now)
                .expiresAt(now.plusSeconds(3600))
                .subject(subject)
                .claim("roles", List.of(role))
                .build();

        return jwtEncoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
    }
}
