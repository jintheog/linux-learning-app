CREATE TABLE practice_state (
    lesson_id VARCHAR(100) PRIMARY KEY,
    directory_path VARCHAR(1024) NOT NULL,
    completed BOOLEAN NOT NULL
);
CREATE TABLE learner (
    id BIGINT PRIMARY KEY
);
INSERT INTO learner (id) VALUES (1);
