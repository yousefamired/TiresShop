package com.yousef.khater.service;

import com.yousef.khater.model.dto.TireModelDTO;
import com.yousef.khater.model.entity.*;
import com.yousef.khater.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TireModelService {
	private final TireModelRepository tireModelRepository;
	private final BrandRepository brandRepository; // <--- We need this to check if Brand exists

	public List<TireModelDTO> findByBrandId(@RequestParam Long brandId) throws Exception {
		return tireModelRepository.findByBrandId(brandId)
		                          .stream()
		                          .map(this::converter)
		                          .toList();
	}

	public List<TireModelDTO> getAllModels() {
		return tireModelRepository.findAll()
		                          .stream()
		                          .map(this::converter)
		                          .collect(Collectors.toList());
	}

	public TireModelDTO createModel(TireModelDTO dto) {
		if (tireModelRepository.existsByNameAndBrandId(dto.name(), dto.brandId())) {
			throw new IllegalArgumentException(
					"Tire model with name " + dto.name() + " already exists for this brand.");
		}
		TireModel model = new TireModel();
		Brand brand = brandRepository.findById(dto.brandId())
		                             .orElseThrow(() -> new IllegalArgumentException(
				                             "Brand not found with ID: " + dto.brandId()));
		model.setName(dto.name());
		model.setDescription(dto.description());
		model.setSeason(dto.season());
		model.setBrand(brand);
		TireModel tireModel = tireModelRepository.save(model);
		return converter(tireModel);
	}

	private TireModelDTO converter(TireModel model) {

		TireModelDTO tireDTO = new TireModelDTO(model.getId(),
		                                        model.getName(),
		                                        model.getDescription(),
		                                        model.getSeason(),
		                                        model.getBrand()
		                                             .getId(),
		                                        model.getBrand()
		                                             .getName(),
												model.getBrand()
		                                             .getCountry());
		return tireDTO;
	}

	public TireModelDTO updateModel(Long id, TireModelDTO dto) throws Exception {
		TireModel model = tireModelRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Tire model with id " + id + " not found."));
		if (dto.name() != null) {
			Long bid = dto.brandId() != null ? dto.brandId() : model.getBrand().getId();
			if ((!model.getName().equals(dto.name()) || model.getBrand().getId() != bid)
					&& tireModelRepository.existsByNameAndBrandId(dto.name(), bid)) {
				throw new IllegalArgumentException(
						"Tire model with name " + dto.name() + " already exists for this brand.");
			}
			model.setName(dto.name());
		}
		if (dto.description() != null) {
			model.setDescription(dto.description());
		}
		if (dto.season() != null) {
			model.setSeason(dto.season());
		}
		if (dto.brandId() != null) {
			Brand brand = brandRepository.findById(dto.brandId())
					.orElseThrow(() -> new IllegalArgumentException("Brand not found with ID: " + dto.brandId()));
			model.setBrand(brand);
		}
		TireModel saved = tireModelRepository.save(model);
		return converter(saved);
	}
}
