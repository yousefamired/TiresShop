package com.yousef.khater.controller;

import com.yousef.khater.model.dto.ShiftDTO;
import com.yousef.khater.model.dto.ShiftSummaryDTO;
import com.yousef.khater.model.entity.*;
import com.yousef.khater.model.request.WorkerPatchRequest;
import com.yousef.khater.service.WorkerService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/workers")
@RequiredArgsConstructor
public class WorkerController
{
	private final WorkerService workerService;

	@PostMapping
	public ResponseEntity<Worker> save(@RequestBody Worker worker)
	{
		return ResponseEntity.ok(workerService.save(worker));
	}

	@PatchMapping("/{id}/daily-rate")
	public ResponseEntity<Worker> updateDailyRate(@PathVariable Long id, @RequestBody Map<String, Double> updates)
	{
		Worker worker = workerService.findById(id).orElseThrow();
		if(updates.containsKey("dailyRate")) {
			worker.setDailyRate(java.math.BigDecimal.valueOf(updates.get("dailyRate")));
		}
		return ResponseEntity.ok(workerService.updateDailyRate(worker));
	}

	@PatchMapping("/{id}")
	public ResponseEntity<Worker> updateWorker(@PathVariable Long id, @RequestBody WorkerPatchRequest request)
	{
		return ResponseEntity.ok(workerService.updateWorkerById(id, request));
	}

	@GetMapping("/{id}")
	public ResponseEntity<Worker> findById(@PathVariable Long id)
	{
		return ResponseEntity.ok(workerService.findById(id).orElseThrow());
	}

	@PostMapping("/{id}/start-shift")
	public ResponseEntity<ShiftDTO> startShift(@PathVariable Long id){
		return ResponseEntity.ok(workerService.activate(id));
	}

	@PostMapping("/{id}/end-shift")
	public ResponseEntity<ShiftSummaryDTO> endShift(@PathVariable Long id){
		return ResponseEntity.ok(workerService.end(id));
	}

	/** All currently-running shifts, for rendering live timers in the UI. */
	@GetMapping("/shifts/active")
	public ResponseEntity<List<ShiftDTO>> activeShifts(){
		return ResponseEntity.ok(workerService.getActiveShifts());
	}

	@GetMapping
	public ResponseEntity<List<Worker>> findAll(){
		return ResponseEntity.ok(workerService.findAll());
	}
}
