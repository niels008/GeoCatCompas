package com.geocat.compass.repository;

import com.geocat.compass.model.GithubRepository;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface GithubRepositoryRepository extends JpaRepository<GithubRepository, Long> {
    Optional<GithubRepository> findByUrl(String url);
}
