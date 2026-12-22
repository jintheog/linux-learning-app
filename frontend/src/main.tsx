import { useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { FirstTerminal } from './features/practice/FirstTerminal';
import { FileCopy } from './features/practice/FileCopy';
import './style.css';

function subscribe(notify: () => void) {
  window.addEventListener('hashchange', notify);
  return () => window.removeEventListener('hashchange', notify);
}

function App() {
  const copy = useSyncExternalStore(subscribe, () => location.hash === '#file-copy');
  return <>
    <header><strong>리눅스 실습실</strong><span>CentOS Stream 10</span></header>
    <nav aria-label="학습 단원">
      <a href="#first-terminal" aria-current={!copy ? 'page' : undefined}>1. 첫 터미널</a>
      <a href="#file-copy" aria-current={copy ? 'page' : undefined}>2. 디렉터리와 파일 복사</a>
    </nav>
    {copy ? <FileCopy /> : <FirstTerminal />}
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
