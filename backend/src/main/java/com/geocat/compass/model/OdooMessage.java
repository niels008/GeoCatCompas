package com.geocat.compass.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "odoo_messages")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class OdooMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false)
    private Integer externalId;

    @Column(nullable = false)
    private String model;

    private Integer resId;

    private String subject;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String body;

    private String author;
    private String authorEmail;

    @Column(nullable = false)
    private LocalDateTime date;

    @Column(name = "message_type")
    private String messageType;

    private String tags;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "odoo_config_id", nullable = false)
    private OdooConfig odooConfig;
}
