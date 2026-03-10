package com.geocat.compass.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import okhttp3.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Service
public class EmbeddingService {

    private static final Logger log = LoggerFactory.getLogger(EmbeddingService.class);

    @Value("${ollama.base-url:http://localhost:11434}")
    private String ollamaBaseUrl;

    @Value("${ollama.embedding-model:nomic-embed-text}")
    private String embeddingModel;

    private final OkHttpClient httpClient;
    private final ObjectMapper objectMapper;

    public EmbeddingService() {
        this.httpClient = new OkHttpClient.Builder()
                .connectTimeout(30, TimeUnit.SECONDS)
                .readTimeout(120, TimeUnit.SECONDS)
                .writeTimeout(30, TimeUnit.SECONDS)
                .build();
        this.objectMapper = new ObjectMapper();
    }

    /**
     * Generate an embedding vector for the given text using Ollama.
     */
    public List<Float> generateEmbedding(String text) throws IOException {
        if (text == null || text.isBlank()) {
            throw new IllegalArgumentException("Text must not be null or blank");
        }

        // Truncate very long text to avoid token limits
        String truncated = text.length() > 8000 ? text.substring(0, 8000) : text;

        String requestBody = objectMapper.writeValueAsString(
                java.util.Map.of(
                        "model", embeddingModel,
                        "input", truncated
                )
        );

        Request request = new Request.Builder()
                .url(ollamaBaseUrl + "/api/embed")
                .post(RequestBody.create(requestBody, MediaType.parse("application/json")))
                .build();

        try (Response response = httpClient.newCall(request).execute()) {
            if (!response.isSuccessful()) {
                String errorBody = response.body() != null ? response.body().string() : "No body";
                throw new IOException("Ollama embedding request failed: " + response.code() + " " + errorBody);
            }

            String body = response.body().string();
            JsonNode root = objectMapper.readTree(body);
            JsonNode embeddingsNode = root.get("embeddings");

            if (embeddingsNode == null || !embeddingsNode.isArray() || embeddingsNode.isEmpty()) {
                throw new IOException("Invalid embedding response from Ollama: no embeddings array found");
            }

            JsonNode firstEmbedding = embeddingsNode.get(0);
            List<Float> embedding = new ArrayList<>();
            for (JsonNode val : firstEmbedding) {
                embedding.add(val.floatValue());
            }

            log.debug("Generated embedding with {} dimensions for text of length {}", embedding.size(), truncated.length());
            return embedding;
        }
    }

    /**
     * Get the dimensionality of the embedding model by generating a test embedding.
     */
    public int getEmbeddingDimension() throws IOException {
        List<Float> testEmbedding = generateEmbedding("test");
        return testEmbedding.size();
    }
}
