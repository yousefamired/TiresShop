package com.yousef.khater.repository;

import com.yousef.khater.model.entity.Worker;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface WorkerRepository extends JpaRepository<Worker, Long>
{
	Worker findByName(String name);
}
