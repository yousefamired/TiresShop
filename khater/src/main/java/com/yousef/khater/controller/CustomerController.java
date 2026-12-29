package com.yousef.khater.controller;

import com.yousef.khater.model.dto.CustomerDTO;
import com.yousef.khater.model.entity.Customer;
import com.yousef.khater.model.request.CustomerPatchRequest;
import com.yousef.khater.service.CustomerService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/customers")
@RequiredArgsConstructor
public class CustomerController {
	private final CustomerService customerService;

	@GetMapping("/phone")
	public ResponseEntity<Customer> findByPhone(@RequestParam String phone) {
		return ResponseEntity.ok(customerService.findByPhone(phone));
	}

	@GetMapping("/name")
	public ResponseEntity<Page<CustomerDTO>> findByName(@RequestParam String name, @RequestParam int page, @RequestParam int size) {
		return ResponseEntity.ok(customerService.findByName(name.toLowerCase(), page, size));
	}

	@GetMapping()
	public ResponseEntity<Page<CustomerDTO>> findAll(@RequestParam int page, @RequestParam int size) {
		return ResponseEntity.ok(customerService.findAll(page, size));
	}

	@PostMapping("/customer")
	public ResponseEntity<Customer> save(@RequestBody CustomerDTO customer) {
		return ResponseEntity.status(HttpStatus.CREATED).body(customerService.save(customer));
	}

	@PatchMapping("/{id}")
	public ResponseEntity<Customer> updateCustomer(@PathVariable Long id, @RequestBody CustomerPatchRequest request) {
		return ResponseEntity.ok(customerService.updateCustomerById(id, request));
	}

}
