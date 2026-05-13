package io.masthub.chatsocket.chat.socket;

import com.corundumstudio.socketio.AuthorizationListener;
import com.corundumstudio.socketio.AuthorizationResult;
import com.corundumstudio.socketio.HandshakeData;
import io.masthub.chatsocket.auth.jwt.JwtService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

/**
 * Verifies the JWT presented by a connecting socket.io-client.
 * <p>
 * The token can arrive two ways (we accept both for client convenience):
 * <ol>
 *   <li>Query param: {@code ?token=eyJ...} — what {@code socket.io-client}
 *       emits when you pass {@code query: { token }}.</li>
 *   <li>Auth header: {@code Authorization: Bearer ...} — useful when you
 *       use {@code auth: { token }} and an interceptor sets the header.</li>
 * </ol>
 * On success, the userId is stashed in client attributes via
 * {@link SocketSession#setUserId}; handlers read it from there.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class SocketAuthHandshake implements AuthorizationListener {

    private final JwtService jwt;

    @Override
    public AuthorizationResult getAuthorizationResult(HandshakeData data) {
        String token = data.getSingleUrlParam("token");
        if (token == null || token.isBlank()) {
            List<String> auth = data.getHttpHeaders().getAll("Authorization");
            if (auth != null && !auth.isEmpty()) {
                String h = auth.get(0);
                if (h.startsWith("Bearer ")) token = h.substring(7);
            }
        }
        if (token == null || token.isBlank()) {
            log.debug("Socket handshake rejected: missing token");
            return AuthorizationResult.FAILED_AUTHORIZATION;
        }

        try {
            UUID userId = jwt.verify(token);
            // Stash on the per-handshake data — the session listener (onConnect)
            // copies it onto the client.
            data.getUrlParams().computeIfAbsent("userId", k -> new java.util.ArrayList<>())
                    .add(userId.toString());
            return AuthorizationResult.SUCCESSFUL_AUTHORIZATION;
        } catch (Exception e) {
            log.debug("Socket handshake rejected: {}", e.getMessage());
            return AuthorizationResult.FAILED_AUTHORIZATION;
        }
    }
}
