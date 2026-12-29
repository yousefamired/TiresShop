package com.yousef.khater.model.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "worker_cash_flow")
@Data
@AllArgsConstructor
@NoArgsConstructor
public class WorkerCashFlow
{
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;
	@ManyToOne
	@JoinColumn(name = "worker_id")
	private Worker worker;
	@Column
	private String trxReason;
	@Column
	LocalDateTime trxDate;
	@Column(precision = 12, scale = 2)
	private BigDecimal amount;
	@ManyToOne
	@JoinColumn(name = "shift_id")
	private Shift shift;
}
