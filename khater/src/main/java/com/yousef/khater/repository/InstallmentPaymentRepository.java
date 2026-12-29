package com.yousef.khater.repository;

import com.yousef.khater.model.entity.InstallmentPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InstallmentPaymentRepository extends JpaRepository<InstallmentPayment, Long> {
    List<InstallmentPayment> findByPlanIdOrderByPaidAtDesc(Long planId);
}
