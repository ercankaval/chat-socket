package io.masthub.chatsocket.push;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Delivers notifications via Expo's push service.
 *
 * Expo accepts up to 100 messages per HTTP call. We batch accordingly. Tickets
 * that come back with {@code DeviceNotRegistered} cause the token to be
 * removed from the database — Expo will reject further sends to it anyway.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class ExpoPushSender implements PushSender {

    private static final String EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
    private static final int BATCH_SIZE = 100;
    private static final String ANDROID_CHANNEL = "messages";

    private final PushTokenRepository tokens;
    private final RestClient restClient;

    @Value("${app.push.expo-access-token:}")
    private String expoAccessToken;

    @Async
    @Override
    public void send(List<PushToken> targets, Notification notification) {
        if (targets == null || targets.isEmpty()) return;

        for (int i = 0; i < targets.size(); i += BATCH_SIZE) {
            List<PushToken> chunk = targets.subList(i, Math.min(i + BATCH_SIZE, targets.size()));
            sendChunk(chunk, notification);
        }
    }

    private void sendChunk(List<PushToken> chunk, Notification notification) {
        List<Map<String, Object>> messages = new ArrayList<>(chunk.size());
        for (PushToken t : chunk) {
            Map<String, Object> msg = new HashMap<>();
            msg.put("to", t.getToken());
            if (notification.title() != null) msg.put("title", notification.title());
            if (notification.body() != null) msg.put("body", notification.body());
            if (notification.data() != null) msg.put("data", notification.data());
            msg.put("sound", "default");
            msg.put("priority", "high");
            if (t.getPlatform() == PushToken.Platform.ANDROID) {
                msg.put("channelId", ANDROID_CHANNEL);
            }
            messages.add(msg);
        }

        try {
            ExpoResponse response = restClient.post()
                    .uri(EXPO_PUSH_URL)
                    .contentType(MediaType.APPLICATION_JSON)
                    .headers(this::applyAuth)
                    .body(messages)
                    .retrieve()
                    .body(ExpoResponse.class);

            handleTickets(chunk, response);
        } catch (Exception e) {
            log.warn("Expo push delivery failed for {} tokens: {}", chunk.size(), e.getMessage());
        }
    }

    private void applyAuth(HttpHeaders headers) {
        if (expoAccessToken != null && !expoAccessToken.isBlank()) {
            headers.setBearerAuth(expoAccessToken);
        }
    }

    private void handleTickets(List<PushToken> chunk, ExpoResponse response) {
        if (response == null || response.data() == null) return;
        List<ExpoTicket> tickets = response.data();
        // Expo returns tickets in input order. If counts mismatch (rare), bail out.
        int n = Math.min(chunk.size(), tickets.size());
        for (int i = 0; i < n; i++) {
            ExpoTicket ticket = tickets.get(i);
            if (ticket == null || "ok".equals(ticket.status())) continue;
            String err = ticket.details() != null ? ticket.details().error() : null;
            if ("DeviceNotRegistered".equals(err)) {
                PushToken stale = chunk.get(i);
                log.info("Removing stale push token for user {}", stale.getUserId());
                tokens.delete(stale);
            } else {
                log.warn("Expo push ticket error: {} ({})", ticket.message(), err);
            }
        }
    }

    // Minimal mapping of Expo's response shape — we only care about the fields
    // we act on. Unknown fields are ignored by Jackson.
    private record ExpoResponse(List<ExpoTicket> data) {}

    private record ExpoTicket(String status, String id, String message, ExpoTicketDetails details) {}

    private record ExpoTicketDetails(String error) {}
}
