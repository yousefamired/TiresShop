package com.yousef.khater.mapper;

import com.yousef.khater.model.entity.*;
import com.yousef.khater.model.request.*;
import org.mapstruct.*;

@Mapper(componentModel = "spring", // Tells MapStruct to make this a Spring @Bean
        nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE // Crucial for PATCH
        )
public interface TireMapper {

	/**
	 *
	 * @MappingTarget
	 */
	void updateCustomerFromRequest(TirePatchRequest request, @MappingTarget Tire tire);
}

