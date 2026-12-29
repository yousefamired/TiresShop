package com.yousef.khater.service;

import com.yousef.khater.model.dto.*;
import com.yousef.khater.model.entity.Brand;
import com.yousef.khater.repository.BrandRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class BrandService
{
	private final BrandRepository brandRepository;

	public List<BrandDto> findAllBrands(){
		return brandRepository.findAll().
				stream().
				map(brand -> new BrandDto(
						brand.getId(),
						brand.getName(),
						brand.getCountry(),
						brand.getLogoUrl()
				)).toList();
	}
	public BrandDto createBrand(BrandDto brandDto){
		if(brandRepository.existsByName(brandDto.name())){
			throw new IllegalArgumentException("Brand with name " + brandDto.name() + " already exists.");
		}
		Brand brand = new Brand();
		brand.setName(brandDto.name());
		brand.setCountry(brandDto.country());
		brand.setLogoUrl(brandDto.logoUrl());

		Brand saved = brandRepository.save(brand);

		return new BrandDto(saved.getId(),saved.getName(),saved.getCountry(),saved.getLogoUrl());
	}
	public BrandDto findById(Long id){
		Brand brand = brandRepository.findById(id).
				orElseThrow(() -> new IllegalArgumentException("Brand with id " + id + " not found."));
		return new BrandDto(brand.getId(),brand.getName(),brand.getCountry(),brand.getLogoUrl());
	}

	public Page<BrandDto> findByCountry(String country,int page, int size){
		Pageable pageable = PageRequest.of(page, size);
		return  brandRepository.findByCountry(country,pageable);
	}

	public BrandDto updateBrand(Long id, BrandDto brandDto) {
		Brand brand = brandRepository.findById(id)
				.orElseThrow(() -> new IllegalArgumentException("Brand with id " + id + " not found."));
		if (brandDto.name() != null) {
			if (!brand.getName().equals(brandDto.name()) && brandRepository.existsByName(brandDto.name())) {
				throw new IllegalArgumentException("Brand with name " + brandDto.name() + " already exists.");
			}
			brand.setName(brandDto.name());
		}
		if (brandDto.country() != null) {
			brand.setCountry(brandDto.country());
		}
		if (brandDto.logoUrl() != null) {
			brand.setLogoUrl(brandDto.logoUrl());
		}
		Brand saved = brandRepository.save(brand);
		return new BrandDto(saved.getId(), saved.getName(), saved.getCountry(), saved.getLogoUrl());
	}
}
