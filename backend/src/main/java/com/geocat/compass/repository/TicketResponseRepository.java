package com.geocat.compass.repository;

import com.geocat.compass.model.TicketResponse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TicketResponseRepository extends JpaRepository<TicketResponse, String> {
    List<TicketResponse> findByTicketId(String ticketId);
}
