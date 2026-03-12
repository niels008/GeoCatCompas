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
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class GithubSyncService {

    private static final Logger log = LoggerFactory.getLogger(GithubSyncService.class);

    // Max file size to embed (100 KB) — skips minified/generated files
    private static final int MAX_FILE_SIZE_BYTES = 100_000;

    // Thread pool for parallel file processing
    private static final ExecutorService fileProcessingPool = Executors.newFixedThreadPool(5);

    @Autowired
    private GithubRepositoryRepository repository;

    @Autowired
    private QdrantService qdrantService;

    @Autowired
    private EmbeddingService embeddingService;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final ConcurrentHashMap<Long, AtomicBoolean> cancellationFlags = new ConcurrentHashMap<>();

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

    public boolean deleteRepository(Long id) {
        if (!repository.existsById(id)) {
            return false;
        }
        AtomicBoolean flag = cancellationFlags.get(id);
        if (flag != null) {
            flag.set(true);
        }
        repository.deleteById(id);
        cancellationFlags.remove(id);
        log.info("Repository {} has been removed", id);
        return true;
    }

    @Async
    public void syncRepository(Long id) {
        Optional<GithubRepository> optionalRepo = repository.findById(id);
        if (optionalRepo.isEmpty()) {
            log.warn("Repository with id {} not found for sync", id);
            return;
        }

        AtomicBoolean cancelFlag = new AtomicBoolean(false);
        cancellationFlags.put(id, cancelFlag);

        GithubRepository repo = optionalRepo.get();
        repo.setSyncStatus("SYNCING");
        repository.save(repo);

        try {
            String owner = extractOwner(repo.getUrl());
            String name = extractRepoName(repo.getUrl());
            HttpHeaders headers = createHeaders(repo.getPersonalAccessToken());

            // Get current HEAD commit SHA
            String headSha = getHeadCommitSha(owner, name, headers);

            // --- Incremental sync: skip if nothing changed ---
            if (headSha != null && headSha.equals(repo.getLastSyncedCommit())) {
                log.info("No changes since last sync for {} (HEAD={}), skipping.", repo.getUrl(), headSha);
                repo.setSyncStatus("COMPLETED");
                repo.setLastSyncTime(LocalDateTime.now());
                repository.save(repo);
                return;
            }

            List<String> filesToProcess;
            String previousSha = repo.getLastSyncedCommit();

            if (previousSha != null && !previousSha.isBlank() && headSha != null) {
                // --- Incremental: only changed files since last sync ---
                log.info("Incremental sync for {}: {} -> {}", repo.getUrl(), previousSha, headSha);
                filesToProcess = getChangedFiles(owner, name, previousSha, headSha, headers);
                log.info("Incremental sync: {} files changed", filesToProcess.size());
            } else {
                // --- Full sync: first time ---
                log.info("Full sync for {}/{}", owner, name);
                String branch = (headSha != null) ? headSha : getDefaultBranch(owner, name, headers);
                filesToProcess = getAllTextFiles(owner, name, branch, headers);
                log.info("Full sync: {} text files to process", filesToProcess.size());
            }

            if (filesToProcess.isEmpty()) {
                log.info("No files to process for {}", repo.getUrl());
                repo.setSyncStatus("COMPLETED");
                repo.setLastSyncTime(LocalDateTime.now());
                if (headSha != null) repo.setLastSyncedCommit(headSha);
                repository.save(repo);
                return;
            }

            // Determine the ref to use for fetching file content
            String ref = (headSha != null) ? headSha : getDefaultBranch(owner, name, headers);

            // --- Parallel file processing ---
            AtomicInteger processedCount = new AtomicInteger(0);
            List<CompletableFuture<Void>> futures = new ArrayList<>();

            for (String path : filesToProcess) {
                if (cancelFlag.get()) {
                    log.info("Sync cancelled for repo {}", repo.getUrl());
                    repo.setSyncStatus("PENDING");
                    repository.save(repo);
                    cancellationFlags.remove(id);
                    return;
                }

                final String filePath = path;
                CompletableFuture<Void> future = CompletableFuture.runAsync(() -> {
                    if (!cancelFlag.get()) {
                        processFile(owner, name, ref, filePath, repo.getPersonalAccessToken(), repo.getUrl());
                        int done = processedCount.incrementAndGet();
                        if (done % 10 == 0) {
                            log.info("Progress: {}/{} files processed for {}", done, filesToProcess.size(), repo.getUrl());
                        }
                    }
                }, fileProcessingPool);

                futures.add(future);
            }

            // Wait for all parallel tasks to complete
            CompletableFuture.allOf(futures.toArray(new CompletableFuture[0])).join();

            if (cancelFlag.get()) {
                repo.setSyncStatus("PENDING");
                repository.save(repo);
                return;
            }

            repo.setSyncStatus("COMPLETED");
            repo.setLastSyncTime(LocalDateTime.now());
            if (headSha != null) repo.setLastSyncedCommit(headSha);
            repository.save(repo);
            log.info("Finished sync for {}. Processed {} files.", repo.getUrl(), processedCount.get());

        } catch (Exception e) {
            log.error("Failed to sync repository " + repo.getUrl(), e);
            repo.setSyncStatus("FAILED");
            repository.save(repo);
        } finally {
            cancellationFlags.remove(id);
        }
    }

    public void cancelSync(Long id) {
        AtomicBoolean flag = cancellationFlags.get(id);
        if (flag != null) {
            flag.set(true);
            log.info("Cancellation requested for repo id {}", id);
        } else {
            repository.findById(id).ifPresent(repo -> {
                if ("SYNCING".equals(repo.getSyncStatus())) {
                    repo.setSyncStatus("PENDING");
                    repository.save(repo);
                }
            });
        }
    }

    // -------------------------------------------------------------------------
    // GitHub API helpers
    // -------------------------------------------------------------------------

    /** Returns the current HEAD commit SHA for the default branch. */
    private String getHeadCommitSha(String owner, String name, HttpHeaders headers) {
        try {
            String url = String.format("https://api.github.com/repos/%s/%s", owner, name);
            HttpEntity<String> entity = new HttpEntity<>("parameters", headers);
            ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.GET, entity, String.class);
            JsonNode root = objectMapper.readTree(response.getBody());
            String branch = root.get("default_branch").asText("main");

            String branchUrl = String.format("https://api.github.com/repos/%s/%s/branches/%s", owner, name, branch);
            ResponseEntity<String> branchResponse = restTemplate.exchange(branchUrl, HttpMethod.GET, entity, String.class);
            JsonNode branchRoot = objectMapper.readTree(branchResponse.getBody());
            return branchRoot.path("commit").path("sha").asText(null);
        } catch (Exception e) {
            log.warn("Could not fetch HEAD SHA for {}/{}: {}", owner, name, e.getMessage());
            return null;
        }
    }

    /**
     * Returns a list of changed file paths between two commit SHAs.
     * Uses GitHub Compare API.
     */
    private List<String> getChangedFiles(String owner, String name, String baseSha, String headSha, HttpHeaders headers) {
        List<String> changed = new ArrayList<>();
        try {
            String url = String.format("https://api.github.com/repos/%s/%s/compare/%s...%s",
                    owner, name, baseSha, headSha);
            HttpEntity<String> entity = new HttpEntity<>("parameters", headers);
            ResponseEntity<String> response = restTemplate.exchange(url, HttpMethod.GET, entity, String.class);
            JsonNode root = objectMapper.readTree(response.getBody());
            JsonNode files = root.get("files");
            if (files != null) {
                for (JsonNode file : files) {
                    String status = file.path("status").asText("");
                    String path = file.path("filename").asText("");
                    // Include added/modified/renamed; skip removed
                    if (!status.equals("removed") && isTextFile(path)) {
                        changed.add(path);
                    }
                }
            }
        } catch (Exception e) {
            log.warn("Failed to get changed files via compare API: {}", e.getMessage());
        }
        return changed;
    }

    /** Returns all text file paths in the repo tree (full sync). */
    private List<String> getAllTextFiles(String owner, String name, String ref, HttpHeaders headers) {
        List<String> files = new ArrayList<>();
        try {
            String treeUrl = String.format("https://api.github.com/repos/%s/%s/git/trees/%s?recursive=1",
                    owner, name, ref);
            HttpEntity<String> entity = new HttpEntity<>("parameters", headers);
            ResponseEntity<String> response = restTemplate.exchange(treeUrl, HttpMethod.GET, entity, String.class);
            JsonNode root = objectMapper.readTree(response.getBody());
            JsonNode tree = root.get("tree");
            if (tree != null) {
                for (JsonNode node : tree) {
                    if ("blob".equals(node.path("type").asText())) {
                        String path = node.path("path").asText();
                        int size = node.path("size").asInt(0);
                        if (isTextFile(path) && size <= MAX_FILE_SIZE_BYTES) {
                            files.add(path);
                        }
                    }
                }
            }
        } catch (Exception e) {
            log.error("Failed to fetch file tree: {}", e.getMessage());
        }
        return files;
    }

    private String getDefaultBranch(String owner, String name, HttpHeaders headers) throws Exception {
        String url = String.format("https://api.github.com/repos/%s/%s", owner, name);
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

    // -------------------------------------------------------------------------
    // File processing
    // -------------------------------------------------------------------------

    private void processFile(String owner, String repoName, String ref, String path, String pat, String repoUrl) {
        try {
            String rawUrl = String.format("https://raw.githubusercontent.com/%s/%s/%s/%s",
                    owner, repoName, ref, path);
            HttpHeaders headers = createHeaders(pat);
            HttpEntity<String> entity = new HttpEntity<>("parameters", headers);

            ResponseEntity<String> response = restTemplate.exchange(rawUrl, HttpMethod.GET, entity, String.class);
            String content = response.getBody();

            if (content != null && !content.trim().isEmpty()) {
                List<String> chunks = chunkCode(content);
                for (int i = 0; i < chunks.size(); i++) {
                    String chunk = chunks.get(i);
                    List<Float> floatEmbedding = embeddingService.generateEmbedding(chunk);
                    List<Double> doubleEmbedding = new ArrayList<>();
                    for (Float f : floatEmbedding) {
                        doubleEmbedding.add(f.doubleValue());
                    }
                    qdrantService.saveCodeContext(repoUrl, path, chunk, doubleEmbedding, i);
                }
            }
        } catch (Exception e) {
            log.warn("Failed to process file: {}", path);
        }
    }

    private List<String> chunkCode(String content) {
        List<String> chunks = new ArrayList<>();
        String[] lines = content.split("\n");
        StringBuilder currentChunk = new StringBuilder();
        int lineCount = 0;

        for (String line : lines) {
            currentChunk.append(line).append("\n");
            lineCount++;
            if (lineCount >= 100) {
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

    // -------------------------------------------------------------------------
    // Path filtering
    // -------------------------------------------------------------------------

    private boolean isTextFile(String path) {
        String p = path.toLowerCase();

        // Skip vendor / generated directories
        if (p.startsWith("node_modules/") || p.contains("/node_modules/") ||
            p.startsWith("vendor/")       || p.contains("/vendor/") ||
            p.startsWith("dist/")         || p.contains("/dist/") ||
            p.startsWith("build/")        || p.contains("/build/") ||
            p.startsWith("target/")       || p.contains("/target/") ||
            p.startsWith(".git/")         || p.contains("/__pycache__/") ||
            p.startsWith("coverage/")     || p.contains("/coverage/")) {
            return false;
        }

        // Only embed known code/text extensions
        return p.endsWith(".java")  || p.endsWith(".js")   || p.endsWith(".ts")   ||
               p.endsWith(".tsx")   || p.endsWith(".jsx")  || p.endsWith(".py")   ||
               p.endsWith(".md")    || p.endsWith(".html") || p.endsWith(".css")  ||
               p.endsWith(".xml")   || p.endsWith(".yml")  || p.endsWith(".yaml") ||
               p.endsWith(".go")    || p.endsWith(".rb")   || p.endsWith(".rs")   ||
               p.endsWith(".kt")    || p.endsWith(".scala")|| p.endsWith(".sql")  ||
               p.endsWith(".sh")    || p.endsWith(".tf");
    }

    private String extractOwner(String url) {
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
}
