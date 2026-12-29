package com.yousef.khater.exception;

import com.yousef.khater.model.response.ApiError;
import jakarta.persistence.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@RestControllerAdvice
public class GlobalExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

	// 1. Missing resources (e.g., Customer not found)
	@ExceptionHandler(EntityNotFoundException.class)
	public ResponseEntity<ApiError> handleNotFound(EntityNotFoundException ex) {
		return build(HttpStatus.NOT_FOUND, "NOT_FOUND", ex);
	}

	// 2. Business rule violations (e.g., out of stock)
	@ExceptionHandler(InsufficientStockException.class)
	public ResponseEntity<ApiError> handleStock(InsufficientStockException ex) {
		return build(HttpStatus.CONFLICT, "INSUFFICIENT_STOCK", ex);
	}

	// 3. Duplicate tire (model + size) conflicts
	@ExceptionHandler(TireAlreadyExistsException.class)
	public ResponseEntity<ApiError> handleTireExists(TireAlreadyExistsException ex) {
		return build(HttpStatus.CONFLICT, "TIRE_ALREADY_EXISTS", ex);
	}

	// 4. Catch-all for any remaining domain/business exception. Because the more
	//    specific subclass handlers above are matched first by Spring, this only
	//    catches the base CustomException and any subclass without its own handler.
	@ExceptionHandler(CustomException.class)
	public ResponseEntity<ApiError> handleCustom(CustomException ex) {
		return build(HttpStatus.BAD_REQUEST, "BUSINESS_RULE_VIOLATION", ex);
	}

	// 5. Bad arguments (e.g., duplicate brand, invalid payment amount)
	@ExceptionHandler(IllegalArgumentException.class)
	public ResponseEntity<ApiError> handleIllegalArgument(IllegalArgumentException ex) {
		return build(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", ex);
	}

	// 6. Invalid state transitions (e.g., installment plan already paid)
	@ExceptionHandler(IllegalStateException.class)
	public ResponseEntity<ApiError> handleIllegalState(IllegalStateException ex) {
		return build(HttpStatus.CONFLICT, "INVALID_STATE", ex);
	}

	// 7. Path/query param of the wrong type (e.g., "abc" for a Long id)
	@ExceptionHandler(MethodArgumentTypeMismatchException.class)
	public ResponseEntity<ApiError> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
		String required = ex.getRequiredType() != null ? ex.getRequiredType().getSimpleName() : "the expected type";
		String message = "Parameter '%s' has an invalid value '%s'. Expected %s."
				.formatted(ex.getName(), ex.getValue(), required);
		return respond(HttpStatus.BAD_REQUEST, "INVALID_PARAMETER", message, Map.of(), ex, false);
	}

	// 8. Database constraint violations (e.g., unique / foreign-key / not-null)
	@ExceptionHandler(DataIntegrityViolationException.class)
	public ResponseEntity<ApiError> handleDataIntegrity(DataIntegrityViolationException ex) {
		String raw = ex.getMostSpecificCause().getMessage();
		return respond(HttpStatus.CONFLICT, "DATA_INTEGRITY_VIOLATION", friendlyDbMessage(raw), Map.of(), ex, true);
	}

	// 9. Automatically formats @Valid / @NotBlank validation errors!
	@ExceptionHandler(MethodArgumentNotValidException.class)
	public ResponseEntity<ApiError> handleValidation(MethodArgumentNotValidException ex) {
		Map<String, String> errors = ex.getBindingResult()
		                               .getFieldErrors()
		                               .stream()
		                               .collect(Collectors.toMap(FieldError::getField,
		                                                         f -> Objects.requireNonNullElse(f.getDefaultMessage(),
		                                                                                         "Invalid value"),
		                                                         (existing, replacement) -> existing // keep the first error per field
		                                       ));
		return respond(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Request validation failed", errors, ex, false);
	}

	// 10. The catch-all for unexpected server errors. The real message is still
	//     surfaced so it is readable, while the full stack trace is logged.
	@ExceptionHandler(Exception.class)
	public ResponseEntity<ApiError> handleUnknown(Exception ex) {
		return respond(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR",
		               readable(ex.getMessage(), "An unexpected error occurred."), Map.of(), ex, true);
	}

	// ── helpers ─────────────────────────────────────────────────────────────────

	/** Builds a readable ApiError response from an exception's own message. */
	private ResponseEntity<ApiError> build(HttpStatus status, String code, Exception ex) {
		return respond(status, code, readable(ex.getMessage(), status.getReasonPhrase()),
		               Map.of(), ex, status.is5xxServerError());
	}

	/**
	 * Single choke-point for every handled error: stamps a short trace id, logs it
	 * (so it lands in khater-errors.log), and returns the ApiError carrying that id.
	 * withStackTrace=true logs the full stack (real bugs / DB failures); otherwise a
	 * one-line WARN, to keep the log readable for expected client/business errors.
	 */
	private ResponseEntity<ApiError> respond(HttpStatus status, String code, String message,
	                                         Map<String, String> fieldErrors, Exception ex, boolean withStackTrace) {
		String traceId = UUID.randomUUID().toString().substring(0, 8);
		if (withStackTrace) {
			log.error("[{}] {} ({}) - {}", traceId, code, status.value(), message, ex);
		} else {
			log.warn("[{}] {} ({}) - {}", traceId, code, status.value(), message);
		}
		return ResponseEntity.status(status)
		                     .body(new ApiError(code, message, Instant.now(), traceId, fieldErrors));
	}

	/** Turns a cryptic Postgres constraint message into something a shop user can read. */
	private String friendlyDbMessage(String raw) {
		String lower = raw == null ? "" : raw.toLowerCase();
		if (lower.contains("unique") || lower.contains("duplicate")) {
			return "This already exists — a value that must be unique is duplicated.";
		}
		if (lower.contains("foreign key")) {
			return "This item is linked to other records, so it can't be changed or removed.";
		}
		if (lower.contains("null value") || lower.contains("not-null") || lower.contains("not null")) {
			return "A required field is missing.";
		}
		return "The request conflicts with existing data.";
	}

	/**
	 * Returns a non-blank, user-facing message, falling back to a default when the
	 * exception carries no message (e.g. a bare NullPointerException).
	 */
	private String readable(String message, String fallback) {
		return (message == null || message.isBlank()) ? fallback : message;
	}
}
