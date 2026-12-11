package com.jintheog.linuxlearning.practice.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "practice_state")
public class PracticeState {
    @Id @Column(length = 100)
    private String lessonId;
    @Column(nullable = false, length = 1024)
    private String directoryPath;
    private boolean completed;

    protected PracticeState() {}
    public PracticeState(String lessonId, String start) {
        this.lessonId = lessonId;
        this.directoryPath = start;
    }
    public void move(String directory, boolean reachedGoal) {
        directoryPath = directory;
        completed |= reachedGoal;
    }
    public String getLessonId() { return lessonId; }
    public String getDirectoryPath() { return directoryPath; }
    public boolean isCompleted() { return completed; }
}
