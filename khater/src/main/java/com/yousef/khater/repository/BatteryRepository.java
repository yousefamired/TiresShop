package com.yousef.khater.repository;

import com.yousef.khater.model.entity.Battery;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BatteryRepository extends JpaRepository<Battery, Long>
{
	public List<Battery> findByBrandId(Long brandId);
}
