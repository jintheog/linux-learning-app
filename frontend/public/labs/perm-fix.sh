#!/usr/bin/env bash
# Linux Learning App: perm-fix v1
set -eu

case ${1:-} in
  setup)
    if (( $(id -u) == 0 )); then
      printf 'root는 권한 검사를 건너뛰기 때문에 이 실습이 되지 않습니다. 일반 계정으로 실행하세요.\n'
      exit 1
    fi
    lab=$(mktemp -d "$HOME/perm-fix.XXXXXX")
    mkdir "$lab/scripts" "$lab/reports"
    cat > "$lab/scripts/hello.sh" <<'EOF'
#!/bin/bash
echo "실행 성공: $(date '+%F %T')"
touch "$(dirname "$0")/.ran"
EOF
    printf '%s\n' '오늘 점검 결과: 이상 없음' > "$lab/reports/summary.txt"
    printf '%s\n' 'db_password=practice-only' > "$lab/secret.txt"
    chmod 644 "$lab/scripts/hello.sh" "$lab/secret.txt" "$lab/reports/summary.txt"
    chmod 600 "$lab/reports"
    printf '새 실습 폴더를 준비했습니다. 다음 줄을 터미널에 입력하세요.\ncd %q\n' "$lab"
    ;;
  check)
    if [[ $(basename "$PWD") != perm-fix.?????? ]]; then
      printf '위치 확인: 준비한 perm-fix 실습 폴더 안에서 검사하세요.\n'
      exit 1
    fi
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }

    if [[ ! -x scripts/hello.sh ]]; then
      report 'scripts/hello.sh에 소유자 실행 권한(x)이 없습니다.'
    elif [[ ! -e scripts/.ran ]]; then
      report 'hello.sh를 아직 실행하지 않았습니다. scripts 안에서 ./hello.sh로 실행하세요.'
    fi
    if [[ -e scripts/hello.sh ]] && (( 8#$(stat -c %a scripts/hello.sh) & 8#022 )); then
      report 'hello.sh에 그룹이나 다른 사용자의 쓰기 권한(w)이 있습니다. 실행 권한만 더하세요.'
    fi

    if [[ ! -x reports || ! -r reports ]]; then
      report 'reports 디렉터리에 들어가서 목록을 볼 수 있어야 합니다. 디렉터리에 필요한 권한 두 가지를 생각해 보세요.'
    elif [[ ! -r reports/summary.txt ]]; then
      report 'reports/summary.txt를 읽을 수 있어야 합니다.'
    fi

    if [[ ! -f secret.txt ]]; then
      report 'secret.txt가 없습니다. 지우지 말고 권한만 바꾸세요.'
    elif [[ $(stat -c %a secret.txt) != 600 ]]; then
      report "secret.txt의 권한이 $(stat -c %A secret.txt)입니다. 소유자만 읽고 쓸 수 있게(-rw-------) 바꾸세요."
    fi

    if (( problems )); then
      printf '남은 항목 %d개. 고친 뒤 같은 위치에서 다시 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '완료: 실행 권한, 디렉터리 권한, 비밀 파일 보호를 모두 확인했습니다.\n'
    ;;
  *)
    printf '사용법: bash ~/perm-fix.sh setup 또는 bash ~/perm-fix.sh check\n'
    exit 2
    ;;
esac
