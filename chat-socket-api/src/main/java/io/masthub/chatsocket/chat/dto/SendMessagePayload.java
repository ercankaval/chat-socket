package io.masthub.chatsocket.chat.dto;

import java.util.UUID;

/** Payload for {@code message:send} socket event. */
public record SendMessagePayload(
        UUID conversationId,
        String content
) {}
