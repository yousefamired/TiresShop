package com.yousef.khater.repository;

import com.yousef.khater.model.entity.Shift;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ShiftRepository extends JpaRepository<Shift, Long>
{
	Optional<Shift> findByIdAndWorkerId(Long id,  Long workerId);
	Optional<Shift> findByIdAndWorkerIdAndStatus(Long id,  Long workerId,Boolean status);
	Optional<Shift> findByWorkerIdAndStatus(Long workerId,Boolean status);
	List<Shift> findByStatus(Boolean status);
}
