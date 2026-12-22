#!/usr/bin/env bash
# Linux Learning App: server-info v1
set -eu
if [[ ${1:-} != check ]]; then
  printf '%s\n' '서버 정보 확인 · v1' '서버를 살펴본 뒤 같은 VM에서 실행하세요. 설정은 바꾸지 않습니다.' '사용법: bash ~/server-info.sh check'
  exit 2
fi

normalize() { local v=${1,,}; v=${v//\"/}; v=${v//[[:space:]]/}; printf '%s' "$v"; }
mistakes=0
ask() {
  local question=$1 hint=$2 answer ok=0 candidate
  shift 2
  printf '\n%s\n> ' "$question"
  IFS= read -r answer || { printf '\n입력이 끝났습니다. 다시 시도하세요.\n'; exit 2; }
  for candidate in "$@"; do
    if [[ -n $candidate && $(normalize "$answer") == "$(normalize "$candidate")" ]]; then ok=1; fi
  done
  if (( ok )); then
    printf '맞았습니다.\n'
  else
    printf '다시 확인: %s\n' "$hint"
    mistakes=$((mistakes + 1))
  fi
}

pretty=$(. /etc/os-release && printf '%s' "$PRETTY_NAME")
kernel=$(uname -r)
cpus=$(nproc)
disks=$(lsblk -dn -o TYPE | grep -cx disk || true)
root_source=$(findmnt -no SOURCE /)

ask '1. 운영체제 이름과 버전은? (/etc/os-release의 PRETTY_NAME 값)' \
  'cat /etc/os-release를 실행하고 PRETTY_NAME= 뒤의 값을 따옴표 없이 적으세요.' "$pretty"
ask '2. 실행 중인 커널 버전은?' \
  'uname -r의 출력을 한 줄 그대로 적으세요. 배포판 버전과 다른 값입니다.' "$kernel"
ask '3. 이 서버가 쓸 수 있는 CPU 개수는?' \
  'nproc의 출력을 확인하세요. lscpu의 CPU(s) 줄과 같은 값입니다.' "$cpus"
ask '4. 디스크(TYPE이 disk)는 몇 개인가요?' \
  'lsblk에서 TYPE 칸이 disk인 줄만 세세요. part, lvm, rom은 세지 않습니다.' "$disks"
ask '5. 루트(/)에 연결된 장치 이름은? (df -h /의 첫 칸)' \
  'df -h /를 실행하고 Filesystem 칸의 값을 그대로 적으세요.' "$root_source" "${root_source#/dev/}" "${root_source##*/}"

if (( mistakes )); then
  printf '\n미확인 항목 %d개. 다시 확인한 뒤 검사할 수 있습니다.\n' "$mistakes"
  exit 1
fi
printf '\n완료: 이 서버의 기본 정보를 모두 확인했습니다. 인계 메모는 이런 모양이 됩니다.\n\n'
printf '  호스트   %s\n  OS       %s\n  커널     %s\n  CPU      %s개\n  메모리   %s\n  디스크   %s개\n  루트(/)  %s (사용률 %s)\n' \
  "$(hostname)" "$pretty" "$kernel" "$cpus" "$(free -h | awk '/^Mem:/ { print $2 }')" "$disks" "$root_source" \
  "$(df -h --output=pcent / | tail -n 1 | tr -d ' ')"
