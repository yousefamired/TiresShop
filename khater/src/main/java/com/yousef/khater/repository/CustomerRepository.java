package com.yousef.khater.repository;

import com.yousef.khater.model.dto.CustomerDTO;
import com.yousef.khater.model.entity.Customer;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CustomerRepository extends JpaRepository<Customer, Long> {
	Optional<Customer> findByPhone(String phone);

	@Query("select c from Customer c where c.name like %:name% ")
	Page<Customer> findByName(@Param("name") String name, Pageable pageable);

	@Query("select c.id, c.name,c.phone,c.carModel from Customer c ")
	Page<CustomerDTO> findAllCustomerDTO(Pageable pageable);

	@Query("""
			SELECT new com.yousef.khater.model.dto.CustomerDTO(
			    c.id, c.name, c.phone, c.carModel, c.carPlateNumber, COUNT(o.id))
			FROM Customer c 
			LEFT JOIN c.orders o
			WHERE LOWER(c.name) LIKE LOWER(CONCAT('%', :name, '%'))
			GROUP BY c.id, c.name, c.phone, c.carModel, c.carPlateNumber
			""")
	Page<CustomerDTO> findByNameWithOrderCount(@Param("name") String name, Pageable pageable);

	@Query("""
			SELECT new com.yousef.khater.model.dto.CustomerDTO(
			    c.id, c.name, c.phone, c.carModel, c.carPlateNumber, COUNT(o.id))
			FROM Customer c 
			LEFT JOIN c.orders o
			 GROUP BY c.id, c.name, c.phone, c.carModel, c.carPlateNumber
			""")
	Page<CustomerDTO> findAllWithOrderCount(Pageable pageable);

}
