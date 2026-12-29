package com.yousef.khater.controller;

import com.yousef.khater.model.dto.TireDTO;
import com.yousef.khater.model.request.TirePatchRequest;
import com.yousef.khater.service.TireService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class TireController {
	private final TireService tireService;

	@GetMapping("/tires/specs")
	public ResponseEntity<Page<TireDTO>> getTiresBySpecs(@RequestParam(required = false) Integer width,
	                                    @RequestParam(required = false) Integer aspectRatio,
	                                    @RequestParam(required = false) Integer diameter,
	                                    @RequestParam(defaultValue = "0") int page,
	                                    @RequestParam(defaultValue = "10") int size) {
		return ResponseEntity.ok(tireService.findBySpecs(width, aspectRatio, diameter, page, size));
	}

	@GetMapping("/all-tires")
	public ResponseEntity<Page<TireDTO>> getAllTires(@RequestParam(defaultValue = "0") int page,
	                                @RequestParam(defaultValue = "10") int size) {
		return ResponseEntity.ok(tireService.getAllTires(page, size));
	}

	@PostMapping("/tires")
	public ResponseEntity<TireDTO> createTire(@Valid @RequestBody TireDTO dto) {
		return ResponseEntity.status(HttpStatus.CREATED).body(tireService.createTire(dto));
	}

	@PatchMapping("/{id}")
	public ResponseEntity<TireDTO> updateTireById(@PathVariable Long id, @RequestBody TirePatchRequest request) {
		return ResponseEntity.ok(tireService.updateTireById(id, request));
	}


}
