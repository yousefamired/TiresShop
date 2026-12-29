package com.yousef.khater.service;

import com.yousef.khater.model.dto.ServiceCatalogDTO;
import com.yousef.khater.model.entity.ServiceCatalog;
import com.yousef.khater.repository.ServiceCatalogRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
public class ServiceCatalogService {
    private final ServiceCatalogRepository serviceCatalogRepository;

    @Transactional(readOnly = true)
    public Page<ServiceCatalogDTO> getAllServices(Pageable pageable) {
        return serviceCatalogRepository.findAll(pageable)
                .map(this::mapToDTO);
    }

    @Transactional
    public ServiceCatalogDTO createService(ServiceCatalogDTO dto) {
        ServiceCatalog service = new ServiceCatalog();
        service.setName(dto.name());
        service.setDescription(dto.description());
        service.setPrice(dto.price() != null ? dto.price() : BigDecimal.ZERO);
        ServiceCatalog saved = serviceCatalogRepository.save(service);
        return mapToDTO(saved);
    }

    @Transactional
    public ServiceCatalogDTO updateService(Long id, ServiceCatalogDTO dto) {
        ServiceCatalog service = serviceCatalogRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Service not found: " + id));

        if (dto.name() != null) service.setName(dto.name());
        if (dto.description() != null) service.setDescription(dto.description());
        if (dto.price() != null) service.setPrice(dto.price());

        return mapToDTO(serviceCatalogRepository.save(service));
    }

    @Transactional
    public void deleteService(Long id) {
        if (!serviceCatalogRepository.existsById(id)) {
            throw new EntityNotFoundException("Service not found: " + id);
        }
        serviceCatalogRepository.deleteById(id);
    }

    private ServiceCatalogDTO mapToDTO(ServiceCatalog service) {
        return new ServiceCatalogDTO(
                service.getId(),
                service.getName(),
                service.getDescription(),
                service.getPrice()
        );
    }
}
