package io.masthub.chatsocket.chat;

import io.masthub.chatsocket.auth.User;
import io.masthub.chatsocket.chat.dto.ConversationDto;
import io.masthub.chatsocket.chat.dto.MessageDto;
import io.masthub.chatsocket.chat.socket.SocketBroadcaster;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/conversations")
@RequiredArgsConstructor
public class ConversationController {

    private final ChatService chat;
    private final SocketBroadcaster broadcaster;

    public record CreateDirectRequest(@NotNull UUID otherUserId) {}
    public record CreateGroupRequest(@NotNull String name, @NotEmpty List<UUID> memberIds) {}

    @GetMapping
    public List<ConversationDto> list(@AuthenticationPrincipal User me) {
        return chat.listForUser(me.getId()).stream()
                .map(c -> ConversationDto.from(c, chat.memberIds(c.getId())))
                .toList();
    }

    @PostMapping("/direct")
    public ConversationDto createDirect(@AuthenticationPrincipal User me,
                                        @RequestBody CreateDirectRequest req) {
        Conversation c = chat.getOrCreateDirect(me.getId(), req.otherUserId());
        List<UUID> members = chat.memberIds(c.getId());
        ConversationDto dto = ConversationDto.from(c, members);
        // Notify every member so their chat list refreshes (even those who
        // were offline at creation time will pick it up on next REST refresh).
        broadcaster.toUsers(members, "conversation:created", dto);
        return dto;
    }

    @PostMapping("/group")
    public ConversationDto createGroup(@AuthenticationPrincipal User me,
                                       @RequestBody CreateGroupRequest req) {
        Conversation c = chat.createGroup(me.getId(), req.name(), req.memberIds());
        List<UUID> members = chat.memberIds(c.getId());
        ConversationDto dto = ConversationDto.from(c, members);
        broadcaster.toUsers(members, "conversation:created", dto);
        return dto;
    }

    @GetMapping("/{id}/messages")
    public List<MessageDto> messages(@AuthenticationPrincipal User me,
                                     @PathVariable UUID id,
                                     @RequestParam(defaultValue = "200") int limit) {
        if (!chat.isMember(id, me.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        return chat.recentMessages(id, Math.min(limit, 500)).stream()
                .map(MessageDto::from)
                .toList();
    }
}
