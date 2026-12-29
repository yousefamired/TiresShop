package com.yousef.khater.repository;

import com.yousef.khater.model.entity.TireModel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TireModelRepository extends JpaRepository<TireModel, Long>
{
	public TireModel findByName(String name);
	public Boolean existsByName(String name);
	List<TireModel> findByBrandId(Long brandId);
	boolean existsByNameAndBrandId(String name,Long brandId );
}
