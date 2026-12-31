import { Transcript } from './Transcript';

export function NfsShare() {
  return <main>
    <h1>다른 서버의 폴더를 내 것처럼: NFS와 autofs</h1>
    <div className="workspace">
      <section aria-labelledby="what">
        <h2 id="what">NFS란?</h2>
        <p>웹 서버 세 대가 같은 이미지 파일을 써야 한다면, 각각 복사해 두는 대신 한곳에 두고 함께 쓰는 편이 낫습니다. <strong>NFS</strong>(Network File System)는 다른 서버의 폴더를 네트워크로 마운트해 내 폴더처럼 쓰는 방법입니다. 리눅스 서버끼리 가장 흔하게 씁니다. Windows PC와 나눌 때는 보통 SMB(Samba)를 씁니다.</p>
        <pre>{`파일 서버 (nas)                     클라이언트 (web1, web2 ...)
/srv/share  ──공유(export)──→  네트워크  ──→  /mnt/share 에 마운트
/etc/exports                                 /etc/fstab 또는 autofs`}</pre>

        <h2>서버: 무엇을 누구에게</h2>
        <p>공유할 폴더는 <code>/etc/exports</code>나 <code>/etc/exports.d/이름.exports</code>에 적습니다.</p>
        <pre><code>{'/srv/share   web1(rw,sync)   192.168.0.0/24(ro,sync)\n# 폴더        받을 곳(옵션)     받을 곳(옵션)'}</code></pre>
        <table>
          <thead><tr><th>옵션</th><th>뜻</th></tr></thead>
          <tbody>
            <tr><td><code>ro</code> / <code>rw</code></td><td>읽기만 / 읽고 쓰기</td></tr>
            <tr><td><code>sync</code></td><td>디스크에 쓴 뒤 완료라고 답함. 안전한 기본값</td></tr>
            <tr><td><code>root_squash</code></td><td>기본값. 클라이언트의 root를 권한 없는 계정으로 취급</td></tr>
          </tbody>
        </table>
        <ul>
          <li><strong>받을 곳과 괄호 사이에 공백을 넣지 마세요.</strong> <code>web1 (rw)</code>는 web1에는 기본값으로, <strong>나머지 모든 컴퓨터에 rw로</strong> 공유하라는 뜻이 됩니다. <code>exportfs -ra</code>가 <code>No host name given</code>이라고 경고하면 이 실수입니다.</li>
          <li><code>no_root_squash</code>를 넣으면 다른 서버의 root가 이 폴더에서도 root가 됩니다. 이유 없이 쓰지 마세요.</li>
          <li>고친 뒤에는 <code>sudo exportfs -ra</code>로 적용하고 <code>sudo exportfs -v</code>로 지금 공유 상태를 봅니다.</li>
        </ul>
        <pre><code>{'sudo dnf install nfs-utils\nsudo systemctl enable --now nfs-server\nsudo firewall-cmd --permanent --add-service=nfs     # 13단원\nsudo firewall-cmd --reload'}</code></pre>

        <h2>클라이언트: 붙이기</h2>
        <Transcript title="공유 목록 보고 마운트하기" rows={[
          ['showmount -e lab-nas', `Export list for lab-nas:
/srv/lab-nfs/projects/db  lab-nas
/srv/lab-nfs/projects/web lab-nas
/srv/lab-nfs/share        lab-nas`],
          ['sudo mount -t nfs lab-nas:/srv/lab-nfs/share /mnt/lab-share'],
        ]}/>
        <p>17단원의 마운트와 같고, 장치 이름 자리에 <code>서버:경로</code>를 적는 것만 다릅니다. <code>showmount</code>는 서버의 방화벽이 <code>mountd</code>와 <code>rpc-bind</code>도 허용해야 동작합니다. 목록이 안 보여도 마운트는 될 수 있습니다.</p>
        <p>재부팅 후에도 붙이려면 <code>/etc/fstab</code>에 적습니다.</p>
        <pre><code>{'nas:/srv/share  /mnt/share  nfs  defaults,_netdev,nofail  0  0'}</code></pre>
        <ul>
          <li><code>_netdev</code>: 네트워크가 필요한 마운트이니 네트워크가 켜진 뒤에 연결</li>
          <li><code>nofail</code>: 파일 서버가 꺼져 있어도 부팅은 계속</li>
        </ul>

        <h2>쓰기가 안 될 때: 세 곳을 봅니다</h2>
        <table>
          <thead><tr><th>오류</th><th>볼 곳</th></tr></thead>
          <tbody>
            <tr><td><code>Read-only file system</code></td><td>서버의 공유 옵션이 <code>ro</code>, 또는 클라이언트가 <code>ro</code>로 마운트</td></tr>
            <tr><td><code>Permission denied</code></td><td>서버 폴더의 소유자와 권한(6, 7단원). root라면 <code>root_squash</code></td></tr>
            <tr><td>명령이 멈춰서 안 끝남</td><td>파일 서버가 꺼졌거나 네트워크가 끊김. <code>df</code>나 <code>ls</code>도 함께 멈출 수 있음</td></tr>
          </tbody>
        </table>
        <p>NFS는 기본으로 계정 <strong>이름이 아니라 UID 숫자</strong>로 주인을 가립니다. 서버의 1000번이 <code>kim</code>이고 클라이언트의 1000번이 <code>lee</code>라면, <code>lee</code>가 <code>kim</code>의 파일을 쓸 수 있습니다. 그래서 여러 서버의 계정 번호를 맞춰 둡니다. 번호는 <code>id</code>로 봅니다.</p>

        <h2>autofs: 들어갈 때만 연결</h2>
        <p>프로젝트 폴더가 100개라면 모두 fstab에 적어 늘 연결해 두는 것은 낭비입니다. <strong>autofs</strong>는 그 폴더에 <strong>들어가는 순간</strong> 연결하고, 한동안 안 쓰면 끊습니다. 파일은 두 개입니다.</p>
        <pre><code>{'# /etc/auto.master.d/lab.autofs   어디를 맡을지, 목록은 어느 파일인지\n/lab-projects   /etc/auto.lab\n\n# /etc/auto.lab                   폴더이름  옵션  서버:경로\nweb   -rw   lab-nas:/srv/lab-nfs/projects/web\ndb    -rw   lab-nas:/srv/lab-nfs/projects/db'}</code></pre>
        <p>이름이 규칙적이면 한 줄로 줄일 수 있습니다. <code>*</code>는 “어떤 이름이든”, <code>&amp;</code>는 “그 이름 그대로”입니다.</p>
        <pre><code>{'*   -rw   lab-nas:/srv/lab-nfs/projects/&'}</code></pre>
        <ul>
          <li><code>/etc/auto.master.d</code>의 파일 이름은 꼭 <code>.autofs</code>로 끝나야 합니다.</li>
          <li>파일을 고친 뒤에는 <code>sudo systemctl restart autofs</code>를 하세요.</li>
          <li><strong><code>ls /lab-projects</code>가 비어 있어도 정상입니다.</strong> 아직 아무도 안 들어갔기 때문입니다. <code>ls /lab-projects/web</code>처럼 이름을 직접 적어야 연결됩니다.</li>
          <li>맡긴 폴더(<code>/lab-projects</code>)는 autofs가 만들고 관리합니다. 그 안에 직접 폴더를 만들 수 없습니다.</li>
        </ul>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">팀 공유 폴더 붙이기</h2>
        <p>VM이 하나뿐이라 <strong>내 VM이 파일 서버와 클라이언트를 모두</strong> 맡습니다. <code>lab-nas</code>라는 이름이 내 VM 자신을 가리키게 해 두어서, 진짜 다른 서버를 쓸 때와 같은 명령으로 연습할 수 있습니다. 방화벽은 건드리지 않아 VM 밖에서는 접속되지 않습니다. 필요한 패키지가 없으면 설치하므로 <strong>인터넷 연결</strong>이 필요할 수 있습니다.</p>
        <a href="/labs/nfs-share.sh" download>NFS 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>sudo bash ~/nfs-share.sh setup</code></pre>
        <p><strong>요청</strong> “파일 서버 <code>lab-nas</code>의 팀 공유 폴더를 <code>/mnt/lab-share</code>에 붙여 주세요. 재부팅해도 유지되고, <strong>제 계정으로 파일도 올릴 수 있어야</strong> 해요. 그리고 프로젝트 폴더들은 <code>/lab-projects/이름</code>으로 들어갈 때만 자동으로 연결되게 해 주세요.”</p>
        <p><strong>1부 · 공유 폴더</strong></p>
        <ol>
          <li><code>showmount -e lab-nas</code>로 무엇을 공유하는지 보세요.</li>
          <li><code>/mnt/lab-share</code>를 만들어 <code>share</code>를 손으로 마운트하고, 내 계정으로 파일을 만들어 보세요. 어떤 오류가 나오나요?</li>
          <li>서버 쪽 설정(<code>/etc/exports.d/lab.exports</code>)에서 원인을 찾아 <code>share</code>만 고치고 적용하세요.</li>
          <li>다시 써 보고, 되면 <code>umount</code>한 뒤 <code>/etc/fstab</code>에 등록해 마운트하세요.</li>
        </ol>
        <p><strong>2부 · autofs</strong></p>
        <ol>
          <li><code>/etc/auto.master.d/lab.autofs</code>와 <code>/etc/auto.lab</code>을 만드세요.</li>
          <li>autofs를 지금과 재부팅 후 모두 켜지게 하세요.</li>
          <li><code>ls /lab-projects</code>와 <code>cat /lab-projects/web/README</code>를 차례로 해 보고, 그 뒤 <code>findmnt -t nfs4</code>로 무엇이 연결됐는지 보세요.</li>
        </ol>
        <details><summary>힌트 1단계 · 헷갈리기 쉬운 곳</summary><p>쓰기가 안 되는 것은 마운트 명령이 아니라 서버의 공유 옵션 때문입니다. <code>lab-nas(</code> 사이에 공백이 들어가지 않게 고치고 <code>exportfs -ra</code>를 하세요. fstab 첫 칸은 <code>서버이름:경로</code>입니다. autofs 목록 파일의 첫 칸에는 전체 경로가 아니라 <code>web</code> 같은 이름만 적습니다.</p></details>
        <details><summary>힌트 2단계 · 명령 예시</summary><pre><code>{'showmount -e lab-nas\nsudo mkdir /mnt/lab-share\nsudo mount -t nfs lab-nas:/srv/lab-nfs/share /mnt/lab-share\ntouch /mnt/lab-share/test.txt          # Read-only file system\ncat /etc/exports.d/lab.exports\nsudo vi /etc/exports.d/lab.exports     # share 줄의 ro → rw\nsudo exportfs -ra\nsudo exportfs -v\ntouch /mnt/lab-share/test.txt\nsudo umount /mnt/lab-share\nsudo cp -p /etc/fstab /etc/fstab.lab.bak\nsudo vi /etc/fstab\n#   lab-nas:/srv/lab-nfs/share  /mnt/lab-share  nfs  defaults,_netdev,nofail  0  0\nsudo systemctl daemon-reload\nsudo mount -a\nfindmnt /mnt/lab-share\n\nsudo vi /etc/auto.master.d/lab.autofs\n#   /lab-projects  /etc/auto.lab\nsudo vi /etc/auto.lab\n#   *  -rw  lab-nas:/srv/lab-nfs/projects/&\nsudo systemctl enable --now autofs\nls /lab-projects\ncat /lab-projects/web/README\nfindmnt -t nfs4'}</code></pre><p>파일에 적을 때 줄 앞의 <code>#</code>은 빼세요.</p></details>
        <h2>결과 확인</h2>
        <pre><code>sudo bash ~/nfs-share.sh check</code></pre>
        <p>검사기는 공유 옵션이 안전한지, fstab 줄과 지금 마운트 상태, 내 계정으로 실제로 파일을 만들 수 있는지, 두 프로젝트 폴더가 자동으로 연결되는지 확인합니다.</p>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하면 재부팅한 뒤 다시 검사해 보세요. fstab과 autofs의 차이, <code>root_squash</code>가 무엇을 막는지 내 말로 설명할 수 있으면 됩니다.</p>
        <h2>정리</h2>
        <p>마운트를 먼저 푼 뒤 공유, autofs 설정, <code>/etc/fstab</code>과 <code>/etc/hosts</code>의 실습 줄, <code>/srv/lab-nfs</code>를 지웁니다. 준비할 때 새로 설치한 패키지도 지웁니다. 실제로 쓸 때도 순서는 같습니다. <strong>클라이언트를 먼저 분리하고 서버를 끄세요.</strong></p>
        <pre><code>sudo bash ~/nfs-share.sh cleanup</code></pre>
      </section>
    </div>
  </main>;
}
