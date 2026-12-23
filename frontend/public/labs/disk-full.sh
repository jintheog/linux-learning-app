#!/usr/bin/env bash
# Linux Learning App: disk-full v1
set -eu

mnt=/srv/lab-data
img=/var/tmp/lab-disk.img
state=/var/lib/lab-disk
writer=$state/lab-cache-writer

need_root() {
  if (( EUID != 0 )); then
    printf '이 단계는 관리자 권한이 필요합니다: sudo bash %s %s\n' "$0" "$1"
    exit 1
  fi
}

case ${1:-} in
  setup)
    need_root setup
    learner=${SUDO_USER:-}
    if [[ -z $learner || $learner == root ]]; then
      printf '일반 계정으로 로그인한 뒤 sudo를 붙여 실행하세요.\n'
      exit 1
    fi
    if [[ -e $state || -e $mnt || -e $img ]]; then
      printf '이전 실습의 흔적이 남아 있습니다. 먼저 정리하세요: sudo bash %s cleanup\n' "$0"
      exit 1
    fi
    free_kb=$(df -Pk /var/tmp | awk 'NR==2 { print $4 }')
    if (( free_kb < 1048576 )); then
      printf '/var/tmp에 남은 공간이 1GB보다 적어서 실습 디스크를 만들지 않습니다.\n'
      exit 1
    fi
    command -v mkfs.xfs >/dev/null || { printf 'mkfs.xfs가 없습니다: sudo dnf install xfsprogs\n'; exit 1; }

    trap 'printf "준비 중 오류가 났습니다. 정리한 뒤 다시 준비하세요: sudo bash %s cleanup\n" "$0"' ERR
    mkdir -m 755 "$state"
    cat > "$writer" <<'EOF'
#!/bin/bash
# Holds a deleted file open, like a program that keeps writing to a log that someone removed.
exec 3<"$1"
rm -f -- "$1"
while :; do sleep 600 3<&-; done
EOF
    chmod 755 "$writer"

    truncate -s 512M "$img"
    mkfs.xfs -q "$img"
    mkdir "$mnt"
    mount -o loop "$img" "$mnt"
    chown "$learner": "$mnt"

    as_learner() { runuser -u "$learner" -- "$@"; }
    as_learner mkdir -p "$mnt/app/logs" "$mnt/app/uploads" "$mnt/app/cache"
    as_learner bash -c 'head -c 2M /dev/urandom | base64 > "$1"' _ "$mnt/app/logs/app.log"
    for i in $(seq -w 1 20); do
      as_learner head -c 256K /dev/urandom > "$mnt/app/uploads/photo-$i.jpg"
    done
    chown "$learner": "$mnt"/app/uploads/*
    (cd "$mnt/app/uploads" && sha256sum photo-*.jpg) > "$state/uploads.sha256"
    for d in 01 08 15; do
      f=$mnt/app/logs/debug-2026-11-$d.log
      as_learner fallocate -l 100M "$f"
      touch -d "2026-11-$d 23:59" "$f"
    done
    as_learner fallocate -l 80M "$mnt/app/cache/session.cache"
    setsid runuser -u "$learner" -- "$writer" "$mnt/app/cache/session.cache" </dev/null >/dev/null 2>&1 &
    sleep 1

    trap - ERR
    printf '준비 완료: %s 에 실습용 디스크를 연결했고, 디스크가 거의 가득 찼습니다.\n' "$mnt"
    printf '상황: "%s 에 파일을 저장할 수 없다"는 연락을 받았습니다. df -h부터 시작하세요.\n' "$mnt"
    command -v lsof >/dev/null || printf '참고: lsof가 설치되어 있지 않습니다. 실습 중에 sudo dnf install lsof로 설치하세요.\n'
    ;;
  check)
    if [[ ! -d $state ]] || ! mountpoint -q "$mnt"; then
      printf '실습 디스크가 연결되어 있지 않습니다. 재부팅했다면 정리 후 다시 준비하세요: sudo bash %s cleanup → setup\n' "$0"
      exit 1
    fi
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }

    left=$(find "$mnt/app/logs" -name 'debug-*.log' 2>/dev/null | wc -l)
    (( left == 0 )) || report "오래된 debug 로그가 ${left}개 남아 있습니다. find로 크고 오래된 파일을 찾아보세요."
    [[ -s $mnt/app/logs/app.log ]] || report '지금 쓰고 있는 app/logs/app.log는 지우면 안 됩니다. 실무라면 바로 보고해야 하는 사고입니다.'
    if ! (cd "$mnt/app/uploads" 2>/dev/null && sha256sum --quiet -c "$state/uploads.sha256" >/dev/null 2>&1); then
      report '사용자 업로드 파일(app/uploads)이 없어지거나 바뀌었습니다. 고객 데이터는 용량 확보 대상이 아닙니다.'
    fi
    if pgrep -f "$writer" >/dev/null; then
      report '지운 파일을 아직 붙잡고 있는 프로세스가 있습니다. du와 df의 사용량이 왜 다른지 lsof +L1로 확인하세요.'
    fi
    pct=$(df -P "$mnt" | awk 'NR==2 { sub(/%/, "", $5); print $5 }')
    if (( problems )); then
      printf '현재 %s 사용률: %s%%\n남은 항목 %d개. 고친 뒤 다시 검사하세요.\n' "$mnt" "$pct" "$problems"
      exit 1
    fi
    printf '완료: 사용률이 %s%%로 내려갔고, 지우면 안 되는 파일은 그대로입니다.\n' "$pct"
    printf '실습을 마쳤으면 정리하세요: sudo bash %s cleanup\n' "$0"
    ;;
  cleanup)
    need_root cleanup
    if [[ ! -d $state ]]; then
      printf '이 VM에서 disk-full 실습을 준비한 기록이 없어서 아무것도 지우지 않습니다.\n'
      exit 1
    fi
    pkill -f "$writer" 2>/dev/null || true
    sleep 1
    if mountpoint -q "$mnt"; then
      umount "$mnt" || { printf '%s 를 분리하지 못했습니다. 그 안에 있는 터미널이 있다면 cd ~ 로 나온 뒤 다시 실행하세요.\n' "$mnt"; exit 1; }
    fi
    [[ -d $mnt ]] && rmdir "$mnt"
    rm -f -- "$img"
    rm -rf -- "$state"
    printf '정리 완료: 실습 디스크(%s), 연결 지점(%s), 실습 프로세스를 모두 지웠습니다.\n' "$img" "$mnt"
    ;;
  *)
    printf '사용법: sudo bash ~/disk-full.sh setup | bash ~/disk-full.sh check | sudo bash ~/disk-full.sh cleanup\n'
    exit 2
    ;;
esac
