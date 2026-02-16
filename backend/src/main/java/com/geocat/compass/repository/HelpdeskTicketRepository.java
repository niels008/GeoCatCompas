package com.geocat.compass.repository;

import com.geocat.compass.model.HelpdeskTicket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface HelpdeskTicketRepository extends JpaRepository<HelpdeskTicket, Integer> {
    List<HelpdeskTicket> findByKanbanState(String kanbanState);

    List<HelpdeskTicket> findByPartnerEmail(String partnerEmail);

    List<HelpdeskTicket> findByPriority(String priority);
}
