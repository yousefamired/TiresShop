package com.yousef.khater.model.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Table(name="shifts")
@Entity
@Data
@AllArgsConstructor
@NoArgsConstructor
public class Shift
{
	@Id
	@GeneratedValue(strategy = GenerationType.AUTO)
	private Long id;

	@ManyToOne(cascade = CascadeType.ALL)
	@JoinColumn(name = "worker_id")
	private Worker worker;

	@Column
	private Boolean status;

	@Column
	private LocalDateTime startTime;

	@Column
	private LocalDateTime endTime;
}
