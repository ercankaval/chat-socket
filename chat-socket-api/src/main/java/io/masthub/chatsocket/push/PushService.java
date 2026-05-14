package io.masthub.chatsocket.push;

import io.masthub.chatsocket.auth.User;
import io.masthub.chatsocket.auth.UserRepository;
import io.masthub.chatsocket.chat.Conversation;
import io.masthub.chatsocket.chat.ConversationRepository;
import io.masthub.chatsocket.chat.dto.MessageDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Push-notification façade for the rest of the app. Calls into the underlying
 * {@link PushSender} but keeps payload shape, recipient filtering, and look-ups
 * all in one place.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class PushService {

    private final PushTokenRepository tokens;
    private final UserRepository users;
    private final ConversationRepository conversations;
    private final PushSender sender;

    /**
     * Notify every member of a conversation (except the sender) about a new
     * message. Looks up sender display name and conversation type for the
     * notification body.
     */
    @Transactional(readOnly = true)
    public void notifyNewMessage(MessageDto message, Collection<UUID> memberIds) {
        UUID senderId = message.senderId();
        List<UUID> recipients = memberIds.stream()
                .filter(id -> !id.equals(senderId))
                .toList();
        if (recipients.isEmpty()) return;

        List<PushToken> targets = tokens.findAllByUserIdIn(recipients);
        if (targets.isEmpty()) return;

        String senderName = users.findById(senderId)
                .map(User::getDisplayName)
                .orElse("Someone");

        Conversation conv = conversations.findById(message.conversationId()).orElse(null);
        boolean isGroup = conv != null && conv.getType() == Conversation.Type.GROUP;
        String title = isGroup && conv.getName() != null
                ? conv.getName()
                : senderName;
        String body = isGroup
                ? senderName + ": " + message.content()
                : message.content();

        Map<String, Object> data = new HashMap<>();
        data.put("type", "chat");
        data.put("chatId", message.conversationId().toString());
        data.put("messageId", message.id().toString());

        sender.send(targets, new PushSender.Notification(title, body, data));
    }
}
