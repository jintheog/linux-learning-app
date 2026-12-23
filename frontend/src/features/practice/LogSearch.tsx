import { Transcript } from './Transcript';

export function LogSearch() {
  return <main>
    <h1>로그에서 필요한 줄만 찾기: grep, 리다이렉션, 파이프</h1>
    <div className="workspace">
      <section aria-labelledby="streams">
        <h2 id="streams">명령의 입구 하나, 출구 두 개</h2>
        <p>리눅스 명령은 입력을 받는 통로 하나와 결과를 내보내는 통로 두 개를 가지고 있습니다. 평소에는 셋 다 터미널에 연결되어 있어서 구분할 일이 없지만, 결과를 파일에 저장하거나 다른 명령에 넘길 때는 이 구분이 중요해집니다.</p>
        <figure><figcaption>표준 입력, 표준 출력, 표준 오류</figcaption><pre>{`               ┌────────┐ ──1 표준 출력 (정상 결과)──▶ 화면
키보드 ──0 입력──▶│  명령   │
               └────────┘ ──2 표준 오류 (오류 메시지)──▶ 화면`}</pre></figure>
        <table>
          <thead><tr><th>쓰는 법</th><th>하는 일</th></tr></thead>
          <tbody>
            <tr><td><code>명령 &gt; 파일</code></td><td>정상 결과를 파일에 저장. <strong>파일이 있으면 내용을 지우고 새로 씁니다.</strong></td></tr>
            <tr><td><code>명령 &gt;&gt; 파일</code></td><td>정상 결과를 파일 끝에 덧붙이기</td></tr>
            <tr><td><code>명령 2&gt; 파일</code></td><td>오류 메시지만 파일로</td></tr>
            <tr><td><code>명령 2&gt;/dev/null</code></td><td>오류 메시지를 버리기 (<code>/dev/null</code>은 버리는 곳)</td></tr>
            <tr><td><code>명령 &amp;&gt; 파일</code></td><td>정상 결과와 오류를 모두 같은 파일로</td></tr>
            <tr><td><code>명령1 | 명령2</code></td><td>명령1의 정상 결과를 명령2의 입력으로 (파이프)</td></tr>
          </tbody>
        </table>
        <p><code>&gt;</code>와 <code>&gt;&gt;</code>를 헷갈리면 설정 파일이나 보고서가 한순간에 지워집니다. 실무에서 실제로 자주 나는 사고라서, 덧붙이려는 건지 새로 쓰려는 건지 Enter 전에 한 번 더 보는 습관을 들이세요.</p>
        <Transcript title="일반 사용자로 /etc를 뒤지면 오류가 섞여 나옵니다" rows={[
          ['find /etc -name "*.conf" > list.txt', `find: ‘/etc/ssh/sshd_config.d’: Permission denied
find: ‘/etc/sudoers.d’: Permission denied
...`],
          ['find /etc -name "*.conf" > list.txt 2>/dev/null', ''],
        ]}/>
        <p>첫 줄에서 결과는 파일로 갔는데 오류는 여전히 화면에 나왔습니다. 오류는 2번 통로로 나오기 때문입니다. 둘째 줄처럼 <code>2&gt;/dev/null</code>을 붙이면 깨끗한 목록만 남습니다. 오류를 버리는 건 그 오류가 무엇인지 알고 괜찮다고 판단했을 때만 합니다.</p>

        <h2>grep: 원하는 줄만 걸러 내기</h2>
        <p><code>grep 낱말 파일</code>은 그 낱말이 들어 있는 줄만 출력합니다. 로그를 볼 때 가장 많이 쓰는 명령입니다.</p>
        <table>
          <thead><tr><th>옵션</th><th>뜻</th><th>예</th></tr></thead>
          <tbody>
            <tr><td><code>-i</code></td><td>대소문자 무시</td><td><code>grep -i error app.log</code></td></tr>
            <tr><td><code>-v</code></td><td>그 낱말이 <strong>없는</strong> 줄만</td><td><code>grep -v INFO app.log</code></td></tr>
            <tr><td><code>-c</code></td><td>줄 내용 대신 개수만</td><td><code>grep -c ERROR app.log</code></td></tr>
            <tr><td><code>-n</code></td><td>줄 번호도 함께</td><td><code>grep -n ERROR app.log</code></td></tr>
            <tr><td><code>-E</code></td><td>여러 낱말 중 하나 (<code>|</code>로 구분)</td><td><code>grep -E 'ERROR|WARN' app.log</code></td></tr>
          </tbody>
        </table>
        <p>옛 자료의 <code>egrep</code>은 <code>grep -E</code>와 같은 명령인데, 지금 버전에서는 실행할 때마다 “쓰지 말라”는 경고를 냅니다. <code>grep -E</code>를 쓰세요. 검색어에 띄어쓰기나 특수문자가 있으면 따옴표로 묶습니다.</p>

        <h2>파이프로 집계하기</h2>
        <p>작은 명령 여러 개를 <code>|</code>로 이어 붙이면 복잡한 질문에도 답할 수 있습니다. “어느 IP가 가장 많이 접속했나?”는 이렇게 풉니다.</p>
        <Transcript title="한 단계씩 붙여 가며 결과를 확인하세요" rows={[
          ["cut -d' ' -f1 access.log | head -3", '192.168.10.68\n192.168.10.11\n192.168.10.52'],
          ["cut -d' ' -f1 access.log | sort | uniq -c | sort -nr | head -3", '     71 10.0.0.5\n     29 192.168.10.11\n     23 192.168.10.68'],
        ]}/>
        <ul>
          <li><code>cut -d' ' -f1</code>: 띄어쓰기로 칸을 나눠 첫 번째 칸(IP)만</li>
          <li><code>sort</code>: 같은 값끼리 붙도록 정렬</li>
          <li><code>uniq -c</code>: 붙어 있는 같은 줄을 하나로 줄이고 개수를 앞에 표시 (정렬이 먼저 필요합니다)</li>
          <li><code>sort -nr</code>: 숫자(<code>-n</code>) 기준 큰 순서(<code>-r</code>)로</li>
          <li><code>head -3</code>: 위에서 3줄만. <code>wc -l</code>은 줄 수를 셉니다.</li>
        </ul>
        <p>긴 파이프는 한 번에 쓰지 말고, 한 단계씩 붙이며 중간 결과를 눈으로 확인하는 것이 실수를 줄이는 방법입니다.</p>
        <details><summary>sudo로 시스템 파일에 덧붙일 때 (알아 두기)</summary><p><code>sudo echo 내용 &gt;&gt; /etc/파일</code>은 <code>Permission denied</code>가 납니다. <code>sudo</code>는 echo에만 적용되고, <code>&gt;&gt;</code>는 내 권한의 셸이 처리하기 때문입니다. 이럴 때는 <code>echo 내용 | sudo tee -a /etc/파일</code>을 씁니다. <code>tee</code>는 입력을 화면과 파일에 동시에 쓰고, <code>-a</code>는 덧붙이기입니다.</p></details>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">내 VM에서 로그 분석하기</h2>
        <a href="/labs/log-search.sh" download>로그 분석 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>bash ~/log-search.sh setup</code></pre>
        <p>실습 폴더에 웹 서버 접근 로그(<code>access.log</code>), 앱 로그(<code>app.log</code>), 보고서(<code>report.txt</code>)가 생깁니다. 로그 내용은 준비할 때마다 무작위로 바뀝니다. 먼저 <code>head</code>와 <code>less</code>로 로그가 어떻게 생겼는지 보세요.</p>
        <ol>
          <li><code>app.log</code>에서 ERROR 줄만 골라 <code>errors.txt</code>에 저장하세요.</li>
          <li><code>report.txt</code>의 원래 내용은 그대로 두고, 맨 끝에 app.log의 ERROR 줄 <strong>개수</strong>를 덧붙이세요.</li>
          <li><code>/etc</code> 아래에서 이름이 <code>.conf</code>로 끝나는 파일 목록을 <code>conf-list.txt</code>에 저장하세요. 오류 메시지는 섞이면 안 됩니다.</li>
          <li><code>access.log</code>에서 상태 코드가 500인 요청이 몇 개인지 세세요. 상태 코드는 따옴표 뒤의 세 자리 숫자입니다.</li>
          <li><code>access.log</code>에서 요청을 가장 많이 보낸 IP를 찾으세요.</li>
        </ol>
        <details><summary>힌트 1단계 · 어떤 기호를 쓸까</summary><p>1번은 <code>&gt;</code>, 2번은 <code>&gt;&gt;</code>와 <code>grep -c</code>, 3번은 <code>find</code>와 <code>2&gt;/dev/null</code>입니다. 4번은 <code>' 500 '</code>처럼 앞뒤에 띄어쓰기를 넣어야 다른 숫자 속의 500과 구분됩니다. 5번은 왼쪽 파이프 예시와 같습니다.</p></details>
        <details><summary>힌트 2단계 · 명령 예시</summary><pre><code>{"grep ERROR app.log > errors.txt\ngrep -c ERROR app.log >> report.txt\ncat report.txt\nfind /etc -name '*.conf' > conf-list.txt 2>/dev/null\ngrep -c ' 500 ' access.log\ncut -d' ' -f1 access.log | sort | uniq -c | sort -nr | head -1"}</code></pre></details>
        <details><summary>report.txt를 덮어써 버렸어요</summary><p><code>&gt;&gt;</code> 대신 <code>&gt;</code>를 쓴 경우입니다. 실무라면 백업에서 되살려야 하는 사고입니다. 실습에서는 <code>bash ~/log-search.sh setup</code>으로 새 폴더에서 다시 시작하세요.</p></details>
        <h2>결과 확인</h2>
        <pre><code>bash ~/log-search.sh check</code></pre>
        <p>검사기는 세 파일의 내용을 확인한 뒤 4번과 5번의 답을 묻습니다.</p>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하고, <code>&gt;</code>와 <code>&gt;&gt;</code>의 차이, 오류 메시지가 왜 파일로 가지 않았는지 내 말로 설명할 수 있으면 됩니다.</p>
        <p>다음 단원에서는 서비스 로그를 <code>journalctl</code>로 읽는데, 거기서도 오늘 배운 <code>grep</code>과 파이프를 그대로 씁니다. 다 끝나면 홈의 log-search로 시작하는 폴더는 휴지통으로 옮겨도 됩니다.</p>
      </section>
    </div>
  </main>;
}
