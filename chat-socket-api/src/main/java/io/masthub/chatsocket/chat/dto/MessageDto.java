package io.masthub.chatsocket.chat.dto;

import io.masthub.chatsocket.chat.Message;

import java.util.UUID;

/**
 * createdAt is sent as epoch millis (long) — the embedded Socket.IO server
 * uses its own Jackson instance that doesn't have jackson-datatype-jsr310
 * registered, so {@link java.time.Instant} would fail to serialize. Client
 * converts with {@code new Date(createdAt)}.
 */
public record MessageDto(
        UUID id,
        UUID conversationId,
        UUID senderId,
        String content,
        long createdAt
) {
    public static MessageDto from(Message m) {
        return new MessageDto(
                m.getId(),
                m.getConversationId(),
                m.getSenderId(),
                m.getContent(),
                m.getCreatedAt().toEpochMilli()
        );
    }
}
