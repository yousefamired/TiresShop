package com.yousef.khater.controller;

import com.yousef.khater.model.dto.TireModelDTO;
import com.yousef.khater.service.TireModelService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class TireModelController {
	private final TireModelService tireModelService;

	@GetMapping("/tire-models/by-brand")
	public ResponseEntity<List<TireModelDTO>> getModelsByBrandId(@RequestParam Long brandId) throws Exception {
		List<TireModelDTO> models = tireModelService.findByBrandId(brandId);
		return ResponseEntity.ok(models);
	}

	@GetMapping("/tire-models")
	public ResponseEntity<List<TireModelDTO>> getAllModels() {
		List<TireModelDTO> models = tireModelService.getAllModels();
		return ResponseEntity.ok(models);
	}

	@PostMapping("/tire-models")
	public ResponseEntity<TireModelDTO> createModel(@Valid @RequestBody TireModelDTO dto) throws Exception {
		TireModelDTO tmDTO = tireModelService.createModel(dto);
		return ResponseEntity.status(HttpStatus.CREATED)
		                     .body(tmDTO);
	}

	@PatchMapping("/tire-models/{id}")
	public ResponseEntity<TireModelDTO> updateModel(@PathVariable Long id, @Valid @RequestBody TireModelDTO dto) throws Exception {
		return ResponseEntity.ok(tireModelService.updateModel(id, dto));
	}
}
