package com.geocat.compass.controller;

import com.geocat.compass.model.Ticket;
import com.geocat.compass.model.TicketResponse;
import com.geocat.compass.service.TicketService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tickets")
public class TicketController {

    private final TicketService ticketService;

    @Autowired
    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @GetMapping
    public List<Ticket> getAllTickets() {
        return ticketService.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Ticket> getTicketById(@PathVariable String id) {
        return ticketService.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Ticket createTicket(@RequestBody Ticket ticket) {
        return ticketService.save(ticket);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTicket(@PathVariable String id) {
        ticketService.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/responses")
    public List<TicketResponse> getTicketResponses(@PathVariable String id) {
        return ticketService.findResponsesByTicketId(id);
    }

    @PostMapping("/{id}/responses")
    public ResponseEntity<TicketResponse> addResponse(@PathVariable String id, @RequestBody TicketResponse response) {
        return ticketService.findById(id)
                .map(ticket -> {
                    response.setTicket(ticket);
                    return ResponseEntity.ok(ticketService.saveResponse(response));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/{id}")
    public ResponseEntity<Ticket> updateTicket(@PathVariable String id, @RequestBody Ticket updates) {
        return ticketService.findById(id)
                .map(ticket -> {
                    if (updates.getStatus() != null)
                        ticket.setStatus(updates.getStatus());
                    if (updates.getPriority() != null)
                        ticket.setPriority(updates.getPriority());
                    if (updates.getSubject() != null)
                        ticket.setSubject(updates.getSubject());
                    if (updates.getDescription() != null)
                        ticket.setDescription(updates.getDescription());
                    if (updates.getCategory() != null)
                        ticket.setCategory(updates.getCategory());
                    if (updates.getCustomerName() != null)
                        ticket.setCustomerName(updates.getCustomerName());
                    if (updates.getCustomerEmail() != null)
                        ticket.setCustomerEmail(updates.getCustomerEmail());
                    return ResponseEntity.ok(ticketService.save(ticket));
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
