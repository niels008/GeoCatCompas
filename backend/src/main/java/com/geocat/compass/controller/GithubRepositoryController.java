package com.geocat.compass.controller;

import com.geocat.compass.model.GithubRepository;
import com.geocat.compass.service.GithubSyncService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/github/repositories")
public class GithubRepositoryController {

    @Autowired
    private GithubSyncService githubSyncService;

    @GetMapping
    public List<GithubRepository> getAllRepositories() {
        return githubSyncService.getAllRepositories();
    }

    @PostMapping
    public ResponseEntity<GithubRepository> addRepository(@RequestBody Map<String, String> request) {
        String url = request.get("url");
        String pat = request.get("personalAccessToken");

        if (url == null || url.trim().isEmpty()) {
            return ResponseEntity.badRequest().build();
        }

        GithubRepository repo = githubSyncService.addRepository(url, pat);
        return ResponseEntity.ok(repo);
    }

    @PostMapping("/{id}/sync")
    public ResponseEntity<Map<String, String>> syncRepository(@PathVariable Long id) {
        githubSyncService.syncRepository(id);
        return ResponseEntity.accepted().body(Map.of("message", "Sync started in the background"));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<Map<String, String>> cancelSync(@PathVariable Long id) {
        githubSyncService.cancelSync(id);
        return ResponseEntity.ok(Map.of("message", "Cancellation requested"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRepository(@PathVariable Long id) {
        boolean deleted = githubSyncService.deleteRepository(id);
        return deleted ? ResponseEntity.noContent().build() : ResponseEntity.notFound().build();
    }
}
