package com.jintheog.linuxlearning;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
    "spring.datasource.url=${TEST_DB_URL:jdbc:h2:mem:navigation;MODE=MySQL;DB_CLOSE_DELAY=-1}",
    "spring.datasource.username=${TEST_DB_USER:sa}",
    "spring.datasource.password=${TEST_DB_PASSWORD:}"
})
@AutoConfigureMockMvc
class NavigationApiTest {
    @Autowired MockMvc api;
    private final String base = "/api/attempts/directory-navigation";
    private void command(String text, String directory, boolean complete) throws Exception {
        api.perform(post(base + "/commands").contentType("application/json")
                .content("{\"command\":\"" + text + "\"}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.attempt.directory").value(directory))
            .andExpect(jsonPath("$.attempt.completed").value(complete));
    }
    @Test void learnResumeAndReplay() throws Exception {
        api.perform(get("/api/courses")).andExpect(jsonPath("$[0].lessons[0].id").value("directory-navigation"));
        api.perform(get("/api/lessons/directory-navigation")).andExpect(status().isOk())
            .andExpect(jsonPath("$.instructions").isString()).andExpect(jsonPath("$.target").doesNotExist());
        var start = post("/api/attempts").contentType("application/json")
            .content("{\"lessonId\":\"directory-navigation\"}");
        api.perform(start).andExpect(status().isOk());
        api.perform(post(base + "/reset")).andExpect(status().isOk());
        api.perform(post(base + "/commands").contentType("application/json").content("{\"command\":\"ls ..\"}"))
            .andExpect(jsonPath("$.output").value("dir1\ndir2"));
        command("cd /missing/../home", "/home/learner/dir1", false);
        command("unsupported", "/home/learner/dir1", false);
        command("cd ..", "/home/learner", false);
        api.perform(start).andExpect(jsonPath("$.directory").value("/home/learner"));
        command("cd ./dir2/", "/home/learner/dir2", true);
        api.perform(post(base + "/reset")).andExpect(jsonPath("$.directory").value("/home/learner/dir1"))
            .andExpect(jsonPath("$.completed").value(true));
        api.perform(get("/api/progress")).andExpect(jsonPath("$[0].completed").value(true));
        api.perform(post(base + "/commands").contentType("application/json").content("{\"command\":\"\"}"))
            .andExpect(status().isBadRequest());
    }
}
