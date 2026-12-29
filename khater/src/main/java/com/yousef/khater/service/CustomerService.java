package com.yousef.khater.service;

import com.yousef.khater.mapper.CustomerMapper;
import com.yousef.khater.model.dto.CustomerDTO;
import com.yousef.khater.model.entity.Customer;
import com.yousef.khater.model.request.CustomerPatchRequest;
import com.yousef.khater.repository.CustomerRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CustomerService {
	private final CustomerRepository customerRepository;
	private final CustomerMapper customerMapper;

	@Transactional(readOnly = true)
	public Page<CustomerDTO> findAll(int page, int size) {
		Pageable pageable = PageRequest.of(page, size);
		return customerRepository.findAllWithOrderCount(pageable);
	}

	@Transactional(readOnly = true)
	public Customer findById(Long id) {
		return customerRepository.findById(id)
		                         .orElseThrow(() -> new EntityNotFoundException("Customer not found with ID: " + id));
	}

	@Transactional(readOnly = true)
	public Customer findByPhone(String phone) {
		return customerRepository.findByPhone(phone)
		                         .orElseThrow(() -> new EntityNotFoundException(
										 "Customer not found by phone: " + phone));
	}

	@Transactional(readOnly = true)
	public Page<CustomerDTO> findByName(String name, int page, int size) {
		Pageable pageable = PageRequest.of(page, size);
		return customerRepository.findByNameWithOrderCount(name, pageable);
	}

	@Transactional
	public Customer save(CustomerDTO customerDTO) {
		Customer customer = customerMapper.toEntity(customerDTO);
		return customerRepository.save(customer);

	}

	@Transactional
	public Customer updateCustomerById(Long id, CustomerPatchRequest request) {
		Customer customer = findById(id);
		customerMapper.updateCustomerFromRequest(request, customer);
		return customerRepository.save(customer);
	}
}