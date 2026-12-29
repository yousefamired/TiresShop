package com.yousef.khater.controller;

import com.yousef.khater.model.dto.*;
import com.yousef.khater.exception.CustomException;
import com.yousef.khater.model.entity.Order;
import com.yousef.khater.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.slf4j.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController
{
	private final OrderService orderService;

	private static final Logger logger =  LoggerFactory.getLogger(OrderController.class);


	@PostMapping("/place-order")
	public ResponseEntity<Order> placeOrder(@Valid @RequestBody OrderRequestDTO orderRequestDTO) {
		return ResponseEntity.ok(orderService.placeOrder(orderRequestDTO));
	}

	@GetMapping("/orders")
	public ResponseEntity<List<OrderDTO>> getAllOrders(){
		return ResponseEntity.ok(orderService.getAllOrders());
	}
}
