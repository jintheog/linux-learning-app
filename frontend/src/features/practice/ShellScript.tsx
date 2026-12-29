import { Transcript } from './Transcript';

export function ShellScript() {
  return <main>
    <h1>반복 작업을 파일로: 셸 스크립트</h1>
    <div className="workspace">
      <section aria-labelledby="what">
        <h2 id="what">셸 스크립트란?</h2>
        <p>터미널에 입력하던 명령을 순서대로 적어 둔 텍스트 파일입니다. 매번 같은 순서로 실행되니 실수가 줄고, 21단원의 cron이나 타이머에 맡길 수 있습니다.</p>
        <Transcript title="만들고 실행하기" rows={[
          ['cat hello.sh', `#!/bin/bash
# 첫 스크립트
echo "안녕하세요, $USER"`],
          ['chmod u+x hello.sh'],
          ['./hello.sh', '안녕하세요, student'],
        ]}/>
        <ul>
          <li>첫 줄 <code>#!/bin/bash</code>는 이 파일을 bash로 실행하라는 뜻입니다. 반드시 <strong>맨 첫 줄</strong>이어야 합니다.</li>
          <li>그 밖의 <code>#</code> 뒤는 사람이 읽는 설명입니다.</li>
          <li>실행 권한을 주고(6단원) <code>./이름</code>으로 실행합니다. 현재 폴더는 PATH에 없어서 <code>./</code>를 붙입니다.</li>
        </ul>

        <h2>변수와 따옴표</h2>
        <pre><code>{'limit=10                 # = 앞뒤에 공백 없음!\ntoday=$(date +%F)        # 명령의 결과를 변수에 넣기\necho "$today"            # 꺼낼 때는 $\necho "${limit}줄"        # 바로 뒤에 글자가 붙으면 { }로 구분'}</code></pre>
        <table>
          <thead><tr><th>적는 법</th><th>결과</th></tr></thead>
          <tbody>
            <tr><td><code>"$name"</code> 큰따옴표</td><td>값으로 바뀌고, <strong>공백이 있어도 한 덩어리</strong></td></tr>
            <tr><td><code>'$name'</code> 작은따옴표</td><td>글자 그대로 <code>$name</code></td></tr>
            <tr><td><code>$name</code> 따옴표 없음</td><td>값에 공백이 있으면 여러 개로 쪼개짐</td></tr>
          </tbody>
        </table>
        <p><strong>변수를 쓸 때는 큰따옴표로 감싸는 것을 습관으로 만드세요.</strong> <code>dir="my photos"</code>일 때 <code>rm -r $dir</code>은 <code>my</code>와 <code>photos</code>를 지우려고 합니다. 이런 실수로 엉뚱한 파일이 사라집니다.</p>

        <h2>종료 코드: 성공했나?</h2>
        <p>모든 명령은 끝나면서 숫자를 남깁니다. <strong>0은 성공, 0이 아니면 실패</strong>이고 <code>$?</code>로 봅니다.</p>
        <Transcript title="직전 명령의 결과" rows={[
          ['ls /etc/hosts; echo $?', '/etc/hosts\n0'],
          ['ls /no-such-file; echo $?', `ls: cannot access '/no-such-file': No such file or directory
2`],
        ]}/>
        <p>내 스크립트도 <code>exit 1</code>처럼 알려 줄 수 있습니다. systemd는 이 숫자로 작업이 실패했는지 판단합니다. 실패했는데 0으로 끝나는 백업 스크립트는, 백업이 안 되고 있다는 사실을 아무도 모르게 만듭니다.</p>

        <h2>조건: if</h2>
        <pre><code>{'if [ -d "$dir" ]; then\n  echo "폴더가 있습니다"\nelse\n  echo "폴더가 없습니다: $dir" >&2\nfi'}</code></pre>
        <table>
          <thead><tr><th>조건</th><th>참이 되는 때</th></tr></thead>
          <tbody>
            <tr><td><code>[ -f "$x" ]</code> / <code>[ -d "$x" ]</code></td><td>파일 / 폴더가 있다</td></tr>
            <tr><td><code>[ ! -d "$x" ]</code></td><td>폴더가 <strong>없다</strong> (<code>!</code>는 반대)</td></tr>
            <tr><td><code>[ "$a" = "$b" ]</code></td><td>글자가 같다</td></tr>
            <tr><td><code>[ "$n" -eq 0 ]</code></td><td>숫자가 같다. <code>-gt</code> 크다, <code>-lt</code> 작다, <code>-ge</code> 크거나 같다</td></tr>
          </tbody>
        </table>
        <p><code>[</code>는 사실 명령입니다. 그래서 <strong><code>[</code> 뒤와 <code>]</code> 앞에 공백</strong>이 꼭 있어야 합니다. 명령을 바로 조건으로 쓸 수도 있습니다. <code>if tar -czf ...; then</code>은 “tar가 성공하면”입니다.</p>

        <h2>반복: for</h2>
        <pre><code>{'for file in logs/*; do\n  echo "$file"\ndone'}</code></pre>
        <p><code>logs/*</code>는 <code>logs</code> 안의 항목을 하나씩 넘겨줍니다(숨김 파일은 빠집니다). <code>$(ls logs)</code>를 쓰면 이름 속 공백에서 쪼개지므로 쓰지 마세요.</p>

        <h2>입력 받기: 인자</h2>
        <p><code>./backup.sh shop "my photos"</code>처럼 뒤에 적은 값을 <strong>인자</strong>라고 합니다.</p>
        <table>
          <thead><tr><th>변수</th><th>뜻</th></tr></thead>
          <tbody>
            <tr><td><code>$1</code>, <code>$2</code></td><td>첫 번째, 두 번째 인자</td></tr>
            <tr><td><code>$#</code></td><td>인자의 개수</td></tr>
            <tr><td><code>"$@"</code></td><td>인자 전부. <code>for x in "$@"</code>로 하나씩 꺼냄. 큰따옴표 필수</td></tr>
            <tr><td><code>$0</code></td><td>스크립트 이름</td></tr>
          </tbody>
        </table>

        <h2>고장 났을 때</h2>
        <table>
          <thead><tr><th>오류</th><th>흔한 원인</th></tr></thead>
          <tbody>
            <tr><td><code>limit: command not found</code></td><td><code>=</code> 앞뒤에 공백. <code>limit</code>을 명령으로 읽음</td></tr>
            <tr><td><code>[: missing `]'</code></td><td><code>]</code> 앞에 공백이 없음</td></tr>
            <tr><td><code>[: unary operator expected</code></td><td>변수가 비어 있음. 큰따옴표로 감싸고 왜 비었는지 찾기</td></tr>
            <tr><td><code>Permission denied</code></td><td>실행 권한 없음</td></tr>
            <tr><td><code>cannot execute: required file not found</code></td><td>첫 줄이 틀렸거나, Windows에서 편집해 줄 끝이 바뀜</td></tr>
          </tbody>
        </table>
        <ul>
          <li>오류의 <code>line 7</code>이 줄 번호입니다. <strong>맨 처음 오류부터</strong> 고치세요. 뒤의 오류는 앞의 오류 때문에 생긴 것일 때가 많습니다.</li>
          <li><code>bash -n 파일</code>은 실행하지 않고 문법만 검사합니다. <code>[ ]</code> 안의 실수는 찾지 못합니다.</li>
          <li><code>bash -x 파일</code>은 실행하면서 <strong>변수가 바뀐 실제 명령</strong>을 <code>+</code>와 함께 보여 줍니다. 가장 도움이 됩니다.</li>
        </ul>
        <details><summary>다른 사람의 스크립트에서 <code>set -euo pipefail</code>을 봤어요</summary><p>실수를 일찍 드러내는 설정입니다. <code>-e</code>는 명령이 실패하면 대체로 바로 멈추고, <code>-u</code>는 없는 변수를 쓰면 오류를 내며, <code>pipefail</code>은 파이프 중간의 실패도 실패로 봅니다. 예외가 있어서 만능은 아닙니다. 이번 실습처럼 하나가 실패해도 계속해야 하는 스크립트에서는 직접 확인하는 편이 분명합니다.</p></details>
        <details><summary>터미널을 열 때마다 설정하고 싶어요: ~/.bashrc</summary><p>터미널을 열 때 bash가 읽는 스크립트입니다. <code>alias ll='ls -l'</code> 같은 줄을 적어 두면 늘 쓸 수 있습니다. 고친 뒤 <code>source ~/.bashrc</code>를 하거나 터미널을 새로 여세요. cron은 이 파일을 읽지 않습니다. 21단원에서 PATH가 달랐던 이유 중 하나입니다.</p></details>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">고장 난 스크립트 고치고, 새로 만들기</h2>
        <p>실습은 홈 아래 새 폴더에서만 진행하고 <code>sudo</code>는 쓰지 않습니다.</p>
        <a href="/labs/shell-script.sh" download>셸 스크립트 실습 파일 받기 (.sh · v1)</a>
        <pre><code>bash ~/shell-script.sh setup</code></pre>
        <p>출력된 <code>cd</code> 줄을 입력해 실습 폴더로 들어가세요. 끝까지 이 위치에서 작업합니다.</p>

        <h3>1부 · check-logs.sh 고치기</h3>
        <p><strong>요청</strong> “<code>logs</code> 폴더에서 <strong>10줄이 넘는</strong> 로그를 알려 주는 스크립트인데 오류만 나요.” 고칠 곳은 세 군데입니다.</p>
        <ol>
          <li><code>cat check-logs.sh</code>로 읽고, <code>bash check-logs.sh</code>로 실행해 첫 오류를 보세요.</li>
          <li>오류를 하나 고칠 때마다 다시 실행하세요. 막히면 <code>bash -x</code>를 쓰세요.</li>
          <li><code>my app.log</code>가 하나의 파일로 나오는지 확인하고, 실행 권한을 주세요.</li>
        </ol>
        <pre>{`확인 필요: logs/my app.log (12줄)
확인 필요: logs/web.log (25줄)`}</pre>

        <h3>2부 · backup.sh 만들기</h3>
        <p><strong>요청</strong> “폴더 이름을 여러 개 주면 각각 백업해 주는 스크립트를 만들어 주세요. 나중에 자동으로 돌릴 거라 실패하면 알 수 있어야 해요.”</p>
        <table>
          <thead><tr><th>상황</th><th>해야 할 일</th></tr></thead>
          <tbody>
            <tr><td>폴더를 받음</td><td><code>backup/폴더이름-2026-12-29.tar.gz</code>로 저장 (날짜는 오늘)</td></tr>
            <tr><td>인자가 없음</td><td>사용법을 <strong>표준 오류</strong>로 알리고 <code>exit 1</code></td></tr>
            <tr><td>없는 폴더가 섞임</td><td>그 이름을 표준 오류로 알리고 <strong>나머지는 계속</strong>. 마지막에 종료 코드 1</td></tr>
            <tr><td>모두 성공</td><td>종료 코드 0</td></tr>
          </tbody>
        </table>
        <p>한 번에 다 쓰지 말고, 폴더 하나를 백업하는 것부터 만들어 실행해 보며 늘려 가세요. 경로는 <code>backup/...</code>처럼 상대 경로로 적으세요.</p>
        <pre><code>{'./backup.sh; echo $?\n./backup.sh shop "my photos"; echo $?\n./backup.sh no-such-dir shop; echo $?'}</code></pre>
        <details><summary>힌트 1단계 · 순서 잡기</summary><p>먼저 말로 적어 보세요. ① 인자가 0개면 사용법을 알리고 끝낸다. ② <code>failed=0</code>으로 시작한다. ③ 받은 이름을 하나씩 꺼낸다. ④ 폴더가 아니면 알리고 <code>failed=1</code>로 바꾼 뒤 <code>continue</code>로 다음 차례로 넘어간다. ⑤ 폴더면 <code>tar</code>로 묶는다. ⑥ 마지막에 <code>exit "$failed"</code>로 끝낸다.</p></details>
        <details><summary>힌트 2단계 · 뼈대</summary><pre><code>{'#!/bin/bash\n\nif [ $# -eq 0 ]; then\n  # 사용법을 >&2 로 알리고 끝내기\nfi\n\ntoday=$(date +%F)\nfailed=0\n\nfor dir in "$@"; do\n  if [ ! -d "$dir" ]; then\n    # 오류를 알리고, failed를 바꾸고, continue\n  fi\n  # tar로 묶기\ndone\n\nexit "$failed"'}</code></pre><p>설명만 있고 명령이 없는 <code>if</code>는 문법 오류가 나니, 그 자리를 채운 뒤 실행하세요.</p></details>
        <details><summary>정답 예시 (직접 해 본 뒤에 보세요)</summary>
          <p><code>check-logs.sh</code></p>
          <pre><code>{'#!/bin/bash\n# logs 폴더에서 10줄이 넘는 로그를 찾아 알려 준다.\nlimit=10\n\nfor file in logs/*; do\n  lines=$(wc -l < "$file")\n  if [ "$lines" -gt "$limit" ]; then\n    echo "확인 필요: $file (${lines}줄)"\n  fi\ndone'}</code></pre>
          <p><code>backup.sh</code></p>
          <pre><code>{'#!/bin/bash\n# 사용법: ./backup.sh 폴더 [폴더...]\n\nif [ $# -eq 0 ]; then\n  echo "사용법: $0 폴더 [폴더...]" >&2\n  exit 1\nfi\n\ntoday=$(date +%F)\nfailed=0\n\nfor dir in "$@"; do\n  if [ ! -d "$dir" ]; then\n    echo "폴더가 없습니다: $dir" >&2\n    failed=1\n    continue\n  fi\n  if tar -czf "backup/$dir-$today.tar.gz" "$dir"; then\n    echo "백업 완료: $dir"\n  else\n    echo "백업 실패: $dir" >&2\n    failed=1\n  fi\ndone\n\nexit "$failed"'}</code></pre>
        </details>
        <h2>결과 확인</h2>
        <pre><code>bash ~/shell-script.sh check</code></pre>
        <p>검사기는 두 스크립트를 임시 폴더에 복사해 <strong>다른 이름의 파일로 실제로 실행</strong>해 봅니다. 출력, 만들어진 백업, 종료 코드, 공백이 있는 이름을 모두 확인합니다. 내 폴더의 파일은 바꾸지 않습니다.</p>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하고, 변수를 큰따옴표로 감싸는 이유와 종료 코드가 왜 중요한지 내 말로 설명할 수 있으면 됩니다.</p>
        <p>다 끝나면 홈의 <code>shell-script.</code>로 시작하는 폴더는 휴지통으로 옮겨도 됩니다.</p>
      </section>
    </div>
  </main>;
}
