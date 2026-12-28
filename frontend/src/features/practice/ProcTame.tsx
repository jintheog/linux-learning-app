import { Transcript } from './Transcript';

export function ProcTame() {
  return <main>
    <h1>서버가 느려요: 프로세스 찾고 멈추기</h1>
    <div className="workspace">
      <section aria-labelledby="what">
        <h2 id="what">프로세스란?</h2>
        <p>디스크에 있는 프로그램을 실행하면 <strong>프로세스</strong>가 됩니다. 같은 프로그램을 두 번 실행하면 프로세스도 두 개입니다. 그래서 이름이 아니라 번호로 구분합니다.</p>
        <ul>
          <li><strong>PID</strong>: 프로세스 번호. 실행할 때마다 새로 받습니다.</li>
          <li><strong>PPID</strong>: 나를 실행한 부모 프로세스의 번호. 1번은 12단원에서 배운 <code>systemd</code>입니다.</li>
          <li><strong>소유자</strong>: 실행한 계정. 일반 계정은 자기 프로세스만 멈출 수 있고, 남의 것은 <code>sudo</code>가 필요합니다.</li>
        </ul>

        <h2>지금 상황 보기: top</h2>
        <Transcript title="top 화면 (일부)" rows={[
          ['top', `top - 15:06:43 up 3 days, 2 users,  load average: 1.15, 0.63, 0.21
Tasks: 128 total,   2 running, 126 sleeping,   0 stopped,   0 zombie
MiB Mem :   3654.3 total,   1390.1 free,    890.1 used, ...

  PID USER      PR  NI ... S  %CPU  %MEM     TIME+ COMMAND
  157 student   20   0 ... R 100.0   0.0   0:04.23 lab-rep+
  159 student   20   0 ... S  18.3   0.0   0:00.80 lab-batch`],
        ]}/>
        <table>
          <thead><tr><th>볼 곳</th><th>뜻</th></tr></thead>
          <tbody>
            <tr><td><code>load average</code></td><td>실행 중이거나 차례를 기다리는 작업의 평균 개수. 최근 1분, 5분, 15분 순서</td></tr>
            <tr><td><code>%CPU</code></td><td>CPU <strong>하나</strong>를 100%로 센 값. CPU 여러 개를 쓰면 100을 넘을 수 있음</td></tr>
            <tr><td><code>%MEM</code>, <code>RES</code></td><td>실제로 쓰는 메모리</td></tr>
            <tr><td><code>NI</code></td><td>nice 값(우선순위). 아래에서 설명</td></tr>
            <tr><td><code>S</code></td><td>상태: <code>R</code> 실행 중, <code>S</code> 대기 중, <code>D</code> 디스크 등을 기다리는 중, <code>T</code> 멈춤, <code>Z</code> 좀비</td></tr>
          </tbody>
        </table>
        <p>화면 안에서 <kbd>P</kbd>(대문자)는 CPU 순, <kbd>M</kbd>은 메모리 순, <kbd>q</kbd>는 끝내기입니다.</p>
        <p><strong>load average는 CPU 개수와 비교</strong>해서 읽습니다. <code>nproc</code>가 4인 서버에서 4.0이면 꽉 찬 정도이고, CPU가 1개인데 4.0이면 많이 밀려 있는 것입니다. 1분 값이 15분 값보다 크면 점점 바빠지는 중입니다.</p>

        <h2>목록으로 찾기: ps, pgrep</h2>
        <table>
          <thead><tr><th>하고 싶은 일</th><th>명령</th></tr></thead>
          <tbody>
            <tr><td>전체를 CPU 많이 쓴 순서로</td><td><code>ps aux --sort=-%cpu | head</code></td></tr>
            <tr><td>부모 번호(PPID)까지</td><td><code>ps -ef</code></td></tr>
            <tr><td>이름으로 PID 찾기</td><td><code>pgrep -a 이름</code></td></tr>
            <tr><td>필요한 칸만 골라 보기</td><td><code>ps -o pid,ppid,user,ni,stat,comm -p PID</code></td></tr>
          </tbody>
        </table>
        <p><code>top</code>은 지금 이 순간, <code>ps</code>의 <code>%CPU</code>는 <strong>실행된 뒤 평균</strong>입니다. 그래서 두 숫자가 다를 수 있습니다. <code>ps -ef | grep 이름</code>을 쓰면 <code>grep</code> 자신도 목록에 나오는데, <code>pgrep</code>은 그렇지 않습니다.</p>

        <h2>멈추기: kill</h2>
        <p><code>kill</code>은 프로세스에 <strong>시그널</strong>(신호)을 보냅니다. 이름과 달리 꼭 죽이는 명령은 아닙니다.</p>
        <table>
          <thead><tr><th>명령</th><th>시그널</th><th>뜻</th></tr></thead>
          <tbody>
            <tr><td><code>kill PID</code></td><td>15 TERM</td><td>“정리하고 끝내 주세요.” 프로그램이 파일을 저장하고 임시 파일을 지울 수 있음</td></tr>
            <tr><td><code>kill -9 PID</code></td><td>9 KILL</td><td>커널이 바로 없앰. 프로그램은 정리할 기회가 없음</td></tr>
            <tr><td><kbd>Ctrl</kbd>+<kbd>C</kbd></td><td>2 INT</td><td>내 터미널에서 실행 중인 명령 중단</td></tr>
          </tbody>
        </table>
        <pre>{`무슨 프로세스인지, 꺼도 되는지 확인
   ↓
서비스인가?  ── 예 ──→  systemctl stop
   ↓ 아니요
kill PID  →  몇 초 기다림  →  pgrep으로 확인
                               ↓ 그래도 남아 있으면
                             kill -9 PID`}</pre>
        <p><strong>처음부터 <code>-9</code>를 쓰지 마세요.</strong> 쓰던 데이터가 깨지거나 잠금 파일이 남아 다음 실행이 안 될 수 있습니다. DB라면 큰 사고가 됩니다.</p>
        <p>이름으로 한꺼번에 멈추는 <code>pkill 이름</code>도 있습니다. 이름의 <strong>일부만 같아도</strong> 모두 멈추니, 먼저 같은 이름으로 <code>pgrep -a</code>를 실행해 무엇이 걸리는지 보세요.</p>

        <h2>죽여도 다시 살아난다면</h2>
        <p>PID만 바뀌어 다시 나타난다면 누군가 되살리는 것입니다. 대부분 systemd의 서비스(<code>Restart=always</code>)입니다. <code>systemctl status</code>에 <strong>PID</strong>를 넣으면 어느 서비스 소속인지 알려 줍니다.</p>
        <Transcript title="이 프로세스는 누구의 것인가" rows={[
          ['systemctl status 215', `● lab-sync.service - Linux Learning App retired sync tool
     Loaded: loaded (/etc/systemd/system/lab-sync.service; enabled; preset: disabled)
     Active: active (running) since ...
   Main PID: 215 (lab-sync)`],
        ]}/>
        <p>서비스라면 <code>kill</code>이 아니라 <code>systemctl stop</code>으로 멈추고, 앞으로도 필요 없으면 <code>disable</code>까지 합니다.</p>

        <h2>끄지 않고 양보시키기: nice</h2>
        <p>느리게 하지만 꺼서는 안 되는 작업은 우선순위를 낮춥니다. <strong>nice</strong> 값은 -20부터 19까지이고, <strong>클수록 남에게 양보</strong>합니다. 기본은 0입니다.</p>
        <pre><code>{'nice -n 10 ./백업.sh        # 처음부터 낮은 우선순위로 실행\nrenice -n 10 -p PID         # 실행 중인 것을 낮추기'}</code></pre>
        <p>일반 계정은 자기 프로세스의 값을 <strong>올리는 것만</strong> 할 수 있습니다. 다시 내리려면 <code>sudo</code>가 필요합니다. CPU가 남아돌 때는 값을 바꿔도 사용률이 거의 그대로입니다. 다른 작업과 CPU를 다툴 때 효과가 납니다.</p>

        <details><summary>명령을 뒤에서 실행하기: &amp;, jobs, fg</summary><p>명령 끝에 <code>&amp;</code>를 붙이면 터미널을 돌려받은 채 뒤에서 실행됩니다. <code>jobs</code>로 목록을 보고 <code>fg</code>로 다시 앞으로 가져옵니다. 이미 실행 중이라면 <kbd>Ctrl</kbd>+<kbd>Z</kbd>로 멈춘 뒤 <code>bg</code>로 뒤에서 이어 갑니다. SSH 접속이 끊기면 함께 끝날 수 있으니, 오래 걸리는 작업은 <code>tmux</code> 안에서 하거나 서비스로 만듭니다.</p></details>
        <details><summary>좀비(Z)는 kill이 안 돼요</summary><p>좀비는 이미 끝났는데 부모가 결과를 확인하지 않아 목록에만 남은 프로세스입니다. 이미 죽어 있으니 <code>kill -9</code>도 소용없습니다. CPU나 메모리는 쓰지 않으므로 한두 개는 괜찮습니다. 계속 늘어나면 그 부모 프로그램에 문제가 있는 것이니 PPID를 찾아 담당자에게 알리세요.</p></details>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">느려진 서버 정리하기</h2>
        <p>이름이 <code>lab-</code>으로 시작하는 프로그램 네 개를 내 계정으로 실행합니다. 하나는 CPU를 100% 쓰므로 VM이 조금 느려질 수 있습니다. <strong><code>lab-</code>으로 시작하지 않는 프로세스는 건드리지 마세요.</strong></p>
        <a href="/labs/proc-tame.sh" download>프로세스 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>sudo bash ~/proc-tame.sh setup</code></pre>
        <p><strong>요청</strong> “서버가 느려요. CPU를 잡아먹는 게 뭔지 찾아서 정리해 주세요.” 담당자에게 확인한 내용은 이렇습니다.</p>
        <table>
          <thead><tr><th>프로그램</th><th>담당자의 답</th></tr></thead>
          <tbody>
            <tr><td><code>lab-report</code></td><td>오류로 폭주했어요. 꺼 주세요. 잠금 파일을 쓰니까 정상적으로 끝나야 해요.</td></tr>
            <tr><td><code>lab-stuck</code></td><td>멈춰 버렸어요. 꺼도 돼요.</td></tr>
            <tr><td><code>lab-sync</code></td><td>이제 안 써요. 재부팅해도 안 켜지게 해 주세요.</td></tr>
            <tr><td><code>lab-batch</code></td><td><strong>급여 계산 중이라 절대 끄면 안 돼요.</strong> 다른 작업에 양보하게만 해 주세요. (nice 10)</td></tr>
          </tbody>
        </table>
        <ol>
          <li><code>uptime</code>과 <code>nproc</code>, <code>top</code>으로 얼마나 바쁜지, 무엇이 CPU를 쓰는지 보세요.</li>
          <li><code>pgrep -a lab-</code>으로 네 프로그램의 PID를 확인하세요.</li>
          <li><code>lab-report</code>를 정상적인 방법으로 끝내고, 사라졌는지 확인하세요.</li>
          <li><code>lab-stuck</code>도 같은 방법으로 끝내 보고, 안 되면 다음 방법을 쓰세요.</li>
          <li><code>lab-sync</code>를 끝낸 뒤 몇 초 후 다시 찾아보세요. PID가 어떻게 되었나요? 누가 되살리는지 찾아 제대로 멈추세요.</li>
          <li><code>lab-batch</code>는 끄지 말고 우선순위만 낮춘 뒤 <code>NI</code> 값을 확인하세요.</li>
        </ol>
        <details><summary>힌트 1단계 · 어떤 방법을 쓸까</summary><p>먼저 <code>-9</code> 없이 <code>kill</code>을 하고 몇 초 기다립니다. <code>lab-stuck</code>은 TERM을 무시하니 그때만 <code>-9</code>를 씁니다. <code>lab-sync</code>는 서비스이므로 12단원의 방법으로 멈추고 자동 시작도 끕니다. <code>pkill lab-</code>처럼 넓은 이름을 쓰면 급여 작업까지 꺼집니다.</p></details>
        <details><summary>힌트 2단계 · 명령 예시</summary><pre><code>{'uptime\nnproc\ntop                              # P로 정렬, q로 끝내기\npgrep -a lab-\nkill $(pgrep lab-report)\npgrep -a lab-report              # 아무것도 안 나오면 끝난 것\nkill $(pgrep lab-stuck)\npgrep -a lab-stuck               # 아직 있음\nkill -9 $(pgrep lab-stuck)\nkill $(pgrep lab-sync)\npgrep -a lab-sync                # 새 PID로 다시 나타남\nsystemctl status $(pgrep lab-sync)\nsudo systemctl disable --now lab-sync\nrenice -n 10 -p $(pgrep lab-batch)\nps -o pid,ni,stat,comm -p $(pgrep lab-batch)'}</code></pre><p><code>$(명령)</code>은 그 명령의 결과를 그 자리에 넣으라는 뜻입니다. PID를 직접 적어도 됩니다.</p></details>
        <details><summary>실수로 <code>lab-batch</code>를 껐어요</summary><p>끈 프로세스는 되살릴 수 없습니다. 실무라면 숨기지 말고 바로 담당자에게 알려야 하는 일입니다. 실습에서는 cleanup 후 setup부터 다시 하세요. 재부팅한 경우도 마찬가지입니다.</p></details>
        <h2>결과 확인</h2>
        <pre><code>bash ~/proc-tame.sh check</code></pre>
        <p>검사기는 세 프로그램이 멈췄는지, <code>lab-report</code>가 정상적으로 끝나 잠금 파일을 지웠는지, <code>lab-sync</code>의 자동 시작이 꺼졌는지, <code>lab-batch</code>가 <strong>처음 그 프로세스 그대로</strong> nice 10으로 실행 중인지 확인합니다.</p>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하고, <code>kill</code>과 <code>kill -9</code>의 차이, 죽여도 다시 살아나는 프로세스를 어떻게 멈추는지 내 말로 설명할 수 있으면 됩니다.</p>
        <h2>정리</h2>
        <p>남아 있는 실습 프로그램을 모두 끝내고 <code>lab-sync</code> 서비스와 실습 파일을 지웁니다.</p>
        <pre><code>sudo bash ~/proc-tame.sh cleanup</code></pre>
      </section>
    </div>
  </main>;
}
