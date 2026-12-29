package com.yousef.khater.model.response;

import java.time.Instant;
import java.util.Map;

/**
 * Standard error body returned by the API.
 *
 * @param traceId short id also written to the log for this exact error, so a problem
 *                the user reports can be found instantly in khater-errors.log.
 */
public record ApiError(String code,
                       String message,
                       Instant timestamp,
                       String traceId,
                       Map<String, String> fieldErrors) {
}
