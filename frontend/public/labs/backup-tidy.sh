#!/usr/bin/env bash
# Linux Learning App: backup-tidy v1
set -eu

case ${1:-} in
  setup)
    lab=$(mktemp -d "$HOME/backup-tidy.XXXXXX")
    printf '%s\n' 'port=8080' 'log_level=info' > "$lab/app.conf"
    printf '%s\n' '2026-01-01 09:00 service started' > "$lab/old.log"
    printf '%s\n' '임시 메모' > "$lab/notes.tmp"
    touch -d '2026-01-01 09:00' "$lab/app.conf" "$lab/old.log"
    printf '새 실습 폴더를 준비했습니다. 다음 줄을 터미널에 입력하세요.\ncd %q\n' "$lab"
    ;;
  check)
    if [[ $(basename "$PWD") != backup-tidy.?????? ]]; then
      printf '위치 확인: 준비한 backup-tidy 실습 폴더 안에서 검사하세요.\n'
      exit 1
    fi
    problems=0
    same_content() { [[ $(sha256sum < "$1") == $(sha256sum < "$2") ]]; }
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }

    [[ -f app.conf ]] || report 'app.conf 원본이 실습 폴더에 그대로 있어야 합니다.'
    if [[ ! -d backup ]]; then
      report 'backup 디렉터리를 만드세요.'
    elif [[ ! -f backup/app.conf.orig ]]; then
      report 'backup 안에 app.conf.orig라는 이름으로 사본을 만드세요.'
    elif [[ -f app.conf ]] && ! same_content app.conf backup/app.conf.orig; then
      report 'backup/app.conf.orig의 내용이 app.conf와 같아야 합니다.'
    elif [[ -f app.conf && $(stat -c %Y app.conf) != $(stat -c %Y backup/app.conf.orig) ]]; then
      report '사본의 수정 시각이 원본과 다릅니다. ls -l로 비교하고, 시각을 보존하는 복사 옵션을 찾아보세요.'
    fi
    if [[ -e old.log ]]; then
      report 'old.log가 아직 실습 폴더에 있습니다. 복사가 아니라 이동해야 합니다.'
    fi
    [[ -f logs/old.log ]] || report 'logs 디렉터리 안에 old.log가 있어야 합니다.'
    [[ ! -e notes.tmp ]] || report '필요 없는 notes.tmp를 지우세요.'

    if (( problems )); then
      printf '남은 항목 %d개. 고친 뒤 같은 위치에서 다시 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '완료: 백업, 이동, 삭제가 모두 확인되었습니다.\n'
    ;;
  *)
    printf '사용법: bash ~/backup-tidy.sh setup 또는 bash ~/backup-tidy.sh check\n'
    exit 2
    ;;
esac
