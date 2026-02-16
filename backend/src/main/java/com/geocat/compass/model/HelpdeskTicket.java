package com.geocat.compass.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "helpdesk_ticket")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class HelpdeskTicket {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "kanban_state", nullable = false)
    private String kanbanState;

    @Column(name = "priority")
    private String priority;

    @Column(name = "partner_name")
    private String partnerName;

    @Column(name = "partner_email")
    private String partnerEmail;

    @Column(name = "ticket_ref")
    private String ticketRef;

    @Column(name = "create_date")
    private LocalDateTime createDate;

    @Column(name = "write_date")
    private LocalDateTime writeDate;

    @Column(name = "close_date")
    private LocalDateTime closeDate;

    @Column(name = "active")
    private Boolean active;

    @Column(name = "stage_id")
    private Integer stageId;

    @Column(name = "team_id")
    private Integer teamId;

    @Column(name = "user_id")
    private Integer userId;

    @Column(name = "partner_id")
    private Integer partnerId;
}
