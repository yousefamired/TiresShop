package com.yousef.khater.service;

import com.yousef.khater.exception.InsufficientStockException;
import com.yousef.khater.model.dto.*;
import com.yousef.khater.model.entity.*;
import com.yousef.khater.model.request.ServiceItemRequest;
import com.yousef.khater.repository.*;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Sort;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class OrderService {
	private final CustomerRepository customerRepository;
	private final OrderRepository orderRepository;
	private final InventoryRepository inventoryRepository;
	private final ServiceCatalogRepository serviceCatalogRepository;

	@Transactional
	public Order placeOrder(OrderRequestDTO request) {
		Customer customer = (request.customerId() != null) ?
				customerRepository.findById(request.customerId())
				                  .orElseThrow(() -> new EntityNotFoundException(
										  "Customer not found: " + request.customerId())) :
				customerRepository.findByPhone(request.customerPhone())
				                  .orElseGet(() -> customerRepository.save(new Customer(request.customerName(),
				                                                                        request.customerPhone())));
		Order order = new Order();
		order.setInvoiceNumber("INV-" + UUID.randomUUID()
		                                    .toString()
		                                    .substring(0, 8)
		                                    .toUpperCase());
		order.setOrderDate(LocalDateTime.now());
		order.setCustomer(customer);
		order.setTotalAmount(BigDecimal.ZERO);
		order.setItems(new ArrayList<>());
		BigDecimal totalAmount = BigDecimal.ZERO;

		for (OrderItemRequest req : request.items()) {
			InventoryItem stockItem = inventoryRepository.findByProductIdForUpdate(req.productId())
			                                             .orElseThrow(() -> new EntityNotFoundException(
																 "Product not found: " + req.productId()));

			if (stockItem.getQuantity() < req.quantity()) {
				throw new InsufficientStockException(req.productId(), stockItem.getQuantity(), req.quantity());
			}
			stockItem.setQuantity(stockItem.getQuantity() - req.quantity());
			inventoryRepository.save(stockItem);
			OrderItem orderItem = new OrderItem();
			orderItem.setOrder(order);
			orderItem.setQuantity(req.quantity());
			orderItem.setProduct(stockItem.getProduct());
			orderItem.setUnitPrice(stockItem.getPrice());
			BigDecimal itemPrice = stockItem.getPrice()
			                                .multiply(BigDecimal.valueOf(req.quantity()));
			orderItem.setSubTotal(itemPrice);

			order.getItems()
			     .add(orderItem);
			totalAmount = totalAmount.add(itemPrice);
		}
		if (request.services() != null) {
			for (ServiceItemRequest req : request.services()) {
				OrderItem orderItem = new OrderItem();
				orderItem.setOrder(order);
				
				if (req.serviceCatalogId() != null) {
					ServiceCatalog serviceCatalog = serviceCatalogRepository.findById(req.serviceCatalogId())
															.orElseThrow(() -> new EntityNotFoundException(
																	"Service not found:"
																			+ req.serviceCatalogId()));
					orderItem.setServiceCatalog(serviceCatalog);
				} else if (req.customServiceName() != null && !req.customServiceName().trim().isEmpty()) {
					orderItem.setCustomServiceName(req.customServiceName());
				} else {
					throw new IllegalArgumentException("Service item must have either a catalog ID or a custom name.");
				}

				orderItem.setQuantity(req.quantity());
				orderItem.setUnitPrice(req.price() != null ? req.price() : (orderItem.getServiceCatalog() != null ? orderItem.getServiceCatalog().getPrice() : BigDecimal.ZERO));
				orderItem.setSubTotal(orderItem.getUnitPrice()
				                                    .multiply(BigDecimal.valueOf(req.quantity())));
				orderItem.setProduct(null);
				order.getItems()
				     .add(orderItem);
				totalAmount = totalAmount.add(orderItem.getSubTotal());
			}
		}
		// Apply tax and discount (both arrive as fractions, e.g. 0.10 = 10%).
		BigDecimal subTotal = totalAmount;
		BigDecimal taxRate = request.taxRate() != null ? request.taxRate() : BigDecimal.ZERO;
		BigDecimal discountRate = request.discountRate() != null ? request.discountRate() : BigDecimal.ZERO;
		BigDecimal taxAmount = subTotal.multiply(taxRate);
		BigDecimal discountAmount = subTotal.multiply(discountRate);
		BigDecimal netTotal = subTotal.add(taxAmount).subtract(discountAmount).setScale(2, RoundingMode.HALF_UP);
		if (netTotal.compareTo(BigDecimal.ZERO) < 0) {
			netTotal = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
		}

		order.setSubTotal(subTotal.setScale(2, RoundingMode.HALF_UP));
		order.setTaxRate(taxRate);
		order.setDiscountRate(discountRate);
		order.setTotalAmount(netTotal);
		return orderRepository.save(order);
	}

	@Transactional(readOnly = true)
	public List<OrderDTO> getAllOrders() {
		DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd hh:mm a");
		List<Order> orders = orderRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));
		List<OrderDTO> orderDTOs = new ArrayList<>();
		for (Order order : orders) {
			List<OrderItemsDTO> itemDTOs = new ArrayList<>();
			List<OrderServicesDTO> serviceDTOs = new ArrayList<>();
			for (OrderItem item : order.getItems()) {
				if (item.getProduct() != null) {
					Product product = item.getProduct();
					String productFullName = product.generateFullName();
					OrderItemsDTO itemDTO = new OrderItemsDTO(item.getQuantity(),
															  product.getId(),
															  productFullName,
															  item.getUnitPrice());
					itemDTOs.add(itemDTO);
				} else if (item.getServiceCatalog() != null) {
					ServiceCatalog service = item.getServiceCatalog();
					OrderServicesDTO serviceDTO = new OrderServicesDTO(item.getQuantity(),
																	   service.getId(),
																	   service.getName(),
																	   item.getUnitPrice());
					serviceDTOs.add(serviceDTO);
				} else if (item.getCustomServiceName() != null) {
					OrderServicesDTO serviceDTO = new OrderServicesDTO(item.getQuantity(),
																	   null,
																	   item.getCustomServiceName(),
																	   item.getUnitPrice());
					serviceDTOs.add(serviceDTO);
				}
			}
			String orderDate = order.getOrderDate()
			                        .format(formatter);

			// Installment info
			var plan = order.getInstallmentPlan();
			boolean hasInstallment = plan != null;
			String installmentStatus = hasInstallment ? plan.getStatus().name() : null;
			java.math.BigDecimal installmentPaid = hasInstallment ? plan.getPaidAmount() : null;
			java.math.BigDecimal installmentRemaining = hasInstallment
				? plan.getTotalAmount().subtract(plan.getPaidAmount())
				: null;

			// Price breakdown — derive the discount from the actual money charged so it always
			// reconciles with the total, regardless of stored-rate precision (incl. legacy orders).
			BigDecimal subTotal = order.getSubTotal() != null ? order.getSubTotal() : order.getTotalAmount();
			BigDecimal totalAmt = order.getTotalAmount() != null ? order.getTotalAmount() : subTotal;
			BigDecimal taxRate = order.getTaxRate() != null ? order.getTaxRate() : BigDecimal.ZERO;
			BigDecimal taxAmount = subTotal.multiply(taxRate).setScale(2, RoundingMode.HALF_UP);
			BigDecimal discountAmount = subTotal.add(taxAmount).subtract(totalAmt);
			if (discountAmount.compareTo(BigDecimal.ZERO) < 0) {
				discountAmount = BigDecimal.ZERO;
			}
			discountAmount = discountAmount.setScale(2, RoundingMode.HALF_UP);
			BigDecimal discountRate = subTotal.compareTo(BigDecimal.ZERO) > 0
					? discountAmount.divide(subTotal, 4, RoundingMode.HALF_UP)
					: BigDecimal.ZERO;

			OrderDTO orderDTO = new OrderDTO(
				order.getId(),
				order.getCustomer() != null ? order.getCustomer().getId() : null,
				order.getCustomer() != null ? order.getCustomer().getName() : "",
				order.getCustomer() != null ? order.getCustomer().getPhone() : "",
				orderDate,
				subTotal,
				discountRate,
				discountAmount,
				taxRate,
				taxAmount,
				order.getTotalAmount(),
				order.getItems().size(),
				itemDTOs,
				serviceDTOs,
				hasInstallment,
				installmentStatus,
				installmentPaid,
				installmentRemaining
			);
			orderDTOs.add(orderDTO);
		}
		return orderDTOs;
	}
}
