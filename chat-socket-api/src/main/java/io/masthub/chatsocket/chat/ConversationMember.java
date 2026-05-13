package io.masthub.chatsocket.chat;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.io.Serializable;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "conversation_members", indexes = {
        @Index(name = "idx_member_user", columnList = "user_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ConversationMember {

    @EmbeddedId
    private Id id;

    @Column(nullable = false)
    private Instant joinedAt;

    /** Used to compute the unread badge — anything newer than this is unread. */
    @Column(nullable = false)
    private Instant lastReadAt;

    @PrePersist
    void prePersist() {
        Instant now = Instant.now();
        if (joinedAt == null) joinedAt = now;
        if (lastReadAt == null) lastReadAt = now;
    }

    @Embeddable
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    @EqualsAndHashCode
    public static class Id implements Serializable {
        @Column(name = "conversation_id", nullable = false)
        private UUID conversationId;

        @Column(name = "user_id", nullable = false)
        private UUID userId;
    }
}
