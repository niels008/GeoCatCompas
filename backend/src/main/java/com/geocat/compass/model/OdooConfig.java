package com.geocat.compass.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "odoo_configs")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class OdooConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @Column(nullable = false)
    private String name = "Production";

    @Column(nullable = false)
    private String url;

    @Column(nullable = false)
    private String db = "default";

    @Column(nullable = false)
    private String username;

    @Column(nullable = false)
    private String password;

    private Integer uid;

    @Column(nullable = false)
    private Boolean isActive = true;

    private LocalDateTime lastSync;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "odooConfig", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OdooMessage> messages;
}
