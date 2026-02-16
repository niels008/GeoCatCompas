package com.geocat.compass.repository;

import com.geocat.compass.model.Ticket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TicketRepository extends JpaRepository<Ticket, String> {
    List<Ticket> findByStatus(String status);

    List<Ticket> findByCustomerEmail(String customerEmail);
}
