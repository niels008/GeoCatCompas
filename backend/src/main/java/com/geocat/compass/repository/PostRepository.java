package com.geocat.compass.repository;

import com.geocat.compass.model.Post;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PostRepository extends JpaRepository<Post, String> {
    List<Post> findByPublished(Boolean published);

    List<Post> findByAuthorId(String authorId);
}
