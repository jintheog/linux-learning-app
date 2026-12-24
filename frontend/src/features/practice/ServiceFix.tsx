import { Transcript } from './Transcript';

export function ServiceFix() {
  return <main>
    <h1>서비스가 안 떠요: systemctl과 journalctl</h1>
    <div className="workspace">
      <section aria-labelledby="what">
        <h2 id="what">서비스란?</h2>
        <p>웹 서버, 데이터베이스, SSH 서버처럼 뒤에서 계속 실행되며 요청을 기다리는 프로그램을 <strong>서비스</strong>(또는 데몬)라고 합니다. CentOS에서는 <strong>systemd</strong>가 서비스를 시작하고, 멈추고, 죽으면 기록을 남기고, 부팅할 때 켜 줍니다. 우리는 <code>systemctl</code>로 systemd에게 지시하고, <code>journalctl</code>로 systemd가 모아 둔 로그를 읽습니다.</p>
        <p>systemd는 서비스마다 <strong>유닛 파일</strong>(<code>이름.service</code>)을 읽습니다. 무엇을 실행할지(<code>ExecStart</code>), 부팅의 어느 단계에서 켤지(<code>WantedBy</code>)가 적혀 있습니다. 직접 만든 유닛 파일은 <code>/etc/systemd/system/</code>에 둡니다.</p>

        <h2>지금 상태와 다음 부팅 때 상태는 따로입니다</h2>
        <table>
          <thead><tr><th></th><th>지금 (실행 중인가?)</th><th>부팅할 때 (자동으로 켜지나?)</th></tr></thead>
          <tbody>
            <tr><td>켜기</td><td><code>systemctl start 이름</code></td><td><code>systemctl enable 이름</code></td></tr>
            <tr><td>끄기</td><td><code>systemctl stop 이름</code></td><td><code>systemctl disable 이름</code></td></tr>
            <tr><td>둘 다 한 번에</td><td colSpan={2}><code>systemctl enable --now 이름</code> / <code>systemctl disable --now 이름</code></td></tr>
            <tr><td>확인</td><td><code>systemctl is-active 이름</code></td><td><code>systemctl is-enabled 이름</code></td></tr>
          </tbody>
        </table>
        <p><code>start</code>만 하면 지금은 켜지지만 재부팅하면 꺼져 있습니다. 반대로 <code>enable</code>만 하면 다음 부팅부터 켜지고 지금은 꺼져 있습니다. “재부팅 후에 서비스가 안 떠요”의 흔한 원인입니다. 설정을 바꾼 뒤에는 <code>systemctl restart 이름</code>으로 다시 시작해야 반영됩니다. 시작, 정지, 재시작, enable은 관리자 작업이라 <code>sudo</code>가 필요합니다.</p>

        <h2>status 읽기</h2>
        <Transcript title="실패한 서비스의 상태" rows={[
          ['systemctl status lab-web', `× lab-web.service - Linux Learning App practice web server
     Loaded: loaded (/etc/systemd/system/lab-web.service; disabled; preset: disabled)
     Active: failed (Result: exit-code) since Thu 2026-12-24 10:05:28 KST; 5s ago
    Process: 243 ExecStart=/usr/local/libexec/lab-web/start.sh (code=exited, status=1/FAILURE)
...
Dec 24 10:05:28 server1 start.sh[243]: lab-web: 설정 오류: port 값 '8080;' 은(는) 숫자가 아닙니다 (/etc/lab-web.conf)`],
        ]}/>
        <ul>
          <li><strong>Loaded</strong> 줄: 유닛 파일 위치와 <code>enabled</code>/<code>disabled</code>(부팅 시 자동 시작 여부)</li>
          <li><strong>Active</strong> 줄: 지금 상태. <code>active (running)</code>이면 정상, <code>failed</code>면 실패, <code>inactive (dead)</code>면 꺼져 있음</li>
          <li>맨 아래: 그 서비스의 최근 로그 몇 줄. 원인이 여기서 바로 보이는 경우가 많습니다.</li>
        </ul>
        <p>출력이 화면보다 길면 <code>less</code>처럼 멈춥니다. <kbd>q</kbd>로 나오세요.</p>

        <h2>journalctl: 서비스 로그 읽기</h2>
        <table>
          <thead><tr><th>명령</th><th>보여 주는 것</th></tr></thead>
          <tbody>
            <tr><td><code>journalctl -u 이름</code></td><td>그 서비스의 로그 전체 (오래된 것부터)</td></tr>
            <tr><td><code>journalctl -u 이름 -n 20</code></td><td>마지막 20줄</td></tr>
            <tr><td><code>journalctl -u 이름 -f</code></td><td>새로 생기는 로그를 계속 보여 줌 (Ctrl+C로 종료)</td></tr>
            <tr><td><code>journalctl -u 이름 --since "10 min ago"</code></td><td>최근 10분</td></tr>
            <tr><td><code>journalctl -b -p err</code></td><td>이번 부팅 이후 오류 이상 등급만</td></tr>
          </tbody>
        </table>
        <p>11단원의 <code>grep</code>과 파이프를 그대로 쓸 수 있습니다. 예: <code>journalctl -u lab-web | grep 오류</code>. 아무것도 안 나오면 내 계정에 로그 읽기 권한이 없는 것이니 앞에 <code>sudo</code>를 붙이세요.</p>

        <h2>장애 대응 흐름</h2>
        <pre>{`status로 상태 확인 → 로그에서 원인 찾기 → 백업 후 설정 수정
      ↑                                        ↓
      └──────── 실패하면 다시 ←── restart ──────┘
                                   ↓ 성공하면
                    enable 확인 → 실제 요청으로 확인(curl)`}</pre>
        <p>오류 하나를 고치면 그 뒤에 숨어 있던 다음 오류가 나타나는 일이 흔합니다. 고칠 때마다 재시작하고 로그를 다시 보세요. “실행 중”이라는 표시만 믿지 말고, 마지막에는 실제로 요청을 보내 응답을 확인해야 끝난 것입니다.</p>
        <details><summary>“start request repeated too quickly”가 나와요</summary><p>짧은 시간에 여러 번 실패하면 systemd가 잠시 시작을 막습니다. 설정을 고친 뒤 <code>sudo systemctl reset-failed lab-web</code>으로 실패 기록을 지우고 다시 시작하세요.</p></details>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">내 VM에서 서비스 살리기</h2>
        <p>이 실습은 실습 전용 서비스 <code>lab-web</code>을 실제로 만듭니다. 내 VM 안(127.0.0.1)에서만 응답하고, 방화벽은 건드리지 않습니다. 준비와 정리에는 <code>sudo</code>가 필요합니다.</p>
        <a href="/labs/service-fix.sh" download>서비스 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>sudo bash ~/service-fix.sh setup</code></pre>
        <p><strong>요청</strong> “lab-web 서비스가 안 떠요. 재부팅해도 켜져 있어야 해요.”</p>
        <ol>
          <li><code>systemctl status lab-web</code>으로 지금 상태와 부팅 시 자동 시작 여부를 읽으세요.</li>
          <li><code>journalctl -u lab-web</code>에서 실패 원인을 찾으세요.</li>
          <li>원인이 된 설정 파일을 백업한 뒤 <code>sudo vi</code>로 고치세요(3단원, 8단원).</li>
          <li>서비스를 다시 시작하고 상태를 확인하세요. 또 실패하면 로그를 다시 보세요.</li>
          <li>재부팅해도 켜지도록 설정하세요.</li>
          <li><code>curl http://127.0.0.1:8080/</code>로 페이지가 실제로 오는지 확인하세요.</li>
        </ol>
        <details><summary>힌트 1단계 · 어디가 틀렸나</summary><p>로그에 설정 파일 경로와 문제가 된 값이 나옵니다. 오류는 두 개이고, 첫 번째를 고쳐야 두 번째가 보입니다. 두 번째는 <code>ls /srv/lab-web</code>으로 실제 디렉터리 이름과 비교해 보세요.</p></details>
        <details><summary>힌트 2단계 · 명령 예시</summary><pre><code>{'systemctl status lab-web\njournalctl -u lab-web -n 10\nsudo cp -p /etc/lab-web.conf /etc/lab-web.conf.bak\nsudo vi /etc/lab-web.conf\nsudo systemctl restart lab-web\nsystemctl status lab-web\njournalctl -u lab-web -n 5\nsudo systemctl enable lab-web\ncurl http://127.0.0.1:8080/'}</code></pre></details>
        <h2>결과 확인</h2>
        <pre><code>bash ~/service-fix.sh check</code></pre>
        <p>검사기는 설정 값, 지금 실행 중인지, 부팅 시 자동 시작인지, 그리고 실제로 페이지가 오는지를 모두 확인합니다.</p>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하고, <code>start</code>와 <code>enable</code>의 차이, 서비스 실패 원인을 어디서 찾는지 내 말로 설명할 수 있으면 됩니다. 시간이 있으면 VM을 재부팅한 뒤 <code>systemctl status lab-web</code>으로 정말 켜져 있는지 확인해 보세요.</p>
        <h2>정리</h2>
        <p>서비스를 멈추고 자동 시작을 끈 뒤, 이 실습이 만든 유닛 파일, 설정 파일, 웹 파일과 힌트대로 만든 백업(<code>/etc/lab-web.conf.bak</code>)을 지웁니다.</p>
        <pre><code>sudo bash ~/service-fix.sh cleanup</code></pre>
      </section>
    </div>
  </main>;
}
