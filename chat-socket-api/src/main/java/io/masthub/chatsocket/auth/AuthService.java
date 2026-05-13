package io.masthub.chatsocket.auth;

import io.masthub.chatsocket.auth.dto.AuthResponse;
import io.masthub.chatsocket.auth.dto.LoginRequest;
import io.masthub.chatsocket.auth.dto.SignupRequest;
import io.masthub.chatsocket.auth.jwt.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    @Transactional
    public AuthResponse signup(SignupRequest req) {
        String email = req.email().trim().toLowerCase();
        if (users.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
        User u = User.builder()
                .email(email)
                .passwordHash(encoder.encode(req.password()))
                .displayName(req.displayName().trim())
                .build();
        users.save(u);
        return toResponse(u);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        String email = req.email().trim().toLowerCase();
        User u = users.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials"));
        if (!encoder.matches(req.password(), u.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }
        return toResponse(u);
    }

    private AuthResponse toResponse(User u) {
        String token = jwt.issue(u.getId(), u.getEmail());
        return new AuthResponse(token, u.getId(), u.getEmail(), u.getDisplayName());
    }
}
