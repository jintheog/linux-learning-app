const activities = [
  {
    where: 'Windows에서 VMware Workstation을 여세요. CentOS Stream 10 설치 ISO를 준비하세요.',
    task: '새 가상 머신 만들기에서 Linux 게스트를 선택하고 이름을 server1로 정하세요. 가상 디스크를 새로 만들고 네트워크 어댑터를 NAT로 설정하세요. 설정 화면에서 CD/DVD에 설치 ISO를 연결하세요.',
    check: 'server1의 하드웨어 목록에서 가상 디스크와 CD/DVD가 각각 보이고, 네트워크 어댑터에 NAT가 표시됩니다.',
  },
  {
    where: '앞에서 만든 빈 server1을 VMware에서 켜세요.',
    task: 'ISO의 설치 메뉴를 열어 설치 대상으로 새 가상 디스크를 선택하세요. 일반 사용자 계정을 만들고 설치를 마친 뒤 디스크로 재부팅하세요. 로그인하고 터미널을 열어 자신의 IPv4 주소와 기본 게이트웨이를 찾아보세요.',
    hint: 'ip -br -4 addr\nip route',
    check: '로그인한 게스트에서 lo 이외의 어댑터 주소와 default via 뒤의 게이트웨이를 각각 짚을 수 있습니다. 예시와 주소가 달라도 됩니다.',
  },
  {
    where: '본인이 관리하는 실습 VM 두 대를 같은 NAT 네트워크에 두세요. server1에는 SSH 서비스와 로그인할 일반 계정이 필요합니다. 복제했다면 두 VM의 이름과 IP가 서로 다른지 확인하세요.',
    task: '각 VM 콘솔에서 호스트 이름을 확인하세요. server1에서 IP와 SSH 호스트 키 지문을 확인한 뒤 server2에서 server1로 접속하세요. 첫 접속 때 표시된 키 종류와 지문을 대조하고, 로그인 전후와 종료 후의 호스트 이름을 비교하세요.',
    hint: 'server1에서: hostname, ip -br -4 addr, systemctl is-active sshd\nED25519 지문 확인: ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub\nserver2에서: ssh 계정이름@server1의IP주소\n로그인 후 hostname → exit → hostname',
    check: '접속 중에는 server1 콘솔과 같은 이름이, exit 후에는 server2 콘솔과 같은 이름이 출력됩니다.',
  },
  {
    where: 'VM에 일반 계정으로 로그인해 터미널을 여세요.',
    task: 'sleep 60을 실행하고 기다리는 도중 Ctrl+C를 누르세요. 이어서 cat을 인자 없이 실행하고 한 줄을 쓴 뒤 Enter를 누르세요. 다음 빈 줄에서 Ctrl+D를 눌러 입력을 마치세요.',
    check: 'sleep은 60초가 지나기 전에 끝납니다. cat은 입력한 줄을 다시 보여 주고, 입력을 마치면 같은 셸의 프롬프트가 돌아옵니다.',
  },
  {
    where: 'VM의 터미널을 여세요.',
    task: 'ls --help를 읽고 파일 정보를 긴 형식으로 보여 주는 옵션을 찾으세요. 그 옵션으로 /var를 조회한 뒤 옵션 없이 다시 조회하세요.',
    check: '같은 항목 하나를 골라 두 출력에서 찾을 수 있고, 긴 형식에서만 보이는 정보 두 가지를 설명할 수 있습니다.',
    hint: 'ls -l /var\nls /var',
  },
  {
    where: '실행 중인 VM에서 터미널을 여세요.',
    task: '서버의 현재 시간대와 시계 동기화 상태를 읽으세요. 저장 장치 목록에서는 루트 디렉터리(/)가 연결된 장치를 찾으세요.',
    hint: 'timedatectl\nlsblk -o NAME,TYPE,MOUNTPOINTS',
    check: 'Time zone과 System clock synchronized 값을 자신의 VM 출력에서 찾고, MOUNTPOINTS 열에 /가 있는 행의 장치 이름을 읽을 수 있습니다. 동기화 값이 no여도 상태를 정확히 읽었다면 성공입니다.',
  },
  {
    where: '실제 Linux VM의 터미널에서 아래 준비 명령을 실행하세요. 매번 새 임시 폴더에 연습 공간을 만듭니다.',
    setup: 'work=$(mktemp -d) && mkdir "$work/notes" "$work/archive" && cd "$work/notes"',
    task: '현재 위치를 확인하세요. 부모 디렉터리에 어떤 폴더가 있는지 살펴보고, 상대 경로를 사용해 이웃 폴더 archive로 이동하세요. 도착한 위치를 직접 확인하세요.',
    hint: 'pwd\nls ..\ncd ../archive\npwd',
    check: '처음 출력된 경로의 마지막 이름은 notes, 마지막 출력의 끝은 archive입니다. 두 경로의 부모는 같습니다.',
  },
];

export function VmPractice({ chapter }: { chapter: number }) {
  const activity = activities[chapter];
  return <section className="vm-task">
    <h2>내 VM에서 해보기</h2>
    <p>{activity.where}</p>
    {activity.setup && <pre><code>{activity.setup}</code></pre>}
    <h3>과제</h3><p>{activity.task}</p>
    {activity.hint && <details><summary>명령 힌트 보기</summary><pre><code>{activity.hint}</code></pre></details>}
    <h3>성공 확인</h3><p>{activity.check}</p>
  </section>;
}
