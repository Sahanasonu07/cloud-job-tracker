package com.tracker.repository;
import com.tracker.model.AiChatLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AiChatLogRepository extends JpaRepository<AiChatLog, Long> {
    List<AiChatLog> findAllByOrderByCreatedAtDesc();
}
