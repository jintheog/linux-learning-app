import type { ReactNode } from 'react';

function Diagram({ title, children }: { title: string; children: ReactNode }) {
  return <figure className="diagram"><figcaption>{title}</figcaption>{children}</figure>;
}

export function Transcript({ title, rows }: { title: string; rows: [string, string?][] }) {
  return <figure className="example"><figcaption>{title}</figcaption>
    <pre><code>{rows.map(([command, output], index) => <span key={index}><b><span className="prompt">$</span> {command}</b>{'\n'}{output && output + '\n'}</span>)}</code></pre>
    <small>$ 뒤가 입력할 명령이고, 그 아래가 실행 결과입니다.</small></figure>;
}

export const lessonMedia = [
  { after: 0, view: <Diagram title="한 노트북 안에서 실행되는 두 운영체제"><div className="machine">내 노트북 · Windows (호스트)<div className="machine">VMware Workstation<div className="machine">가상 컴퓨터 · CentOS (게스트)</div></div></div></Diagram> },
  { after: 1, view: <Diagram title="게스트에서 외부 서버로 가는 길"><div className="route"><span>게스트<br/>192.168.10.10</span> → <span>게이트웨이<br/>192.168.10.2</span> → <span>외부 네트워크</span></div></Diagram> },
  { after: 1, view: <Transcript title="원격 접속 전후에 같은 명령 실행하기 · 인증 과정 생략" rows={[['hostname','server2'],['ssh learner@server1'],['hostname','server1'],['exit','logout'],['hostname','server2']]} /> },
  { after: 1, view: <Transcript title="Ctrl+C로 대기를 끝내고 다음 명령 입력하기" rows={[['sleep 600','^C'],['hostname','server1']]} /> },
  { after: 0, view: <Transcript title="같은 디렉터리를 두 방식으로 조회한 결과 중 일부" rows={[['ls /var','cache  lib  log  …'],['ls -l /var','…\ndrwxr-xr-x.  8 root root 4096 Apr 12 09:00 log\n…']]} /> },
  { after: 0, view: <figure className="example"><figcaption>서버 점검 메모를 출력하는 Bash 스크립트</figcaption><pre><code><span className="shebang">#!/usr/bin/env bash</span>{'\nhostname\ndate'}</code></pre><small>스크립트는 여러 명령을 순서대로 실행하는 텍스트 파일입니다. 첫 줄은 Bash로 실행하라는 표시입니다. 다음 두 줄은 컴퓨터 이름과 현재 시각을 차례로 출력합니다.</small></figure> },
];

