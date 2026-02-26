package com.geocat.compass.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.geocat.compass.model.GithubRepository;
import com.geocat.compass.repository.GithubRepositoryRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class GithubSyncService {

    private static final Logger log = LoggerFactory.getLogger(GithubSyncService.class);

    @Autowired
    private GithubRepositoryRepository repository;

    @Autowired
    private QdrantService qdrantService;

    @Autowired
    private EmbeddingService embeddingService;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public GithubRepository addRepository(String url, String pat) {
        Optional<GithubRepository> existing = repository.findByUrl(url);
        if (existing.isPresent()) {
            return existing.get();
        }

        GithubRepository repo = new GithubRepository();
        repo.setUrl(url);
        repo.setPersonalAccessToken(pat);
        repo.setSyncStatus("PENDING");
        return repository.save(repo);
    }

    public List<GithubRepository> getAllRepositories() {
        return repository.findAll();
    }

    @Async
    public void syncRepository(Long id) {
        Optional<GithubRepository> optionalRepo = repository.findById(id);
        if (optionalRepo.isEmpty()) {
            log.warn("Repository with id {} not found for sync", id);
            return;
        }

        GithubRepository repo = optionalRepo.get();
        repo.setSyncStatus("SYNCING");
        repository.save(repo);

        try {
            String owner = extractOwner(repo.getUrl());
            String name = extractRepoName(repo.getUrl());
            String branch = getDefaultBranch(owner, name, repo.getPersonalAccessToken());

            log.info("Starting sync for {}/{} on branch {}", owner, name, branch);

            String treeUrl = String.format("https://api.github.com/repos/%s/%s/git/trees/%s?recursive=1", owner, name,
                    branch);
            HttpHeaders headers = createHeaders(repo.getPersonalAccessToken());
            HttpEntity<String> entity = new HttpEntity<>("parameters", headers);

            ResponseEntity<String> response = restTemplate.exchange(treeUrl, HttpMethod.GET, entity, String.class);
            JsonNode root = objectMapper.readTree(response.getBody());
            JsonNode tree = root.get("tree");

            List<String> filesProcessed = new ArrayList<>();
            for (JsonNode node : tree) {
                if ("blob".equals(node.get("type").asText())) {
                    String path = node.get("path").asText();
                    // Skip binaries, images, etc. we only care about code/text
                    if (isTextFile(path)) {
                        processFile(owner, name, branch, path, repo.getPersonalAccessToken(), repo.getUrl());
                        filesProcessed.add(path);
                    }
                }
            }

            // Update Qdrant - Ideally, we chunk and embed inside processFile, but for now
            // we note success
            repo.setSyncStatus("COMPLETED");
            repo.setLastSyncTime(LocalDateTime.now());
            // Need to set last_commit_hash if we fetch it, for now leave null or set branch
            repo.setLastSyncedCommit(branch);
            repository.save(repo);
            log.info("Finished sync for {}. Processed {} files.", repo.getUrl(), filesProcessed.size());

        } catch (Exception e) {
            log.error("Failed to sync repository " + repo.getUrl(), e);
            repo.setSyncStatus("FAILED");
            repository.save(repo);
        }
    }

    private void processFile(String owner, String repoName, String branch, String path, String pat, String repoUrl) {
        try {
            String rawUrl = String.format("https://raw.githubusercontent.com/%s/%s/%s/%s", owner, repoName, branch,
                    path);
            HttpHeaders headers = createHeaders(pat);
            HttpEntity<String> entity = new HttpEntity<>("parameters", headers);

            ResponseEntity<String> response = restTemplate.exchange(rawUrl, HttpMethod.GET, entity, String.class);
            String content = response.getBody();

            if (content != null && !content.trim().isEmpty()) {
                // Here we chunk the content and embed it.
                // For simplicity in a complete class, we do very basic pagination/chunking by
                // lines
                List<String> chunks = chunkCode(content);
                for (int i = 0; i < chunks.size(); i++) {
                    String chunk = chunks.get(i);
                    // generate embedding
                    List<Float> floatEmbedding = embeddingService.generateEmbedding(chunk);

                    List<Double> doubleEmbedding = new ArrayList<>();
                    for (Float f : floatEmbedding) {
                        doubleEmbedding.add(f.doubleValue());
                    }

                    // Save to Qdrant (We'll update QdrantService next to support code context)
                    qdrantService.saveCodeContext(repoUrl, path, chunk, doubleEmbedding, i);
                }
            }
        } catch (Exception e) {
            log.warn("Failed to process file: " + path, e);
        }
    }

    private List<String> chunkCode(String content) {
        // Basic chunking: split by blank lines or size.
        // LangChain4j splits better, but for MVP:
        List<String> chunks = new ArrayList<>();
        String[] lines = content.split("\n");
        StringBuilder currentChunk = new StringBuilder();
        int lineCount = 0;

        for (String line : lines) {
            currentChunk.append(line).append("\n");
            lineCount++;
            if (lineCount >= 100) { // arbitrary 100 lines per chunk
                chunks.add(currentChunk.toString());
                currentChunk = new StringBuilder();
                lineCount = 0;
            }
        }
        if (currentChunk.length() > 0) {
            chunks.add(currentChunk.toString());
        }
        return chunks;
    }

    private String getDefaultBranch(String owner, String name, String pat) throws Exception {
        String url = String.format("https://api.github.com/repos/%s/%s", owner, name);
        HttpHeaders headers = createHeaders(pat);
        HttpEntity<String> entity = new HttpEntity<>("parameters", headers);
        ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.GET, entity, String.class);
        JsonNode root = objectMapper.readTree(response.getBody());
        return root.get("default_branch").asText("main");
    }

    private HttpHeaders createHeaders(String pat) {
        HttpHeaders headers = new HttpHeaders();
        headers.set("Accept", "application/vnd.github.v3+json");
        if (pat != null && !pat.trim().isEmpty()) {
            headers.set("Authorization", "token " + pat);
        }
        return headers;
    }

    private String extractOwner(String url) {
        // very basic extraction, assumes format https://github.com/owner/repo
        String[] parts = url.split("/");
        return parts[parts.length - 2];
    }

    private String extractRepoName(String url) {
        String[] parts = url.split("/");
        String name = parts[parts.length - 1];
        if (name.endsWith(".git")) {
            name = name.substring(0, name.length() - 4);
        }
        return name;
    }

    private boolean isTextFile(String path) {
        String p = path.toLowerCase();
        return p.endsWith(".java") || p.endsWith(".js") || p.endsWith(".ts") ||
                p.endsWith(".tsx") || p.endsWith(".jsx") || p.endsWith(".py") ||
                p.endsWith(".md") || p.endsWith(".html") || p.endsWith(".css") ||
                p.endsWith(".xml") || p.endsWith(".json") || p.endsWith(".yml") || p.endsWith(".yaml");
    }
}
