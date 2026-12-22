import { Transcript } from './Transcript';

export function BackupTidy() {
  return <main>
    <h1>바꾸기 전에 백업하고, 작업 폴더 정리하기</h1>
    <div className="workspace">
      <section aria-labelledby="why">
        <h2 id="why">왜 먼저 백업할까요?</h2>
        <p>실무에서 설정 파일을 고치기 전에는 원본을 먼저 복사해 둡니다. 수정이 잘못되면 사본으로 바로 되돌릴 수 있기 때문입니다. 이번 단원에서는 백업 폴더를 만들고, 설정 파일을 백업하고, 오래된 로그는 옮기고, 필요 없는 파일은 지웁니다.</p>
        <figure><figcaption>준비 직후와 작업이 끝난 뒤의 실습 폴더</figcaption><pre>{`준비 직후              작업 후
app.conf               app.conf
old.log                backup/
notes.tmp              └── app.conf.orig   ← 원본과 같은 사본
                       logs/
                       └── old.log         ← 옮겨 온 파일
                                           (notes.tmp는 삭제)`}</pre></figure>
        <h2>새로 쓰는 명령 네 가지</h2>
        <ul>
          <li><code>mkdir 이름</code>: 디렉터리를 만듭니다. <code>mkdir -p a/b</code>는 중간 폴더까지 한 번에 만들고, 이미 있어도 오류를 내지 않습니다.</li>
          <li><code>cp -p 원본 사본</code>: 복사하면서 수정 시각과 권한을 그대로 둡니다. 그냥 <code>cp</code>로 복사하면 사본의 수정 시각이 지금 시각으로 바뀌어, 나중에 언제 받은 원본인지 알 수 없습니다.</li>
          <li><code>mv 원본 목적지</code>: 파일을 옮깁니다. 원래 자리에는 남지 않습니다. 같은 폴더에서 이름만 바꿀 때도 <code>mv</code>를 씁니다.</li>
          <li><code>rm 파일</code>: 파일을 지웁니다. 터미널에는 휴지통이 없어서 되돌릴 수 없습니다. <code>rm -i</code>는 지우기 전에 한 번 더 묻습니다.</li>
        </ul>
        <Transcript title="ls -l로 수정 시각 비교하기 · 한국어 설정이면 날짜와 질문이 한국어로 나옵니다" rows={[
          ['ls -l app.conf', '-rw-r--r--. 1 minji minji 25 Jan  1  2026 app.conf'],
          ['cp app.conf plain-copy', ''],
          ['ls -l plain-copy', '-rw-r--r--. 1 minji minji 25 Dec 22 14:10 plain-copy'],
          ['rm -i plain-copy', "rm: remove regular file 'plain-copy'? y"],
        ]}/>
        <p><code>ls -l</code>은 한 줄에 파일 하나씩 자세히 보여 줍니다. 앞에서부터 권한, 링크 수, 소유자, 그룹, 크기, 수정 시각, 이름입니다. 권한은 뒤 단원에서 자세히 배웁니다. 지금은 날짜와 이름만 보면 됩니다. 6개월이 지난 파일은 시각 대신 연도가 보입니다. 그냥 <code>cp</code>로 만든 사본은 오늘 날짜와 시각이 되었습니다. <code>rm -i</code>의 질문에는 <kbd>y</kbd>를 입력하고 Enter를 누르면 지워지고, 다른 글자를 입력하면 지우지 않습니다.</p>
        <p><strong>확인 → 실행 → 확인</strong> 명령을 실행하기 전에 <code>ls</code>로 지금 상태를 보고, 실행한 뒤에 다시 <code>ls</code>로 바뀐 점을 확인하세요. 실무에서 늘 쓰는 습관입니다. 특히 <code>rm</code> 앞에서는 지울 이름이 정확한지 먼저 확인합니다.</p>
      </section>
      <section aria-labelledby="task">
        <h2 id="task">내 VM에서 정리하기</h2>
        <p>스크립트를 받아 CentOS 홈 폴더에 복사하세요. 2단원과 같은 방법입니다. 아래 명령은 홈에 새 실습 폴더를 만들고 파일 세 개를 준비합니다. 실습은 이 폴더 안에서만 진행되므로 다른 파일에는 영향이 없습니다.</p>
        <a href="/labs/backup-tidy.sh" download>백업·정리 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>bash ~/backup-tidy.sh setup</code></pre>
        <ol>
          <li>스크립트가 출력한 <code>cd</code> 명령을 입력하고, <code>ls -l</code>로 파일 세 개와 수정 시각을 확인하세요.</li>
          <li><code>backup</code> 디렉터리를 만들고, 그 안에 <code>app.conf</code>의 사본을 <code>app.conf.orig</code>라는 이름으로 만드세요. 사본의 수정 시각이 원본과 같아야 합니다.</li>
          <li><code>logs</code> 디렉터리를 만들고 <code>old.log</code>를 그 안으로 옮기세요.</li>
          <li><code>notes.tmp</code>를 지우세요. 지우기 전에 한 번 더 묻도록 해 보세요.</li>
        </ol>
        <details><summary>막히면 펼쳐 보기 · 명령 예시</summary><pre><code>{'mkdir backup logs\ncp -p app.conf backup/app.conf.orig\nmv old.log logs/\nrm -i notes.tmp\nls -l . backup logs'}</code></pre></details>
        <details><summary>No such file or directory가 나와요</summary><p>현재 위치에 그 이름이 없다는 뜻입니다. <code>pwd</code>로 backup-tidy 실습 폴더 안인지, <code>ls</code>로 이름의 철자가 맞는지 확인하세요. 디렉터리를 만들기 전에 그 안으로 복사하려고 해도 이 오류가 납니다.</p></details>
        <h2>결과 확인</h2>
        <p>실습 폴더(backup이나 logs 안이 아니라 그 위)에서 아래 명령을 실행하세요. 검사기는 백업 사본의 내용과 수정 시각, 옮긴 로그, 지운 파일을 모두 확인하고, 남은 항목을 한 번에 알려 줍니다.</p>
        <pre><code>bash ~/backup-tidy.sh check</code></pre>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하고, <code>cp</code>와 <code>cp -p</code>, 복사와 이동의 차이를 내 말로 설명할 수 있으면 됩니다.</p>
        <p>실습 폴더는 홈의 backup-tidy로 시작하는 폴더입니다. 다 끝나면 파일 관리자에서 휴지통으로 옮겨도 됩니다.</p>
      </section>
    </div>
  </main>;
}
