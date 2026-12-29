package com.yousef.khater.model.dto;

import java.time.LocalDateTime;

public record ShiftDTO(
        Long id,
        Long workerId,
        String workerName,
        LocalDateTime startTime,
        LocalDateTime endTime,
        Boolean status
) {}
