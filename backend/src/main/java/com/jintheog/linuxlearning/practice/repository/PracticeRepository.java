package com.jintheog.linuxlearning.practice.repository;

import com.jintheog.linuxlearning.practice.entity.PracticeState;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

public interface PracticeRepository extends JpaRepository<PracticeState, String> {
    // One local learner. Every write takes this lock, including first-time attempt creation.
    @Query(value = "select id from learner where id = 1 for update", nativeQuery = true)
    long lockLearner();
}
