#!/usr/bin/env bash
# Linux Learning App: boot-rescue v1
set -eu
export LC_ALL=C.UTF-8

state=/var/lib/boot-rescue-lab
mnt=/srv/lab-archive

need_root() {
  if (( EUID != 0 )); then
    printf '이 단계는 관리자 권한이 필요합니다: sudo bash %s %s\n' "$0" "$1"
    exit 1
  fi
}

root_hash() { awk -F: '$1 == "root" { print $2 }' /etc/shadow; }
# Active fstab lines without the lab's own, with spacing normalised.
other_lines() { awk -v m="$mnt" '!/^[[:space:]]*(#|$)/ && $2 != m { $1 = $1; print }' "$1"; }

case ${1:-} in
  setup)
    need_root setup
    if [[ -e $state ]]; then
      printf '이전 실습의 흔적이 남아 있습니다. 먼저 정리하세요: sudo bash %s cleanup\n' "$0"
      exit 1
    fi
    if [[ -e $mnt ]] || grep -q "$mnt" /etc/fstab; then
      printf '%s 이(가) 이미 있거나 /etc/fstab에 적혀 있어서 준비하지 않습니다.\n' "$mnt"
      exit 1
    fi
    if [[ $(getenforce 2>/dev/null || true) != Enforcing ]]; then
      printf 'SELinux가 Enforcing이 아닙니다. 16단원을 참고해 켠 뒤 다시 준비하세요.\n'
      exit 1
    fi
    printf '이 실습은 다음 재부팅부터 VM이 정상으로 켜지지 않게 만듭니다.\n'
    printf ' - VM 창(콘솔)에서 직접 키보드로 조작할 수 있어야 합니다. SSH로는 복구할 수 없습니다.\n'
    printf ' - 복구에 실패하면 스냅샷으로 되돌려야 합니다.\n'
    read -r -p '지금 VM 스냅샷을 찍었으면 yes 를 입력하세요: ' answer || answer=
    if [[ $answer != yes ]]; then
      printf '아무것도 바꾸지 않았습니다. 스냅샷을 찍은 뒤 다시 실행하세요.\n'
      exit 1
    fi
    mkdir -m 700 "$state"
    cp -p /etc/fstab "$state/fstab"
    (umask 077; root_hash > "$state/root-hash")
    cat /proc/sys/kernel/random/boot_id > "$state/boot-id"
    # A disk that no longer exists, without nofail: boot waits for it, then gives up.
    [[ -z $(tail -c 1 /etc/fstab) ]] || printf '\n' >> /etc/fstab
    printf 'UUID=%s  %s  xfs  defaults  0  0\n' "$(cat /proc/sys/kernel/random/uuid)" "$mnt" >> /etc/fstab
    printf '준비 완료: 이제 sudo reboot 하면 부팅이 중간에 멈춥니다.\n'
    printf '상황: "오래된 디스크를 떼고 재부팅했더니 서버가 안 떠요. root 암호는 아는 사람이 없어요."\n'
    printf '교재의 복구 순서를 PC 화면에 열어 둔 다음 재부팅하세요. VM 안의 교재는 볼 수 없습니다.\n'
    ;;
  check)
    need_root check
    if [[ ! -d $state ]]; then
      printf '실습이 준비되지 않았습니다: sudo bash %s setup\n' "$0"
      exit 1
    fi
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }

    if [[ $(cat /proc/sys/kernel/random/boot_id) == "$(cat "$state/boot-id")" ]]; then
      printf '아직 재부팅하지 않았습니다. sudo reboot 로 문제를 직접 만난 뒤 복구하세요.\n'
      exit 1
    fi
    if awk -v m="$mnt" '!/^[[:space:]]*#/ && $2 == m { f = 1 } END { exit !f }' /etc/fstab; then
      report "/etc/fstab에 없어진 디스크의 줄($mnt)이 남아 있습니다. 그 줄을 지우거나 맨 앞에 # 을 붙이세요."
    fi
    missing=$(comm -23 <(other_lines "$state/fstab" | sort) <(other_lines /etc/fstab | sort))
    if [[ -n $missing ]]; then
      report "/etc/fstab에서 원래 있던 줄이 없어지거나 바뀌었습니다: $missing"
      printf '         원본은 %s/fstab 에 있습니다.\n' "$state"
    fi
    now=$(root_hash)
    if [[ $now == "$(cat "$state/root-hash")" ]]; then
      report 'root 암호가 바뀌지 않았습니다. 복구 셸에서 passwd root 를 실행했는지, 그 전에 chroot /sysroot 를 했는지 보세요.'
    elif [[ -z $now || $now == [*!]* ]]; then
      report 'root 계정에 쓸 수 있는 암호가 없습니다. passwd root 로 정하세요.'
    fi
    if [[ $(stat -c %C /etc/shadow) != *:shadow_t:* ]]; then
      report "/etc/shadow의 SELinux 라벨이 $(stat -c %C /etc/shadow) 입니다. 고치기: sudo restorecon -v /etc/shadow"
    fi
    [[ $(getenforce) == Enforcing ]] || report "SELinux가 $(getenforce) 입니다. 끄지 말고 라벨을 고치세요."
    if grep -qwE 'rd\.break|init=[^ ]*|enforcing=0|systemd\.unit=[^ ]*' /proc/cmdline; then
      report '지금은 GRUB에서 임시로 바꾼 옵션으로 부팅한 상태입니다. 한 번 더 그냥 재부팅하세요.'
    fi
    [[ $(systemctl is-active multi-user.target 2>/dev/null || true) == active ]] ||
      report '정상 부팅 단계(multi-user.target)까지 오지 않았습니다.'

    if (( problems )); then
      printf '남은 항목 %d개. 고친 뒤 다시 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '완료: root 암호를 되찾고 fstab을 고쳐, 서버가 다시 정상으로 부팅됩니다.\n'
    printf '실습을 마쳤으면 정리하세요: sudo bash %s cleanup\n' "$0"
    ;;
  cleanup)
    need_root cleanup
    if [[ ! -d $state ]]; then
      printf '이 VM에서 boot-rescue 실습을 준비한 기록이 없어서 아무것도 바꾸지 않습니다.\n'
      exit 1
    fi
    # Drop the lab line, also when it was only commented out.
    awk -v m="$mnt" 'index($0, m) == 0' /etc/fstab > "$state/fstab.new"
    if ! cmp -s "$state/fstab.new" /etc/fstab; then
      cat "$state/fstab.new" > /etc/fstab
    fi
    systemctl daemon-reload
    if [[ -s $state/root-hash && $(root_hash) != "$(cat "$state/root-hash")" ]]; then
      printf 'root:%s\n' "$(cat "$state/root-hash")" | chpasswd -e
    fi
    rmdir "$mnt" 2>/dev/null || true
    rm -rf -- "$state"
    printf '정리 완료: /etc/fstab의 실습 줄을 지우고, root 암호를 실습 전 상태로 되돌렸습니다.\n'
    ;;
  *)
    printf '사용법: sudo bash ~/boot-rescue.sh setup | check | cleanup\n'
    exit 2
    ;;
esac
