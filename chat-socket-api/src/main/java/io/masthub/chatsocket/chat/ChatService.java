package io.masthub.chatsocket.chat;

import io.masthub.chatsocket.chat.dto.MessageDto;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ChatService {

    private final ConversationRepository conversations;
    private final ConversationMemberRepository members;
    private final MessageRepository messages;

    @Transactional(readOnly = true)
    public boolean isMember(UUID conversationId, UUID userId) {
        return members.existsByIdConversationIdAndIdUserId(conversationId, userId);
    }

    @Transactional(readOnly = true)
    public List<Conversation> listForUser(UUID userId) {
        return conversations.findAllForUser(userId);
    }

    @Transactional(readOnly = true)
    public List<UUID> memberIds(UUID conversationId) {
        return members.findAllByIdConversationId(conversationId).stream()
                .map(m -> m.getId().getUserId())
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Message> recentMessages(UUID conversationId, int limit) {
        return messages.findAllByConversationIdOrderByCreatedAtAsc(
                conversationId, PageRequest.of(0, limit));
    }

    /**
     * Find an existing 1-1 conversation between the two users, or create one
     * (plus both member rows) atomically.
     */
    @Transactional
    public Conversation getOrCreateDirect(UUID me, UUID other) {
        if (me.equals(other)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot DM yourself");
        }
        // Linear scan over my memberships — for a chat-scale app this is fine.
        for (ConversationMember m : members.findAllByIdUserId(me)) {
            UUID convId = m.getId().getConversationId();
            Conversation c = conversations.findById(convId).orElse(null);
            if (c != null && c.getType() == Conversation.Type.DIRECT
                    && members.existsByIdConversationIdAndIdUserId(convId, other)) {
                return c;
            }
        }
        Conversation c = conversations.save(Conversation.builder()
                .type(Conversation.Type.DIRECT)
                .createdBy(me)
                .build());
        members.save(ConversationMember.builder()
                .id(new ConversationMember.Id(c.getId(), me))
                .build());
        members.save(ConversationMember.builder()
                .id(new ConversationMember.Id(c.getId(), other))
                .build());
        return c;
    }

    @Transactional
    public Conversation createGroup(UUID creator, String name, List<UUID> memberIds) {
        if (name == null || name.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Group name is required");
        }
        Conversation c = conversations.save(Conversation.builder()
                .type(Conversation.Type.GROUP)
                .name(name.trim())
                .createdBy(creator)
                .build());
        members.save(ConversationMember.builder()
                .id(new ConversationMember.Id(c.getId(), creator))
                .build());
        for (UUID uid : memberIds) {
            if (uid.equals(creator)) continue;
            members.save(ConversationMember.builder()
                    .id(new ConversationMember.Id(c.getId(), uid))
                    .build());
        }
        return c;
    }

    @Transactional
    public MessageDto send(UUID conversationId, UUID senderId, String content) {
        if (!isMember(conversationId, senderId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not a member of this conversation");
        }
        if (content == null) content = "";
        content = content.strip();
        if (content.isEmpty() || content.length() > 4000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid message length");
        }
        Message m = messages.save(Message.builder()
                .conversationId(conversationId)
                .senderId(senderId)
                .content(content)
                .build());
        // Bump conversation order so chat list reflects "most recent" sorting.
        conversations.findById(conversationId).ifPresent(c -> {
            c.setUpdatedAt(Instant.now());
            conversations.save(c);
        });
        return MessageDto.from(m);
    }

    @Transactional
    public void markRead(UUID conversationId, UUID userId) {
        members.findById(new ConversationMember.Id(conversationId, userId))
                .ifPresent(m -> {
                    m.setLastReadAt(Instant.now());
                    members.save(m);
                });
    }
}
