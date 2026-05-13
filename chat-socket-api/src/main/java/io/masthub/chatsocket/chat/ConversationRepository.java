package io.masthub.chatsocket.chat;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface ConversationRepository extends JpaRepository<Conversation, UUID> {

    /** All conversations a given user is a member of, newest activity first. */
    @Query("""
            select c from Conversation c
            where c.id in (
                select m.id.conversationId from ConversationMember m where m.id.userId = :userId
            )
            order by c.updatedAt desc
            """)
    List<Conversation> findAllForUser(UUID userId);
}
