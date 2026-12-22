import { Transcript } from './Transcript';

export function ServerInfo() {
  return <main>
    <h1>처음 맡은 서버, 어떤 서버인지 파악하기</h1>
    <div className="workspace">
      <section aria-labelledby="why">
        <h2 id="why">접속하자마자 무엇을 볼까요?</h2>
        <p>회사에서 “이 서버 좀 봐 주세요”라는 요청을 받으면, 무엇을 고치기 전에 먼저 이 서버가 어떤 서버인지 확인합니다. 운영체제 버전에 따라 명령과 설정 파일이 다르고, CPU·메모리·디스크 상태를 알아야 문제가 어디서 생겼는지 짐작할 수 있기 때문입니다. 이 단원의 명령은 모두 정보를 읽기만 하므로 마음껏 실행해도 됩니다.</p>
        <table>
          <thead><tr><th>알고 싶은 것</th><th>명령</th></tr></thead>
          <tbody>
            <tr><td>운영체제(배포판) 이름과 버전</td><td><code>cat /etc/os-release</code></td></tr>
            <tr><td>커널 버전</td><td><code>uname -r</code></td></tr>
            <tr><td>호스트 이름, OS, 커널, 가상 머신 여부를 한 번에</td><td><code>hostnamectl</code></td></tr>
            <tr><td>CPU 개수</td><td><code>nproc</code>, 자세히는 <code>lscpu</code></td></tr>
            <tr><td>메모리</td><td><code>free -h</code></td></tr>
            <tr><td>디스크와 파티션 구조</td><td><code>lsblk</code></td></tr>
            <tr><td>파일시스템 용량과 사용률</td><td><code>df -h</code></td></tr>
          </tbody>
        </table>

        <h2>배포판과 커널은 다른 것</h2>
        <p>커널은 하드웨어를 직접 다루는 리눅스의 핵심 프로그램입니다. 배포판은 커널에 명령어, 설정 도구, 패키지 관리자를 묶어 만든 완성품입니다. CentOS Stream 10, RHEL 10, Ubuntu는 배포판 이름이고, 6.12 같은 숫자는 커널 버전입니다. 그래서 버전을 물으면 어느 쪽을 말하는지 구분해야 합니다.</p>
        <Transcript title="예시 · 버전 숫자는 내 VM과 다를 수 있습니다" rows={[
          ['cat /etc/os-release', `NAME="CentOS Stream"
VERSION="10 (Coughlan)"
ID="centos"
PRETTY_NAME="CentOS Stream 10 (Coughlan)"
...`],
          ['uname -r', '6.12.0-257.el10.x86_64'],
        ]}/>
        <p><code>/etc/os-release</code>는 대부분의 배포판에 같은 이름으로 있어서, 어떤 서버에서든 먼저 이 파일을 보면 됩니다. 옛 자료에서 보이는 <code>/etc/centos-release</code>는 CentOS에만 있는 파일입니다. 커널 버전 끝의 <code>el10</code>은 RHEL 10 계열용 커널이라는 뜻이고, <code>x86_64</code>는 64비트 인텔·AMD 계열 CPU용이라는 뜻입니다.</p>

        <h2>디스크 → 파티션 → 파일시스템</h2>
        <p>저장 공간은 세 겹으로 생각하면 쉽습니다. 실제 디스크를 파티션으로 나누고, 그 위에 파일시스템을 만들어 <code>/</code>나 <code>/boot</code> 같은 디렉터리에 연결(마운트)합니다. CentOS는 기본 설치 때 LVM이라는 층을 하나 더 두어 나중에 크기를 바꾸기 쉽게 합니다. LVM은 저장 공간 단원에서 자세히 배웁니다.</p>
        <Transcript title="예시 · 일부 칸은 생략했고, VMware 디스크 종류에 따라 sda 대신 nvme0n1로 보일 수 있습니다" rows={[
          ['lsblk', `NAME        SIZE TYPE MOUNTPOINTS
sda          20G disk
├─sda1        1G part /boot
└─sda2       19G part
  ├─cs-root  17G lvm  /
  └─cs-swap   2G lvm  [SWAP]
sr0         6.5G rom`],
          ['df -h /', `Filesystem           Size  Used Avail Use% Mounted on
/dev/mapper/cs-root   17G  5.1G   12G  30% /`],
        ]}/>
        <p><code>lsblk</code>의 TYPE 칸에서 <code>disk</code>는 디스크 전체, <code>part</code>는 파티션, <code>lvm</code>은 LVM 볼륨, <code>rom</code>은 CD 드라이브입니다. 예시에서는 디스크가 1개입니다. <code>df -h</code>는 마운트된 파일시스템마다 전체·사용·남은 용량과 사용률을 보여 줍니다. <code>-h</code>는 바이트 대신 G, M처럼 읽기 쉬운 단위로 바꿔 줍니다. 사용률이 90%를 넘으면 장애가 나기 쉬워서 실무에서 가장 자주 보는 숫자입니다.</p>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">내 VM 정보 확인하기</h2>
        <p>이번 실습은 준비 단계가 없습니다. 스크립트를 받아 홈 폴더에 두고, 왼쪽 표의 명령으로 내 VM을 살펴본 뒤 검사를 실행하세요. 스크립트는 정보를 읽기만 하고 아무것도 바꾸지 않습니다.</p>
        <a href="/labs/server-info.sh" download>서버 정보 실습 스크립트 받기 (.sh · v1)</a>
        <ol>
          <li><code>cat /etc/os-release</code>에서 PRETTY_NAME 줄을 찾으세요.</li>
          <li><code>uname -r</code>로 커널 버전을 보고, 배포판 버전과 어떻게 다른지 비교하세요.</li>
          <li><code>nproc</code>와 <code>free -h</code>로 CPU 개수와 메모리 크기를 확인하세요. VMware에서 이 VM에 나눠 준 값과 같은지 떠올려 보세요.</li>
          <li><code>lsblk</code>에서 디스크가 몇 개인지 세고, <code>/</code>가 어느 줄에 연결되어 있는지 찾으세요.</li>
          <li><code>df -h /</code>로 루트 파일시스템의 장치 이름과 사용률을 확인하세요.</li>
          <li><code>hostnamectl</code>을 실행해 지금까지 본 정보가 한곳에 어떻게 모여 있는지 보세요.</li>
        </ol>
        <pre><code>bash ~/server-info.sh check</code></pre>
        <p>질문 다섯 개에 답하면 됩니다. 값은 화면에서 복사해 붙여 넣어도 됩니다. 터미널에서 복사는 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>C</kbd>, 붙여 넣기는 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>V</kbd>입니다. 터미널에서 그냥 <kbd>Ctrl</kbd>+<kbd>C</kbd>를 누르면 복사가 아니라 실행 중인 명령을 멈춥니다.</p>
        <details><summary>메모리나 디스크 숫자가 VMware 설정과 조금 달라요</summary><p>정상입니다. 커널이 사용하는 몫이 빠지고, 단위도 1000이 아닌 1024 기준이라 VMware에서 4GB를 주면 <code>free -h</code>에는 3.6Gi 정도로 보입니다.</p></details>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하면 이 VM의 정보를 정리한 인계 메모가 출력됩니다. 배포판과 커널의 차이, 디스크·파티션·파일시스템의 관계를 내 말로 설명할 수 있으면 됩니다.</p>
        <p>실무에서는 새 서버를 맡을 때마다 이런 메모를 남깁니다. 나중에 장애가 나면 평소 상태와 비교하는 기준이 됩니다.</p>
      </section>
    </div>
  </main>;
}
