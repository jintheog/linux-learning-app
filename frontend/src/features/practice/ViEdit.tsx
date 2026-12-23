export function ViEdit() {
  return <main>
    <h1>vi로 설정 파일 고치기</h1>
    <div className="workspace">
      <section aria-labelledby="why">
        <h2 id="why">왜 vi를 배울까요?</h2>
        <p>서버에는 화면 편집기(GUI)가 없는 경우가 많고, 설정은 대부분 글자 파일로 되어 있습니다. <code>vi</code>는 거의 모든 리눅스 서버에 기본으로 들어 있는 편집기라서, 어떤 서버에 접속해도 설정 파일을 고칠 수 있습니다. 앞으로 서비스, 네트워크, 저장 공간 단원에서 계속 씁니다.</p>
        <p>처음에는 이상하게 느껴집니다. 파일을 열고 글자를 쳐도 입력이 안 되고, 나가는 방법도 보이지 않습니다. vi는 <strong>모드</strong>가 나뉘어 있기 때문입니다. 이것만 알면 어렵지 않습니다.</p>

        <figure><figcaption>vi의 세 가지 모드</figcaption><pre>{`            i, a, o
 ┌──────────┐  ────────▶  ┌──────────┐
 │ 일반 모드 │              │ 입력 모드 │  글자를 입력
 │ (시작)    │  ◀────────  │ -- INSERT --│
 └──────────┘     Esc     └──────────┘
   │    ▲
 : │    │ Enter 또는 Esc
   ▼    │
 ┌──────────────┐
 │ 명령줄 모드   │  :w 저장  :q 종료
 └──────────────┘`}</pre></figure>
        <p>파일을 열면 <strong>일반 모드</strong>입니다. 이때 누르는 키는 글자가 아니라 명령(이동, 삭제 등)입니다. 글을 쓰려면 <kbd>i</kbd>로 <strong>입력 모드</strong>에 들어가고, 다 쓰면 <kbd>Esc</kbd>로 돌아옵니다. 화면 맨 아래에 <code>-- INSERT --</code>가 보이면 입력 모드입니다. 저장이나 종료는 일반 모드에서 <kbd>:</kbd>를 눌러 명령줄에 입력합니다.</p>
        <p><strong>어디에 있는지 모르겠으면 <kbd>Esc</kbd>를 누르세요.</strong> 언제나 일반 모드로 돌아옵니다.</p>

        <h2>꼭 필요한 키</h2>
        <table>
          <thead><tr><th>모드</th><th>키</th><th>하는 일</th></tr></thead>
          <tbody>
            <tr><td rowSpan={3}>일반 → 입력</td><td><kbd>i</kbd></td><td>커서 앞에서 입력 시작</td></tr>
            <tr><td><kbd>a</kbd></td><td>커서 뒤에서 입력 시작</td></tr>
            <tr><td><kbd>o</kbd></td><td>아래에 새 줄을 만들고 입력 시작</td></tr>
            <tr><td rowSpan={6}>일반</td><td>방향키</td><td>커서 이동 (<kbd>h</kbd> <kbd>j</kbd> <kbd>k</kbd> <kbd>l</kbd>도 같음)</td></tr>
            <tr><td><kbd>G</kbd> / <kbd>gg</kbd></td><td>마지막 줄 / 첫 줄로</td></tr>
            <tr><td><kbd>x</kbd></td><td>커서 위 글자 하나 지우기</td></tr>
            <tr><td><kbd>dd</kbd></td><td>현재 줄 통째로 지우기</td></tr>
            <tr><td><kbd>u</kbd></td><td>방금 한 일 되돌리기</td></tr>
            <tr><td><kbd>/</kbd>낱말 Enter</td><td>낱말 찾기, <kbd>n</kbd>으로 다음 (man, less와 같음)</td></tr>
            <tr><td rowSpan={3}>명령줄</td><td><code>:wq</code></td><td>저장하고 나가기</td></tr>
            <tr><td><code>:q!</code></td><td>저장하지 않고 버리고 나가기</td></tr>
            <tr><td><code>:w</code></td><td>저장만 하기</td></tr>
          </tbody>
        </table>

        <h2>자주 막히는 곳</h2>
        <ul>
          <li><strong>키를 눌러도 아무 일이 없어요</strong>: 한글 입력 상태일 수 있습니다. vi 명령은 모두 영문이라 <kbd>한/영</kbd>으로 영문으로 바꾼 뒤 누르세요. 한글을 입력한 뒤에는 Esc를 누르기 전에 영문으로 돌려 두면 편합니다.</li>
          <li><strong><code>E37: No write since last change</code></strong>: 고친 내용을 저장하지 않고 <code>:q</code>로 나가려 했다는 뜻입니다. 저장하려면 <code>:wq</code>, 버리려면 <code>:q!</code>입니다.</li>
          <li><strong>열자마자 <code>Swap file ... already exists</code>가 나와요</strong>: 전에 vi를 제대로 닫지 않았거나 다른 창에 같은 파일이 열려 있습니다. 다른 창에 열려 있으면 <kbd>q</kbd>(Quit)로 나가서 그쪽을 닫으세요. 열린 곳이 없다면 <kbd>d</kbd>(Delete it)로 스왑 파일을 지우고 계속하면 됩니다.</li>
          <li><strong>너무 엉망이 됐어요</strong>: <kbd>Esc</kbd> 후 <code>:q!</code>로 버리고 나오면 파일은 열기 전 그대로입니다. 실무에서도 가장 안전한 탈출구입니다.</li>
        </ul>
        <p>설정 파일을 고치기 전에는 3단원처럼 <code>cp -p</code>로 백업부터 해 두는 습관을 잊지 마세요. 시스템 설정 파일은 <code>sudo vi /etc/...</code>처럼 관리자 권한으로 엽니다.</p>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">내 VM에서 설정 파일 고치기</h2>
        <p>스크립트를 받아 홈 폴더에 두세요. 아래 명령은 실습 폴더에 <code>server.conf</code>를 만듭니다.</p>
        <a href="/labs/vi-edit.sh" download>vi 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>bash ~/vi-edit.sh setup</code></pre>
        <p>출력된 <code>cd</code> 명령으로 들어가 <code>cat server.conf</code>로 지금 내용을 확인한 뒤 <code>vi server.conf</code>로 여세요. 아래 네 가지를 고치고 저장합니다.</p>
        <figure><figcaption>고치기 전과 후</figcaption><pre>{`# 실습용 웹 서비스 설정        # 실습용 웹 서비스 설정
port=8080                ➜    port=9090
log_level=debug          ➜    log_level=info
max_clients=100               max_clients=100
old_option=yes           ➜    (줄 삭제)
                         ➜    timeout=30`}</pre></figure>
        <ol>
          <li>port 값을 <code>9090</code>으로 바꾸세요. 숫자 위로 가서 <kbd>x</kbd>로 지우고 새로 입력합니다. 줄 끝 글자를 다 지우면 커서가 <code>=</code> 위로 옮겨 가므로, 그 <strong>뒤</strong>에 입력하는 <kbd>a</kbd>를 씁니다. <kbd>i</kbd>를 쓰면 <code>=</code> 앞에 들어갑니다.</li>
          <li>log_level 값을 <code>info</code>로 바꾸세요.</li>
          <li><code>old_option=yes</code> 줄을 통째로 지우세요.</li>
          <li>마지막 줄 아래에 <code>timeout=30</code>을 추가하세요.</li>
          <li>저장하고 나온 뒤 <code>cat server.conf</code>로 결과를 확인하세요.</li>
        </ol>
        <details><summary>힌트 · 키 순서 예시</summary><pre><code>{`/8080 Enter     8080으로 이동
xxxx            네 글자 지우기
a 9090 Esc      = 뒤에 9090 입력 후 일반 모드로
/debug Enter    debug로 이동
xxxxx           다섯 글자 지우기
a info Esc      = 뒤에 info 입력
/old Enter      old_option 줄로 이동
dd              줄 삭제
G               마지막 줄로
o timeout=30 Esc  아래에 새 줄 추가
:wq Enter       저장하고 나가기`}</code></pre></details>
        <h2>결과 확인</h2>
        <pre><code>bash ~/vi-edit.sh check</code></pre>
        <p>검사기는 파일 내용을 줄 단위로 확인합니다. vi가 아직 열려 있어서 생긴 스왑 파일(<code>.server.conf.swp</code>)도 찾아 알려 줍니다.</p>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하고, 내가 지금 어느 모드에 있는지 화면만 보고 말할 수 있으며, 실수했을 때 <code>:q!</code>로 빠져나올 수 있으면 됩니다.</p>
        <details><summary>더 연습하고 싶다면</summary><p><code>vimtutor</code>를 입력하면 30분짜리 vi 연습이 열립니다. VM 언어가 한국어라면 한국어로 나옵니다. 명령이 없다고 나오면 <code>sudo dnf install vim-enhanced</code>로 설치하세요.</p></details>
        <p>다 끝나면 홈의 vi-edit로 시작하는 폴더는 휴지통으로 옮겨도 됩니다.</p>
      </section>
    </div>
  </main>;
}
