import { Transcript } from './Transcript';

export function DiskMount() {
  return <main>
    <h1>새 디스크 붙이기: 파티션, 마운트, fstab</h1>
    <div className="workspace">
      <section aria-labelledby="what">
        <h2 id="what">디스크를 쓰기까지의 네 단계</h2>
        <p>새 디스크를 서버에 꽂아도 바로 파일을 저장할 수는 없습니다. 5단원에서 본 세 겹을 이번에는 직접 만듭니다.</p>
        <pre>{`① 디스크 확인      lsblk            어느 것이 새 디스크인가
② 파티션 만들기    fdisk            디스크를 구역으로 나눔
③ 파일시스템 만들기 mkfs.xfs        파일을 저장할 구조를 만듦 (포맷)
④ 마운트           mount            디렉터리에 연결
   + 재부팅 후에도  /etc/fstab      부팅할 때 자동으로 연결`}</pre>
        <p><strong>②와 ③은 디스크의 내용을 지웁니다.</strong> 장치 이름을 한 글자만 틀려도 다른 디스크의 데이터가 사라질 수 있습니다. 실행하기 전에 매번 <code>lsblk</code>로 이름과 크기를 확인하세요.</p>

        <h2>① 어느 디스크인가</h2>
        <table>
          <thead><tr><th>디스크 이름</th><th>종류</th><th>첫 번째 파티션</th></tr></thead>
          <tbody>
            <tr><td><code>/dev/sda</code>, <code>/dev/sdb</code></td><td>SATA, SAS, 많은 VM 디스크</td><td><code>/dev/sda1</code></td></tr>
            <tr><td><code>/dev/nvme0n1</code></td><td>NVMe SSD</td><td><code>/dev/nvme0n1p1</code></td></tr>
            <tr><td><code>/dev/vda</code></td><td>KVM 가상 디스크</td><td><code>/dev/vda1</code></td></tr>
            <tr><td><code>/dev/loop17</code></td><td>파일을 디스크처럼 연결한 것 (이번 실습용)</td><td><code>/dev/loop17p1</code></td></tr>
          </tbody>
        </table>
        <p>디스크 이름이 숫자로 끝나면 파티션 번호 앞에 <code>p</code>가 붙습니다. <code>lsblk</code>에서 아래에 파티션이 없고 <code>MOUNTPOINTS</code>도 비어 있는 것이 새 디스크 후보입니다. <code>lsblk -f</code>로 파일시스템까지 비어 있는지 확인하면 더 안전합니다.</p>

        <h2>② 파티션: fdisk</h2>
        <p><code>sudo fdisk 디스크이름</code>을 실행하면 한 글자 명령으로 대화하듯 작업합니다. <strong><code>w</code>를 누르기 전까지는 디스크에 아무것도 기록되지 않습니다.</strong> 이상하면 <code>q</code>로 나오세요.</p>
        <table>
          <thead><tr><th>키</th><th>하는 일</th></tr></thead>
          <tbody>
            <tr><td><code>p</code></td><td>현재 파티션 표 보기</td></tr>
            <tr><td><code>g</code></td><td>새 GPT 파티션 표 만들기 (빈 디스크에서만!)</td></tr>
            <tr><td><code>n</code></td><td>새 파티션. 번호와 시작 위치는 Enter(기본값), 마지막 위치에 <code>+10G</code>처럼 크기 입력</td></tr>
            <tr><td><code>d</code></td><td>파티션 삭제</td></tr>
            <tr><td><code>w</code> / <code>q</code></td><td>저장하고 끝내기 / 저장하지 않고 끝내기</td></tr>
          </tbody>
        </table>
        <p>파티션 표의 형식은 <strong>GPT</strong>를 쓰면 됩니다. 옛 형식인 MBR(<code>dos</code>)은 2TB보다 큰 디스크를 다 쓰지 못합니다. 옛 서버에서 보면 알아볼 정도면 충분합니다.</p>

        <h2>③ 파일시스템: mkfs.xfs</h2>
        <Transcript title="만들고 확인하기" rows={[
          ['sudo mkfs.xfs /dev/loop17p1', 'meta-data=/dev/loop17p1 ...\n...'],
          ['lsblk -f /dev/loop17', `NAME       FSTYPE FSVER LABEL UUID                                 FSAVAIL FSUSE% MOUNTPOINTS
loop17
└─loop17p1 xfs                aed05ab7-ae90-43bf-b41c-a02a9f1f38fa`],
        ]}/>
        <p>CentOS의 기본은 <strong>xfs</strong>, Ubuntu의 기본은 <strong>ext4</strong>입니다. xfs는 크기를 늘리기 쉽지만 줄이기는 사실상 어렵습니다. 만들 때 생기는 <strong>UUID</strong>는 이 파일시스템의 고유 번호이고, 다시 포맷하면 바뀝니다.</p>
        <p>이미 파일시스템이 있으면 <code>mkfs.xfs</code>는 멈추고 <code>-f</code>로 강제하라고 안내합니다. 이 경고가 나오면 <code>-f</code>를 붙이기 전에 <strong>디스크를 잘못 고른 것이 아닌지</strong>부터 확인하세요.</p>

        <h2>④ 마운트</h2>
        <p>마운트는 파일시스템을 디렉터리(마운트 지점)에 연결하는 일입니다. 연결한 뒤 그 디렉터리에 저장한 파일은 새 디스크에 들어갑니다.</p>
        <pre><code>{'sudo mkdir /srv/data\nsudo mount /dev/sdb1 /srv/data     # 연결\nfindmnt /srv/data                  # 확인 (df -h /srv/data 도 가능)\nsudo umount /srv/data              # 분리 (unmount가 아니라 umount)'}</code></pre>
        <ul>
          <li>원래 파일이 있던 디렉터리에 마운트하면 그 파일은 <strong>가려져 안 보입니다</strong>. 지워진 것은 아니고 분리하면 다시 보입니다. 보통 빈 디렉터리에 마운트합니다.</li>
          <li>소유자와 권한은 <strong>마운트한 다음에</strong> 바꾸세요. 마운트 전에 바꾸면 가려질 디렉터리만 바뀝니다.</li>
          <li>새 파일시스템에는 SELinux 라벨이 없어 <code>unlabeled_t</code>로 보입니다. 마운트한 뒤 <code>sudo restorecon -Rv 디렉터리</code>로 붙입니다(16단원).</li>
        </ul>
        <details><summary><code>umount: target is busy</code>가 나와요</summary><p>누군가 그 안을 쓰고 있다는 뜻입니다. 내 터미널이 그 디렉터리에 있는 경우가 가장 흔하니 <code>cd ~</code>로 나온 뒤 다시 하세요. 그래도 안 되면 <code>sudo lsof +f -- /srv/data</code>로 어느 프로그램이 쓰는지 봅니다.</p></details>

        <h2>재부팅해도 유지: /etc/fstab</h2>
        <p><code>mount</code>로 연결한 것은 재부팅하면 사라집니다. 부팅할 때 연결할 목록은 <code>/etc/fstab</code>에 한 줄씩 적습니다.</p>
        <pre><code>{'UUID=aed05ab7-...  /srv/data  xfs  defaults,nofail  0  0'}</code></pre>
        <table>
          <thead><tr><th>칸</th><th>뜻</th></tr></thead>
          <tbody>
            <tr><td>1. 무엇을</td><td><code>UUID=</code>로 적습니다. <code>/dev/sdb1</code> 같은 이름은 디스크를 추가하면 바뀔 수 있습니다.</td></tr>
            <tr><td>2. 어디에</td><td>마운트 지점</td></tr>
            <tr><td>3. 파일시스템</td><td><code>xfs</code>, <code>ext4</code> 등</td></tr>
            <tr><td>4. 옵션</td><td><code>defaults</code>는 기본값. <code>nofail</code>은 이 디스크가 없어도 부팅을 계속하라는 뜻</td></tr>
            <tr><td>5, 6</td><td>옛 백업 도구용, 부팅 시 검사 순서. xfs는 <code>0 0</code></td></tr>
          </tbody>
        </table>
        <p><strong>fstab을 잘못 쓰면 서버가 정상으로 부팅되지 않을 수 있습니다.</strong> 그래서 재부팅하기 전에 꼭 시험합니다.</p>
        <pre><code>{'sudo cp -p /etc/fstab /etc/fstab.lab.bak   # 고치기 전 백업\nsudo vi /etc/fstab\nsudo systemctl daemon-reload               # systemd에 바뀐 내용 알리기\nsudo findmnt --verify                      # 문법과 UUID 검사\nsudo mount -a                              # fstab대로 마운트해 보기\nfindmnt /srv/data                          # 실제로 연결됐나'}</code></pre>
        <Transcript title="UUID를 잘못 적었을 때" rows={[
          ['sudo findmnt --verify', `/srv/data
   [E] unreachable on boot required source: UUID=0000aed0-...

0 parse errors, 1 error, 0 warnings`],
          ['sudo mount -a'],
        ]}/>
        <p><code>nofail</code>을 넣으면 UUID가 틀려도 <code>mount -a</code>는 <strong>오류 없이 조용히 넘어갑니다</strong>. 그래서 <code>findmnt --verify</code>에 <code>[E]</code>가 없는지, 마지막 줄에서 실제로 연결됐는지를 꼭 확인해야 합니다. 이미 마운트된 것은 건너뛰므로, 직접 <code>mount</code>했다면 먼저 <code>umount</code>해야 fstab 줄이 제대로 시험됩니다.</p>
        <details><summary>이미 부팅이 막혔다면?</summary><p>화면에 <code>emergency mode</code>가 나오면 root 암호를 넣고 들어갑니다. root 계정이 잠겨 있다고 나오면 23단원의 방법을 쓰세요. <code>mount -o remount,rw /</code>를 실행한 뒤 <code>vi /etc/fstab</code>에서 문제의 줄 앞에 <code>#</code>을 붙이고 <code>reboot</code>하세요. 데이터가 지워진 것은 아니니 당황하지 않아도 됩니다. root 디스크가 아닌 추가 디스크에 <code>nofail</code>을 넣는 이유가 이것입니다.</p></details>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">내 VM에 새 디스크 붙이기</h2>
        <p>실제 디스크 대신 1GB짜리 파일을 <code>/dev/loop17</code>이라는 디스크로 연결해 줍니다. 진짜 디스크와 같은 명령으로 다룰 수 있고, 재부팅해도 자동으로 다시 연결됩니다. <strong>이번 실습에서 <code>fdisk</code>와 <code>mkfs.xfs</code>는 이름이 <code>/dev/loop17</code>로 시작하는 장치에만 쓰세요.</strong> <code>/etc/fstab</code>을 고치므로 VM 스냅샷을 찍어 두면 더 안심할 수 있습니다.</p>
        <a href="/labs/disk-mount.sh" download>디스크 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>sudo bash ~/disk-mount.sh setup</code></pre>
        <p><strong>요청</strong> “서버에 새 디스크를 붙였어요. 700MB만 잘라서 <code>/srv/lab-files</code>로 쓰게 해 주세요. 재부팅해도 유지돼야 하고, 제 계정으로 파일을 저장할 수 있어야 해요. 나머지 공간은 나중에 쓸 거예요.”</p>
        <ol>
          <li><code>lsblk</code>에서 <code>loop17</code>을 찾아 크기가 1G이고 비어 있는지 확인하세요.</li>
          <li><code>fdisk</code>로 GPT 파티션 표와 700MB 파티션 하나를 만들고 저장하세요.</li>
          <li>그 <strong>파티션</strong>에 xfs 파일시스템을 만들고 UUID를 확인하세요.</li>
          <li>마운트 지점을 만들고, <code>/etc/fstab</code>을 백업한 뒤 한 줄을 추가하세요. UUID와 <code>nofail</code>을 쓰세요.</li>
          <li><code>findmnt --verify</code>로 검사하고 <code>mount -a</code>로 마운트한 뒤, 실제로 연결됐는지 확인하세요.</li>
          <li>SELinux 라벨을 붙이고, 소유자를 내 계정으로 바꾼 뒤 <code>sudo</code> 없이 파일을 하나 만들어 보세요.</li>
        </ol>
        <details><summary>힌트 1단계 · 헷갈리기 쉬운 곳</summary><p>파일시스템은 디스크 전체(<code>loop17</code>)가 아니라 파티션(<code>loop17p1</code>)에 만듭니다. <code>fdisk</code>에서 크기를 물으면 마지막 위치(Last sector)에 <code>+700M</code>을 넣습니다. <code>+</code>를 빼면 다른 뜻이 됩니다. UUID는 직접 치지 말고 <code>lsblk -f</code>에서 복사하세요. 포맷 직후라 비어 있으면 잠시 뒤 다시 실행하세요. 소유자는 마운트한 뒤에 바꿔야 합니다.</p></details>
        <details><summary>힌트 2단계 · 명령 예시</summary><pre><code>{'lsblk\nsudo fdisk /dev/loop17\n#   g → n → Enter → Enter → +700M → p → w\nsudo mkfs.xfs /dev/loop17p1\nlsblk -f /dev/loop17\nsudo mkdir /srv/lab-files\nsudo cp -p /etc/fstab /etc/fstab.lab.bak\nsudo vi /etc/fstab\n#   UUID=복사한값  /srv/lab-files  xfs  defaults,nofail  0  0\nsudo systemctl daemon-reload\nsudo findmnt --verify\nsudo mount -a\nfindmnt /srv/lab-files\nsudo restorecon -Rv /srv/lab-files\nsudo chown $USER: /srv/lab-files\necho hello > /srv/lab-files/hello.txt\ndf -h /srv/lab-files'}</code></pre></details>
        <h2>결과 확인</h2>
        <pre><code>sudo bash ~/disk-mount.sh check</code></pre>
        <p>검사기는 파티션 크기와 파일시스템, fstab 줄(UUID, <code>nofail</code>), 지금 마운트되어 있는지, 소유자와 SELinux 라벨을 확인합니다.</p>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하면 <code>sudo reboot</code>로 재부팅한 뒤 <code>cat /srv/lab-files/hello.txt</code>와 검사기를 다시 실행해 보세요. 디스크를 쓰기까지의 네 단계와, 왜 재부팅 전에 fstab을 시험하는지 내 말로 설명할 수 있으면 됩니다.</p>
        <h2>정리</h2>
        <p>마운트를 풀고, <code>/etc/fstab</code>에서 실습 줄만 지운 뒤 실습 디스크를 없앱니다. <strong>디스크에 저장한 파일도 함께 사라집니다.</strong> 힌트대로 만든 백업(<code>/etc/fstab.lab.bak</code>)도 지웁니다.</p>
        <pre><code>sudo bash ~/disk-mount.sh cleanup</code></pre>
      </section>
    </div>
  </main>;
}
