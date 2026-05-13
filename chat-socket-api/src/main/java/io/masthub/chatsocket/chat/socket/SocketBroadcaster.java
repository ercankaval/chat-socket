package io.masthub.chatsocket.chat.socket;

import com.corundumstudio.socketio.SocketIOServer;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.UUID;

/**
 * Thin wrapper around {@link SocketIOServer} for pushing events to specific
 * users. Keeps the Socket.IO API out of the rest of the codebase.
 */
@Component
@RequiredArgsConstructor
public class SocketBroadcaster {

    private final SocketIOServer server;

    /** Send an event to every connected session of a given user. */
    public void toUser(UUID userId, String event, Object payload) {
        server.getRoomOperations(SocketSession.userRoom(userId))
                .sendEvent(event, payload);
    }

    /** Send an event to every member of a conversation. */
    public void toUsers(Collection<UUID> userIds, String event, Object payload) {
        for (UUID uid : userIds) toUser(uid, event, payload);
    }
}
