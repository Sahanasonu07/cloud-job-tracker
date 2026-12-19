package com.tracker.repository;
import com.tracker.model.JobApplication;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface JobRepository extends JpaRepository<JobApplication, Long> {
    List<JobApplication> findByUserEmailOrderByIdDesc(String userEmail);
}
