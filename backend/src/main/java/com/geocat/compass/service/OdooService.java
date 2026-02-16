package com.geocat.compass.service;

import com.geocat.compass.model.OdooConfig;
import com.geocat.compass.model.OdooMessage;
import com.geocat.compass.repository.OdooConfigRepository;
import com.geocat.compass.repository.OdooMessageRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class OdooService {

    private final OdooConfigRepository odooConfigRepository;
    private final OdooMessageRepository odooMessageRepository;

    @Autowired
    public OdooService(OdooConfigRepository odooConfigRepository, OdooMessageRepository odooMessageRepository) {
        this.odooConfigRepository = odooConfigRepository;
        this.odooMessageRepository = odooMessageRepository;
    }

    public List<OdooConfig> findAllConfigs() {
        return odooConfigRepository.findAll();
    }

    public Optional<OdooConfig> findConfigById(String id) {
        return odooConfigRepository.findById(id);
    }

    public OdooConfig saveConfig(OdooConfig config) {
        return odooConfigRepository.save(config);
    }

    public void deleteConfigById(String id) {
        odooConfigRepository.deleteById(id);
    }

    public List<OdooMessage> findMessagesByConfigId(String configId) {
        return odooMessageRepository.findByOdooConfigId(configId);
    }

    public OdooMessage saveMessage(OdooMessage message) {
        return odooMessageRepository.save(message);
    }
}
