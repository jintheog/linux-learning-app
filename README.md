# 리눅스 실습실

이미 설치한 CentOS Stream 10 VM에서 실습하는 한국어 교재입니다. 웹에서 개념과 예시를 읽고, 각 단원에서 받은 셸 스크립트로 VM에 실습 상황을 준비(setup)한 뒤 직접 작업하고 결과를 검사(check)합니다.

| 단원 | 배우는 것 | 스크립트 |
|---|---|---|
| 1. 첫 터미널 | hostname, whoami, pwd | first-terminal.sh |
| 2. 디렉터리와 파일 복사 | 상대 경로, ls, cd, cp | file-copy.sh |
| 3. 백업과 폴더 정리 | mkdir, cp -p, mv, rm -i, ls -l | backup-tidy.sh |
| 4. 도움말 찾기 | --help, man, man -k, man 5, less | find-help.sh |
| 5. 서버 정보 파악 | os-release, uname -r, nproc, free, lsblk, df -h, hostnamectl | server-info.sh |
| 6. 권한 읽고 고치기 | ls -l 권한, chmod 기호·숫자, 디렉터리 x, ./실행 | perm-fix.sh |
| 7. 사용자, 그룹, 소유자 | id, sudo, groupadd, useradd, usermod -aG, chown | team-share.sh (sudo 필요, cleanup 포함) |
| 8. vi로 설정 파일 고치기 | 모드, i·a·o, x, dd, u, /검색, :wq, :q! | vi-edit.sh |
| 9. 하드 링크와 심볼릭 링크 | inode, ln, ln -s, ln -sfn, readlink, 깨진 링크 | link-fix.sh |
| 10. 장애 대응: 디스크 가득 참 | df, du, sort, find -size -mtime, lsof +L1, 장애 기록 | disk-full.sh (sudo 필요, 실습용 디스크 이미지, cleanup 포함) |
| 11. 로그 분석 | >, >>, 2>, 2>/dev/null, 파이프(\|), grep -c -v -i -E, cut, sort, uniq -c | log-search.sh |
| 12. 서비스 관리 | systemctl status/start/restart/enable --now, is-active, is-enabled, journalctl -u -n -f | service-fix.sh (sudo 필요, cleanup 포함) |
| 13. 네트워크와 방화벽 | ip -br addr, ip route, resolv.conf, nmcli device status, ss -ltn, 127.0.0.1 vs 0.0.0.0, firewall-cmd runtime/permanent | network-open.sh (sudo 필요, cleanup 포함) |
| 14. SSH 키 접속 | ssh-keygen, ssh-copy-id, authorized_keys 권한, ~/.ssh/config, sshd_config.d, Match User, sshd -t, reload | ssh-key.sh (sudo 필요, cleanup 포함) |
| 15. 패키지 관리 | dnf search/info/install/remove/provides, repolist, /etc/yum.repos.d, rpm -q -ql -qc -qf, dnf history | package-install.sh (sudo와 인터넷 필요, cleanup 포함) |
| 16. SELinux | getenforce, setenforce, ls -Z, ausearch -m AVC, semanage fcontext/port, restorecon, getsebool, setsebool -P | selinux-fix.sh (sudo와 인터넷 필요, cleanup 포함) |
| 17. 디스크 추가와 마운트 | lsblk -f, fdisk, mkfs.xfs, mount, umount, findmnt --verify, /etc/fstab, UUID, nofail, mount -a | disk-mount.sh (sudo 필요, 실습용 디스크 이미지, cleanup 포함) |
| 18. LVM으로 용량 늘리기 | pvs, vgs, lvs, pvcreate, vgcreate, vgextend, lvcreate, lvextend -r, xfs_growfs | lvm-grow.sh (sudo 필요, 실습용 디스크 이미지 2개, cleanup 포함) |
| 19. 프로세스 관리 | top, uptime, ps aux, ps -ef, pgrep, kill, kill -9, pkill, renice, systemctl status PID, &, jobs | proc-tame.sh (sudo 필요, cleanup 포함) |
| 20. 백업과 복원 | tar -czf -tzf -xzf, -C, --exclude, gzip, sha256sum -c, diff, cp -p, scp, rsync | tar-backup.sh |
| 21. 예약 작업 | crontab -e -l, /etc/cron.d, journalctl -u crond, PATH, systemd timer, OnCalendar, Persistent, systemd-analyze calendar, list-timers | cron-timer.sh (sudo 필요, cleanup 포함) |
| 22. 셸 스크립트 기초 | #!/bin/bash, 변수와 따옴표, $(명령), $?, exit, if [ ], for, $1 $# "$@", bash -n, bash -x | shell-script.sh |
| 23. 부팅 문제 복구 | 부팅 순서, target, emergency mode, GRUB 편집, rd.break, chroot, passwd root, /.autorelabel | boot-rescue.sh (sudo와 VM 스냅샷, VM 콘솔 필요, cleanup 포함) |
| 24. 네트워크 저장소 | showmount -e, mount -t nfs, /etc/exports, exportfs -ra, root_squash, fstab _netdev, autofs | nfs-share.sh (sudo 필요, 패키지가 없으면 인터넷 필요, cleanup 포함) |

## Windows에서 열기

frontend 폴더에서 최초 한 번 npm.cmd ci를 실행하고 npm.cmd run dev로 시작하세요. Vite가 표시하는 URL에서 교재와 셸 스크립트를 함께 제공합니다. 현재 수업은 데이터베이스 연결 없이 이용할 수 있습니다.

Spring Boot로 제공할 때는 frontend에서 npm.cmd run build를 실행한 뒤 backend 폴더에서 서버를 시작합니다. 서버 설정은 [백엔드 안내](backend/README.md)를 참고하세요.
