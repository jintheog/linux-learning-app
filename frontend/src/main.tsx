import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { openLesson, run, reset } from './features/practice/api';
import { commands, hint } from './features/practice/messages.ko';
import { DirectoryReading } from './features/practice/DirectoryReading';
import './style.css';

type Session = Awaited<ReturnType<typeof openLesson>>;
type Line = { path: string; command: string; output: string; hint: string };
const short = (path: string) => path.replace(/^\/home\/learner(?=\/|$)/, '~');

function App() {
  const [session, setSession] = useState<Session>();
  const [practice, setPractice] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [command, setCommand] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [generation, reload] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const history = useRef<HTMLDivElement>(null);
  const pending = useRef(false);

  useEffect(() => {
    let active = true;
    setError('');
    openLesson().then(data => { if (active) setSession(data); })
      .catch(() => { if (active) setError('수업을 불러올 수 없어요. 백엔드 연결을 확인하세요.'); });
    return () => { active = false; };
  }, [generation]);
  useEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight;
  }, [lines]);

  async function act(restart: boolean) {
    if (!session || pending.current || (!restart && !command.trim())) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      if (restart) {
        const attempt = await reset(session.attempt.id);
        setSession({ ...session, attempt });
        setLines([]);
      } else {
        const reply = await run(session.attempt.id, command);
        setLines(previous => [...previous, { path: session.attempt.directory, command,
          output: reply.output, hint: hint(reply.feedback, command, session.attempt.directory) }]);
        setSession({ ...session, attempt: reply.attempt });
      }
      setCommand('');
    } catch {
      setError('연결이 끊겨 저장 상태를 확인할 수 없어요. 수업을 다시 불러오세요.');
    } finally {
      pending.current = false;
      setBusy(false);
      requestAnimationFrame(() => input.current?.focus());
    }
  }
  function submit(event: FormEvent) { event.preventDefault(); void act(false); }
  const completed = session?.attempt.completed;
  return <>
    <header><span className="logo" aria-hidden="true">›_</span><strong>리눅스 실습실</strong><span className="distribution">CentOS Stream 10</span></header>
    <main>
      <div className="context">{session?.course ?? '리눅스 기초'} <span>/</span> 디렉터리 이동</div>
      {error && <div className="error" role="alert">{error} <button onClick={() => { setSession(undefined); setLines([]); reload(n => n + 1); }}>다시 불러오기</button></div>}
      {!session ? !error && <p role="status">수업을 불러오는 중…</p> : <>
        <div className="title"><h1>{session.lesson.title}</h1><span className={completed ? 'status done' : 'status'} role="status">{completed ? '✓ 완료 기록 저장됨' : practice ? '실습' : '개념 학습'}</span></div>
        <nav className="steps" aria-label="학습 단계"><button aria-current={!practice ? 'step' : undefined} onClick={() => setPractice(false)}>1. 개념 읽기</button><button aria-current={practice ? 'step' : undefined} onClick={() => setPractice(true)}>2. 명령어 실습</button></nav>
        {!practice ? <DirectoryReading onPractice={() => setPractice(true)} /> : <>
        <p className="instructions">{session.lesson.instructions}</p>
        <div className="layout">
          <section className="terminal" aria-label="실습 터미널">
            <div className="bar"><strong><span aria-hidden="true">›_</span> 실습 터미널</strong><button onClick={() => void act(true)} disabled={busy || !!error}>↺ 처음 위치로</button></div>
            <div className="screen" ref={history} role="log" aria-label="실행 기록">
              <div className="welcome">Linux Essentials · Bash 실습</div>
              {lines.map((line, i) => <div className="line" key={i}><div><b>{short(line.path)} $ </b>{line.command}</div>{line.output && <pre>{line.output}</pre>}{line.hint && <p className="hint">{line.hint}</p>}</div>)}
            </div>
            <form onSubmit={submit}><label htmlFor="command">{short(session.attempt.directory)} $</label><input id="command" ref={input} aria-label="명령어 입력" placeholder="명령어 입력" maxLength={512} autoComplete="off" spellCheck={false} value={command} disabled={busy || !!error} onChange={e => setCommand(e.target.value)} /><button disabled={busy || !!error || !command.trim()}>실행 ↵</button></form>
          </section>
          <aside><h2>명령어 참고</h2>{commands.map(([name, description]) => <div className="reference" key={name}><code>{name}</code><p>{description}</p></div>)}</aside>
        </div>
        </>}
        <details><summary>수업 자료와 출처</summary><p>{session.lesson.source}</p><a href="https://www.gnu.org/software/coreutils/manual/html_node/Directory-listing.html">GNU Coreutils · 디렉터리 목록</a></details>
      </>}
    </main>
  </>;
}
createRoot(document.getElementById('root')!).render(<App/>);
