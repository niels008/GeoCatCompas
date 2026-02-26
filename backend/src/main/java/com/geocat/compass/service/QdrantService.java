package com.geocat.compass.service;

import com.geocat.compass.model.HelpdeskTicket;
import com.geocat.compass.repository.HelpdeskTicketRepository;
import io.qdrant.client.QdrantClient;
import io.qdrant.client.grpc.Collections;
import io.qdrant.client.grpc.JsonWithInt;
import io.qdrant.client.grpc.Points;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.*;
import java.util.concurrent.ExecutionException;

import static io.qdrant.client.PointIdFactory.id;
import static io.qdrant.client.ValueFactory.value;
import static io.qdrant.client.VectorsFactory.vectors;
import static io.qdrant.client.QueryFactory.nearest;

@Service
public class QdrantService {

    private static final Logger log = LoggerFactory.getLogger(QdrantService.class);
    private static final String COLLECTION_NAME = "tickets";
    private static final String CODE_COLLECTION_NAME = "code_context";

    @Autowired
    private QdrantClient qdrantClient;

    @Autowired
    private EmbeddingService embeddingService;

    @Autowired
    private HelpdeskTicketRepository ticketRepository;

    private int embeddingDimension = 0;

    /**
     * Initialize the tickets collection in Qdrant if it doesn't exist.
     */
    public void initCollection() throws ExecutionException, InterruptedException, IOException {
        try {
            qdrantClient.getCollectionInfoAsync(COLLECTION_NAME).get();
            log.info("Qdrant collection '{}' already exists", COLLECTION_NAME);
        } catch (ExecutionException e) {
            // Collection doesn't exist, create it
            if (embeddingDimension == 0) {
                embeddingDimension = embeddingService.getEmbeddingDimension();
            }
            log.info("Creating Qdrant collection '{}' with {} dimensions", COLLECTION_NAME, embeddingDimension);

            qdrantClient.createCollectionAsync(COLLECTION_NAME,
                    Collections.VectorParams.newBuilder()
                            .setDistance(Collections.Distance.Cosine)
                            .setSize(embeddingDimension)
                            .build())
                    .get();

            log.info("Created Qdrant collection '{}'", COLLECTION_NAME);
        }
    }

    /**
     * Initialize the code context collection in Qdrant if it doesn't exist.
     */
    public void initCodeCollection() throws ExecutionException, InterruptedException, IOException {
        try {
            qdrantClient.getCollectionInfoAsync(CODE_COLLECTION_NAME).get();
            log.info("Qdrant collection '{}' already exists", CODE_COLLECTION_NAME);
        } catch (ExecutionException e) {
            if (embeddingDimension == 0) {
                embeddingDimension = embeddingService.getEmbeddingDimension();
            }
            log.info("Creating Qdrant collection '{}' with {} dimensions", CODE_COLLECTION_NAME, embeddingDimension);

            qdrantClient.createCollectionAsync(CODE_COLLECTION_NAME,
                    Collections.VectorParams.newBuilder()
                            .setDistance(Collections.Distance.Cosine)
                            .setSize(embeddingDimension)
                            .build())
                    .get();

            log.info("Created Qdrant collection '{}'", CODE_COLLECTION_NAME);
        }
    }

    /**
     * Upsert a single ticket embedding into Qdrant.
     */
    public void upsertTicket(HelpdeskTicket ticket) throws IOException, ExecutionException, InterruptedException {
        String text = buildTicketText(ticket);
        List<Float> embedding = embeddingService.generateEmbedding(text);

        Map<String, JsonWithInt.Value> payload = new HashMap<>();
        payload.put("ticketId", value(ticket.getId().longValue()));
        payload.put("subject", value(ticket.getName() != null ? ticket.getName() : ""));
        payload.put("description", value(ticket.getDescription() != null ? ticket.getDescription() : ""));
        payload.put("customerName", value(ticket.getPartnerName() != null ? ticket.getPartnerName() : ""));
        payload.put("customerEmail", value(ticket.getPartnerEmail() != null ? ticket.getPartnerEmail() : ""));
        payload.put("priority", value(ticket.getPriority() != null ? ticket.getPriority() : ""));
        payload.put("kanbanState", value(ticket.getKanbanState() != null ? ticket.getKanbanState() : ""));
        payload.put("stageId", value(ticket.getStageId() != null ? ticket.getStageId().longValue() : 0L));
        if (ticket.getTicketRef() != null) {
            payload.put("ticketRef", value(ticket.getTicketRef()));
        }

        Points.PointStruct point = Points.PointStruct.newBuilder()
                .setId(id(ticket.getId().longValue()))
                .setVectors(vectors(embedding))
                .putAllPayload(payload)
                .build();

        qdrantClient.upsertAsync(COLLECTION_NAME, List.of(point)).get();
    }

    /**
     * Upsert a code file chunk into Qdrant.
     */
    public void saveCodeContext(String repoUrl, String filePath, String chunkContent, List<Double> embeddingDouble,
            int chunkIndex) throws Exception {
        initCodeCollection();

        List<Float> embedding = new ArrayList<>();
        for (Double d : embeddingDouble) {
            embedding.add(d.floatValue());
        }

        Map<String, JsonWithInt.Value> payload = new HashMap<>();
        payload.put("repoUrl", value(repoUrl));
        payload.put("filePath", value(filePath));
        payload.put("content", value(chunkContent));
        payload.put("chunkIndex", value(chunkIndex));

        // Generate a deterministic or random ID here. We'll use a UUID based on
        // url+path+index for idempotency
        String uniqueIdStr = repoUrl + filePath + chunkIndex;
        UUID uuid = UUID.nameUUIDFromBytes(uniqueIdStr.getBytes());

        Points.PointStruct point = Points.PointStruct.newBuilder()
                .setId(id(uuid))
                .setVectors(vectors(embedding))
                .putAllPayload(payload)
                .build();

        qdrantClient.upsertAsync(CODE_COLLECTION_NAME, List.of(point)).get();
        log.debug("Upserted code chunk {} for file {}", chunkIndex, filePath);
    }

    /**
     * Search for semantically similar tickets.
     */
    public List<Map<String, Object>> searchSimilar(String queryText, int limit)
            throws IOException, ExecutionException, InterruptedException {
        List<Float> queryEmbedding = embeddingService.generateEmbedding(queryText);

        List<Points.ScoredPoint> results = qdrantClient.queryAsync(
                Points.QueryPoints.newBuilder()
                        .setCollectionName(COLLECTION_NAME)
                        .setQuery(nearest(queryEmbedding))
                        .setLimit(limit)
                        .setWithPayload(
                                Points.WithPayloadSelector.newBuilder()
                                        .setEnable(true)
                                        .build())
                        .build())
                .get();

        List<Map<String, Object>> similar = new ArrayList<>();
        for (Points.ScoredPoint scored : results) {
            Map<String, Object> entry = new HashMap<>();
            entry.put("score", scored.getScore());
            entry.put("ticketId", getPayloadLong(scored, "ticketId"));
            entry.put("subject", getPayloadString(scored, "subject"));
            entry.put("description", getPayloadString(scored, "description"));
            entry.put("customerName", getPayloadString(scored, "customerName"));
            entry.put("customerEmail", getPayloadString(scored, "customerEmail"));
            entry.put("priority", getPayloadString(scored, "priority"));
            entry.put("kanbanState", getPayloadString(scored, "kanbanState"));
            entry.put("stageId", getPayloadLong(scored, "stageId"));
            entry.put("ticketRef", getPayloadString(scored, "ticketRef"));
            similar.add(entry);
        }

        return similar;
    }

    /**
     * Search for semantically similar code context.
     */
    public List<Map<String, Object>> searchSimilarCode(String queryText, int limit)
            throws IOException, ExecutionException, InterruptedException {
        // Just call init to make sure it exists, doesn't hurt.
        initCodeCollection();

        List<Float> queryEmbedding = embeddingService.generateEmbedding(queryText);

        List<Points.ScoredPoint> results = qdrantClient.queryAsync(
                Points.QueryPoints.newBuilder()
                        .setCollectionName(CODE_COLLECTION_NAME)
                        .setQuery(nearest(queryEmbedding))
                        .setLimit(limit)
                        .setWithPayload(
                                Points.WithPayloadSelector.newBuilder()
                                        .setEnable(true)
                                        .build())
                        .build())
                .get();

        List<Map<String, Object>> similar = new ArrayList<>();
        for (Points.ScoredPoint scored : results) {
            Map<String, Object> entry = new HashMap<>();
            entry.put("score", scored.getScore());
            entry.put("repoUrl", getPayloadString(scored, "repoUrl"));
            entry.put("filePath", getPayloadString(scored, "filePath"));
            entry.put("content", getPayloadString(scored, "content"));
            entry.put("chunkIndex", getPayloadLong(scored, "chunkIndex"));
            similar.add(entry);
        }

        return similar;
    }

    /**
     * Sync all tickets from PostgreSQL to Qdrant.
     * Returns the number of tickets synced.
     */
    public int syncAllTickets() throws IOException, ExecutionException, InterruptedException {
        initCollection();

        List<HelpdeskTicket> tickets = ticketRepository.findAll();
        log.info("Starting sync of {} tickets to Qdrant", tickets.size());

        int synced = 0;
        int failed = 0;

        for (HelpdeskTicket ticket : tickets) {
            try {
                String text = buildTicketText(ticket);
                if (text.isBlank()) {
                    log.debug("Skipping ticket {} - no text content", ticket.getId());
                    continue;
                }
                upsertTicket(ticket);
                synced++;

                if (synced % 50 == 0) {
                    log.info("Synced {}/{} tickets", synced, tickets.size());
                }
            } catch (Exception e) {
                failed++;
                log.warn("Failed to sync ticket {}: {}", ticket.getId(), e.getMessage());
            }
        }

        log.info("Sync complete: {} synced, {} failed, {} total", synced, failed, tickets.size());
        return synced;
    }

    /**
     * Get the current status of the Qdrant collection.
     */
    public Map<String, Object> getStatus() {
        Map<String, Object> status = new HashMap<>();
        try {
            Collections.CollectionInfo info = qdrantClient.getCollectionInfoAsync(COLLECTION_NAME).get();
            status.put("exists", true);
            status.put("pointsCount", info.getPointsCount());
            status.put("status", info.getStatus().name());
            status.put("vectorSize", info.getConfig().getParams().getVectorsConfig()
                    .getParams().getSize());
        } catch (Exception e) {
            status.put("exists", false);
            status.put("error", e.getMessage());
        }
        return status;
    }

    private String buildTicketText(HelpdeskTicket ticket) {
        StringBuilder sb = new StringBuilder();
        if (ticket.getName() != null) {
            sb.append(ticket.getName()).append("\n");
        }
        if (ticket.getDescription() != null) {
            // Strip HTML tags from Odoo description
            String cleanDesc = ticket.getDescription().replaceAll("<[^>]*>", " ").replaceAll("\\s+", " ").trim();
            sb.append(cleanDesc);
        }
        return sb.toString().trim();
    }

    private String getPayloadString(Points.ScoredPoint point, String key) {
        JsonWithInt.Value val = point.getPayloadMap().get(key);
        if (val != null && val.hasStringValue()) {
            return val.getStringValue();
        }
        return "";
    }

    private long getPayloadLong(Points.ScoredPoint point, String key) {
        JsonWithInt.Value val = point.getPayloadMap().get(key);
        if (val != null && val.hasIntegerValue()) {
            return val.getIntegerValue();
        }
        return 0;
    }
}
