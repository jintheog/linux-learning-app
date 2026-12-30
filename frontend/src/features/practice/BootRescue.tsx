export function BootRescue() {
  return <main>
    <h1>서버가 안 켜져요: 부팅 문제 복구</h1>
    <div className="workspace">
      <section aria-labelledby="what">
        <h2 id="what">전원을 켜면 일어나는 일</h2>
        <pre>{`① 펌웨어 (UEFI/BIOS)    디스크에서 부트로더를 찾음
   ↓
② GRUB                  커널을 고르는 메뉴. 옵션을 바꿀 수 있음
   ↓
③ 커널 + initramfs      진짜 디스크를 열기 위한 작은 임시 시스템
   ↓
④ systemd               /etc/fstab대로 마운트하고 서비스를 켬
   ↓
⑤ 로그인 화면`}</pre>
        <p>복구의 첫걸음은 <strong>어디까지 왔는지</strong> 보는 것입니다. GRUB 메뉴도 안 나오면 ①, 메뉴 뒤에 커널 오류로 멈추면 ③, <code>emergency mode</code>가 나오면 ④의 문제입니다.</p>
        <p>이 단계에서는 네트워크가 없어 <strong>SSH로 접속할 수 없습니다</strong>. VM은 VMware 창에서, 실제 서버는 관리용 콘솔(iDRAC, iLO 등)에서, 클라우드는 웹의 시리얼 콘솔에서 작업합니다.</p>

        <h2>부팅 목표: target</h2>
        <p>systemd가 어디까지 켤지 정한 것이 <strong>target</strong>입니다. 옛 자료의 런레벨(runlevel)에 해당합니다.</p>
        <table>
          <thead><tr><th>target</th><th>상태</th><th>옛 이름</th></tr></thead>
          <tbody>
            <tr><td><code>graphical.target</code></td><td>그래픽 로그인까지</td><td>5</td></tr>
            <tr><td><code>multi-user.target</code></td><td>글자 화면. 서버의 보통 상태</td><td>3</td></tr>
            <tr><td><code>rescue.target</code></td><td>디스크만 연결하고 관리자 셸 하나</td><td>1</td></tr>
            <tr><td><code>emergency.target</code></td><td>거의 아무것도 안 켠 최소 상태</td><td></td></tr>
          </tbody>
        </table>
        <pre><code>{'systemctl get-default                              # 부팅할 때의 목표\nsudo systemctl set-default multi-user.target       # 바꾸기'}</code></pre>

        <h2>emergency mode를 만났을 때</h2>
        <p><code>/etc/fstab</code>에 적힌 디스크를 찾지 못하면 systemd는 <strong>1분 30초쯤</strong> 기다리다가 포기하고 emergency mode로 들어갑니다. <code>nofail</code>이 있었다면 그냥 넘어갔을 일입니다(17단원).</p>
        <p>root 암호를 알면 그 자리에서 고칠 수 있습니다.</p>
        <pre><code>{'journalctl -xb -p err              # 이번 부팅의 오류\nmount -o remount,rw /              # 루트를 쓸 수 있게\nvi /etc/fstab                      # 문제의 줄 앞에 #\nsystemctl reboot'}</code></pre>
        <p>그런데 CentOS는 설치할 때 root 암호를 정하지 않으면 <strong>root 계정이 잠겨 있습니다</strong>. 그러면 이 화면에서도 들어갈 수 없습니다.</p>
        <pre>{`Cannot open access to console, the root account is locked.
See sulogin(8) man page for more details.

Press Enter to continue.`}</pre>
        <p>이때는 GRUB에서 더 앞 단계로 들어갑니다.</p>

        <h2>root 암호 다시 정하기: rd.break</h2>
        <p>커널 옵션 <code>rd.break</code>는 ③과 ④ 사이에서 부팅을 멈추고 셸을 줍니다. 이때 진짜 디스크는 <code>/sysroot</code>에 <strong>읽기 전용</strong>으로 연결되어 있습니다.</p>
        <table>
          <thead><tr><th>순서</th><th>입력</th><th>이유</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>GRUB 메뉴에서 <kbd>e</kbd></td><td>이번 한 번만 옵션을 바꿈</td></tr>
            <tr><td>2</td><td><code>linux</code>로 시작하는 줄 끝에 한 칸 띄고 <code>rd.break</code></td><td><kbd>End</kbd> 키로 줄 끝 이동</td></tr>
            <tr><td>3</td><td><kbd>Ctrl</kbd>+<kbd>X</kbd></td><td>이 옵션으로 부팅</td></tr>
            <tr><td>4</td><td><code>Press Enter for maintenance</code>에서 <kbd>Enter</kbd></td><td><code>sh-5.2#</code> 셸이 나옴</td></tr>
            <tr><td>5</td><td><code>mount -o remount,rw /sysroot</code></td><td>쓸 수 있게 다시 연결</td></tr>
            <tr><td>6</td><td><code>chroot /sysroot</code></td><td>진짜 시스템을 <code>/</code>로 보고 작업</td></tr>
            <tr><td>7</td><td><code>passwd root</code></td><td>새 암호 (입력해도 화면에 안 보임)</td></tr>
            <tr><td>8</td><td><code>touch /.autorelabel</code></td><td>다음 부팅 때 SELinux 라벨 다시 붙이기</td></tr>
            <tr><td>9</td><td><code>exit</code>, 다시 <code>exit</code></td><td>chroot에서 나오고, 부팅 계속</td></tr>
          </tbody>
        </table>
        <p><strong>8번을 빼먹지 마세요.</strong> 이 셸은 SELinux가 켜지기 전이라 새로 쓴 <code>/etc/shadow</code>에 라벨이 없습니다. 그대로 부팅하면 암호가 맞아도 <strong>아무도 로그인하지 못할 수</strong> 있습니다. 라벨을 다시 붙이는 동안 몇 분 걸리고, 끝나면 저절로 한 번 더 재부팅합니다. 중간에 끄지 마세요.</p>
        <p>GRUB에서 바꾼 옵션은 저장되지 않아 다음 부팅에는 원래대로 돌아옵니다.</p>
        <details><summary>콘솔만 만지면 누구나 root가 될 수 있다는 말인가요?</summary><p>맞습니다. 그래서 서버실 출입, 관리 콘솔과 VMware·클라우드 계정의 권한이 중요합니다. GRUB에 암호를 걸거나 디스크를 암호화하면 막을 수 있습니다. 이 방법은 <strong>내가 관리할 권한이 있는 서버</strong>에서만 쓰세요.</p></details>
        <details><summary>커널 업데이트 뒤에 안 켜져요</summary><p>GRUB 메뉴에는 이전 커널도 남아 있습니다. 두 번째 줄을 골라 부팅되는지 보세요. 된다면 새 커널의 문제입니다. 급한 불을 끈 뒤 원인을 찾습니다. 메뉴의 <code>rescue</code> 항목은 더 많은 드라이버를 담은 예비용입니다.</p></details>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">부팅이 멈춘 VM 되살리기</h2>
        <p><strong>이 실습은 VM의 부팅을 실제로 망가뜨립니다.</strong> 시작하기 전에 세 가지를 준비하세요.</p>
        <ul>
          <li>VMware에서 <strong>스냅샷</strong>을 찍습니다. 막히면 언제든 되돌리면 됩니다.</li>
          <li>SSH 창이 아니라 <strong>VM 창</strong>에서 작업합니다.</li>
          <li>이 교재를 VM 밖(내 PC)의 브라우저에 열어 둡니다.</li>
        </ul>
        <a href="/labs/boot-rescue.sh" download>부팅 복구 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>{'sudo bash ~/boot-rescue.sh setup\nsudo reboot'}</code></pre>
        <p><strong>요청</strong> “오래된 디스크를 떼고 재부팅했더니 서버가 안 떠요. root 암호는 아는 사람이 없어요. 새로 정하고 서버를 살려 주세요. 뗀 디스크는 이제 안 써요.”</p>
        <ol>
          <li>멈춘 화면을 보세요. 무엇을 기다리고 있고, 1분 30초쯤 뒤 무엇이 나오나요?</li>
          <li>VM을 재시작하고, GRUB 메뉴가 보이면 바로 <kbd>e</kbd>를 누르세요.</li>
          <li><code>rd.break</code>로 들어가 root 암호를 새로 정하세요. 실습용이니 잊지 않을 것으로 하세요.</li>
          <li><strong>나오기 전에</strong> 같은 셸에서 <code>/etc/fstab</code>의 문제 줄(<code>/srv/lab-archive</code>)도 고치세요. 다른 줄은 건드리지 마세요.</li>
          <li>라벨 다시 붙이기를 예약하고 나와서, 로그인 화면까지 기다리세요.</li>
          <li>평소 계정으로 로그인해 검사기를 실행하세요.</li>
        </ol>
        <details><summary>GRUB 메뉴가 안 보이고 지나가요</summary><p>VM을 재시작하자마자 VM 창 안을 클릭해 키보드를 넘겨주고, <kbd>Esc</kbd>나 <kbd>Shift</kbd>를 몇 번 누르세요. VMware 메뉴의 재시작(Restart Guest가 안 되면 Reset)을 쓰면 됩니다. <kbd>Esc</kbd>를 너무 많이 눌러 <code>{'grub>'}</code>가 나오면 <code>normal</code>을 입력하세요.</p></details>
        <details><summary>힌트 1단계 · 헷갈리기 쉬운 곳</summary><p>편집 화면에서 <code>linux</code>는 첫 줄이 아니라 <strong>몇 줄 아래</strong>에 있습니다. 보통 <code>load_video</code>, <code>set gfxpayload</code>, <code>insmod gzio</code> 다음입니다. 다른 줄에 적으면 아무 효과 없이 똑같이 멈춥니다. 줄이 길어 여러 줄로 보이니 <kbd>End</kbd>를 눌러 진짜 끝으로 간 뒤 한 칸 띄우고 적으세요. <code>Authentication token manipulation error</code>가 나오면 <code>remount,rw</code>를 빼먹은 것입니다. <code>fstab</code>은 <code>chroot</code>한 뒤에는 그냥 <code>/etc/fstab</code>입니다.</p></details>
        <details><summary>힌트 2단계 · 명령 예시</summary><pre><code>{'# GRUB: e → linux 줄에서 End → 한 칸 띄고 rd.break → Ctrl+X\n# Press Enter for maintenance 에서 Enter\nmount -o remount,rw /sysroot\nchroot /sysroot\npasswd root\nvi /etc/fstab            # /srv/lab-archive 줄 맨 앞에 #\ncat /etc/fstab           # 다시 확인\ntouch /.autorelabel\nexit\nexit\n# 로그인한 뒤\nsudo findmnt --verify\nsudo bash ~/boot-rescue.sh check'}</code></pre></details>
        <h2>결과 확인</h2>
        <pre><code>sudo bash ~/boot-rescue.sh check</code></pre>
        <p>검사기는 실제로 재부팅했는지, 문제의 줄만 고쳤는지, root 암호가 바뀌었는지, <code>/etc/shadow</code>의 라벨과 SELinux 모드가 정상인지 확인합니다. 암호 자체는 읽거나 보여 주지 않습니다.</p>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하고, 부팅 순서의 어디에서 멈췄고 <code>rd.break</code>는 어디로 들어가는지, <code>/.autorelabel</code>이 왜 필요한지 내 말로 설명할 수 있으면 됩니다.</p>
        <h2>정리</h2>
        <p><code>/etc/fstab</code>의 실습 줄을 지우고 <strong>root 암호를 실습 전 상태로 되돌립니다</strong>. 원래 잠겨 있었다면 다시 잠깁니다. 새 암호를 계속 쓰고 싶으면 정리한 뒤 <code>sudo passwd root</code>로 다시 정하세요.</p>
        <pre><code>sudo bash ~/boot-rescue.sh cleanup</code></pre>
      </section>
    </div>
  </main>;
}
