package com.yousef.khater.controller;

import com.yousef.khater.model.dto.BrandDto;
import com.yousef.khater.service.BrandService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class BrandController {
	private final BrandService brandService;

	@PostMapping("/brand")
	public ResponseEntity<BrandDto> save(@Valid @RequestBody BrandDto brandDto) {
		return ResponseEntity.status(HttpStatus.CREATED)
		                     .body(brandService.createBrand(brandDto));
	}

	@GetMapping("/brands")
	public ResponseEntity<List<BrandDto>> getAll() {
		return ResponseEntity.ok(brandService.findAllBrands());
	}

	@GetMapping("/brand")
	public ResponseEntity<BrandDto> getById(@RequestParam long id) {
		return ResponseEntity.ok(brandService.findById(id));
	}

	@GetMapping("/brand/country")
	public ResponseEntity<Page<BrandDto>> getByCountry(@RequestParam String country, @RequestParam int page,
	                                                   @RequestParam int size) {
		return ResponseEntity.ok(brandService.findByCountry(country, page, size));
	}

	@PatchMapping("/brand/{id}")
	public ResponseEntity<BrandDto> updateBrand(@PathVariable Long id, @Valid @RequestBody BrandDto brandDto) {
		return ResponseEntity.ok(brandService.updateBrand(id, brandDto));
	}

}
