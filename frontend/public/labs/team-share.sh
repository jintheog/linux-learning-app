#!/usr/bin/env bash
# Linux Learning App: team-share v1
set -eu

share=/srv/lab-share
marker=/var/lib/team-share-lab.marker
user=labdev
group=labteam

need_root() {
  if (( EUID != 0 )); then
    printf '이 단계는 관리자 권한이 필요합니다. 앞에 sudo를 붙여 실행하세요: sudo bash %s %s\n' "$0" "$1"
    exit 1
  fi
}

case ${1:-} in
  setup)
    need_root setup
    if [[ -e $share || -e $marker ]] || getent passwd "$user" >/dev/null || getent group "$group" >/dev/null; then
      printf '이전 실습의 흔적(%s, 사용자 %s, 그룹 %s 중 하나)이 남아 있습니다. 먼저 정리하세요: sudo bash %s cleanup\n' "$share" "$user" "$group" "$0"
      exit 1
    fi
    mkdir -m 700 "$share"
    touch "$marker"
    chmod 600 "$marker"
    printf '%s\n' '팀 공지: 금요일 22시에 서버 점검이 있습니다.' > "$share/notice.txt"
    chmod 600 "$share/notice.txt"
    printf '준비 완료: %s 를 만들었습니다. 지금은 root만 읽을 수 있습니다.\n' "$share"
    printf '확인: ls -ld %s 와 sudo ls -l %s\n' "$share" "$share"
    ;;
  check)
    need_root check
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }

    if [[ ! -f $marker || ! -d $share ]]; then
      printf '%s 가 없습니다. 먼저 준비하세요: sudo bash %s setup\n' "$share" "$0"
      exit 1
    fi
    getent group "$group" >/dev/null || report "$group 그룹이 없습니다. groupadd로 만드세요."
    if ! getent passwd "$user" >/dev/null; then
      report "$user 사용자가 없습니다. useradd로 만드세요."
    elif getent group "$group" >/dev/null && ! id -nG "$user" | tr ' ' '\n' | grep -qx "$group"; then
      report "$user 가 $group 그룹에 속하지 않습니다. id $user 로 확인하고 usermod로 보조 그룹에 더하세요."
    fi

    for path in "$share" "$share/notice.txt"; do
      [[ -e $path ]] || { report "$path 가 없습니다. 지우지 말고 소유자와 권한만 바꾸세요."; continue; }
      [[ $(stat -c %U "$path") == root ]] || report "$path 의 소유자는 root로 두세요. 그룹만 바꾸면 됩니다."
      [[ $(stat -c %G "$path") == "$group" ]] || report "$path 의 그룹이 $(stat -c %G "$path") 입니다. chown으로 $group 으로 바꾸세요."
    done

    if getent passwd "$user" >/dev/null; then
      if ! runuser -u "$user" -- cat "$share/notice.txt" >/dev/null 2>&1; then
        report "$user 로 notice.txt를 읽을 수 없습니다. 디렉터리와 파일에서 그룹 권한이 무엇이 빠졌는지 ls -ld, ls -l로 확인하세요."
      fi
      if runuser -u "$user" -- test -w "$share/notice.txt" 2>/dev/null; then
        report "$user 가 notice.txt를 고칠 수도 있습니다. 공지는 읽기만 되도록 그룹의 w를 빼세요."
      fi
    fi
    if runuser -u nobody -- cat "$share/notice.txt" >/dev/null 2>&1; then
      report '팀이 아닌 사용자(nobody)도 notice.txt를 읽을 수 있습니다. 그 밖의 사용자(o) 권한을 빼세요.'
    fi

    if (( problems )); then
      printf '남은 항목 %d개. 고친 뒤 다시 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '완료: %s 는 %s 그룹만 읽을 수 있고, %s 는 그룹을 통해 공지를 읽습니다.\n' "$share" "$group" "$user"
    printf '실습을 마쳤으면 정리하세요: sudo bash %s cleanup\n' "$0"
    ;;
  cleanup)
    need_root cleanup
    if [[ ! -f $marker ]]; then
      printf '이 VM에서 team-share 실습을 준비한 기록이 없어서 아무것도 지우지 않습니다.\n'
      exit 1
    fi
    if [[ -d $share ]]; then
      rm -rf -- "$share"
      printf '지움: %s\n' "$share"
    fi
    if getent passwd "$user" >/dev/null; then
      userdel -r "$user" 2>/dev/null || userdel "$user"
      printf '지움: 사용자 %s\n' "$user"
    fi
    if getent group "$group" >/dev/null; then
      groupdel "$group"
      printf '지움: 그룹 %s\n' "$group"
    fi
    rm -f -- "$marker"
    printf '정리 완료. 처음부터 다시 하려면: sudo bash %s setup\n' "$0"
    ;;
  *)
    printf '사용법: sudo bash ~/team-share.sh setup | check | cleanup\n'
    exit 2
    ;;
esac
