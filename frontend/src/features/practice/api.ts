export type Attempt = { id: string; directory: string; completed: boolean };
export type Lesson = { id: string; title: string; instructions: string; source: string };
type Course = { id: string; title: string; lessons: { id: string; title: string }[] };
type Reply = { attempt: Attempt; output: string; feedback: string };

async function request<T>(path: string, body?: object): Promise<T> {
  const response = await fetch('/api/' + path, body === undefined ? {} : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}
export async function openLesson() {
  const courses = await request<Course[]>('courses');
  const course = courses.find(item => item.id === 'linux-essentials');
  const entry = course?.lessons[0];
  if (!course || !entry) throw new Error('Missing lesson');
  const lesson = await request<Lesson>('lessons/' + encodeURIComponent(entry.id));
  const attempt = await request<Attempt>('attempts', { lessonId: lesson.id });
  return { course: course.title, lesson, attempt };
}
export const run = (id: string, command: string) =>
  request<Reply>('attempts/' + encodeURIComponent(id) + '/commands', { command });
export const reset = (id: string) =>
  request<Attempt>('attempts/' + encodeURIComponent(id) + '/reset', {});
