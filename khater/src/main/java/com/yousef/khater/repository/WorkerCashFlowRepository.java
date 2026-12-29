package com.yousef.khater.repository;

import com.yousef.khater.model.entity.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WorkerCashFlowRepository extends JpaRepository<WorkerCashFlow, Long>
{
	List<WorkerCashFlow> findByWorkerIdAndShiftId(Long workerId, Long shiftId);
}
