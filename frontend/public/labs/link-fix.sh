#!/usr/bin/env bash
# Linux Learning App: link-fix v1
set -eu

case ${1:-} in
  setup)
    lab=$(mktemp -d "$HOME/link-fix.XXXXXX")
    mkdir -p "$lab/releases/app-v1" "$lab/releases/app-v2" "$lab/config" "$lab/backup" "$lab/logs"
    printf '%s\n' 'version 1' > "$lab/releases/app-v1/VERSION"
    printf '%s\n' 'version 2' > "$lab/releases/app-v2/VERSION"
    printf '%s\n' 'port=9090' > "$lab/config/app.conf"
    printf '%s\n' '2026-12-01 old log' > "$lab/logs/app-2026-12-01.log.gz"
    printf '%s\n' '2026-12-20 service started' > "$lab/logs/app-2026-12-20.log"
    ln -s releases/app-v1 "$lab/current"
    ln -s app-2026-12-01.log "$lab/logs/latest.log"
    printf '새 실습 폴더를 준비했습니다. 다음 줄을 터미널에 입력하세요.\ncd %q\n' "$lab"
    ;;
  check)
    if [[ $(basename "$PWD") != link-fix.?????? ]]; then
      printf '위치 확인: 준비한 link-fix 실습 폴더 안에서 검사하세요.\n'
      exit 1
    fi
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }

    # 1. current -> releases/app-v2
    for stray in releases/app-v1/app-v2 releases/app-v2/app-v2; do
      if [[ -L $stray ]]; then
        report "$stray 라는 링크가 생겼습니다. current가 디렉터리를 가리키는 링크라서 그 안에 만들어진 것입니다. 이 링크를 rm으로 지우고, ln에 -n 옵션을 더해 다시 하세요."
      fi
    done
    if [[ ! -L current ]]; then
      report 'current는 심볼릭 링크여야 합니다. 디렉터리를 새로 만들거나 복사하지 마세요.'
    elif [[ ! current -ef releases/app-v2 ]]; then
      report "current가 $(readlink current)를 가리킵니다. releases/app-v2를 가리키도록 바꾸세요."
    fi

    # 2. backup/app.conf.hard is a hard link to config/app.conf
    h=backup/app.conf.hard
    if [[ ! -e $h && ! -L $h ]]; then
      report "$h 가 없습니다. config/app.conf의 하드 링크로 만드세요."
    elif [[ -L $h ]]; then
      report "$h 가 심볼릭 링크입니다. -s 없이 하드 링크로 만드세요."
    elif [[ ! $h -ef config/app.conf ]]; then
      report "$h 가 config/app.conf와 다른 파일입니다(복사본). ls -li로 inode 번호를 비교하고, rm 후 ln으로 다시 만드세요."
    fi
    [[ -f config/app.conf ]] || report 'config/app.conf는 지우지 마세요.'

    # 3. logs/latest.log -> app-2026-12-20.log
    if [[ ! -L logs/latest.log ]]; then
      report 'logs/latest.log는 심볼릭 링크로 남아 있어야 합니다.'
    elif [[ ! -e logs/latest.log ]]; then
      report "logs/latest.log가 깨져 있습니다(대상: $(readlink logs/latest.log)). 상대 경로는 링크가 있는 logs 디렉터리를 기준으로 해석됩니다."
    elif [[ ! logs/latest.log -ef logs/app-2026-12-20.log ]]; then
      report "logs/latest.log가 $(readlink logs/latest.log)를 가리킵니다. 가장 최근 로그를 가리키게 하세요."
    fi

    if (( problems )); then
      printf '남은 항목 %d개. 고친 뒤 같은 위치에서 다시 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '완료: 배포 링크 전환, 하드 링크 백업, 깨진 링크 수리를 모두 해냈습니다.\n'
    ;;
  *)
    printf '사용법: bash ~/link-fix.sh setup 또는 bash ~/link-fix.sh check\n'
    exit 2
    ;;
esac
