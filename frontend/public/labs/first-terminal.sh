#!/usr/bin/env bash
# Linux Learning App: first-terminal v1
set -eu
if [[ ${1:-} != check ]]; then
  printf '%s\n' '첫 터미널 · v1' 'hostname, whoami, pwd의 결과를 확인한 위치에서 실행하세요.' '사용법: bash first-terminal.sh check'
  exit 2
fi
ask() {
  local question=$1 expected=$2 hint=$3 answer
  printf '%s\n> ' "$question"
  IFS= read -r answer || { printf '\n입력이 끝났습니다. 다시 시도하세요.\n'; exit 2; }
  if [[ "$answer" == "$expected" ]]; then
    printf '맞았습니다.\n'
  else
    printf '다시 확인: %s\n' "$hint"
    mistakes=$((mistakes + 1))
  fi
}
mistakes=0
ask '지금 명령을 실행하는 컴퓨터의 호스트 이름은?' "$(hostname)" 'hostname의 출력을 확인하세요.'
ask '현재 사용자 이름은?' "$(whoami)" 'whoami의 출력을 확인하세요.'
ask '현재 작업 디렉터리의 전체 경로는?' "$(pwd)" '같은 위치에서 pwd를 실행하고 /부터 적어 보세요.'
if (( mistakes )); then
  printf '미확인 항목 %d개. 같은 위치에서 다시 검사할 수 있습니다.\n' "$mistakes"
  exit 1
fi
printf '첫 터미널 · v1 완료: 이 VM의 호스트, 사용자, 작업 위치를 모두 확인했습니다.\n'
