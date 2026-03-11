package com.geocat.compass.controller;

import com.geocat.compass.service.QdrantService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/qdrant")
public class QdrantController {

    @Autowired
    private QdrantService qdrantService;

    /**
     * Trigger a full sync of all tickets from PostgreSQL to Qdrant.
     */
    @PostMapping("/sync")
    public ResponseEntity<Map<String, Object>> syncTickets() {
        try {
            int synced = qdrantService.syncAllTickets();
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "synced", synced,
                    "message", "Successfully synced " + synced + " tickets to Qdrant"));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of(
                    "success", false,
                    "error", e.getMessage()));
        }
    }

    /**
     * Search for semantically similar tickets using vector search.
     */
    @PostMapping("/search")
    public ResponseEntity<Map<String, Object>> search(@RequestBody Map<String, Object> request) {
        try {
            String query = (String) request.get("query");
            int limit = request.containsKey("limit") ? ((Number) request.get("limit")).intValue() : 10;

            if (query == null || query.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Query is required"));
            }

            List<Map<String, Object>> results = qdrantService.searchSimilar(query, limit);
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "results", results,
                    "count", results.size()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of(
                    "success", false,
                    "error", e.getMessage()));
        }
    }

    /**
     * Search for semantically similar code context using vector search.
     */
    @PostMapping("/search-code")
    public ResponseEntity<Map<String, Object>> searchCode(@RequestBody Map<String, Object> request) {
        try {
            String query = (String) request.get("query");
            int limit = request.containsKey("limit") ? ((Number) request.get("limit")).intValue() : 5;

            if (query == null || query.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Query is required"));
            }

            List<Map<String, Object>> results = qdrantService.searchSimilarCode(query, limit);
            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "results", results,
                    "count", results.size()));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().body(Map.of(
                    "success", false,
                    "error", e.getMessage()));
        }
    }

    /**
     * Get the current status of the Qdrant collection.
     */
    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> status() {
        Map<String, Object> status = qdrantService.getStatus();
        return ResponseEntity.ok(status);
    }
}
