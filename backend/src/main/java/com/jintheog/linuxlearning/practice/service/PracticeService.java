package com.jintheog.linuxlearning.practice.service;

import com.jintheog.linuxlearning.lesson.LessonCatalog;
import com.jintheog.linuxlearning.practice.domain.Navigation;
import com.jintheog.linuxlearning.practice.entity.PracticeState;
import com.jintheog.linuxlearning.practice.repository.PracticeRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class PracticeService {
    public record Attempt(String id, String directory, boolean completed) {
        static Attempt from(PracticeState state) {
            return new Attempt(state.getLessonId(), state.getDirectoryPath(), state.isCompleted());
        }
    }
    public record Reply(Attempt attempt, String output, String feedback) {}
    private final LessonCatalog catalog;
    private final PracticeRepository repository;

    public PracticeService(LessonCatalog catalog, PracticeRepository repository) {
        this.catalog = catalog;
        this.repository = repository;
    }
    public Attempt start(String id) {
        var lesson = catalog.require(id);
        repository.lockLearner();
        var state = repository.findById(id).orElseGet(() -> repository.save(new PracticeState(id, lesson.start())));
        return Attempt.from(state);
    }
    public Reply submit(String id, String command) {
        var lesson = catalog.require(id);
        var state = active(id);
        var result = Navigation.evaluate(lesson, state.getDirectoryPath(), command);
        state.move(result.directory(), result.directory().equals(lesson.target()));
        return new Reply(Attempt.from(state), result.output(), result.feedback());
    }
    public Attempt reset(String id) {
        var lesson = catalog.require(id);
        var state = active(id);
        state.move(lesson.start(), false);
        return Attempt.from(state);
    }
    private PracticeState active(String id) {
        repository.lockLearner();
        return repository.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
    @Transactional(readOnly = true)
    public List<Attempt> progress() { return repository.findAll().stream().map(Attempt::from).toList(); }
}
