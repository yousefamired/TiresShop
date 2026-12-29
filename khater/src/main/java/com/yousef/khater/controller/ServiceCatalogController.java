package com.yousef.khater.controller;

import com.yousef.khater.model.dto.ServiceCatalogDTO;
import com.yousef.khater.service.ServiceCatalogService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/services")
@RequiredArgsConstructor
public class ServiceCatalogController {
    private final ServiceCatalogService serviceCatalogService;

    @GetMapping
    public ResponseEntity<Page<ServiceCatalogDTO>> getAllServices(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "1000") int size
    ) {
        return ResponseEntity.ok(serviceCatalogService.getAllServices(PageRequest.of(page, size)));
    }

    @PostMapping
    public ResponseEntity<ServiceCatalogDTO> createService(@RequestBody ServiceCatalogDTO dto) {
        return ResponseEntity.ok(serviceCatalogService.createService(dto));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<ServiceCatalogDTO> updateService(
            @PathVariable Long id,
            @RequestBody ServiceCatalogDTO dto
    ) {
        return ResponseEntity.ok(serviceCatalogService.updateService(id, dto));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteService(@PathVariable Long id) {
        serviceCatalogService.deleteService(id);
        return ResponseEntity.noContent().build();
    }
}
