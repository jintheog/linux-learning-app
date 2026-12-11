package com.jintheog.linuxlearning.practice.controller;

import com.jintheog.linuxlearning.practice.service.PracticeService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public record PracticeController(PracticeService practice) {
    public record Start(@NotBlank @Size(max = 100) String lessonId) {}
    public record Command(@NotBlank @Size(max = 512) String command) {}
    @PostMapping("/attempts")
    public PracticeService.Attempt start(@RequestBody @Valid Start body) { return practice.start(body.lessonId()); }
    @PostMapping("/attempts/{id}/commands")
    public PracticeService.Reply submit(@PathVariable String id, @RequestBody @Valid Command body) {
        return practice.submit(id, body.command());
    }
    @PostMapping("/attempts/{id}/reset")
    public PracticeService.Attempt reset(@PathVariable String id) { return practice.reset(id); }
    @GetMapping("/progress")
    public List<PracticeService.Attempt> progress() { return practice.progress(); }
}
