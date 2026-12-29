package com.yousef.khater.exception;

public class TireAlreadyExistsException extends CustomException {
	public TireAlreadyExistsException(String model, String size) {
		super("tire model : %s. with size : %s  Already exists".formatted(model,
																		  size));
	}
}
