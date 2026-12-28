import { Transcript } from './Transcript';

export function PackageInstall() {
  return <main>
    <h1>프로그램 설치와 관리: dnf와 rpm</h1>
    <div className="workspace">
      <section aria-labelledby="what">
        <h2 id="what">패키지와 저장소</h2>
        <p>리눅스 서버에서는 웹에서 설치 파일을 찾아 받는 대신, <strong>패키지</strong>를 <strong>저장소</strong>에서 내려받아 설치합니다.</p>
        <table>
          <thead><tr><th>용어</th><th>뜻</th></tr></thead>
          <tbody>
            <tr><td>패키지 (<code>.rpm</code>)</td><td>프로그램, 설정 파일, 서비스 유닛 파일을 묶은 설치 단위</td></tr>
            <tr><td>저장소 (repository)</td><td>패키지를 모아 둔 서버. CentOS 10의 기본은 <code>baseos</code>(운영체제 기본)와 <code>appstream</code>(웹 서버, 개발 도구 등)</td></tr>
            <tr><td>의존성</td><td>그 패키지가 동작하는 데 필요한 다른 패키지</td></tr>
          </tbody>
        </table>
        <pre>{`dnf install httpd
   ↓ 어느 저장소를 볼까?      /etc/yum.repos.d/*.repo
   ↓ 필요한 것을 모두 계산     httpd + 의존성
   ↓ 내려받고 서명 확인        gpgcheck=1
   ↓ rpm으로 설치             무엇을 했는지 dnf history에 기록`}</pre>
        <p><code>dnf</code>는 저장소에서 찾아 의존성까지 해결하고, <code>rpm</code>은 이미 설치된 패키지를 조사할 때 주로 씁니다. 옛 자료의 <code>yum</code>은 지금은 <code>dnf</code>를 부르는 다른 이름입니다. Ubuntu에서는 같은 일을 <code>apt</code>가 합니다.</p>

        <h2>자주 쓰는 dnf 명령</h2>
        <table>
          <thead><tr><th>하고 싶은 일</th><th>명령</th></tr></thead>
          <tbody>
            <tr><td>이름이나 설명으로 찾기</td><td><code>dnf search 단어</code></td></tr>
            <tr><td>설치 전에 정보 보기</td><td><code>dnf info 패키지</code></td></tr>
            <tr><td>설치 / 삭제</td><td><code>sudo dnf install 패키지</code> / <code>sudo dnf remove 패키지</code></td></tr>
            <tr><td>업데이트할 것이 있나 보기만</td><td><code>dnf check-update</code></td></tr>
            <tr><td>업데이트하기</td><td><code>sudo dnf upgrade 패키지</code> (이름을 빼면 전체)</td></tr>
            <tr><td>이 명령은 어느 패키지에 들어 있나</td><td><code>dnf provides /usr/sbin/semanage</code></td></tr>
            <tr><td>저장소 목록</td><td><code>dnf repolist</code> (꺼진 것까지: <code>--all</code>)</td></tr>
          </tbody>
        </table>
        <p>설치나 삭제를 하면 무엇이 바뀌는지 표로 보여 준 뒤 <code>[y/N]</code>을 묻습니다. <strong>특히 삭제할 때는 Removing 목록을 끝까지 읽으세요.</strong> 그 패키지가 필요한 다른 프로그램까지 함께 지워질 수 있습니다. 운영 서버의 전체 업데이트는 서비스에 영향을 줄 수 있으니, 정해진 점검 시간에 합니다.</p>
        <p>VM이 한국어로 설정되어 있으면 안내 문구가 한국어로 나올 수 있습니다.</p>

        <h2>설치와 실행은 다릅니다</h2>
        <p>CentOS에서는 서비스 패키지를 설치해도 자동으로 켜지지 않습니다. 12단원에서 배운 <code>sudo systemctl enable --now 이름</code>까지 해야 지금 켜지고 재부팅 후에도 켜집니다.</p>

        <h2>설치된 패키지 조사: rpm -q</h2>
        <table>
          <thead><tr><th>질문</th><th>명령</th></tr></thead>
          <tbody>
            <tr><td>설치되어 있나, 버전은?</td><td><code>rpm -q httpd</code></td></tr>
            <tr><td>패키지 → 어떤 파일을 설치했나? (<strong>l</strong>ist)</td><td><code>rpm -ql httpd-core</code></td></tr>
            <tr><td>패키지 → 설정 파일은? (<strong>c</strong>onfig)</td><td><code>rpm -qc openssh-server</code></td></tr>
            <tr><td>파일 → 어느 패키지가 설치했나? (<strong>f</strong>ile)</td><td><code>rpm -qf /etc/ssh/sshd_config</code></td></tr>
          </tbody>
        </table>
        <Transcript title="이 파일은 어느 패키지의 것인가" rows={[
          ['rpm -qf /etc/ssh/sshd_config', 'openssh-server-9.9p1-34.el10.x86_64'],
        ]}/>
        <p>이름은 <code>패키지이름-버전-릴리스.아키텍처</code> 순서입니다. 여기서 패키지 이름은 <code>openssh-server</code>입니다. 처음 보는 서버에서 “이 설정 파일은 뭐지?” 싶을 때 유용합니다.</p>

        <h2>누가 무엇을 설치했나: dnf history</h2>
        <Transcript title="설치 기록" rows={[
          ['dnf history', `ID     | Command line             | Date and time    | Action(s)      | Altered
-------------------------------------------------------------------------------
     2 | install httpd            | 2026-12-28 00:08 | Install        |   14
     1 | ...`],
          ['dnf history info 2', `...
Packages Altered:
    Install httpd-2.4.63-19.el10.x86_64            @appstream
    Install httpd-core-2.4.63-19.el10.x86_64       @appstream
    ...`],
        ]}/>
        <p><code>httpd</code> 하나를 설치했는데 의존성까지 14개가 바뀐 것이 보입니다. <code>sudo dnf history undo 번호</code>로 되돌릴 수도 있지만, 업데이트를 되돌리는 것은 옛 버전이 저장소에 없으면 실패합니다.</p>

        <h2>저장소가 고장 났을 때</h2>
        <Transcript title="저장소 하나 때문에 설치가 모두 실패" rows={[
          ['sudo dnf install httpd', `Errors during downloading metadata for repository 'lab-old':
  - Curl error (37): Could not read a file:// file for file:///srv/lab-old-repo/repodata/repomd.xml ...
Error: Failed to download metadata for repo 'lab-old': Cannot download repomd.xml: ...`],
        ]}/>
        <p>켜져 있는 저장소 중 하나라도 응답하지 않으면, 찾는 패키지가 그곳에 없어도 dnf가 멈출 수 있습니다. 오류의 <code>repo '이름'</code>을 보고 <code>/etc/yum.repos.d/</code>에서 그 이름의 설정을 찾으세요.</p>
        <pre><code>{'[lab-old]                              ← 저장소 ID\nname=Lab old internal repository\nbaseurl=file:///srv/lab-old-repo/      ← 패키지를 가져올 주소\nenabled=1                              ← 1이면 사용, 0이면 사용 안 함\ngpgcheck=1                             ← 서명 확인'}</code></pre>
        <ul>
          <li>더 이상 없는 저장소라면 <code>enabled=0</code>으로 끕니다. 파일을 지우는 것보다 되돌리기 쉽습니다.</li>
          <li><strong>모든</strong> 저장소가 실패하면 저장소가 아니라 내 네트워크나 DNS 문제일 가능성이 큽니다(13단원 점검 순서).</li>
          <li><code>gpgcheck=0</code>이나 <code>--nogpgcheck</code>로 서명 확인을 끄지 마세요. 누가 만든 패키지인지 확인하지 않고 관리자 권한으로 설치하게 됩니다.</li>
        </ul>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">내 VM에 웹 서버 설치하기</h2>
        <p>이 실습은 실제 웹 서버 패키지 <code>httpd</code>를 설치하므로 <strong>인터넷 연결</strong>이 필요합니다. 방화벽은 건드리지 않아 VM 밖에서는 접속되지 않습니다. 이미 <code>httpd</code>가 설치되어 있으면 준비하지 않습니다.</p>
        <a href="/labs/package-install.sh" download>패키지 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>sudo bash ~/package-install.sh setup</code></pre>
        <p><strong>요청</strong> “웹 서버(httpd)를 설치해 주세요. 그런데 이 서버에서는 <code>dnf install</code>이 자꾸 실패해요.”</p>
        <ol>
          <li><code>sudo dnf install httpd</code>를 실행하고, 오류에서 문제가 된 저장소 이름을 찾으세요.</li>
          <li>그 저장소의 설정 파일을 백업한 뒤 <strong>그 저장소만</strong> 끄세요. 나머지 저장소는 켜 두어야 합니다.</li>
          <li><code>httpd</code>를 설치하세요. <code>y</code>를 누르기 전에 무엇이 함께 설치되는지 읽어 보세요.</li>
          <li>지금 실행되고 재부팅 후에도 켜지게 한 뒤, <code>curl -I http://127.0.0.1/</code>로 응답을 확인하세요.</li>
          <li><code>~/pkg-report.txt</code>에 두 가지를 적으세요. <code>/etc/httpd/conf/httpd.conf</code>를 설치한 패키지 이름(<code>config_owner=</code>)과, httpd를 설치한 작업의 dnf history 번호(<code>history_id=</code>)입니다.</li>
        </ol>
        <details><summary><code>403 Forbidden</code>이 나오는데 괜찮나요?</summary><p>지금은 정상입니다. 아직 보여 줄 페이지를 만들지 않아서 기본 안내 화면이 403으로 나옵니다. <code>Server: Apache</code> 줄이 보이면 웹 서버가 응답하고 있는 것입니다.</p></details>
        <details><summary>힌트 1단계 · 어디를 볼까</summary><p>오류의 저장소 이름은 <code>lab-old</code>이고, 설정은 <code>/etc/yum.repos.d/lab-old.repo</code>에 있습니다. <code>enabled</code> 값을 보세요. 설정 파일의 주인은 <code>httpd</code>가 아닐 수도 있으니 짐작하지 말고 <code>rpm</code>으로 확인하세요.</p></details>
        <details><summary>힌트 2단계 · 명령 예시</summary><pre><code>{'sudo dnf install httpd\nsudo cp -p /etc/yum.repos.d/lab-old.repo /etc/yum.repos.d/lab-old.repo.bak\nsudo vi /etc/yum.repos.d/lab-old.repo     # enabled=0\ndnf repolist\nsudo dnf install httpd\nsudo systemctl enable --now httpd\ncurl -I http://127.0.0.1/\nrpm -qf /etc/httpd/conf/httpd.conf\ndnf history\nvi ~/pkg-report.txt'}</code></pre></details>
        <h2>결과 확인</h2>
        <pre><code>bash ~/package-install.sh check</code></pre>
        <p>검사기는 고장 난 저장소만 껐는지, httpd가 설치되어 실행 중이고 자동 시작되는지, 실제로 응답하는지, 보고서의 두 값이 맞는지 확인합니다.</p>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하고, <code>dnf</code>와 <code>rpm</code>을 각각 언제 쓰는지, 설치와 <code>enable --now</code>가 왜 따로인지 내 말로 설명할 수 있으면 됩니다.</p>
        <h2>정리</h2>
        <p>실습 저장소 설정과 백업, <code>httpd</code>와 함께 설치된 의존성, <code>~/pkg-report.txt</code>를 지웁니다. <code>/var/www/html</code>에 직접 만든 파일은 남겨 둡니다.</p>
        <pre><code>sudo bash ~/package-install.sh cleanup</code></pre>
      </section>
    </div>
  </main>;
}
