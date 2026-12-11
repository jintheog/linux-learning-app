package com.jintheog.linuxlearning.lesson.controller;

import com.jintheog.linuxlearning.lesson.LessonCatalog;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public record LessonController(LessonCatalog catalog) {
    public record Course(String id, String title, List<LessonCatalog.Summary> lessons) {}
    @GetMapping("/courses")
    public List<Course> courses() {
        return List.of(new Course("linux-essentials", "리눅스 기초", catalog.outline()));
    }
    @GetMapping("/lessons/{id}")
    public LessonCatalog.Details lesson(@PathVariable String id) { return catalog.require(id).details(); }
}
