package com.yousef.khater.repository;

import com.yousef.khater.model.dto.BrandDto;
import com.yousef.khater.model.entity.Brand;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.stereotype.Repository;

@Repository
public interface BrandRepository extends JpaRepository<Brand, Long> {
	Boolean existsByName(String name);

	@Query("select b from Brand b where b.country like %:country% ")
	Page<BrandDto> findByCountry(String country, Pageable pageable);
}
