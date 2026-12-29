package com.yousef.khater.model.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Table(name = "workers")
@Entity
@AllArgsConstructor
@NoArgsConstructor
@Data
public class Worker
{
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;
	@Column
	private String name;
	@Column
	private String phone;
	@Column
	private BigDecimal dailyRate;
	@Column
	private BigDecimal monthlySalary;
	@Column // Status: ACTIVE, FIRED, ON_LEAVE
	private String status;
	@Column
	private String jobTitle;

}
