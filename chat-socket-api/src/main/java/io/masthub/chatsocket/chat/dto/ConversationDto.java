package io.masthub.chatsocket.chat.dto;

import io.masthub.chatsocket.chat.Conversation;

import java.util.List;
import java.util.UUID;

/** Timestamps are epoch millis — see {@link MessageDto} for the rationale. */
public record ConversationDto(
        UUID id,
        Conversation.Type type,
        String name,
        UUID createdBy,
        long createdAt,
        long updatedAt,
        List<UUID> memberIds
) {
    public static ConversationDto from(Conversation c, List<UUID> memberIds) {
        return new ConversationDto(
                c.getId(),
                c.getType(),
                c.getName(),
                c.getCreatedBy(),
                c.getCreatedAt().toEpochMilli(),
                c.getUpdatedAt().toEpochMilli(),
                memberIds
        );
    }
}
