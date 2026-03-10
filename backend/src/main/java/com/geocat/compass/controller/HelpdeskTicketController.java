package com.geocat.compass.controller;

import com.geocat.compass.model.HelpdeskTicket;
import com.geocat.compass.service.HelpdeskTicketService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/helpdesk/tickets")
public class HelpdeskTicketController {

    @Autowired
    private HelpdeskTicketService helpdeskTicketService;

    @GetMapping
    public List<HelpdeskTicket> getAllTickets(
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "priority", required = false) String priority) {

        if (status != null && !status.equals("all")) {
            return helpdeskTicketService.findByKanbanState(status);
        }

        if (priority != null && !priority.equals("all")) {
            return helpdeskTicketService.findByPriority(priority);
        }

        return helpdeskTicketService.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<HelpdeskTicket> getTicketById(@PathVariable("id") Integer id) {
        return helpdeskTicketService.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public HelpdeskTicket createTicket(@RequestBody HelpdeskTicket ticket) {
        return helpdeskTicketService.save(ticket);
    }

    @PatchMapping("/{id}")
    public ResponseEntity<HelpdeskTicket> updateTicket(@PathVariable("id") Integer id,
            @RequestBody HelpdeskTicket updates) {
        return helpdeskTicketService.findById(id)
                .map(ticket -> {
                    if (updates.getName() != null)
                        ticket.setName(updates.getName());
                    if (updates.getDescription() != null)
                        ticket.setDescription(updates.getDescription());
                    if (updates.getKanbanState() != null)
                        ticket.setKanbanState(updates.getKanbanState());
                    if (updates.getPriority() != null)
                        ticket.setPriority(updates.getPriority());
                    if (updates.getPartnerName() != null)
                        ticket.setPartnerName(updates.getPartnerName());
                    if (updates.getPartnerEmail() != null)
                        ticket.setPartnerEmail(updates.getPartnerEmail());
                    return ResponseEntity.ok(helpdeskTicketService.save(ticket));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTicket(@PathVariable("id") Integer id) {
        helpdeskTicketService.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
