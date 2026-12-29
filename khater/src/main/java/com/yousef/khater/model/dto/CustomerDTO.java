package com.yousef.khater.model.dto;

import lombok.Data;

@Data
public class CustomerDTO {
	private Long id;
	private String name;
	private String phone;
	private String carModel;
	private String carPlateNumber;
	private Long noOfOrders;

	public CustomerDTO() {
	}

	public CustomerDTO(Long id, String name, String phone, String carModel, String carPlateNumber, Long noOfOrders) {
		this.id = id;
		this.name = name.toLowerCase();
		this.phone = phone;
		this.carModel = carModel;
		this.noOfOrders = noOfOrders;
		this.carPlateNumber = carPlateNumber;
	}

	public CustomerDTO(Long id, String name, String phone, String carModel, Long noOfOrders) {
		this.id = id;
		this.name = name.toLowerCase();
		this.phone = phone;
		this.carModel = carModel;
		this.noOfOrders = noOfOrders;
	}

	public CustomerDTO(Long id, String name, String phone, String carModel) {
		this.id = id;
		this.name = name.toLowerCase();
		this.phone = phone;
		this.carModel = carModel;

	}

	public CustomerDTO(String name, String phone, String carModel) {
		this.name = name.toLowerCase();
		this.phone = phone;
		this.carModel = carModel;
	}
}
