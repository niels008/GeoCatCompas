package com.geocat.compass.service;

import com.geocat.compass.model.Conversation;
import com.geocat.compass.model.Message;
import com.geocat.compass.model.Context;
import com.geocat.compass.repository.ConversationRepository;
import com.geocat.compass.repository.MessageRepository;
import com.geocat.compass.repository.ContextRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ConversationService {

    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final ContextRepository contextRepository;

    @Autowired
    public ConversationService(ConversationRepository conversationRepository,
            MessageRepository messageRepository,
            ContextRepository contextRepository) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.contextRepository = contextRepository;
    }

    public List<Conversation> findAll() {
        return conversationRepository.findAll();
    }

    public Optional<Conversation> findById(String id) {
        return conversationRepository.findById(id);
    }

    public Conversation save(Conversation conversation) {
        return conversationRepository.save(conversation);
    }

    public void deleteById(String id) {
        conversationRepository.deleteById(id);
    }

    public List<Message> findMessagesByConversationId(String conversationId) {
        return messageRepository.findByConversationId(conversationId);
    }

    public Message saveMessage(Message message) {
        return messageRepository.save(message);
    }

    public List<Context> findContextsByConversationId(String conversationId) {
        return contextRepository.findByConversationId(conversationId);
    }

    public Context saveContext(Context context) {
        return contextRepository.save(context);
    }
}
