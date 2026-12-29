package com.yousef.khater.service;

import com.yousef.khater.model.dto.BatteryDTO;
import com.yousef.khater.model.entity.Battery;
import com.yousef.khater.model.entity.Brand;
import com.yousef.khater.repository.BatteryRepository;
import com.yousef.khater.repository.BrandRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BatteryService {
    private final BatteryRepository batteryRepository;
    private final BrandRepository brandRepository;

    public List<BatteryDTO> getAllBatteries() {
        return batteryRepository.findAll().stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public BatteryDTO getBatteryById(Long id) {
        Battery battery = batteryRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Battery not found"));
        return mapToDTO(battery);
    }

    public BatteryDTO createBattery(BatteryDTO batteryDTO) {
        Brand brand = brandRepository.findById(batteryDTO.brandId())
                .orElseThrow(() -> new EntityNotFoundException("Brand not found"));

        Battery battery = new Battery();
        battery.setBrand(brand);
        battery.setModelName(batteryDTO.modelName());
        battery.setVoltage(batteryDTO.voltage());
        battery.setCapacityAh(batteryDTO.capacityAh());
        battery.setColdCrankingAmps(batteryDTO.coldCrankingAmps());
        battery.setTerminalType(batteryDTO.terminalType());

        Battery savedBattery = batteryRepository.save(battery);
        return mapToDTO(savedBattery);
    }

    public BatteryDTO updateBattery(Long id, BatteryDTO batteryDTO) {
        Battery battery = batteryRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Battery not found"));
        
        Brand brand = brandRepository.findById(batteryDTO.brandId())
                .orElseThrow(() -> new EntityNotFoundException("Brand not found"));

        battery.setBrand(brand);
        battery.setModelName(batteryDTO.modelName());
        battery.setVoltage(batteryDTO.voltage());
        battery.setCapacityAh(batteryDTO.capacityAh());
        battery.setColdCrankingAmps(batteryDTO.coldCrankingAmps());
        battery.setTerminalType(batteryDTO.terminalType());

        Battery updatedBattery = batteryRepository.save(battery);
        return mapToDTO(updatedBattery);
    }

    public void deleteBattery(Long id) {
        if (!batteryRepository.existsById(id)) {
            throw new EntityNotFoundException("Battery not found");
        }
        batteryRepository.deleteById(id);
    }

    private BatteryDTO mapToDTO(Battery battery) {
        return new BatteryDTO(
                battery.getId(),
                battery.getBrand().getId(),
                battery.getBrand().getName(),
                battery.getModelName(),
                battery.getVoltage(),
                battery.getCapacityAh(),
                battery.getColdCrankingAmps(),
                battery.getTerminalType()
        );
    }
}
