import { Transcript } from './Transcript';

export function CronTimer() {
  return <main>
    <h1>정해진 시각에 자동으로: cron과 타이머</h1>
    <div className="workspace">
      <section aria-labelledby="what">
        <h2 id="what">두 가지 방법</h2>
        <p>백업, 로그 정리, 점검처럼 반복하는 일은 서버가 알아서 하게 합니다. 방법은 두 가지이고, 실무에서는 둘 다 만납니다.</p>
        <table>
          <thead><tr><th></th><th>cron</th><th>systemd 타이머</th></tr></thead>
          <tbody>
            <tr><td>설정</td><td>한 줄</td><td>파일 두 개 (<code>.timer</code> + <code>.service</code>)</td></tr>
            <tr><td>로그</td><td>cron 로그에 섞여 있음</td><td><code>journalctl -u 이름</code>으로 따로 봄</td></tr>
            <tr><td>꺼져 있어 놓친 작업</td><td>건너뜀</td><td>켜진 뒤 실행 가능 (<code>Persistent=true</code>)</td></tr>
            <tr><td>지금 시험해 보기</td><td>시각을 바꿔 기다려야 함</td><td><code>systemctl start 이름.service</code></td></tr>
            <tr><td>자주 만나는 곳</td><td>기존 서버 대부분</td><td>새로 만드는 작업, 배포판 기본 작업</td></tr>
          </tbody>
        </table>

        <h2>cron: 다섯 칸으로 시각 적기</h2>
        <pre>{`┌───── 분 (0-59)
│ ┌───── 시 (0-23)
│ │ ┌───── 일 (1-31)
│ │ │ ┌───── 월 (1-12)
│ │ │ │ ┌───── 요일 (0-7, 0과 7은 일요일)
30 2 * * *  명령        매일 새벽 2시 30분`}</pre>
        <table>
          <thead><tr><th>적은 것</th><th>뜻</th></tr></thead>
          <tbody>
            <tr><td><code>* * * * *</code></td><td>매분</td></tr>
            <tr><td><code>*/10 * * * *</code></td><td>10분마다</td></tr>
            <tr><td><code>0 9 * * 1-5</code></td><td>월~금 오전 9시</td></tr>
            <tr><td><code>0 3 1 * *</code></td><td>매월 1일 새벽 3시</td></tr>
          </tbody>
        </table>
        <p>흔한 실수는 <code>* 2 * * *</code>입니다. 2시에 한 번이 아니라 <strong>2시 0분부터 59분까지 매분</strong> 실행됩니다. 한 번만 하려면 분을 꼭 숫자로 적으세요. 시각은 서버의 시간대를 따르니 <code>timedatectl</code>로 확인하세요.</p>

        <h2>어디에 적나</h2>
        <table>
          <thead><tr><th>위치</th><th>특징</th></tr></thead>
          <tbody>
            <tr><td><code>crontab -e</code></td><td>내 계정의 목록을 편집. 내 권한으로 실행. <code>crontab -l</code>로 보기</td></tr>
            <tr><td><code>/etc/cron.d/이름</code></td><td>시스템 작업. 시각 뒤에 <strong>실행할 계정</strong>을 한 칸 더 적음</td></tr>
          </tbody>
        </table>
        <pre><code>{'# crontab -e\n30 2 * * *       /home/student/report.sh\n\n# /etc/cron.d/report  (계정 칸이 있음)\n30 2 * * * root  /usr/local/bin/report.sh'}</code></pre>
        <ul>
          <li><code>crontab -r</code>은 내 목록을 <strong>묻지 않고 전부 지웁니다</strong>. 키보드에서 <code>e</code> 바로 옆이니 조심하세요.</li>
          <li><code>/etc/cron.d</code>에는 백업 사본을 두지 마세요. <code>report.bak</code>도 cron이 읽어 <strong>두 번 실행</strong>할 수 있습니다. 사본은 홈 폴더에 두세요.</li>
        </ul>

        <h2>직접 하면 되는데 cron에서는 안 돼요</h2>
        <p>cron은 내가 로그인한 셸이 아닙니다. 가장 흔한 원인은 <strong><code>PATH</code></strong>입니다. PATH는 명령 이름만 적었을 때 프로그램을 찾아볼 폴더 목록인데, cron의 목록은 아주 짧습니다.</p>
        <Transcript title="cron이 남긴 기록" rows={[
          ['sudo journalctl -u crond -n 3', `CROND[169]: (root) CMD (lab-backup)
CROND[168]: (root) CMDOUT (/bin/sh: line 1: lab-backup: command not found)
CROND[168]: (root) CMDEND (lab-backup)`],
          ['command -v lab-backup', '/usr/local/bin/lab-backup'],
        ]}/>
        <p><code>CMD</code>는 실행한 명령, <code>CMDOUT</code>은 그 명령이 출력한 내용입니다. 해결은 <strong>전체 경로로 적기</strong>입니다. <code>sudo</code>도 PATH가 달라서 <code>sudo lab-backup</code>이 같은 오류로 실패할 수 있습니다.</p>
        <table>
          <thead><tr><th>다른 원인</th><th>확인할 것</th></tr></thead>
          <tbody>
            <tr><td>상대 경로</td><td>cron은 내가 있던 폴더에서 실행하지 않음. 스크립트 안의 파일도 전체 경로로</td></tr>
            <tr><td><code>%</code></td><td>cron 줄에서는 줄바꿈이라는 뜻. <code>date +\%F</code>처럼 쓰거나 스크립트 안에 넣기</td></tr>
            <tr><td>실행 권한 없음</td><td><code>ls -l</code>로 <code>x</code> 확인 (6단원)</td></tr>
            <tr><td>계정 칸 빠짐</td><td><code>/etc/cron.d</code>인데 계정을 안 적음</td></tr>
          </tbody>
        </table>
        <p>메일 프로그램이 있는 서버에서는 출력이 로그 대신 메일로 갈 수 있습니다. 그래서 <code>{'명령 >> /var/log/이름.log 2>&1'}</code>처럼 직접 로그 파일에 남기기도 합니다(11단원).</p>

        <h2>systemd 타이머</h2>
        <p>타이머는 <strong>언제</strong>를, 같은 이름의 서비스는 <strong>무엇을</strong> 맡습니다. <code>report.timer</code>는 따로 적지 않아도 <code>report.service</code>를 실행합니다.</p>
        <pre><code>{'# /etc/systemd/system/report.service\n[Unit]\nDescription=Daily report\n\n[Service]\nType=oneshot                        ← 한 번 실행하고 끝나는 작업\nExecStart=/usr/local/bin/report.sh\n\n# /etc/systemd/system/report.timer\n[Unit]\nDescription=Run daily report\n\n[Timer]\nOnCalendar=*-*-* 02:30              ← 매일 2시 30분\nPersistent=true                     ← 놓쳤으면 켜진 뒤 실행\n\n[Install]\nWantedBy=timers.target'}</code></pre>
        <p>실제 파일에는 화살표 설명을 적지 마세요. 시각은 cron과 다르게 <code>요일 년-월-일 시:분</code> 순서이고, 필요 없는 부분은 생략할 수 있습니다. 적은 시각이 맞는지 미리 물어볼 수 있습니다.</p>
        <Transcript title="언제 실행될지 미리 보기" rows={[
          ['systemd-analyze calendar "Mon..Fri 09:00"', `  Original form: Mon..Fri 09:00
Normalized form: Mon..Fri *-*-* 09:00:00
    Next elapse: Tue 2026-12-29 09:00:00 KST
       From now: ...`],
        ]}/>
        <pre><code>{'sudo systemctl daemon-reload                 # 새 파일 알리기\nsudo systemctl start report.service          # 작업을 지금 시험\njournalctl -u report.service                 # 결과 보기\nsudo systemctl enable --now report.timer     # 예약 켜기 (.timer!)\nsystemctl list-timers                        # 다음 실행 시각'}</code></pre>
        <p><code>enable</code>은 서비스가 아니라 <strong>타이머</strong>에 합니다. 타이머 파일을 고친 뒤에는 <code>daemon-reload</code>와 <code>restart 이름.timer</code>를 하세요.</p>
        <details><summary>한 번만 나중에 실행하고 싶어요</summary><p><code>at</code> 명령을 씁니다. <code>at 23:00</code>을 입력하고 명령을 적은 뒤 <kbd>Ctrl</kbd>+<kbd>D</kbd>로 끝냅니다. <code>atq</code>로 목록을 보고 <code>atrm 번호</code>로 취소합니다. 없으면 <code>sudo dnf install at</code>으로 설치하고 <code>atd</code> 서비스를 켜야 합니다.</p></details>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">안 도는 백업 고치고, 오래된 백업 정리 예약하기</h2>
        <p>20단원의 백업을 자동으로 돌리는 상황입니다. 실습용 폴더 <code>/srv/lab-shop</code>과 <code>/srv/lab-backup</code>만 쓰고, 내 <code>crontab</code>은 건드리지 않습니다.</p>
        <a href="/labs/cron-timer.sh" download>예약 작업 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>sudo bash ~/cron-timer.sh setup</code></pre>
        <p><strong>요청</strong> “백업을 cron에 등록했는데 파일이 안 생겨요. 직접 실행하면 잘 되는데요. 고친 다음 <strong>매일 새벽 2시 30분</strong>에 돌게 해 주세요. 그리고 7일 지난 백업을 지우는 <code>lab-prune.service</code>는 만들어 뒀으니, <strong>매주 일요일 새벽 3시</strong>에 돌도록 타이머를 만들어 주세요. 그 시각에 서버가 꺼져 있었으면 켜진 뒤에라도 실행돼야 해요.”</p>
        <p><strong>1부 · cron 고치기</strong></p>
        <ol>
          <li><code>cat /etc/cron.d/lab-backup</code>으로 작업을 읽고, 1~2분 뒤 <code>sudo journalctl -u crond -n 10</code>에서 실패 원인을 찾으세요.</li>
          <li>명령을 고치세요. 시각은 아직 매분 그대로 둡니다.</li>
          <li>1~2분 기다려 <code>ls -l /srv/lab-backup</code>에 새 파일이 생기는지 확인하세요.</li>
          <li>확인했으면 시각을 매일 새벽 2시 30분으로 바꾸세요.</li>
        </ol>
        <p><strong>2부 · 타이머 만들기</strong></p>
        <ol>
          <li><code>systemctl cat lab-prune.service</code>로 무엇을 하는 서비스인지 읽으세요.</li>
          <li><code>/etc/systemd/system/lab-prune.timer</code>를 만드세요.</li>
          <li>서비스를 직접 한 번 실행해, 7일 지난 백업만 지워지는지 확인하세요.</li>
          <li>타이머를 지금과 재부팅 후 모두 켜지게 하고, 다음 실행 시각을 확인하세요.</li>
        </ol>
        <details><summary>힌트 1단계 · 헷갈리기 쉬운 곳</summary><p>cron 로그의 <code>command not found</code>는 파일이 없다는 뜻이 아니라 cron이 못 찾는다는 뜻입니다. <code>command -v lab-backup</code>으로 전체 경로를 찾으세요. 계정 칸 <code>root</code>는 그대로 둡니다. 타이머의 일요일 3시는 <code>Sun 03:00</code>입니다. <code>enable</code>은 <code>lab-prune.timer</code>에 하세요.</p></details>
        <details><summary>힌트 2단계 · 명령 예시</summary><pre><code>{'cat /etc/cron.d/lab-backup\nsudo journalctl -u crond -n 10\ncommand -v lab-backup\nsudo vi /etc/cron.d/lab-backup\n#   * * * * * root /usr/local/bin/lab-backup\nsleep 70; ls -l /srv/lab-backup\nsudo vi /etc/cron.d/lab-backup\n#   30 2 * * * root /usr/local/bin/lab-backup\n\nsystemctl cat lab-prune.service\nsudo vi /etc/systemd/system/lab-prune.timer\n#   [Unit]\n#   Description=Weekly backup cleanup\n#\n#   [Timer]\n#   OnCalendar=Sun 03:00\n#   Persistent=true\n#\n#   [Install]\n#   WantedBy=timers.target\nsystemd-analyze calendar "Sun 03:00"\nsudo systemctl daemon-reload\nsudo systemctl start lab-prune.service\nsudo journalctl -u lab-prune.service -n 5\nls -l /srv/lab-backup\nsudo systemctl enable --now lab-prune.timer\nsystemctl list-timers lab-prune.timer'}</code></pre><p>타이머 파일을 만들 때 줄 앞의 <code>#</code>은 빼고 적으세요.</p></details>
        <h2>결과 확인</h2>
        <pre><code>bash ~/cron-timer.sh check</code></pre>
        <p>검사기는 cron 줄의 시각, 계정, 경로와 새 백업이 실제로 생겼는지, 타이머의 시각, <code>Persistent</code>, 켜짐 상태, 오래된 백업만 지워졌는지 확인합니다.</p>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하고, 직접 실행하면 되는 명령이 cron에서 실패하는 이유와, 타이머와 서비스가 각각 무엇을 맡는지 내 말로 설명할 수 있으면 됩니다.</p>
        <h2>정리</h2>
        <p>실습용 cron 작업, 타이머와 서비스, 스크립트, <code>/srv/lab-shop</code>과 <code>/srv/lab-backup</code>을 지웁니다.</p>
        <pre><code>sudo bash ~/cron-timer.sh cleanup</code></pre>
      </section>
    </div>
  </main>;
}
