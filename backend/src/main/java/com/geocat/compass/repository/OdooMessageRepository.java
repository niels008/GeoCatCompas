package com.geocat.compass.repository;

import com.geocat.compass.model.OdooMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OdooMessageRepository extends JpaRepository<OdooMessage, String> {
    List<OdooMessage> findByOdooConfigId(String odooConfigId);

    List<OdooMessage> findByExternalIdAndModel(Integer externalId, String model);
}
