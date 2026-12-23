import { Transcript } from './Transcript';

export function LinkFix() {
  return <main>
    <h1>링크: 파일에 이름 하나 더 붙이기</h1>
    <div className="workspace">
      <section aria-labelledby="inode">
        <h2 id="inode">파일 이름과 실제 데이터는 따로 있습니다</h2>
        <p>리눅스에서 파일의 실제 데이터와 정보(크기, 권한, 소유자)는 <strong>inode</strong>라는 번호표에 묶여 있습니다. 디렉터리에 보이는 파일 이름은 그 번호표를 가리키는 이름표일 뿐입니다. <code>ls -i</code>로 번호를 볼 수 있습니다.</p>
        <figure><figcaption>하드 링크와 심볼릭 링크</figcaption><pre>{`하드 링크: 같은 inode에 이름표가 두 개
  config/app.conf ─────┐
                       ├──▶ inode 120639 ──▶ 데이터 "port=9090"
  backup/app.conf.hard ┘

심볼릭 링크: "저 경로로 가세요"라고 적힌 작은 파일
  current ──▶ "releases/app-v2" ──▶ releases/app-v2 디렉터리`}</pre></figure>
        <table>
          <thead><tr><th></th><th>하드 링크 <code>ln 원본 새이름</code></th><th>심볼릭 링크 <code>ln -s 대상 새이름</code></th></tr></thead>
          <tbody>
            <tr><td>정체</td><td>같은 파일의 또 다른 이름</td><td>경로를 적어 둔 바로가기</td></tr>
            <tr><td>원본을 지우면</td><td>데이터가 남음 (이름표가 모두 사라져야 삭제)</td><td>링크가 깨짐</td></tr>
            <tr><td>디렉터리</td><td>안 됨</td><td>됨</td></tr>
            <tr><td>다른 파일시스템</td><td>안 됨</td><td>됨</td></tr>
            <tr><td><code>ls -l</code>에서</td><td>두 번째 칸(링크 수)이 2 이상</td><td>맨 앞 <code>l</code>, 끝에 <code>-&gt; 대상</code></td></tr>
          </tbody>
        </table>
        <p>실무에서는 심볼릭 링크를 훨씬 많이 씁니다. 하드 링크는 개념을 이해해 두면 <code>ls -l</code>의 링크 수와 “지웠는데 디스크 공간이 안 돌아와요” 같은 상황을 설명할 수 있습니다.</p>
        <Transcript title="ls -li와 ls -l로 링크 알아보기" rows={[
          ['ls -li config/app.conf backup/app.conf.hard', `120639 -rw-r--r--. 2 minji minji 10 Dec 23 10:00 backup/app.conf.hard
120639 -rw-r--r--. 2 minji minji 10 Dec 23 10:00 config/app.conf`],
          ['ls -l current', 'lrwxrwxrwx. 1 minji minji 15 Dec 23 10:00 current -> releases/app-v2'],
          ['readlink current', 'releases/app-v2'],
        ]}/>

        <h2>실무에서 자주 걸리는 함정 두 가지</h2>
        <p><strong>1. 상대 경로는 링크가 있는 곳 기준입니다.</strong> <code>ln -s 대상 링크</code>에서 대상을 상대 경로로 쓰면, 지금 내 위치가 아니라 <em>링크 파일이 있는 디렉터리</em>를 기준으로 해석됩니다. 실습 폴더에서 <code>ln -s logs/a.log logs/latest.log</code>라고 쓰면 링크는 <code>logs/logs/a.log</code>를 찾다가 깨집니다. 같은 디렉터리라면 <code>ln -s a.log logs/latest.log</code>가 맞습니다.</p>
        <p><strong>2. 디렉터리를 가리키는 링크를 바꿀 때는 <code>-n</code>.</strong> 이미 있는 링크를 바꾸려면 <code>-f</code>(덮어쓰기)를 붙입니다. 그런데 그 링크가 디렉터리를 가리키면 <code>ln -sf</code>는 링크를 덮어쓰지 않고 <em>링크가 가리키는 디렉터리 안</em>에 새 링크를 만듭니다. <code>-n</code>을 더한 <code>ln -sfn</code>은 링크 자체를 하나의 파일로 보고 교체합니다.</p>
        <p>배포할 때 <code>current</code> 링크만 새 버전으로 바꾸고, 문제가 생기면 이전 버전으로 다시 바꾸는 방식은 실무에서 실제로 많이 씁니다. 링크를 지우면 링크만 사라지고 대상은 그대로입니다. 링크를 지울 때 끝에 <code>/</code>를 붙이지 마세요(<code>rm current</code>). <code>/</code>를 붙이면 링크가 아니라 대상 디렉터리로 해석되어 오류가 나고, <code>-r</code>까지 붙이면 대상 디렉터리 안의 파일이 지워질 수 있습니다.</p>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">내 VM에서 링크 고치기</h2>
        <a href="/labs/link-fix.sh" download>링크 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>bash ~/link-fix.sh setup</code></pre>
        <p>출력된 <code>cd</code> 명령으로 들어가 <code>ls -l . logs</code>로 지금 상태를 먼저 보세요. 링크 끝의 <code>-&gt;</code>가 무엇을 가리키는지, 빨간색으로 표시되는(깨진) 링크가 있는지 확인합니다.</p>
        <ol>
          <li><strong>배포 전환</strong>: <code>current</code>는 지금 <code>releases/app-v1</code>을 가리킵니다. <code>releases/app-v2</code>를 가리키도록 바꾸고 <code>cat current/VERSION</code>으로 확인하세요.</li>
          <li><strong>하드 링크</strong>: <code>config/app.conf</code>의 하드 링크를 <code>backup/app.conf.hard</code>라는 이름으로 만드세요. <code>ls -li</code>로 두 파일의 inode 번호와 링크 수를 비교하세요.</li>
          <li><strong>깨진 링크</strong>: <code>logs/latest.log</code>가 이미 압축되어 사라진 옛 로그를 가리키고 있습니다. 가장 최근 로그 <code>app-2026-12-20.log</code>를 가리키게 고치세요.</li>
        </ol>
        <details><summary>힌트 1단계 · 함정 피하기</summary><p>1번은 디렉터리를 가리키는 링크를 바꾸는 일이라 <code>-n</code>이 필요합니다. 2번은 <code>-s</code> 없이 <code>ln</code>만 씁니다. 3번은 링크가 logs 안에 있으므로 대상 경로를 logs 기준으로 씁니다.</p></details>
        <details><summary>힌트 2단계 · 명령 예시</summary><pre><code>{'ln -sfn releases/app-v2 current\ncat current/VERSION\nln config/app.conf backup/app.conf.hard\nls -li config/app.conf backup/app.conf.hard\nln -sf app-2026-12-20.log logs/latest.log\ncat logs/latest.log'}</code></pre></details>
        <details><summary>실수로 releases/app-v1 안에 app-v2 링크가 생겼어요</summary><p><code>-n</code> 없이 <code>ln -sf</code>를 썼을 때 생기는 일입니다. <code>rm releases/app-v1/app-v2</code>로 잘못 만든 링크만 지우고 <code>ln -sfn</code>으로 다시 하세요. 검사기도 이 상황을 알려 줍니다.</p></details>
        <h2>결과 확인</h2>
        <pre><code>bash ~/link-fix.sh check</code></pre>
        <p>검사기는 링크가 실제로 어디에 닿는지 따라가 보고, 하드 링크 대신 복사하거나 심볼릭 링크를 만든 경우도 구별합니다.</p>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하고, 원본을 지웠을 때 하드 링크와 심볼릭 링크가 각각 어떻게 되는지 내 말로 설명할 수 있으면 됩니다. 궁금하면 실습 폴더에서 <code>rm config/app.conf</code> 후 <code>cat backup/app.conf.hard</code>로 직접 확인해 보세요. 검사가 끝난 뒤에 해야 합니다.</p>
        <p>다 끝나면 홈의 link-fix로 시작하는 폴더는 휴지통으로 옮겨도 됩니다.</p>
      </section>
    </div>
  </main>;
}
