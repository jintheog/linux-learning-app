import { Transcript } from './Transcript';

export function TeamShare() {
  return <main>
    <h1>동료가 공유 폴더를 못 읽어요: 사용자, 그룹, 소유자</h1>
    <div className="workspace">
      <section aria-labelledby="who">
        <h2 id="who">리눅스는 “누가”를 어떻게 구분할까요?</h2>
        <p>서버에는 사람 계정만 있는 게 아닙니다. 웹 서버, 데이터베이스 같은 프로그램도 각자 계정으로 실행됩니다. 계정마다 할 수 있는 일을 나눠 두면 하나가 뚫려도 피해가 그 계정 범위에서 멈춥니다.</p>
        <ul>
          <li><strong>사용자</strong>: <code>/etc/passwd</code>에 한 줄씩 적혀 있습니다(4단원에서 읽어 본 파일). 번호(UID)로 구분하고 0번이 root입니다.</li>
          <li><strong>그룹</strong>: 여러 사용자를 묶는 이름입니다. <code>/etc/group</code>에 있습니다. 사용자는 기본 그룹 하나와 보조 그룹 여러 개에 속할 수 있습니다.</li>
          <li><strong>소유자와 그룹</strong>: 모든 파일에는 소유자 한 명과 그룹 하나가 붙어 있습니다. 6단원에서 본 권한 세 묶음(소유자, 그룹, 그 밖)이 바로 이 둘을 기준으로 적용됩니다.</li>
        </ul>
        <Transcript title="id: 누구이고 어느 그룹에 속했는지" rows={[
          ['id', 'uid=1000(minji) gid=1000(minji) groups=1000(minji),10(wheel)'],
          ['id labdev', 'uid=1001(labdev) gid=1002(labdev) groups=1002(labdev),1001(labteam)'],
        ]}/>
        <p>CentOS는 사용자를 만들면 같은 이름의 기본 그룹도 함께 만듭니다. 그래서 minji의 기본 그룹은 minji입니다. <code>wheel</code>은 <code>sudo</code>를 쓸 수 있는 관리자 그룹입니다.</p>

        <h2>root로 로그인하지 않고 sudo 쓰기</h2>
        <p>root는 모든 권한 검사를 건너뛰어서 실수 한 번이 서버 전체에 영향을 줍니다. 실무에서는 내 계정으로 로그인하고, 관리자 권한이 필요한 명령에만 앞에 <code>sudo</code>를 붙입니다. 암호를 물으면 root 암호가 아니라 <strong>내 계정 암호</strong>를 입력합니다. 누가 언제 무엇을 했는지 기록도 남습니다.</p>
        <details><summary>“is not in the sudoers file”이 나와요</summary><p>내 계정이 wheel 그룹에 없다는 뜻입니다. 설치할 때 사용자에게 관리자 권한(wheel 그룹)을 주지 않으면 이렇게 됩니다. 설치 때 root 암호를 정했다면 <code>su -</code>로 root가 되어 <code>usermod -aG wheel 내계정</code>을 실행하고, <code>exit</code>로 나온 뒤 로그아웃했다가 다시 로그인하세요.</p></details>

        <h2>이번에 쓰는 명령</h2>
        <table>
          <thead><tr><th>명령</th><th>하는 일</th></tr></thead>
          <tbody>
            <tr><td><code>sudo groupadd 그룹</code></td><td>그룹 만들기</td></tr>
            <tr><td><code>sudo useradd -m 사용자</code></td><td>사용자 만들기 (<code>-m</code>: 홈 디렉터리도 생성)</td></tr>
            <tr><td><code>sudo usermod -aG 그룹 사용자</code></td><td>보조 그룹에 더하기</td></tr>
            <tr><td><code>sudo chown 사용자:그룹 경로</code></td><td>소유자와 그룹 바꾸기 (<code>:그룹</code>만 쓰면 그룹만, <code>-R</code>은 안쪽까지 모두)</td></tr>
            <tr><td><code>sudo -u 사용자 명령</code></td><td>다른 사용자로 명령을 실행해 결과 확인</td></tr>
          </tbody>
        </table>
        <p><strong><code>-aG</code>에서 <code>a</code>를 빼면 안 됩니다.</strong> <code>usermod -G</code>만 쓰면 “더하기”가 아니라 “이 그룹들로 바꾸기”가 되어, 원래 속해 있던 보조 그룹(예: wheel)에서 빠집니다. 내 계정에 실수하면 sudo를 잃을 수도 있습니다.</p>
        <p>옛 자료에는 <code>chown user.group</code>처럼 점을 쓰는 형식이 나옵니다. 지금은 콜론(<code>user:group</code>)을 씁니다. 또 내 계정을 새 그룹에 넣으면 <strong>다시 로그인해야</strong> 지금 터미널에 반영됩니다. 이번 실습에서 다른 사용자로 확인하는 이유이기도 합니다.</p>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">내 VM에서 팀 공유 폴더 열어 주기</h2>
        <p><strong>상황</strong> 새로 온 동료 labdev가 팀 공지가 있는 <code>/srv/lab-share</code>를 읽어야 합니다. 지금은 root만 읽을 수 있습니다. 공지는 팀(labteam)만 <strong>읽을 수</strong> 있어야 하고, 고치거나 팀 밖 사람이 보면 안 됩니다.</p>
        <p>이 실습은 실제로 사용자와 그룹을 만들기 때문에 준비·검사·정리에 모두 <code>sudo</code>가 필요합니다. 이름은 실습 전용(labdev, labteam, /srv/lab-share)이고, 정리 명령은 이 실습이 만든 것만 지웁니다.</p>
        <a href="/labs/team-share.sh" download>팀 공유 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>sudo bash ~/team-share.sh setup</code></pre>
        <ol>
          <li><code>ls -ld /srv/lab-share</code>로 소유자, 그룹, 권한을 읽고, <code>ls /srv/lab-share</code>가 왜 거부되는지 설명해 보세요.</li>
          <li>labteam 그룹과 labdev 사용자를 만들고, labdev를 labteam에 더하세요. <code>id labdev</code>로 확인합니다.</li>
          <li>폴더와 그 안의 파일의 <strong>그룹</strong>을 labteam으로 바꾸세요. 소유자는 root 그대로 둡니다.</li>
          <li>그룹은 폴더에 들어가서 공지를 읽을 수만 있게, 그 밖의 사용자는 아무것도 못 하게 권한을 정하세요.</li>
          <li><code>sudo -u labdev cat /srv/lab-share/notice.txt</code>로 labdev 입장에서 공지가 보이는지 확인하세요.</li>
        </ol>
        <details><summary>힌트 1단계 · 필요한 권한</summary><p>디렉터리는 그룹에 <code>r-x</code>(들어가서 목록 보기), 파일은 그룹에 <code>r--</code>(읽기만)이 필요합니다. 그 밖의 사용자는 둘 다 <code>---</code>입니다. 숫자로 바꿔 보세요.</p></details>
        <details><summary>힌트 2단계 · 명령 예시</summary><pre><code>{'sudo groupadd labteam\nsudo useradd -m labdev\nsudo usermod -aG labteam labdev\nid labdev\nsudo chown -R :labteam /srv/lab-share\nsudo chmod 750 /srv/lab-share\nsudo chmod 640 /srv/lab-share/notice.txt\nsudo ls -la /srv/lab-share\nsudo -u labdev cat /srv/lab-share/notice.txt'}</code></pre></details>
        <h2>결과 확인</h2>
        <pre><code>sudo bash ~/team-share.sh check</code></pre>
        <p>검사기는 설정 값만 보지 않고, 실제로 labdev로 공지를 읽어 보고, 고칠 수 없는지, 팀 밖 사용자(nobody)는 못 읽는지까지 시험합니다.</p>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하고, 왜 소유자 대신 그룹을 바꿨는지, <code>-aG</code>의 <code>a</code>가 왜 중요한지 내 말로 설명할 수 있으면 됩니다.</p>
        <h2>정리</h2>
        <p>실습이 끝나면 만든 사용자, 그룹, 폴더를 지우세요. 다시 처음부터 해 보고 싶을 때도 정리한 뒤 <code>setup</code>을 실행합니다.</p>
        <pre><code>sudo bash ~/team-share.sh cleanup</code></pre>
      </section>
    </div>
  </main>;
}
