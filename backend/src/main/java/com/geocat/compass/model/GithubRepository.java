package com.geocat.compass.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "github_repositories")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class GithubRepository {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String url;

    // Optional Personal Access Token for private repositories
    @Column(name = "personal_access_token")
    private String personalAccessToken;

    @Column(name = "sync_status")
    private String syncStatus; // e.g., PENDING, SYNCING, COMPLETED, FAILED

    @Column(name = "last_synced_commit")
    private String lastSyncedCommit;

    @Column(name = "last_sync_time")
    private LocalDateTime lastSyncTime;
}
