package com.geocat.compass.service;

import com.geocat.compass.model.HelpdeskTicket;
import com.geocat.compass.repository.HelpdeskTicketRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class HelpdeskTicketService {

    @Autowired
    private HelpdeskTicketRepository helpdeskTicketRepository;

    public List<HelpdeskTicket> findAll() {
        return helpdeskTicketRepository.findAll();
    }

    public Optional<HelpdeskTicket> findById(Integer id) {
        return helpdeskTicketRepository.findById(id);
    }

    public HelpdeskTicket save(HelpdeskTicket ticket) {
        return helpdeskTicketRepository.save(ticket);
    }

    public void deleteById(Integer id) {
        helpdeskTicketRepository.deleteById(id);
    }

    public List<HelpdeskTicket> findByKanbanState(String kanbanState) {
        return helpdeskTicketRepository.findByKanbanState(kanbanState);
    }

    public List<HelpdeskTicket> findByPriority(String priority) {
        return helpdeskTicketRepository.findByPriority(priority);
    }

    public List<HelpdeskTicket> findByPartnerEmail(String partnerEmail) {
        return helpdeskTicketRepository.findByPartnerEmail(partnerEmail);
    }
}
