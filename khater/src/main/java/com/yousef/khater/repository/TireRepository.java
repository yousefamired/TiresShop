package com.yousef.khater.repository;

import com.yousef.khater.model.entity.Tire;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.*;

@Repository
public interface TireRepository extends JpaRepository<Tire, Long>
{
	// Find all tires for a specific model (e.g., All sizes of Pilot Sport 5)
	List<Tire> findByTireModelId(Long modelId);


	// Custom Query to check if this exact tire spec exists
	@Query("SELECT CASE WHEN COUNT(t) > 0 THEN true ELSE false END FROM Tire t " +
			"WHERE t.tireModel.id = :modelId " +
			"AND t.width = :width " +
			"AND t.aspectRatio = :ratio " +
			"AND t.diameter = :diameter " +
			"AND t.loadIndex = :load " +
			"AND t.speedRating = :speed")
	boolean existsBySpecs(
			@Param("modelId") Long modelId,
			@Param("width") int width,
			@Param("ratio") int ratio,
			@Param("diameter") int diameter,
			@Param("load") int load,
			@Param("speed") String speed
	);

	@Query("SELECT t  FROM Tire t " +
			"WHERE t.tireModel.id = :modelId " +
			"AND t.width = :width " +
			"AND t.aspectRatio = :ratio " +
			"AND t.diameter = :diameter " +
			"AND t.loadIndex = :load " +
			"AND t.speedRating = :speed")
	Optional<Tire> findBySpecs(
			@Param("modelId") Long modelId,
			@Param("width") int width,
			@Param("ratio") int ratio,
			@Param("diameter") int diameter,
			@Param("load") int load,
			@Param("speed") String speed
	);

	@Query("SELECT t FROM Tire t " +
			"WHERE (:width IS NULL OR t.width = :width) " +
			"AND (:ratio IS NULL OR t.aspectRatio = :ratio) " +
			"AND (:diameter IS NULL OR t.diameter = :diameter)")
	Page<Tire> findByWidthAndRatioAndDiameter(
			@Param("width") Integer width,
			@Param("ratio") Integer ratio,
			@Param("diameter") Integer diameter
			, Pageable pageable
	);

}




