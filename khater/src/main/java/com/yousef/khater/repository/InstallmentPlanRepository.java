package com.yousef.khater.repository;

import com.yousef.khater.enums.InstallmentStatus;
import com.yousef.khater.model.entity.InstallmentPlan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface InstallmentPlanRepository extends JpaRepository<InstallmentPlan, Long> {

    List<InstallmentPlan> findByOrderCustomerIdOrderByCreatedAtDesc(Long customerId);

    List<InstallmentPlan> findByOrderCustomerIdAndStatusOrderByCreatedAtAsc(Long customerId, InstallmentStatus status);

    Optional<InstallmentPlan> findByOrderId(Long orderId);

    List<InstallmentPlan> findByStatusOrderByCreatedAtDesc(InstallmentStatus status);

    List<InstallmentPlan> findAllByOrderByCreatedAtDesc();

    @Query("SELECT SUM(p.totalAmount - p.paidAmount) FROM InstallmentPlan p WHERE p.status = 'ONGOING'")
    BigDecimal totalOutstanding();

    @Query("SELECT COUNT(p) FROM InstallmentPlan p WHERE p.status = 'ONGOING'")
    Long countOngoing();
}
