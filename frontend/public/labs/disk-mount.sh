#!/usr/bin/env bash
# Linux Learning App: disk-mount v1
set -eu
export LC_ALL=C.UTF-8

disk=/dev/loop17
part=${disk}p1
mnt=/srv/lab-files
state=/var/lib/disk-mount-lab
img=$state/disk.img
unit=lab-disk.service
unit_file=/etc/systemd/system/$unit
fstab_backup=/etc/fstab.lab.bak

need_root() {
  if (( EUID != 0 )); then
    printf '이 단계는 관리자 권한이 필요합니다: sudo bash %s %s\n' "$0" "$1"
    exit 1
  fi
}

# The practice disk must be backed by our own image before anything touches it.
disk_is_ours() { [[ $(losetup -nO BACK-FILE "$disk" 2>/dev/null) == "$img" ]]; }

case ${1:-} in
  setup)
    need_root setup
    lab_user=${SUDO_USER:-}
    if [[ -z $lab_user || $lab_user == root ]]; then
      printf '일반 계정으로 로그인한 뒤 sudo를 붙여 실행하세요.\n'
      exit 1
    fi
    if [[ -e $state || -e $unit_file ]]; then
      printf '이전 실습의 흔적이 남아 있습니다. 먼저 정리하세요: sudo bash %s cleanup\n' "$0"
      exit 1
    fi
    if [[ -e $mnt || -e $fstab_backup ]] || awk -v m="$mnt" '$1 !~ /^#/ && $2 == m { f = 1 } END { exit !f }' /etc/fstab; then
      printf '%s 또는 %s 이(가) 이미 있거나 /etc/fstab에 적혀 있어서 준비하지 않습니다.\n' "$mnt" "$fstab_backup"
      exit 1
    fi
    if losetup "$disk" >/dev/null 2>&1; then
      printf '%s 를 이미 다른 프로그램이 쓰고 있어서 준비하지 않습니다. 확인: losetup -l\n' "$disk"
      exit 1
    fi
    for tool in fdisk mkfs.xfs; do
      command -v "$tool" >/dev/null || { printf '%s 명령이 없습니다: sudo dnf install util-linux xfsprogs\n' "$tool"; exit 1; }
    done
    free_kb=$(df -Pk /var/lib | awk 'NR==2 { print $4 }')
    if (( free_kb < 2097152 )); then
      printf '/var/lib에 남은 공간이 2GB보다 적어서 실습 디스크를 만들지 않습니다.\n'
      exit 1
    fi

    trap 'printf "준비 중 오류가 났습니다. 정리한 뒤 다시 준비하세요: sudo bash %s cleanup\n" "$0"' ERR
    mkdir -m 755 "$state"
    printf '%s\n' "$lab_user" > "$state/user"
    truncate -s 1G "$img"
    chmod 600 "$img"
    # A loop device disappears on reboot, so a unit attaches it again at boot like a real disk.
    cat > "$unit_file" <<EOF
[Unit]
Description=Linux Learning App practice disk
DefaultDependencies=no
RequiresMountsFor=$state
After=systemd-udevd.service
Conflicts=umount.target
Before=umount.target

[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=/usr/sbin/losetup -P $disk $img
ExecStop=/usr/sbin/losetup -d $disk

[Install]
WantedBy=local-fs.target
EOF
    systemctl daemon-reload
    systemctl enable --now "$unit" >/dev/null 2>&1
    disk_is_ours
    trap - ERR
    printf '준비 완료: 비어 있는 1GB 실습 디스크 %s 를 연결했습니다.\n' "$disk"
    printf '상황: "서버에 새 디스크를 붙였어요. 700MB만 잘라서 %s 로 쓰게 해 주세요. 재부팅해도 유지돼야 해요." lsblk 부터 시작하세요.\n' "$mnt"
    ;;
  check)
    need_root check
    if [[ ! -d $state ]]; then
      printf '실습이 준비되지 않았습니다: sudo bash %s setup\n' "$0"
      exit 1
    fi
    if ! disk_is_ours; then
      printf '실습 디스크 %s 가 연결되어 있지 않습니다. 다시 연결하세요: sudo systemctl restart %s\n' "$disk" "$unit"
      exit 1
    fi
    lab_user=$(cat "$state/user")
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }
    finish() {
      if (( problems )); then
        printf '남은 항목 %d개. 고친 뒤 다시 검사하세요.\n' "$problems"
        exit 1
      fi
    }

    if [[ ! -b $part ]]; then
      report "파티션 $part 이(가) 없습니다. fdisk로 만들고 마지막에 w로 저장했는지 확인하세요."
      finish
    fi
    size_mb=$(( $(blockdev --getsize64 "$part") / 1048576 ))
    (( size_mb >= 650 && size_mb <= 750 )) || report "$part 의 크기가 ${size_mb}MB 입니다. 요청은 700MB입니다."

    # -p reads the disk itself, not a cached value.
    fstype=$(blkid -p -s TYPE -o value "$part" 2>/dev/null || true)
    uuid=$(blkid -p -s UUID -o value "$part" 2>/dev/null || true)
    if [[ $fstype != xfs ]]; then
      report "$part 의 파일시스템이 '${fstype:-없음}' 입니다. xfs로 만드세요."
      finish
    fi

    line=$(awk -v m="$mnt" '$1 !~ /^#/ && ($2 == m || $2 == m "/")' /etc/fstab)
    if [[ -z $line ]]; then
      report "/etc/fstab에 $mnt 줄이 없습니다. 지금 마운트되어 있어도 재부팅하면 사라집니다."
    elif (( $(wc -l <<<"$line") > 1 )); then
      report "/etc/fstab에 $mnt 줄이 여러 개입니다. 하나만 남기세요."
    else
      read -r src _ type opts _ <<<"$line"
      src=${src//\"/}
      if [[ $src != UUID=* ]]; then
        report "/etc/fstab의 첫 칸이 '$src' 입니다. 장치 이름은 바뀔 수 있으니 UUID=... 로 적으세요."
      elif [[ $src != "UUID=$uuid" ]]; then
        report "/etc/fstab의 UUID가 $part 의 UUID와 다릅니다. 다시 포맷하면 UUID도 바뀝니다. lsblk -f 로 확인하세요."
      fi
      [[ $type == xfs ]] || report "/etc/fstab의 세 번째 칸(파일시스템)이 '$type' 입니다. xfs여야 합니다."
      [[ ,$opts, == *,nofail,* ]] || report "/etc/fstab의 네 번째 칸(옵션)이 '$opts' 입니다. 디스크가 없어도 부팅되도록 nofail을 넣으세요."
      [[ ,$opts, != *,noauto,* ]] || report '/etc/fstab에 noauto가 있으면 부팅할 때 자동으로 마운트되지 않습니다.'
    fi

    now=$(findmnt -nro SOURCE --mountpoint "$mnt" 2>/dev/null || true)
    if [[ $now != "$part" ]]; then
      report "$mnt 에 $part 이(가) 마운트되어 있지 않습니다. sudo mount -a 로 fstab대로 마운트하세요."
    else
      owner=$(stat -c %U "$mnt")
      [[ $owner == "$lab_user" ]] ||
        report "$mnt 의 소유자가 '$owner' 입니다. $lab_user 계정이 파일을 쓸 수 있게 하세요. 마운트한 뒤에 바꿔야 새 디스크에 적용됩니다."
      if [[ $(getenforce 2>/dev/null || true) != Disabled ]] && [[ $(stat -c %C "$mnt") == *:unlabeled_t:* ]]; then
        report "$mnt 의 SELinux 타입이 unlabeled_t 입니다. 새 파일시스템에는 라벨이 없습니다. restorecon으로 붙이세요(16단원)."
      fi
    fi

    finish
    printf '완료: %s (%sMB, xfs)가 %s 에 마운트되어 있고, /etc/fstab에 UUID로 등록되어 재부팅해도 유지됩니다.\n' "$part" "$size_mb" "$mnt"
    printf '실습을 마쳤으면 정리하세요: sudo bash %s cleanup\n' "$0"
    ;;
  cleanup)
    need_root cleanup
    if [[ ! -d $state ]]; then
      printf '이 VM에서 disk-mount 실습을 준비한 기록이 없어서 아무것도 지우지 않습니다.\n'
      exit 1
    fi
    uuid=
    if disk_is_ours; then
      uuid=$(blkid -p -s UUID -o value "$part" 2>/dev/null || true)
      while read -r target; do
        [[ -n $target ]] || continue
        umount "$target" || {
          printf '%s 를 분리하지 못했습니다. 그 안에 있는 터미널이 있다면 cd ~ 로 나온 뒤 다시 실행하세요.\n' "$target"
          exit 1
        }
      done < <(findmnt -nro TARGET -S "$part" 2>/dev/null || true)
    fi
    # Drop only the lab's own fstab lines; every other line stays byte for byte.
    awk -v m="$mnt" -v d="$disk" -v u="${uuid:-none}" '
      /^[[:space:]]*#/ { print; next }
      { s = $1; gsub(/"/, "", s) }
      $2 == m || $2 == m "/" || index(s, d) == 1 || s == "UUID=" u { next }
      { print }' /etc/fstab > "$state/fstab.new"
    if ! cmp -s "$state/fstab.new" /etc/fstab; then
      cat "$state/fstab.new" > /etc/fstab
    fi
    systemctl disable --now "$unit" >/dev/null 2>&1 || true
    if disk_is_ours; then losetup -d "$disk"; fi
    rm -f -- "$unit_file" "$fstab_backup"
    systemctl daemon-reload
    rm -rf -- "$state"
    if [[ -d $mnt ]] && ! rmdir "$mnt" 2>/dev/null; then
      printf '참고: 마운트하지 않은 상태에서 %s 에 만든 파일이 있어서 이 디렉터리는 남겨 둡니다.\n' "$mnt"
    fi
    printf '정리 완료: 실습 디스크(%s)와 /etc/fstab의 실습 줄을 지웠습니다. 다른 줄은 그대로입니다.\n' "$disk"
    ;;
  *)
    printf '사용법: sudo bash ~/disk-mount.sh setup | check | cleanup\n'
    exit 2
    ;;
esac
