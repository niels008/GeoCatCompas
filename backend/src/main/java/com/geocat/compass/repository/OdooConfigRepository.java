package com.geocat.compass.repository;

import com.geocat.compass.model.OdooConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OdooConfigRepository extends JpaRepository<OdooConfig, String> {
    List<OdooConfig> findByIsActive(Boolean isActive);
}
