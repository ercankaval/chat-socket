package io.masthub.chatsocket.chat.socket;

import com.corundumstudio.socketio.SocketIOServer;
import io.masthub.chatsocket.chat.ChatService;
import io.masthub.chatsocket.chat.dto.MessageDto;
import io.masthub.chatsocket.chat.dto.SendMessagePayload;
import io.masthub.chatsocket.push.PushService;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Owns the lifecycle of the embedded Socket.IO server and wires up event
 * handlers. Started after the Spring context is ready, stopped on shutdown.
 * <p>
 * Events:
 * <pre>
 * connect                                            (handshake-authenticated)
 *
 * Client → Server                  Server → Client (broadcast / direct)
 * ----------------------------     -----------------------------------
 * conversation:join { id }         conversation:joined { id }
 * conversation:leave { id }
 * conversation:read   { id }
 * message:send { conversationId,   message:new (to room)
 *                content }                { id, conversationId, senderId,
 *                                            content, createdAt }
 * typing { conversationId,         typing (to room, except sender)
 *          isTyping }                     { conversationId, userId,
 *                                            isTyping }
 * </pre>
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class SocketIoServerRunner {

    private final SocketIOServer server;
    private final ChatService chat;
    private final SocketBroadcaster broadcaster;
    private final PushService push;

    /** "rest" → don't bind Socket.IO. Anything else (both, socket) → start it. */
    @Value("${app.mode}")
    private String mode;

    @PostConstruct
    public void start() {
        if ("rest".equalsIgnoreCase(mode)) {
            log.info("app.mode=rest — Socket.IO server NOT started on this instance");
            return;
        }

        server.addConnectListener(client -> {
            // Pull the verified userId out of the handshake params we set in SocketAuthHandshake.
            var raw = client.getHandshakeData().getSingleUrlParam("userId");
            if (raw == null) {
                log.warn("Connected client without userId on handshake; disconnecting");
                client.disconnect();
                return;
            }
            UUID userId = UUID.fromString(raw);
            SocketSession.setUserId(client, userId);
            // Personal room — server pushes any message addressed to this user
            // (in any conversation) here, so clients receive updates without
            // having to join individual conversation rooms first.
            client.joinRoom(SocketSession.userRoom(userId));
            log.debug("Socket connected: sessionId={} userId={}", client.getSessionId(), userId);
        });

        server.addDisconnectListener(client ->
                log.debug("Socket disconnected: sessionId={}", client.getSessionId())
        );

        // -------------------------------------------------------------------
        // conversation:join
        // -------------------------------------------------------------------
        server.addEventListener("conversation:join", Map.class, (client, data, ack) -> {
            UUID userId = SocketSession.userId(client);
            UUID convId = readUuid(data, "id");
            if (userId == null || convId == null) return;
            if (!chat.isMember(convId, userId)) {
                log.debug("join refused: user {} not a member of {}", userId, convId);
                if (ack.isAckRequested()) ack.sendAckData(err("not a member"));
                return;
            }
            client.joinRoom(SocketSession.roomFor(convId));
            Map<String, Object> done = new HashMap<>();
            done.put("id", convId.toString());
            client.sendEvent("conversation:joined", done);
            if (ack.isAckRequested()) ack.sendAckData(done);
        });

        // -------------------------------------------------------------------
        // conversation:leave
        // -------------------------------------------------------------------
        server.addEventListener("conversation:leave", Map.class, (client, data, ack) -> {
            UUID convId = readUuid(data, "id");
            if (convId == null) return;
            client.leaveRoom(SocketSession.roomFor(convId));
        });

        // -------------------------------------------------------------------
        // conversation:read
        // -------------------------------------------------------------------
        server.addEventListener("conversation:read", Map.class, (client, data, ack) -> {
            UUID userId = SocketSession.userId(client);
            UUID convId = readUuid(data, "id");
            if (userId == null || convId == null) return;
            chat.markRead(convId, userId);
        });

        // -------------------------------------------------------------------
        // message:send
        // -------------------------------------------------------------------
        server.addEventListener("message:send", Map.class, (client, data, ack) -> {
            UUID userId = SocketSession.userId(client);
            UUID convId = readUuid(data, "conversationId");
            String content = String.valueOf(data.getOrDefault("content", ""));
            if (userId == null || convId == null) {
                if (ack.isAckRequested()) ack.sendAckData(err("invalid payload"));
                return;
            }
            try {
                MessageDto dto = chat.send(convId, userId, content);
                var memberIds = chat.memberIds(convId);
                // Broadcast to every member's personal room — covers both
                // clients currently on the chat screen AND clients on the
                // chat list (who haven't joined the conversation room).
                broadcaster.toUsers(memberIds, "message:new", dto);
                // Push notification to recipients (skipped for the sender
                // inside notifyNewMessage). Async, never blocks the event.
                push.notifyNewMessage(dto, memberIds);
                if (ack.isAckRequested()) ack.sendAckData(dto);
            } catch (Exception e) {
                log.debug("send rejected: {}", e.getMessage());
                if (ack.isAckRequested()) ack.sendAckData(err(e.getMessage()));
            }
        });

        // -------------------------------------------------------------------
        // typing — broadcast only, never persisted
        // -------------------------------------------------------------------
        server.addEventListener("typing", Map.class, (client, data, ack) -> {
            UUID userId = SocketSession.userId(client);
            UUID convId = readUuid(data, "conversationId");
            if (userId == null || convId == null) return;
            boolean isTyping = Boolean.TRUE.equals(data.get("isTyping"));
            Map<String, Object> evt = new HashMap<>();
            evt.put("conversationId", convId.toString());
            evt.put("userId", userId.toString());
            evt.put("isTyping", isTyping);
            // Send to everyone in the room EXCEPT the sender.
            client.getNamespace()
                    .getRoomOperations(SocketSession.roomFor(convId))
                    .getClients()
                    .stream()
                    .filter(c -> !c.getSessionId().equals(client.getSessionId()))
                    .forEach(c -> c.sendEvent("typing", evt));
        });

        server.start();
        log.info("Socket.IO server started on port {}", server.getConfiguration().getPort());
    }

    @PreDestroy
    public void stop() {
        if ("rest".equalsIgnoreCase(mode)) return;
        server.stop();
        log.info("Socket.IO server stopped");
    }

    private static UUID readUuid(Map<?, ?> data, String key) {
        Object v = data == null ? null : data.get(key);
        if (v == null) return null;
        try {
            return UUID.fromString(v.toString());
        } catch (IllegalArgumentException ignored) {
            return null;
        }
    }

    private static Map<String, Object> err(String msg) {
        Map<String, Object> r = new HashMap<>();
        r.put("error", msg);
        return r;
    }
}
