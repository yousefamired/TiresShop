package com.yousef.khater.controller;

import com.yousef.khater.model.dto.CustomerInstallmentSummaryDTO;
import com.yousef.khater.model.dto.InstallmentPlanDTO;
import com.yousef.khater.model.request.CreateInstallmentPlanRequest;
import com.yousef.khater.model.request.RecordPaymentRequest;
import com.yousef.khater.service.InstallmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/installments")
@RequiredArgsConstructor
public class InstallmentController {

    private final InstallmentService installmentService;

    /** Create a new installment plan for an order */
    @PostMapping
    public ResponseEntity<InstallmentPlanDTO> createPlan(@RequestBody CreateInstallmentPlanRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(installmentService.createPlan(request));
    }

    /** Record a payment against an existing plan */
    @PostMapping("/{planId}/pay")
    public ResponseEntity<InstallmentPlanDTO> recordPayment(
            @PathVariable Long planId,
            @RequestBody RecordPaymentRequest request) {
        return ResponseEntity.ok(installmentService.recordPayment(planId, request));
    }

    /** Get all installment plans (for standalone Installments page) */
    @GetMapping
    public ResponseEntity<List<InstallmentPlanDTO>> getAllPlans() {
        return ResponseEntity.ok(installmentService.getAllPlans());
    }

    /** Get all plans for a specific customer */
    @GetMapping("/customer/{customerId}")
    public ResponseEntity<List<InstallmentPlanDTO>> getPlansByCustomer(@PathVariable Long customerId) {
        return ResponseEntity.ok(installmentService.getPlansByCustomer(customerId));
    }

    /** One combined roll-up row per customer with outstanding installments */
    @GetMapping("/customers")
    public ResponseEntity<List<CustomerInstallmentSummaryDTO>> getCustomersWithInstallments() {
        return ResponseEntity.ok(installmentService.getCustomersWithInstallments());
    }

    /** Combined outstanding balance + item contents for one customer */
    @GetMapping("/customer/{customerId}/summary")
    public ResponseEntity<CustomerInstallmentSummaryDTO> getCustomerSummary(@PathVariable Long customerId) {
        return ResponseEntity.ok(installmentService.getCustomerSummary(customerId));
    }

    /** Record one payment against a customer's combined balance (auto-split oldest-first) */
    @PostMapping("/customer/{customerId}/pay")
    public ResponseEntity<CustomerInstallmentSummaryDTO> recordCustomerPayment(
            @PathVariable Long customerId,
            @RequestBody RecordPaymentRequest request) {
        return ResponseEntity.ok(installmentService.recordCustomerPayment(customerId, request));
    }

    /** Get installment plan for a specific order */
    @GetMapping("/order/{orderId}")
    public ResponseEntity<InstallmentPlanDTO> getPlanByOrder(@PathVariable Long orderId) {
        return ResponseEntity.ok(installmentService.getPlanByOrder(orderId));
    }

    /** Dashboard summary: total outstanding + ongoing count */
    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>> getSummary() {
        BigDecimal outstanding = installmentService.getTotalOutstanding();
        Long ongoing = installmentService.countOngoing();
        return ResponseEntity.ok(Map.of(
                "totalOutstanding", outstanding,
                "ongoingCount", ongoing
        ));
    }
}
