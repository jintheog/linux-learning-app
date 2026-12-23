import { Transcript } from './Transcript';

export function FindHelp() {
  return <main>
    <h1>모르는 옵션은 외우지 말고 찾기</h1>
    <div className="workspace">
      <section aria-labelledby="why">
        <h2 id="why">왜 도움말을 먼저 배울까요?</h2>
        <p>리눅스 명령은 옵션이 아주 많아서 현업 엔지니어도 다 외우지 않습니다. 대신 서버 안에 들어 있는 설명서를 빠르게 찾아 읽습니다. 인터넷이 막힌 서버에서도 쓸 수 있고, 지금 설치된 버전에 맞는 내용이라 가장 정확합니다. RHCSA 시험도 인터넷 없이 치르기 때문에 이 능력이 바로 실력이 됩니다.</p>
        <figure><figcaption>상황에 따라 고르는 도움말 세 가지</figcaption><pre>{`명령 이름은 아는데 옵션이 기억 안 남   →  명령 --help   (짧은 요약)
옵션이 정확히 무슨 뜻인지 알고 싶음     →  man 명령      (자세한 설명서)
할 일은 아는데 명령 이름을 모름          →  man -k 낱말   (설명서 검색)`}</pre></figure>

        <h2>--help: 짧은 요약</h2>
        <p>대부분의 명령은 <code>--help</code>를 붙이면 옵션 목록을 출력하고 끝납니다. 목록이 길어 화면을 넘어가면 <code>ls --help | less</code>처럼 뒤에 <code>| less</code>를 붙이세요. 한 화면씩 넘겨 볼 수 있습니다.</p>
        <Transcript title="ls --help 출력의 일부 · 영어로 나옵니다" rows={[
          ['ls --help', `Usage: ls [OPTION]... [FILE]...
  -a, --all                  do not ignore entries starting with .
  -l                         use a long listing format
  -r, --reverse              reverse order while sorting
...`],
        ]}/>
        <p>한 줄의 왼쪽이 옵션, 오른쪽이 설명입니다. <code>-a, --all</code>처럼 짧은 이름과 긴 이름이 함께 있으면 둘 중 아무거나 써도 됩니다. 설명은 영어지만 <em>sort</em>(정렬), <em>size</em>(크기), <em>time</em>(시각) 같은 핵심 낱말만 찾아도 충분합니다.</p>

        <h2>man: 자세한 설명서</h2>
        <p><code>man ls</code>를 입력하면 설명서가 화면 전체에 열립니다. 프롬프트가 사라져 당황하기 쉬운데, 아래 키로 움직이고 <kbd>q</kbd>로 나오면 됩니다.</p>
        <table>
          <thead><tr><th>키</th><th>하는 일</th></tr></thead>
          <tbody>
            <tr><td><kbd>Space</kbd> / <kbd>b</kbd></td><td>한 화면 앞으로 / 뒤로</td></tr>
            <tr><td><kbd>/</kbd>낱말 Enter</td><td>낱말 찾기 (예: <code>/size</code>)</td></tr>
            <tr><td><kbd>n</kbd> / <kbd>N</kbd></td><td>다음 / 이전 찾은 곳</td></tr>
            <tr><td><kbd>q</kbd></td><td>설명서 닫고 프롬프트로 돌아오기</td></tr>
          </tbody>
        </table>
        <p>같은 키가 <code>less</code>에서도 그대로 통합니다. 앞으로 긴 파일이나 로그를 읽을 때 계속 쓰게 됩니다.</p>

        <h2>man -k와 번호(섹션)</h2>
        <p><code>man -k</code>는 설명서 제목과 한 줄 설명에서 낱말을 찾아 줍니다. 결과의 괄호 속 숫자는 섹션입니다. 1은 일반 명령, 5는 설정 파일의 형식, 8은 관리자용 명령입니다. 같은 이름이 여러 섹션에 있을 때는 번호를 붙여 고릅니다.</p>
        <Transcript title="이름이 같은 두 설명서 · 결과는 설치된 패키지에 따라 다릅니다" rows={[
          ['man -k passwd', `passwd (1)           - update user's authentication tokens
passwd (5)           - password file
...`],
          ['man 5 passwd', '(passwd 명령이 아니라 /etc/passwd 파일의 형식 설명이 열립니다)'],
        ]}/>
        <p><code>man passwd</code>만 쓰면 번호가 가장 작은 1번(암호 바꾸는 명령)이 열립니다. 파일 형식이 궁금하면 <code>man 5 passwd</code>처럼 번호를 붙이세요.</p>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">내 VM에서 찾아서 답하기</h2>
        <p>이번 과제는 정답을 이 페이지에 적어 두지 않았습니다. 실습 폴더의 파일 날짜와 크기는 준비할 때마다 무작위로 바뀝니다. VM 안의 도움말과 설명서를 읽어야 풀 수 있습니다.</p>
        <a href="/labs/find-help.sh" download>도움말 찾기 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>bash ~/find-help.sh setup</code></pre>
        <ol>
          <li>스크립트가 출력한 <code>cd</code> 명령으로 실습 폴더에 들어가 <code>ls -l</code>을 실행하세요. 파일 네 개가 보입니다.</li>
          <li><code>ls --help</code>에서 <strong>수정 시각 순</strong>으로 정렬하는 옵션을 찾아, 가장 최근 파일이 맨 위에 오게 목록을 보세요.</li>
          <li>같은 방법으로 <strong>크기 순</strong>으로 정렬하는 옵션을 찾아 가장 큰 파일을 확인하세요.</li>
          <li>명령 이름을 모른다고 가정하고, <code>man -k</code>로 <strong>파일시스템의 사용량과 남은 공간</strong>(file system space)을 보여 주는 명령을 찾으세요.</li>
          <li><code>man 5 passwd</code>에서 <code>/etc/passwd</code> 한 줄의 필드 순서를 읽고, <code>less /etc/passwd</code>에서 내 계정 줄의 마지막 필드를 확인하세요.</li>
        </ol>
        <details><summary>힌트 1단계 · 어떤 낱말을 찾을까</summary><p><code>ls --help | less</code>를 열고 <code>/sort</code>로 정렬 관련 줄을 찾으세요. 시각은 <em>time</em>, 크기는 <em>size</em>가 들어간 줄입니다. 검색어에 띄어쓰기가 있으면 <code>man -k 'file system space'</code>처럼 따옴표로 묶습니다.</p></details>
        <details><summary>힌트 2단계 · 명령 예시</summary><pre><code>{'ls -lt\nls -lS\nman -k \'file system space\'\nman 5 passwd\nless /etc/passwd'}</code></pre><p><code>less</code>에서 <code>/</code> 뒤에 <code>whoami</code>로 확인한 내 계정 이름을 입력하면 내 줄로 이동합니다. 필드는 <code>:</code>로 나뉘어 있습니다.</p></details>
        <details><summary>man -k가 nothing appropriate라고 해요</summary><p>설명서 검색용 색인이 아직 만들어지지 않은 상태입니다. <code>sudo mandb</code>를 한 번 실행해 색인을 만든 뒤 다시 검색하세요. 관리자 암호를 묻는다면 내 계정 암호를 입력합니다.</p></details>

        <h2>결과 확인</h2>
        <p>실습 폴더 안에서 아래 명령을 실행하고, 질문 네 개에 차례로 답하세요. 파일 이름은 <code>log-alpha.txt</code>처럼 확장자까지 적습니다.</p>
        <pre><code>bash ~/find-help.sh check</code></pre>
        <p><strong>성공 확인</strong> 네 문제를 모두 맞히고, 다음에 처음 보는 명령을 만났을 때 <code>--help</code>, <code>man</code>, <code>man -k</code> 중 무엇부터 쓸지 내 말로 설명할 수 있으면 됩니다.</p>
        <p>다 끝나면 홈의 find-help로 시작하는 폴더는 휴지통으로 옮겨도 됩니다.</p>
      </section>
    </div>
  </main>;
}
