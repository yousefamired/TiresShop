package com.yousef.khater.model.request;

import java.math.BigDecimal;

public record WorkerPatchRequest(String name,
                                 String phone,
                                 BigDecimal dailyRate,
                                 BigDecimal monthlySalary,
                                 String status,
                                 String jobTitle) {
}
