package com.yousef.khater.service;

import com.yousef.khater.enums.InstallmentStatus;
import com.yousef.khater.model.dto.*;
import com.yousef.khater.model.entity.*;
import com.yousef.khater.model.request.CreateInstallmentPlanRequest;
import com.yousef.khater.model.request.RecordPaymentRequest;
import com.yousef.khater.repository.*;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class InstallmentService {

    private final InstallmentPlanRepository planRepository;
    private final InstallmentPaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final CustomerRepository customerRepository;

    // ─── Create Plan ─────────────────────────────────────────────────────────

    @Transactional
    public InstallmentPlanDTO createPlan(CreateInstallmentPlanRequest request) {
        Order order = orderRepository.findById(request.orderId())
                .orElseThrow(() -> new EntityNotFoundException("Order not found: " + request.orderId()));

        if (planRepository.findByOrderId(order.getId()).isPresent()) {
            throw new IllegalStateException("An installment plan already exists for order #" + order.getId());
        }

        InstallmentPlan plan = new InstallmentPlan();
        plan.setOrder(order);
        plan.setTotalAmount(order.getTotalAmount());
        plan.setPaidAmount(BigDecimal.ZERO);
        plan.setStatus(InstallmentStatus.ONGOING);
        plan.setNotes(request.notes());

        BigDecimal down = request.downPayment() != null && request.downPayment().compareTo(BigDecimal.ZERO) > 0
                ? request.downPayment()
                : BigDecimal.ZERO;
        plan.setDownPayment(down);

        plan = planRepository.save(plan);

        // Record down payment as first payment if provided
        if (down.compareTo(BigDecimal.ZERO) > 0) {
            InstallmentPayment payment = new InstallmentPayment();
            payment.setPlan(plan);
            payment.setAmount(down);
            payment.setNote("Down payment");
            paymentRepository.save(payment);
            plan.setPaidAmount(down);
            // Check if fully paid already
            if (plan.getPaidAmount().compareTo(plan.getTotalAmount()) >= 0) {
                plan.setStatus(InstallmentStatus.PAID);
            }
            plan = planRepository.save(plan);
        }

        return toDTO(plan);
    }

    // ─── Record Payment ───────────────────────────────────────────────────────

    @Transactional
    public InstallmentPlanDTO recordPayment(Long planId, RecordPaymentRequest request) {
        InstallmentPlan plan = planRepository.findById(planId)
                .orElseThrow(() -> new EntityNotFoundException("Installment plan not found: " + planId));

        if (plan.getStatus() == InstallmentStatus.PAID) {
            throw new IllegalStateException("This installment plan is already fully paid.");
        }

        if (request.amount() == null || request.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Payment amount must be greater than zero.");
        }

        InstallmentPayment payment = new InstallmentPayment();
        payment.setPlan(plan);
        payment.setAmount(request.amount());
        payment.setNote(request.note());
        paymentRepository.save(payment);

        plan.setPaidAmount(plan.getPaidAmount().add(request.amount()));

        // Auto-mark as paid if fully settled
        if (plan.getPaidAmount().compareTo(plan.getTotalAmount()) >= 0) {
            plan.setStatus(InstallmentStatus.PAID);
        }

        plan = planRepository.save(plan);
        return toDTO(plan);
    }

    // ─── Queries ──────────────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<InstallmentPlanDTO> getAllPlans() {
        return planRepository.findAllByOrderByCreatedAtDesc()
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<InstallmentPlanDTO> getPlansByCustomer(Long customerId) {
        return planRepository.findByOrderCustomerIdOrderByCreatedAtDesc(customerId)
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public InstallmentPlanDTO getPlanByOrder(Long orderId) {
        return planRepository.findByOrderId(orderId)
                .map(this::toDTO)
                .orElseThrow(() -> new EntityNotFoundException("No installment plan for order: " + orderId));
    }

    @Transactional(readOnly = true)
    public BigDecimal getTotalOutstanding() {
        BigDecimal val = planRepository.totalOutstanding();
        return val != null ? val : BigDecimal.ZERO;
    }

    @Transactional(readOnly = true)
    public Long countOngoing() {
        return planRepository.countOngoing();
    }

    // ─── Customer-level aggregation ─────────────────────────────────────────────

    /** One roll-up row per customer that has at least one ongoing plan. */
    @Transactional(readOnly = true)
    public List<CustomerInstallmentSummaryDTO> getCustomersWithInstallments() {
        List<InstallmentPlan> ongoing = planRepository.findByStatusOrderByCreatedAtDesc(InstallmentStatus.ONGOING);
        Map<Long, List<InstallmentPlan>> byCustomer = new LinkedHashMap<>();
        Map<Long, Customer> customers = new HashMap<>();
        for (InstallmentPlan plan : ongoing) {
            Customer c = plan.getOrder().getCustomer();
            if (c == null) {
                continue; // walk-in order with no customer on file
            }
            byCustomer.computeIfAbsent(c.getId(), k -> new ArrayList<>()).add(plan);
            customers.putIfAbsent(c.getId(), c);
        }
        List<CustomerInstallmentSummaryDTO> result = new ArrayList<>();
        for (Map.Entry<Long, List<InstallmentPlan>> entry : byCustomer.entrySet()) {
            result.add(buildCustomerSummary(customers.get(entry.getKey()), entry.getValue()));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public CustomerInstallmentSummaryDTO getCustomerSummary(Long customerId) {
        List<InstallmentPlan> plans =
                planRepository.findByOrderCustomerIdAndStatusOrderByCreatedAtAsc(customerId, InstallmentStatus.ONGOING);
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new EntityNotFoundException("Customer not found: " + customerId));
        return buildCustomerSummary(customer, plans);
    }

    /**
     * Apply a single payment against a customer's whole outstanding balance,
     * spreading it across their ongoing plans oldest-first.
     */
    @Transactional
    public CustomerInstallmentSummaryDTO recordCustomerPayment(Long customerId, RecordPaymentRequest request) {
        if (request.amount() == null || request.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Payment amount must be greater than zero.");
        }
        List<InstallmentPlan> plans =
                planRepository.findByOrderCustomerIdAndStatusOrderByCreatedAtAsc(customerId, InstallmentStatus.ONGOING);
        if (plans.isEmpty()) {
            throw new IllegalStateException("This customer has no outstanding installments.");
        }

        BigDecimal totalRemaining = BigDecimal.ZERO;
        for (InstallmentPlan plan : plans) {
            totalRemaining = totalRemaining.add(plan.getTotalAmount().subtract(plan.getPaidAmount()));
        }
        if (request.amount().compareTo(totalRemaining) > 0) {
            throw new IllegalArgumentException(
                    "Payment of " + request.amount() + " exceeds the customer's outstanding balance of " + totalRemaining + ".");
        }

        BigDecimal left = request.amount();
        for (InstallmentPlan plan : plans) {
            if (left.compareTo(BigDecimal.ZERO) <= 0) {
                break;
            }
            BigDecimal planRemaining = plan.getTotalAmount().subtract(plan.getPaidAmount());
            if (planRemaining.compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }
            BigDecimal pay = planRemaining.min(left);

            InstallmentPayment payment = new InstallmentPayment();
            payment.setPlan(plan);
            payment.setAmount(pay);
            payment.setNote(request.note());
            paymentRepository.save(payment);

            plan.setPaidAmount(plan.getPaidAmount().add(pay));
            if (plan.getPaidAmount().compareTo(plan.getTotalAmount()) >= 0) {
                plan.setStatus(InstallmentStatus.PAID);
            }
            planRepository.save(plan);

            left = left.subtract(pay);
        }
        return getCustomerSummary(customerId);
    }

    private CustomerInstallmentSummaryDTO buildCustomerSummary(Customer customer, List<InstallmentPlan> plans) {
        BigDecimal total = BigDecimal.ZERO;
        BigDecimal paid = BigDecimal.ZERO;
        List<OrderItemsDTO> items = new ArrayList<>();
        List<OrderServicesDTO> services = new ArrayList<>();
        List<InstallmentPaymentDTO> payments = new ArrayList<>();

        for (InstallmentPlan plan : plans) {
            total = total.add(plan.getTotalAmount());
            paid = paid.add(plan.getPaidAmount());
            collectOrderContents(plan.getOrder(), items, services);
            if (plan.getPayments() != null) {
                for (InstallmentPayment p : plan.getPayments()) {
                    payments.add(new InstallmentPaymentDTO(p.getId(), p.getAmount(), p.getPaidAt(), p.getNote()));
                }
            }
        }

        BigDecimal remaining = total.subtract(paid);
        if (remaining.compareTo(BigDecimal.ZERO) < 0) {
            remaining = BigDecimal.ZERO;
        }

        return new CustomerInstallmentSummaryDTO(
                customer.getId(),
                customer.getName(),
                customer.getPhone(),
                total,
                paid,
                remaining,
                plans.size(),
                items,
                services,
                payments);
    }

    /** Flatten one order's line items into product + service DTO lists (mirrors OrderService). */
    private void collectOrderContents(Order order, List<OrderItemsDTO> items, List<OrderServicesDTO> services) {
        if (order == null || order.getItems() == null) {
            return;
        }
        for (OrderItem item : order.getItems()) {
            if (item.getProduct() != null) {
                Product product = item.getProduct();
                items.add(new OrderItemsDTO(item.getQuantity(), product.getId(), product.generateFullName(), item.getUnitPrice()));
            } else if (item.getServiceCatalog() != null) {
                ServiceCatalog service = item.getServiceCatalog();
                services.add(new OrderServicesDTO(item.getQuantity(), service.getId(), service.getName(), item.getUnitPrice()));
            } else if (item.getCustomServiceName() != null) {
                services.add(new OrderServicesDTO(item.getQuantity(), null, item.getCustomServiceName(), item.getUnitPrice()));
            }
        }
    }

    // ─── Mapper ───────────────────────────────────────────────────────────────

    private InstallmentPlanDTO toDTO(InstallmentPlan plan) {
        List<InstallmentPaymentDTO> paymentDTOs = plan.getPayments() == null
                ? List.of()
                : plan.getPayments().stream()
                        .map(p -> new InstallmentPaymentDTO(p.getId(), p.getAmount(), p.getPaidAt(), p.getNote()))
                        .collect(Collectors.toList());

        BigDecimal remaining = plan.getTotalAmount().subtract(plan.getPaidAmount());

        return new InstallmentPlanDTO(
                plan.getId(),
                plan.getOrder().getId(),
                plan.getOrder().getInvoiceNumber(),
                plan.getOrder().getCustomer() != null ? plan.getOrder().getCustomer().getName() : "",
                plan.getOrder().getCustomer() != null ? plan.getOrder().getCustomer().getPhone() : "",
                plan.getOrder().getCustomer() != null ? plan.getOrder().getCustomer().getId() : null,
                plan.getTotalAmount(),
                plan.getPaidAmount(),
                remaining.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : remaining,
                plan.getDownPayment(),
                plan.getStatus().name(),
                plan.getCreatedAt(),
                plan.getNotes(),
                paymentDTOs
        );
    }
}
