package io.masthub.chatsocket.push;

import io.masthub.chatsocket.auth.User;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;

@RestController
@RequestMapping("/api/users/me/push-tokens")
@RequiredArgsConstructor
@Slf4j
public class PushTokenController {

    private final PushTokenRepository tokens;

    public record RegisterRequest(
            @NotBlank @Size(max = 512) String token,
            @NotNull PushToken.Platform platform
    ) {}

    /**
     * Upsert this device's push token onto the authenticated user.
     * If the same token is already registered (e.g. it migrated from another
     * user on the same device), reassign it.
     */
    @PostMapping
    @Transactional
    public void register(@AuthenticationPrincipal User me,
                         @Valid @RequestBody RegisterRequest req) {
        tokens.findByToken(req.token()).ifPresentOrElse(
                existing -> {
                    existing.setUserId(me.getId());
                    existing.setPlatform(req.platform());
                    existing.setLastSeenAt(Instant.now());
                    tokens.save(existing);
                },
                () -> tokens.save(PushToken.builder()
                        .userId(me.getId())
                        .token(req.token())
                        .platform(req.platform())
                        .build())
        );
        log.debug("Registered push token for user {} on {}", me.getId(), req.platform());
    }

    @DeleteMapping("/{token}")
    @Transactional
    public void unregister(@AuthenticationPrincipal User me,
                           @PathVariable String token) {
        tokens.findByToken(token).ifPresent(t -> {
            // Only allow deleting tokens that belong to the caller.
            if (t.getUserId().equals(me.getId())) {
                tokens.delete(t);
            }
        });
    }
}
