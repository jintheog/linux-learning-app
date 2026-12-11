package com.jintheog.linuxlearning.lesson;

import java.io.IOException;
import java.util.*;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

@Component
public class LessonCatalog {
    public record Lesson(String id, String title, String instructions, String source,
                         String home, String start, String target, List<String> directories) {
        public Lesson {
            directories = List.copyOf(directories);
            if (!directories.containsAll(List.of("/", home, start, target)) || start.equals(target)) {
                throw new IllegalArgumentException("Invalid exercise paths for " + id);
            }
        }
        public Summary summary() { return new Summary(id, title); }
        public Details details() { return new Details(id, title, instructions, source); }
    }
    public record Summary(String id, String title) {}
    public record Details(String id, String title, String instructions, String source) {}
    private final Map<String, Lesson> lessons = new LinkedHashMap<>();

    public LessonCatalog(ObjectMapper mapper) throws IOException {
        try (var input = new ClassPathResource("lessons.json").getInputStream()) {
            for (Lesson lesson : mapper.readValue(input, Lesson[].class)) {
                if (lessons.putIfAbsent(lesson.id(), lesson) != null) {
                    throw new IllegalArgumentException("Duplicate lesson " + lesson.id());
                }
            }
        }
    }
    public List<Summary> outline() { return lessons.values().stream().map(Lesson::summary).toList(); }
    public Lesson require(String id) {
        var lesson = lessons.get(id);
        if (lesson == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown lesson");
        return lesson;
    }
}
