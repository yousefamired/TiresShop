package com.yousef.khater.repository;

import com.yousef.khater.model.entity.Order;
import org.springframework.data.jpa.repository.*;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.*;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long>
{
	List<Order> findByCustomerId(Long customerId);
	Integer countOrderByCustomerId(Long customerId);
	 @Query("SELECT SUM(o.totalAmount) FROM Order o")
	 BigDecimal totalRevenue();

}
