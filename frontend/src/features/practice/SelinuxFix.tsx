import { Transcript } from './Transcript';

export function SelinuxFix() {
  return <main>
    <h1>권한은 맞는데 거부돼요: SELinux</h1>
    <div className="workspace">
      <section aria-labelledby="what">
        <h2 id="what">SELinux란?</h2>
        <p>6단원의 <code>rwx</code> 권한은 “<strong>누가</strong> 이 파일을 쓸 수 있나”를 정합니다. <strong>SELinux</strong>는 여기에 검사를 하나 더합니다. “<strong>이 프로그램이</strong> 이 파일이나 포트를 건드려도 되나?”입니다.</p>
        <p>웹 서버가 해킹당했다고 생각해 보세요. SELinux가 있으면 공격자가 웹 서버 프로그램을 조종하더라도, 웹 서버에게 허용된 파일과 포트 밖으로 나가기 어렵습니다. root로 실행되는 서비스도 이 검사를 받습니다.</p>
        <pre>{`httpd가 파일을 열려고 함
   ↓ ① rwx 권한 검사      실패하면 거부 (SELinux 기록 없음)
   ↓ ② SELinux 검사       실패하면 거부 + 감사 로그(AVC)에 기록
   ↓ 둘 다 통과해야 열림`}</pre>
        <p>두 경우 모두 프로그램에는 똑같이 <code>Permission denied</code>로 보입니다. 그래서 <strong>rwx가 맞는데도 거부된다면</strong> SELinux를 확인합니다.</p>

        <h2>라벨과 타입</h2>
        <p>SELinux는 프로세스, 파일, 포트에 <strong>라벨</strong>을 붙이고, 어떤 라벨끼리 접근할 수 있는지 정한 <strong>정책</strong>을 따릅니다. 라벨은 <code>-Z</code> 옵션으로 봅니다.</p>
        <Transcript title="라벨 보기" rows={[
          ['ls -Z /srv/lab-site', 'system_u:object_r:var_t:s0 index.html'],
        ]}/>
        <p>네 칸 중 세 번째, <code>_t</code>로 끝나는 <strong>타입</strong>만 보면 됩니다. 여기서는 <code>var_t</code>입니다.</p>
        <table>
          <thead><tr><th>대상</th><th>보는 명령</th><th>웹 서버의 경우</th></tr></thead>
          <tbody>
            <tr><td>프로세스</td><td><code>ps -eZ | grep httpd</code></td><td><code>httpd_t</code></td></tr>
            <tr><td>파일</td><td><code>ls -Z</code> (디렉터리 자체는 <code>ls -dZ</code>)</td><td><code>httpd_sys_content_t</code> (읽기용 웹 파일)</td></tr>
            <tr><td>포트</td><td><code>sudo semanage port -l</code></td><td><code>http_port_t</code> (80, 443 등)</td></tr>
          </tbody>
        </table>
        <p>즉 정책에는 “<code>httpd_t</code>는 <code>httpd_sys_content_t</code> 파일을 읽을 수 있다”는 규칙이 있고, <code>var_t</code> 파일을 읽어도 된다는 규칙은 없습니다.</p>

        <h2>모드</h2>
        <table>
          <thead><tr><th>모드</th><th>막나?</th><th>기록하나?</th><th>쓰임</th></tr></thead>
          <tbody>
            <tr><td><code>Enforcing</code></td><td>예</td><td>예</td><td>기본값. 운영 서버의 정상 상태</td></tr>
            <tr><td><code>Permissive</code></td><td>아니요</td><td>예</td><td>원인이 SELinux인지 잠깐 확인할 때</td></tr>
            <tr><td><code>Disabled</code></td><td>아니요</td><td>아니요</td><td>쓰지 않음</td></tr>
          </tbody>
        </table>
        <ul>
          <li>지금 모드 확인: <code>getenforce</code></li>
          <li>지금만 바꾸기: <code>sudo setenforce 0</code>(Permissive), <code>sudo setenforce 1</code>(Enforcing). 재부팅하면 설정 파일의 값으로 돌아갑니다.</li>
          <li>부팅할 때의 모드: <code>/etc/selinux/config</code>의 <code>SELINUX=</code></li>
        </ul>
        <p>인터넷에는 “안 되면 SELinux를 끄세요”라는 글이 많습니다. 하지만 끄면 그 서비스 하나가 아니라 <strong>서버 전체의 보호</strong>가 사라집니다. 아래처럼 막힌 규칙 하나만 고치는 것이 맞는 해결입니다.</p>
        <details><summary>내 VM이 Disabled로 나와요</summary><p>꺼져 있는 동안 만든 파일에는 라벨이 없을 수 있어서, 바로 Enforcing으로 켜면 부팅에 문제가 생길 수 있습니다. 먼저 <code>/etc/selinux/config</code>를 <code>SELINUX=permissive</code>로 바꾸고 <code>sudo fixfiles -F onboot</code>를 실행한 뒤 재부팅하세요. 부팅하면서 라벨을 다시 붙입니다(시간이 걸립니다). 그다음 <code>enforcing</code>으로 바꾸고 다시 재부팅합니다. 재부팅해도 Disabled라면 커널 옵션으로 끈 것이니 <code>sudo grubby --update-kernel ALL --remove-args selinux</code>로 옵션을 지우세요.</p></details>

        <h2>거부 기록 읽기: ausearch</h2>
        <p>SELinux가 막은 일은 감사 로그에 <strong>AVC</strong>라는 이름으로 남습니다. <code>-ts recent</code>는 최근 10분이라는 뜻입니다.</p>
        <Transcript title="최근 거부 기록 (한 건만, 줄을 나눠 표시)" rows={[
          ['sudo ausearch -m AVC -ts recent', `type=AVC msg=audit(...): avc:  denied  { name_bind }
  for  pid=5299 comm="httpd" src=8090
  scontext=system_u:system_r:httpd_t:s0
  tcontext=system_u:object_r:unreserved_port_t:s0
  tclass=tcp_socket permissive=0`],
        ]}/>
        <table>
          <thead><tr><th>부분</th><th>뜻</th></tr></thead>
          <tbody>
            <tr><td><code>{'{ name_bind }'}</code></td><td>무엇을 하려 했나: 포트 열기. 파일이면 <code>read</code>, <code>getattr</code>(정보 읽기) 등</td></tr>
            <tr><td><code>comm</code>, <code>scontext</code></td><td>누가: <code>httpd</code>, 타입은 <code>httpd_t</code></td></tr>
            <tr><td><code>src</code> 또는 <code>path</code></td><td>어떤 포트 / 파일에</td></tr>
            <tr><td><code>tcontext</code></td><td>그 대상의 타입: <code>unreserved_port_t</code></td></tr>
            <tr><td><code>tclass</code></td><td>대상의 종류: <code>tcp_socket</code>, <code>file</code>, <code>dir</code></td></tr>
          </tbody>
        </table>
        <p>한 문장으로 읽으면 “<code>httpd_t</code>인 httpd가 8090번 포트를 열려고 했는데, 그 포트의 타입이 웹 서버용이 아니라서 막았다”입니다. <code>{'<no matches>'}</code>가 나오면 그 시간에는 기록된 거부가 없는 것입니다.</p>

        <h2>고치는 방법 세 가지</h2>
        <table>
          <thead><tr><th>막힌 것</th><th>해결</th></tr></thead>
          <tbody>
            <tr><td>파일의 타입이 다름</td><td><code>semanage fcontext</code>로 규칙 등록 → <code>restorecon</code>으로 적용</td></tr>
            <tr><td>기본이 아닌 포트를 씀</td><td><code>semanage port</code>로 포트에 타입 추가</td></tr>
            <tr><td>기능 자체가 꺼져 있음</td><td><code>setsebool -P</code>로 스위치(boolean) 켜기</td></tr>
          </tbody>
        </table>
        <p><code>semanage</code>가 없다고 나오면 15단원에서 배운 <code>dnf provides</code>로 패키지를 찾아 설치하세요. <code>policycoreutils-python-utils</code>에 들어 있습니다.</p>

        <h3>1. 파일 타입</h3>
        <pre><code>{"sudo semanage fcontext -a -t httpd_sys_content_t '/srv/shop(/.*)?'\nsudo restorecon -Rv /srv/shop"}</code></pre>
        <p>첫 줄은 “<code>/srv/shop</code>과 그 아래 전부는 이 타입이어야 한다”는 <strong>규칙만</strong> 등록합니다. 실제 파일의 라벨은 두 번째 줄의 <code>restorecon</code>이 규칙대로 바꿉니다. 둘 다 해야 합니다. <code>(/.*)?</code>는 “그 아래 전부”라는 뜻이고, 셸이 해석하지 않도록 작은따옴표로 감쌉니다.</p>
        <p><code>chcon</code>으로도 라벨을 바꿀 수 있지만 규칙은 그대로라서, 누군가 <code>restorecon</code>을 실행하면 원래대로 돌아갑니다. 잠깐 시험할 때만 쓰세요.</p>
        <Transcript title="chcon으로 바꾼 라벨이 풀리는 모습" rows={[
          ['sudo restorecon -Rv /srv/lab-site', 'Relabeled /srv/lab-site from system_u:object_r:httpd_sys_content_t:s0 to system_u:object_r:var_t:s0\n...'],
        ]}/>
        <details><summary>파일을 <code>mv</code>로 옮겼더니 403이 나와요</summary><p>같은 디스크 안에서 <code>mv</code>는 <strong>원래 라벨을 그대로 가져가고</strong>, <code>cp</code>로 새로 만든 파일은 보통 <strong>도착한 디렉터리의 라벨</strong>을 받습니다. 홈에서 만든 파일을 <code>/var/www/html</code>로 <code>mv</code>하면 <code>user_home_t</code>가 남아 웹 서버가 읽지 못합니다. <code>/var/www/html</code>은 이미 규칙이 있으므로 <code>sudo restorecon -Rv /var/www/html</code>만 하면 됩니다.</p></details>

        <h3>2. 포트</h3>
        <pre><code>{'sudo semanage port -l | grep -w http_port_t        # 지금 허용된 포트\nsudo semanage port -a -t http_port_t -p tcp 9443   # 추가'}</code></pre>
        <p>방화벽(13단원)과는 다른 검사입니다. 방화벽은 <strong>밖에서 들어오는 접속</strong>을 막고, SELinux는 <strong>프로그램이 그 포트를 여는 것</strong>을 막습니다. 외부에 서비스하려면 둘 다 열어야 합니다.</p>

        <h3>3. boolean</h3>
        <p>자주 쓰는 기능은 정책에 켜고 끄는 스위치로 준비되어 있습니다. 예를 들어 웹 서버가 다른 서버로 접속하는 것은 기본으로 꺼져 있어서, 리버스 프록시를 만들면 <code>502</code>나 <code>503</code> 오류로 막히곤 합니다.</p>
        <pre><code>{'getsebool -a | grep httpd                          # 목록과 현재 값\nsudo semanage boolean -l | grep httpd              # 설명까지\nsudo setsebool -P httpd_can_network_connect on     # 켜기'}</code></pre>
        <p><code>-P</code>(permanent)를 빼면 재부팅할 때 원래대로 돌아갑니다. 필요한 것보다 넓게 여는 스위치를 켜지 말고, 하려는 일에 맞는 가장 좁은 것을 고르세요.</p>
        <details><summary><code>audit2allow</code>로 정책을 만들라는 글을 봤어요</summary><p>거부 기록을 모두 허용하는 규칙으로 바꿔 주는 도구입니다. 라벨이 틀린 것이 원인인데 이렇게 하면, 웹 서버가 건드리면 안 되는 파일까지 열어 주게 됩니다. 위의 세 가지로 해결되지 않을 때 선배와 상의해서 쓰는 마지막 방법으로 알아만 두세요.</p></details>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">SELinux를 끄지 않고 사이트 살리기</h2>
        <p>이 실습은 실제 <code>httpd</code>를 설치하므로 <strong>인터넷 연결</strong>이 필요합니다. 방화벽은 건드리지 않습니다. <code>httpd</code>가 이미 있으면 준비하지 않으니, 15단원 실습이 남아 있다면 먼저 그쪽을 cleanup 하세요.</p>
        <a href="/labs/selinux-fix.sh" download>SELinux 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>sudo bash ~/selinux-fix.sh setup</code></pre>
        <p><strong>요청</strong> “새 사이트 설정을 넣었더니 httpd가 안 떠요. 설정 문법도 맞고 파일 권한도 맞는데요. 보안 담당자가 SELinux는 끄지 말래요.”</p>
        <p>사이트 설정은 <code>/etc/httpd/conf.d/lab-site.conf</code>, 웹 파일은 <code>/srv/lab-site</code>, 포트는 8090번입니다. 설정은 맞으니 <strong>포트 번호와 파일 위치는 바꾸지 마세요.</strong></p>
        <ol>
          <li><code>getenforce</code>로 모드를 확인하고, <code>systemctl status httpd</code>와 <code>sudo journalctl -u httpd</code>에서 실패 원인을 찾으세요.</li>
          <li><code>sudo ausearch -m AVC -ts recent</code>에서 누가, 무엇을 하려다, 어떤 타입에 막혔는지 읽으세요.</li>
          <li>포트 문제를 고치고 <code>httpd</code>를 시작하세요.</li>
          <li><code>curl http://127.0.0.1:8090/</code>를 실행해 보세요. 이번에는 다른 문제가 보입니다. <code>ls -l</code>과 <code>ls -Z</code>를 비교하고, 거부 기록을 다시 읽으세요.</li>
          <li>재부팅이나 <code>restorecon</code> 뒤에도 유지되는 방법으로 파일 타입을 고치고, 페이지가 오는지 확인하세요.</li>
          <li>개발팀이 다음 주에 이 사이트를 다른 서버의 DB에 연결한다고 합니다. 필요한 boolean의 이름을 찾아 <code>~/selinux-report.txt</code>의 <code>db_boolean=</code> 뒤에 적으세요. 아직 켜지는 마세요.</li>
        </ol>
        <details><summary>httpd 오류 로그에는 <code>search permissions are missing</code>이라고 나와요</summary><p>Apache는 거부당했다는 사실만 알고, SELinux가 막았다는 것은 모릅니다. 그래서 rwx 권한 문제처럼 적습니다. 이 말만 믿고 <code>chmod 777</code>을 해도 해결되지 않고 파일만 위험해집니다. <code>ls -l</code>에서 권한이 맞다면 AVC 기록을 보세요.</p></details>
        <details><summary>힌트 1단계 · 어디를 볼까</summary><p>문제는 두 개이고, 첫 번째를 고쳐야 두 번째가 보입니다. 첫 번째는 8090번 포트가 <code>http_port_t</code>에 없는 것이고, 두 번째는 <code>/srv/lab-site</code>의 타입이 <code>var_t</code>인 것입니다. 정상인 웹 파일의 타입은 <code>matchpathcon /var/www/html/index.html</code>로 볼 수 있습니다.</p></details>
        <details><summary>힌트 2단계 · 명령 예시</summary><pre><code>{"getenforce\nsudo journalctl -u httpd -n 10\nsudo ausearch -m AVC -ts recent\nsudo semanage port -l | grep -w http_port_t\nsudo semanage port -a -t http_port_t -p tcp 8090\nsudo systemctl start httpd\ncurl -I http://127.0.0.1:8090/              # 403\nls -l /srv/lab-site\nls -Z /srv/lab-site\nsudo ausearch -m AVC -ts recent\nsudo semanage fcontext -a -t httpd_sys_content_t '/srv/lab-site(/.*)?'\nsudo restorecon -Rv /srv/lab-site\ncurl http://127.0.0.1:8090/\ngetsebool -a | grep httpd_can_network\nvi ~/selinux-report.txt"}</code></pre></details>
        <h2>결과 확인</h2>
        <pre><code>sudo bash ~/selinux-fix.sh check</code></pre>
        <p>검사기는 SELinux가 지금과 재부팅 후 모두 Enforcing인지, 파일 타입이 규칙으로 등록되어 있는지(<code>chcon</code>만 쓰면 통과하지 못합니다), 페이지가 실제로 오는지, 보고서의 boolean 이름이 맞는지 확인합니다.</p>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하고, rwx 권한과 SELinux의 차이, <code>semanage fcontext</code>와 <code>restorecon</code>이 왜 둘 다 필요한지 내 말로 설명할 수 있으면 됩니다.</p>
        <h2>정리</h2>
        <p>실습용 포트·파일 규칙, 사이트 설정과 웹 파일, <code>httpd</code>와 함께 설치된 의존성, <code>~/selinux-report.txt</code>를 지웁니다. <code>semanage</code> 도구는 계속 쓰므로 남겨 둡니다.</p>
        <pre><code>sudo bash ~/selinux-fix.sh cleanup</code></pre>
      </section>
    </div>
  </main>;
}
