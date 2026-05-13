package io.masthub.chatsocket.chat.socket;

import com.corundumstudio.socketio.SocketIOClient;

import java.util.UUID;

/**
 * Small helper for stashing and reading the authenticated user id on a
 * Socket.IO client session. Stored under a single attribute key.
 */
public final class SocketSession {

    private static final String USER_ID_KEY = "userId";

    private SocketSession() {}

    public static void setUserId(SocketIOClient client, UUID userId) {
        client.set(USER_ID_KEY, userId);
    }

    /** @return the userId set during handshake, or null if unauthenticated. */
    public static UUID userId(SocketIOClient client) {
        return client.get(USER_ID_KEY);
    }

    /** Name of the room a conversation is broadcast to. */
    public static String roomFor(UUID conversationId) {
        return "conv:" + conversationId;
    }

    /**
     * Name of the per-user room. Each client joins their own user room on
     * connect; broadcasts that should reach a user regardless of which
     * conversation they currently have open go here.
     */
    public static String userRoom(UUID userId) {
        return "user:" + userId;
    }
}
