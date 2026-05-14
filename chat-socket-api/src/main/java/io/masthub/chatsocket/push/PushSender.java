package io.masthub.chatsocket.push;

import java.util.List;

/**
 * Outbound push delivery contract. Today the only impl is {@link ExpoPushSender};
 * a future direct APNs/FCM impl could plug in without touching callers.
 */
public interface PushSender {

    record Notification(
            String title,
            String body,
            java.util.Map<String, Object> data
    ) {}

    /**
     * Fire-and-forget delivery to the given tokens. Implementations are
     * expected to handle batching, transport errors, and unregister-on-failure
     * internally.
     */
    void send(List<PushToken> targets, Notification notification);
}
