package com.yousef.khater.mapper;

import com.yousef.khater.model.dto.CustomerDTO;
import com.yousef.khater.model.entity.Customer;
import com.yousef.khater.model.request.CustomerPatchRequest;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.NullValuePropertyMappingStrategy;

@Mapper(componentModel = "spring", // Tells MapStruct to make this a Spring @Bean
        nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE // Crucial for PATCH
        )
public interface CustomerMapper {

	/**
	 * Updates an existing Customer entity with non-null values from the request record.
	 *
	 * @MappingTarget tells MapStruct to update the existing object instead of creating a new one.
	 */
	void updateCustomerFromRequest(CustomerPatchRequest request, @MappingTarget Customer customer);
	Customer toEntity(CustomerDTO dto);
}

