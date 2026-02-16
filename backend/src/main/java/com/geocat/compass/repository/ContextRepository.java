package com.geocat.compass.repository;

import com.geocat.compass.model.Context;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ContextRepository extends JpaRepository<Context, String> {
    List<Context> findByConversationId(String conversationId);
}
