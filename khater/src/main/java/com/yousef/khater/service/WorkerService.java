package com.yousef.khater.service;

import com.yousef.khater.model.dto.ShiftDTO;
import com.yousef.khater.model.dto.ShiftSummaryDTO;
import com.yousef.khater.model.entity.*;
import com.yousef.khater.model.request.WorkerPatchRequest;
import com.yousef.khater.repository.*;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class WorkerService
{
	/** Length of a full shift in hours; a shift's pay is pro-rated against this. */
	private static final int STANDARD_SHIFT_HOURS = 12;

	private final WorkerRepository workerRepository;
	private final ShiftRepository shiftRepository;
	private final WorkerCashFlowRepository workerCashFlowRepository;

	public Optional<Worker> findById(Long id)
	{
		return workerRepository.findById(id);
	}

	public Worker findByName(String name){
		return workerRepository.findByName(name);
	}

	public Worker save(Worker worker){
		return workerRepository.save(worker);
	}

	public Worker updateDailyRate(Worker worker){
		return workerRepository.save(worker);
	}

	public Worker updateWorkerById(Long id, WorkerPatchRequest request){
		Worker worker = workerRepository.findById(id)
		                                .orElseThrow(() -> new EntityNotFoundException("Worker not found with ID: " + id));
		if (request.name() != null) worker.setName(request.name());
		if (request.phone() != null) worker.setPhone(request.phone());
		if (request.dailyRate() != null) worker.setDailyRate(request.dailyRate());
		if (request.monthlySalary() != null) worker.setMonthlySalary(request.monthlySalary());
		if (request.status() != null) worker.setStatus(request.status());
		if (request.jobTitle() != null) worker.setJobTitle(request.jobTitle());
		return workerRepository.save(worker);
	}

	public List<Worker>  findAll(){
		return workerRepository.findAll();
	}

	// ─── Shifts ────────────────────────────────────────────────────────────────

	/** Start a shift (or return the already-running one) and stamp its start time. */
	public ShiftDTO activate(Long workerId)
	{
		Worker worker = findById(workerId).orElseThrow(() -> new RuntimeException("Worker not found"));
		Shift alreadyActive = shiftRepository.findByWorkerIdAndStatus(workerId, true).orElse(null);
		if (alreadyActive != null) {
			return toShiftDTO(alreadyActive);
		}
		Shift shift = new Shift();
		shift.setWorker(worker);
		shift.setStatus(true);
		shift.setStartTime(LocalDateTime.now());
		shift = shiftRepository.save(shift);
		return toShiftDTO(shift);
	}

	/** End the running shift, pro-rate the pay against the standard shift length, and record it. */
	public ShiftSummaryDTO end(Long workerId)
	{
		Shift shift = shiftRepository.findByWorkerIdAndStatus(workerId, true)
		                             .orElseThrow(() -> new RuntimeException("No active shift for this worker"));
		Worker worker = shift.getWorker();
		LocalDateTime start = shift.getStartTime();
		LocalDateTime end = LocalDateTime.now();

		shift.setEndTime(end);
		shift.setStatus(false);
		shiftRepository.save(shift);

		long minutes = (start != null) ? Duration.between(start, end).toMinutes() : 0L;
		if (minutes < 0) minutes = 0L;

		BigDecimal dailyRate = (worker.getDailyRate() != null) ? worker.getDailyRate() : BigDecimal.ZERO;
		// pay = dailyRate * minutesWorked / (standardShiftHours * 60)
		BigDecimal amount = dailyRate
				.multiply(BigDecimal.valueOf(minutes))
				.divide(BigDecimal.valueOf((long) STANDARD_SHIFT_HOURS * 60), 2, RoundingMode.HALF_UP);

		WorkerCashFlow cashFlow = new WorkerCashFlow();
		cashFlow.setWorker(worker);
		cashFlow.setShift(shift);
		cashFlow.setTrxReason("Shift pay");
		cashFlow.setTrxDate(end);
		cashFlow.setAmount(amount);
		workerCashFlowRepository.save(cashFlow);

		double hoursWorked = minutes / 60.0;
		return new ShiftSummaryDTO(shift.getId(),
		                           worker.getId(),
		                           worker.getName(),
		                           start,
		                           end,
		                           minutes,
		                           hoursWorked,
		                           amount);
	}

	/** All currently-running shifts (used by the UI to render live timers). */
	public List<ShiftDTO> getActiveShifts()
	{
		return shiftRepository.findByStatus(true).stream().map(this::toShiftDTO).toList();
	}

	private ShiftDTO toShiftDTO(Shift shift)
	{
		Worker w = shift.getWorker();
		return new ShiftDTO(shift.getId(),
		                    w != null ? w.getId() : null,
		                    w != null ? w.getName() : null,
		                    shift.getStartTime(),
		                    shift.getEndTime(),
		                    shift.getStatus());
	}
}
