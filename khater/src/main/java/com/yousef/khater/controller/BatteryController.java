package com.yousef.khater.controller;

import com.yousef.khater.model.dto.BatteryDTO;
import com.yousef.khater.service.BatteryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/batteries")
@RequiredArgsConstructor
public class BatteryController {
    private final BatteryService batteryService;

    @GetMapping
    public ResponseEntity<List<BatteryDTO>> getAllBatteries() {
        return ResponseEntity.ok(batteryService.getAllBatteries());
    }

    @GetMapping("/{id}")
    public ResponseEntity<BatteryDTO> getBatteryById(@PathVariable Long id) {
        return ResponseEntity.ok(batteryService.getBatteryById(id));
    }

    @PostMapping
    public ResponseEntity<BatteryDTO> createBattery(@Valid @RequestBody BatteryDTO batteryDTO) {
        BatteryDTO createdBattery = batteryService.createBattery(batteryDTO);
        return new ResponseEntity<>(createdBattery, HttpStatus.CREATED);
    }

    @PatchMapping("/{id}")
    public ResponseEntity<BatteryDTO> updateBattery(@PathVariable Long id, @Valid @RequestBody BatteryDTO batteryDTO) {
        return ResponseEntity.ok(batteryService.updateBattery(id, batteryDTO));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBattery(@PathVariable Long id) {
        batteryService.deleteBattery(id);
        return ResponseEntity.noContent().build();
    }
}
