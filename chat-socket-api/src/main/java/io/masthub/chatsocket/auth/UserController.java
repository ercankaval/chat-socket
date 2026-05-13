package io.masthub.chatsocket.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserRepository users;

    public record UserSummary(UUID id, String email, String displayName) {
        static UserSummary from(User u) {
            return new UserSummary(u.getId(), u.getEmail(), u.getDisplayName());
        }
    }

    public record UpdateMeRequest(@NotBlank @Size(min = 1, max = 60) String displayName) {}

    /** Currently authenticated user. */
    @GetMapping("/me")
    public UserSummary me(@AuthenticationPrincipal User me) {
        return UserSummary.from(me);
    }

    /** Update the authenticated user's profile (display name only for now). */
    @PutMapping("/me")
    @Transactional
    public UserSummary updateMe(@AuthenticationPrincipal User me,
                                @Valid @RequestBody UpdateMeRequest req) {
        User fresh = users.findById(me.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        fresh.setDisplayName(req.displayName().trim());
        return UserSummary.from(users.save(fresh));
    }

    /** List/search users for "new chat" picker. */
    @GetMapping
    public List<UserSummary> list(@AuthenticationPrincipal User me,
                                  @RequestParam(required = false) String q) {
        List<User> found = (q == null || q.isBlank())
                ? users.findAll()
                : users.findTop50ByDisplayNameContainingIgnoreCase(q.trim());
        return found.stream()
                .filter(u -> !u.getId().equals(me.getId()))
                .limit(50)
                .map(UserSummary::from)
                .toList();
    }
}
