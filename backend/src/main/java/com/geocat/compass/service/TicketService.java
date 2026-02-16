package com.geocat.compass.service;

import com.geocat.compass.model.Ticket;
import com.geocat.compass.model.TicketResponse;
import com.geocat.compass.repository.TicketRepository;
import com.geocat.compass.repository.TicketResponseRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class TicketService {

    private final TicketRepository ticketRepository;
    private final TicketResponseRepository ticketResponseRepository;

    @Autowired
    public TicketService(TicketRepository ticketRepository, TicketResponseRepository ticketResponseRepository) {
        this.ticketRepository = ticketRepository;
        this.ticketResponseRepository = ticketResponseRepository;
    }

    public List<Ticket> findAll() {
        return ticketRepository.findAll();
    }

    public Optional<Ticket> findById(String id) {
        return ticketRepository.findById(id);
    }

    public Ticket save(Ticket ticket) {
        return ticketRepository.save(ticket);
    }

    public void deleteById(String id) {
        ticketRepository.deleteById(id);
    }

    public List<TicketResponse> findResponsesByTicketId(String ticketId) {
        return ticketResponseRepository.findByTicketId(ticketId);
    }

    public TicketResponse saveResponse(TicketResponse response) {
        return ticketResponseRepository.save(response);
    }
}
