import { createRoot } from 'react-dom/client';
import { FirstTerminal } from './features/practice/FirstTerminal';
import './style.css';

function App() {
  return <>
    <header><strong>리눅스 실습실</strong><span>CentOS Stream 10</span></header>
    <FirstTerminal />
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
