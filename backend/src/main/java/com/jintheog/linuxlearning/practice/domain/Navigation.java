package com.jintheog.linuxlearning.practice.domain;

import com.jintheog.linuxlearning.lesson.LessonCatalog.Lesson;
import java.util.stream.Collectors;

public class Navigation {
    public record Result(String directory, String output, String feedback) {}

    public static Result evaluate(Lesson lesson, String cwd, String input) {
        String[] words = input.strip().split("\\s+");
        String command = words[0];
        if (!command.equals("pwd") && !command.equals("ls") && !command.equals("cd")) {
            return new Result(cwd, command + ": command not found", "try_pwd_ls_cd");
        }
        if (words.length > 2 || (command.equals("pwd") && words.length > 1)) {
            return new Result(cwd, command + ": unexpected argument", "check_arguments");
        }
        if (command.equals("pwd")) return new Result(cwd, cwd, "ok");
        String argument = words.length == 2 ? words[1] : command.equals("cd") ? lesson.home() : ".";
        if (argument.startsWith("-")) return new Result(cwd, "Unsupported option", "check_arguments");
        String path = resolve(lesson, cwd, argument);
        if (path == null) return new Result(cwd, argument + ": No such directory", "list_directories");
        if (command.equals("cd")) return new Result(path, "", "ok");
        String prefix = path.equals("/") ? "/" : path + "/";
        String output = lesson.directories().stream().filter(p -> p.startsWith(prefix))
                .map(p -> p.substring(prefix.length()))
                .filter(p -> !p.isEmpty() && !p.contains("/")).sorted().collect(Collectors.joining("\n"));
        return new Result(cwd, output, "ok");
    }

    private static String resolve(Lesson lesson, String cwd, String argument) {
        if (argument.equals("~") || argument.startsWith("~/")) argument = lesson.home() + argument.substring(1);
        String path = argument.startsWith("/") ? "/" : cwd;
        for (String part : argument.split("/")) {
            if (part.isEmpty() || part.equals(".")) continue;
            if (part.equals("..")) {
                int index = path.lastIndexOf('/');
                path = index == 0 ? "/" : path.substring(0, index);
            } else {
                path = path.equals("/") ? path + part : path + "/" + part;
                if (!lesson.directories().contains(path)) return null;
            }
        }
        return path;
    }
}
