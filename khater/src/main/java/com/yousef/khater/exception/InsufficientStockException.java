package com.yousef.khater.exception;

public class InsufficientStockException extends CustomException {
	public InsufficientStockException(Long productId, int available, int requested) {
		super("Insufficient stock for product %d. Available: %d, Requested: %d".formatted(productId,
		                                                                                  available,
		                                                                                  requested));
	}
}