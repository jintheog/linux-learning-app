import { Transcript } from './Transcript';

export function SshKey() {
  return <main>
    <h1>비밀번호 없이 안전하게 접속하기: SSH 키</h1>
    <div className="workspace">
      <section aria-labelledby="what">
        <h2 id="what">SSH란?</h2>
        <p>다른 컴퓨터의 터미널을 네트워크 너머로 쓰는 방법입니다. 오가는 내용은 모두 암호화됩니다. 접속하는 쪽 프로그램은 <code>ssh</code>(클라이언트), 접속을 받는 쪽은 <code>sshd</code>(서버, 22번 포트)입니다. 실제 서버는 멀리 있는 경우가 대부분이라, 인프라 업무는 거의 SSH 접속으로 시작합니다.</p>
        <pre><code>ssh 계정@서버주소</code></pre>
        <p>나오려면 <code>exit</code>를 입력하세요. 지금 어느 서버에 있는지는 프롬프트의 <code>계정@호스트</code>로 확인합니다.</p>

        <h2>키는 두 개가 한 쌍입니다</h2>
        <p>비밀번호는 추측하거나 훔칠 수 있습니다. 키 방식에서는 서버에 <strong>공개 키</strong>(자물쇠)를 걸어 두고, 짝이 되는 <strong>개인 키</strong>(열쇠)를 가진 사람만 들어갑니다. 개인 키는 접속할 때도 서버로 보내지 않습니다.</p>
        <table>
          <thead><tr><th></th><th>개인 키</th><th>공개 키</th></tr></thead>
          <tbody>
            <tr><td>파일</td><td><code>~/.ssh/id_ed25519</code></td><td><code>~/.ssh/id_ed25519.pub</code></td></tr>
            <tr><td>두는 곳</td><td>내 컴퓨터에만</td><td>접속할 서버의 <code>~/.ssh/authorized_keys</code></td></tr>
            <tr><td>남에게 줘도 되나</td><td><strong>절대 안 됨</strong> (메신저, Git에도 금지)</td><td>됨</td></tr>
          </tbody>
        </table>
        <pre>{`내 컴퓨터                               서버
개인 키 ──(가진 것을 서명으로 증명)──→ authorized_keys의 공개 키로 확인
                                        → 맞으면 접속 허용`}</pre>

        <h2>키 만들고 등록하기</h2>
        <Transcript title="키 만들기 → 공개 키 등록 → 접속" rows={[
          ['ssh-keygen -t ed25519 -f ~/.ssh/lab_ed25519', `Generating public/private ed25519 key pair.
Enter passphrase for "/home/minji/.ssh/lab_ed25519" (empty for no passphrase):
Enter same passphrase again:
Your identification has been saved in /home/minji/.ssh/lab_ed25519
Your public key has been saved in /home/minji/.ssh/lab_ed25519.pub`],
          ['ssh-copy-id -i ~/.ssh/lab_ed25519.pub labremote@127.0.0.1', `...
labremote@127.0.0.1's password:

Number of key(s) added: 1`],
          ['ssh -i ~/.ssh/lab_ed25519 labremote@127.0.0.1'],
        ]}/>
        <ul>
          <li><code>-t ed25519</code>: 키 종류. 지금 새로 만든다면 이것을 고르면 됩니다.</li>
          <li><code>-f</code>: 저장할 파일 이름. 생략하면 <code>~/.ssh/id_ed25519</code>입니다. 이미 있는 키를 덮어쓰겠냐고 물으면 <code>n</code>으로 멈추세요.</li>
          <li><strong>passphrase</strong>: 개인 키 파일을 잠그는 암호. 실무에서는 거는 것이 좋습니다. 파일을 도둑맞아도 바로 쓰지 못합니다.</li>
          <li><code>ssh-copy-id</code>: 공개 키를 서버의 <code>authorized_keys</code>에 추가합니다. 이때 한 번은 비밀번호가 필요합니다.</li>
        </ul>
        <details><summary>처음 접속할 때 나오는 “authenticity of host …” 질문</summary><p>서버가 처음 보는 상대라 맞는지 묻는 것입니다. <code>yes</code>라고 하면 서버의 지문이 <code>~/.ssh/known_hosts</code>에 저장됩니다. 나중에 <code>REMOTE HOST IDENTIFICATION HAS CHANGED!</code>가 나오면 서버를 새로 설치했거나, 누군가 중간에서 가로채는 것일 수 있습니다. 무조건 지우지 말고 서버 담당자에게 먼저 확인하세요.</p></details>

        <h2>키를 등록했는데도 비밀번호를 물어본다면</h2>
        <p>가장 흔한 원인은 <strong>서버 쪽 권한</strong>입니다. 다른 사용자가 <code>~/.ssh</code>에 쓸 수 있으면 남이 자기 키를 넣을 수 있으므로, sshd는 그 키를 믿지 않습니다. 접속하는 쪽 화면에는 이유가 나오지 않고 <strong>서버의 로그</strong>에만 남습니다.</p>
        <Transcript title="서버에서 거절 이유 찾기" rows={[
          ['sudo journalctl -u sshd -n 20', `... Authentication refused: bad ownership or modes for directory /home/labremote/.ssh`],
        ]}/>
        <table>
          <thead><tr><th>대상</th><th>권한</th></tr></thead>
          <tbody>
            <tr><td><code>~/.ssh</code> 디렉터리</td><td><code>700</code></td></tr>
            <tr><td><code>~/.ssh/authorized_keys</code></td><td><code>600</code></td></tr>
            <tr><td>개인 키</td><td><code>600</code></td></tr>
          </tbody>
        </table>
        <p>접속하는 쪽에서는 <code>ssh -v 계정@서버</code>로 어떤 키를 시도했는지 볼 수 있습니다.</p>

        <h2>접속 정보에 별명 붙이기: ~/.ssh/config</h2>
        <pre><code>{'Host lab-remote\n    HostName 127.0.0.1\n    User labremote\n    IdentityFile ~/.ssh/lab_ed25519'}</code></pre>
        <p>내 컴퓨터의 <code>~/.ssh/config</code>에 이렇게 적으면 <code>ssh lab-remote</code>만으로 접속됩니다. 이 파일의 권한도 <code>600</code>으로 두세요.</p>

        <h2>서버 설정: 비밀번호 로그인 끄기</h2>
        <p>키 접속이 확인되면 비밀번호 로그인을 꺼서 추측 공격을 막습니다. 기본 파일 <code>/etc/ssh/sshd_config</code>를 직접 고치기보다 <code>/etc/ssh/sshd_config.d/</code>에 <code>.conf</code> 파일을 추가하세요. 같은 항목이 여러 번 나오면 <strong>먼저 읽은 값</strong>이 적용되고, 파일은 이름순으로 읽습니다.</p>
        <pre><code>{'Match User labremote\n    PasswordAuthentication no'}</code></pre>
        <p><code>Match User</code>는 아래 설정을 그 계정에만 적용합니다. 이 줄이 없으면 <strong>모든 계정</strong>의 비밀번호 로그인이 꺼집니다.</p>
        <p><strong>나를 서버 밖에 가두지 않는 순서</strong></p>
        <ol>
          <li>키로 접속되는지 먼저 확인합니다.</li>
          <li>지금 접속한 창은 닫지 않고 그대로 둡니다.</li>
          <li><code>sudo sshd -t</code>로 문법을 검사합니다. 아무 출력이 없으면 정상입니다.</li>
          <li><code>sudo systemctl reload sshd</code>로 반영합니다.</li>
          <li><strong>새 창</strong>에서 접속해 봅니다. 안 되면 열어 둔 창에서 되돌립니다.</li>
        </ol>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">내 VM에서 키 접속 만들기</h2>
        <p>VM 한 대로 연습하려고, 실습용 계정 <code>labremote</code>가 원격 서버 역할을 합니다. 평소 쓰는 일반 계정에서 진행하세요. 비밀번호 로그인은 이 계정만 끄며, 내 계정의 SSH 설정은 바꾸지 않습니다.</p>
        <a href="/labs/ssh-key.sh" download>SSH 키 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>sudo bash ~/ssh-key.sh setup</code></pre>
        <p>출력에 나오는 임시 비밀번호를 적어 두세요.</p>
        <p><strong>요청</strong> “labremote 계정에 키로만 접속하게 해 주세요. 키를 등록해도 계속 비밀번호를 물어봐요.”</p>
        <ol>
          <li><code>~/.ssh/lab_ed25519</code>라는 이름으로 ed25519 키를 만드세요. 이번에는 passphrase를 비워 두세요(Enter 두 번).</li>
          <li>공개 키를 <code>labremote@127.0.0.1</code>에 등록하고 키로 접속해 보세요. 아직 비밀번호를 물어볼 것입니다.</li>
          <li>서버 로그에서 이유를 찾아 고치고, 비밀번호 없이 접속되는지 확인하세요.</li>
          <li><code>~/.ssh/config</code>에 <code>lab-remote</code>라는 별명을 만들어 <code>ssh lab-remote</code>로 접속하세요. 파일이 이미 있으면 맨 아래에 추가하세요.</li>
          <li><code>/etc/ssh/sshd_config.d/10-lab-remote.conf</code>를 만들어 <code>labremote</code> 계정만 비밀번호 로그인을 끄세요. 문법 검사 후 반영하세요.</li>
        </ol>
        <details><summary>힌트 1단계 · 왜 계속 비밀번호를 묻나</summary><p>로그의 <code>bad ownership or modes</code> 뒤에 나온 디렉터리의 권한을 보세요. 비밀번호로 <code>labremote</code>에 접속해서 <code>ls -ld ~/.ssh</code>를 실행하면 누구나 쓸 수 있는 <code>777</code>입니다(6단원).</p></details>
        <details><summary>힌트 2단계 · 명령 예시</summary><pre><code>{'ssh-keygen -t ed25519 -f ~/.ssh/lab_ed25519\nssh-copy-id -i ~/.ssh/lab_ed25519.pub labremote@127.0.0.1\nssh -i ~/.ssh/lab_ed25519 labremote@127.0.0.1   # 비밀번호로 들어간 뒤\nchmod 700 ~/.ssh                                # labremote 안에서\nexit\nssh -i ~/.ssh/lab_ed25519 labremote@127.0.0.1   # 이제 바로 접속\nexit\nvi ~/.ssh/config\nchmod 600 ~/.ssh/config\nssh lab-remote\nexit\nsudo vi /etc/ssh/sshd_config.d/10-lab-remote.conf\nsudo sshd -t\nsudo systemctl reload sshd\nssh -o PubkeyAuthentication=no lab-remote       # Permission denied면 성공'}</code></pre></details>
        <details><summary>“Connection reset by 127.0.0.1”이 나와요</summary><p>CentOS 10의 sshd는 접속 실패가 짧은 시간에 쌓이면 그 출발지 주소를 잠시 막습니다. 고장이 아니니 1분쯤 기다렸다가 다시 접속하세요. 비밀번호를 여러 번 틀렸을 때 흔히 나옵니다.</p></details>
        <h2>결과 확인</h2>
        <p>내 키로 직접 접속해 보는 검사라 <code>sudo</code> 없이 실행합니다.</p>
        <pre><code>bash ~/ssh-key.sh check</code></pre>
        <p>검사기는 키로 실제 접속되는지, 별명 설정이 맞는지, <code>labremote</code>의 비밀번호 로그인이 꺼졌는지, 내 계정까지 막지는 않았는지 확인합니다.</p>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하고, 개인 키와 공개 키를 각각 어디에 두는지, 키가 거절된 이유를 어디서 찾는지 내 말로 설명할 수 있으면 됩니다.</p>
        <h2>정리</h2>
        <p><code>labremote</code> 계정과 홈, sshd 추가 설정, <code>lab_ed25519</code> 키, <code>~/.ssh/config</code>의 <code>Host lab-remote</code> 항목을 지웁니다. 다른 키와 설정은 그대로 둡니다. <code>known_hosts</code>에 남는 127.0.0.1 기록은 지우지 않아도 됩니다.</p>
        <pre><code>sudo bash ~/ssh-key.sh cleanup</code></pre>
      </section>
    </div>
  </main>;
}
