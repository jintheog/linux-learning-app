import { useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { FirstTerminal } from './features/practice/FirstTerminal';
import { FileCopy } from './features/practice/FileCopy';
import { BackupTidy } from './features/practice/BackupTidy';
import { FindHelp } from './features/practice/FindHelp';
import { ServerInfo } from './features/practice/ServerInfo';
import { PermFix } from './features/practice/PermFix';
import { TeamShare } from './features/practice/TeamShare';
import { ViEdit } from './features/practice/ViEdit';
import { LinkFix } from './features/practice/LinkFix';
import { DiskFull } from './features/practice/DiskFull';
import { LogSearch } from './features/practice/LogSearch';
import { ServiceFix } from './features/practice/ServiceFix';
import { NetworkOpen } from './features/practice/NetworkOpen';
import { SshKey } from './features/practice/SshKey';
import { PackageInstall } from './features/practice/PackageInstall';
import { SelinuxFix } from './features/practice/SelinuxFix';
import { DiskMount } from './features/practice/DiskMount';
import { LvmGrow } from './features/practice/LvmGrow';
import { ProcTame } from './features/practice/ProcTame';
import { TarBackup } from './features/practice/TarBackup';
import { CronTimer } from './features/practice/CronTimer';
import { ShellScript } from './features/practice/ShellScript';
import { BootRescue } from './features/practice/BootRescue';
import { NfsShare } from './features/practice/NfsShare';
import './style.css';

const lessons = [
  { id: 'first-terminal', title: '첫 터미널', Page: FirstTerminal },
  { id: 'file-copy', title: '디렉터리와 파일 복사', Page: FileCopy },
  { id: 'backup-tidy', title: '백업과 폴더 정리', Page: BackupTidy },
  { id: 'find-help', title: '도움말 찾기', Page: FindHelp },
  { id: 'server-info', title: '서버 정보 파악', Page: ServerInfo },
  { id: 'perm-fix', title: '권한 읽고 고치기', Page: PermFix },
  { id: 'team-share', title: '사용자, 그룹, 소유자', Page: TeamShare },
  { id: 'vi-edit', title: 'vi로 설정 파일 고치기', Page: ViEdit },
  { id: 'link-fix', title: '하드 링크와 심볼릭 링크', Page: LinkFix },
  { id: 'disk-full', title: '장애 대응: 디스크 가득 참', Page: DiskFull },
  { id: 'log-search', title: '로그 분석: grep, 리다이렉션, 파이프', Page: LogSearch },
  { id: 'service-fix', title: '서비스 관리: systemctl, journalctl', Page: ServiceFix },
  { id: 'network-open', title: '네트워크와 방화벽: ip, ss, firewall-cmd', Page: NetworkOpen },
  { id: 'ssh-key', title: 'SSH 키로 접속하기: ssh-keygen, sshd', Page: SshKey },
  { id: 'package-install', title: '패키지 관리: dnf, rpm', Page: PackageInstall },
  { id: 'selinux-fix', title: 'SELinux: 라벨, 포트, boolean', Page: SelinuxFix },
  { id: 'disk-mount', title: '디스크 추가: fdisk, mount, fstab', Page: DiskMount },
  { id: 'lvm-grow', title: 'LVM: 용량 늘리기', Page: LvmGrow },
  { id: 'proc-tame', title: '프로세스 관리: ps, top, kill', Page: ProcTame },
  { id: 'tar-backup', title: '백업과 복원: tar', Page: TarBackup },
  { id: 'cron-timer', title: '예약 작업: cron, systemd timer', Page: CronTimer },
  { id: 'shell-script', title: '셸 스크립트 기초', Page: ShellScript },
  { id: 'boot-rescue', title: '부팅 문제 복구: GRUB, rd.break', Page: BootRescue },
  { id: 'nfs-share', title: '네트워크 저장소: NFS, autofs', Page: NfsShare },
];

function subscribe(notify: () => void) {
  window.addEventListener('hashchange', notify);
  return () => window.removeEventListener('hashchange', notify);
}

function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash.slice(1));
  const current = lessons.find(lesson => lesson.id === hash) ?? lessons[0];
  return <>
    <header><strong>리눅스 실습실</strong><span>CentOS Stream 10</span></header>
    <nav aria-label="학습 단원">
      {lessons.map((lesson, index) =>
        <a key={lesson.id} href={`#${lesson.id}`} aria-current={lesson === current ? 'page' : undefined}>{index + 1}. {lesson.title}</a>)}
    </nav>
    <current.Page />
  </>;
}

createRoot(document.getElementById('root')!).render(<App />);
