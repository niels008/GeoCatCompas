package com.geocat.compass.controller;

import com.geocat.compass.model.OdooConfig;
import com.geocat.compass.model.OdooMessage;
import com.geocat.compass.service.OdooService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/odoo")
public class OdooController {

    private final OdooService odooService;

    @Autowired
    public OdooController(OdooService odooService) {
        this.odooService = odooService;
    }

    @GetMapping("/configs")
    public List<OdooConfig> getAllConfigs() {
        return odooService.findAllConfigs();
    }

    @GetMapping("/configs/{id}")
    public ResponseEntity<OdooConfig> getConfigById(@PathVariable String id) {
        return odooService.findConfigById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/configs")
    public OdooConfig createConfig(@RequestBody OdooConfig config) {
        return odooService.saveConfig(config);
    }

    @DeleteMapping("/configs/{id}")
    public ResponseEntity<Void> deleteConfig(@PathVariable String id) {
        odooService.deleteConfigById(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/configs/{id}/messages")
    public List<OdooMessage> getMessages(@PathVariable String id) {
        return odooService.findMessagesByConfigId(id);
    }

    @PostMapping("/configs/{id}/messages")
    public ResponseEntity<OdooMessage> addMessage(@PathVariable String id, @RequestBody OdooMessage message) {
        return odooService.findConfigById(id)
                .map(config -> {
                    message.setOdooConfig(config);
                    return ResponseEntity.ok(odooService.saveMessage(message));
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
