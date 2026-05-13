package io.masthub.chatsocket.chat;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ConversationMemberRepository extends JpaRepository<ConversationMember, ConversationMember.Id> {

    List<ConversationMember> findAllByIdConversationId(UUID conversationId);

    List<ConversationMember> findAllByIdUserId(UUID userId);

    boolean existsByIdConversationIdAndIdUserId(UUID conversationId, UUID userId);
}
