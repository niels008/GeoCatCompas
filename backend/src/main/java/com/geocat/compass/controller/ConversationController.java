package com.geocat.compass.controller;

import com.geocat.compass.model.Conversation;
import com.geocat.compass.model.Message;
import com.geocat.compass.model.Context;
import com.geocat.compass.service.ConversationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/conversations")
public class ConversationController {

    private final ConversationService conversationService;

    @Autowired
    public ConversationController(ConversationService conversationService) {
        this.conversationService = conversationService;
    }

    @GetMapping
    public List<Conversation> getAllConversations() {
        return conversationService.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Conversation> getConversationById(@PathVariable String id) {
        return conversationService.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Conversation createConversation(@RequestBody Conversation conversation) {
        if (conversation.getCreatedAt() == null) {
            conversation.setCreatedAt(LocalDateTime.now());
        }
        return conversationService.save(conversation);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteConversation(@PathVariable String id) {
        conversationService.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/messages")
    public List<Message> getMessages(@PathVariable String id) {
        return conversationService.findMessagesByConversationId(id);
    }

    @PostMapping("/{id}/messages")
    public ResponseEntity<Message> addMessage(@PathVariable String id, @RequestBody Message message) {
        return conversationService.findById(id)
                .map(conversation -> {
                    message.setConversation(conversation);
                    return ResponseEntity.ok(conversationService.saveMessage(message));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/contexts")
    public List<Context> getContexts(@PathVariable String id) {
        return conversationService.findContextsByConversationId(id);
    }

    @PostMapping("/{id}/contexts")
    public ResponseEntity<Context> addContext(@PathVariable String id, @RequestBody Context context) {
        return conversationService.findById(id)
                .map(conversation -> {
                    context.setConversation(conversation);
                    return ResponseEntity.ok(conversationService.saveContext(context));
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
