package com.yousef.khater.service;

import com.yousef.khater.exception.*;
import com.yousef.khater.mapper.TireMapper;
import com.yousef.khater.model.dto.TireDTO;
import com.yousef.khater.model.entity.*;
import com.yousef.khater.model.request.TirePatchRequest;
import com.yousef.khater.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class TireService {

	private final TireRepository tireRepository;
	private final TireModelRepository tireModelRepository;
	private final TireMapper tirerMapper;

	public Page<TireDTO> getAllTires(int page, int size) {
		try {
			Pageable pageable = PageRequest.of(page, size);
			Page<Tire> modelPage = tireRepository.findAll(pageable);
			return modelPage.map(this::toDTO);
		}
		catch (Exception e) {
			throw new RuntimeException("Error retrieving tires: " + e.getMessage());
		}
	}

	public TireDTO createTire(TireDTO dto) {
		TireModel model = tireModelRepository.findById(dto.modelId())
		                                     .orElseThrow(() -> new CustomException("Model not found"));

		boolean exists = tireRepository.existsBySpecs(dto.modelId(),
		                                              dto.width(),
		                                              dto.aspectRatio(),
		                                              dto.diameter(),
		                                              dto.loadIndex(),
		                                              dto.speedRating());

		if (exists) {
			throw new TireAlreadyExistsException(model.getName(), dto.width()+"/"+dto.aspectRatio()+"/" +dto.diameter());
		}

		// 3. Create Entity
		Tire tire = new Tire();
		tire.setWidth(dto.width());
		tire.setAspectRatio(dto.aspectRatio());
		tire.setDiameter(dto.diameter());
		tire.setConstruction(dto.construction());
		tire.setLoadIndex(dto.loadIndex());
		tire.setSpeedRating(dto.speedRating());
		tire.setProductionWeek(dto.productionWeek());
		tire.setProductionYear(dto.productionYear());
		tire.setTireModel(model);

		// 4. Save
		Tire savedTire = tireRepository.save(tire);
		return toDTO(savedTire);
	}

	public Page<TireDTO> findBySpecs(Integer width, Integer aspectRatio, Integer diameter, int page, int size) {
		try {
			Pageable pageable = PageRequest.of(page, size);
			Page<Tire> modelPage = tireRepository.findByWidthAndRatioAndDiameter(width,
			                                                                     aspectRatio,
			                                                                     diameter,
			                                                                     pageable);
			return modelPage.map(this::toDTO);
		}
		catch (Exception e) {
			throw new RuntimeException(e.getMessage());
		}
	}

	public TireDTO updateTireById(Long id, TirePatchRequest request) {
		try {
			Tire tire = tireRepository.findById(id)
			                          .orElseThrow(() -> new CustomException("Tire not found"));
			tirerMapper.updateCustomerFromRequest(request, tire);
			// MapStruct cannot bridge Long modelId -> TireModel, so resolve the
			// relationship explicitly when the caller wants to change the model.
			if (request.modelId() != null) {
				TireModel model = tireModelRepository.findById(request.modelId())
				                                     .orElseThrow(() -> new CustomException("Model not found"));
				tire.setTireModel(model);
			}
			Tire savedTire = tireRepository.save(tire);
			return toDTO(savedTire);
		}
		catch (CustomException e) {
			throw new CustomException("Error updating tire: " + e.getMessage());
		}
	}

	private TireDTO toDTO(Tire tire) {
		return new TireDTO(tire.getId(),
		                   tire.getWidth(),
		                   tire.getAspectRatio(),
		                   tire.getDiameter(),
		                   tire.getConstruction(),
		                   tire.getLoadIndex(),
		                   tire.getSpeedRating(),
		                   tire.getProductionWeek(),
		                   tire.getProductionYear(),
		                   tire.getTireModel().getId(),
		                   tire.getTireModel().getName(),
		                   tire.getTireModel().getBrand().getName(),
		                   tire.getTireModel().getBrand().getCountry(),
		                   tire.generateItemCode());
	}
}
