#!/usr/bin/env bash
# Linux Learning App: find-help v1
set -eu

case ${1:-} in
  setup)
    lab=$(mktemp -d "$HOME/find-help.XXXXXX")
    names=(alpha bravo charlie delta)
    ages=($(shuf -e 1 2 3 4))
    sizes=($(shuf -e 120 900 4000 25000))
    for i in 0 1 2 3; do
      file="$lab/log-${names[i]}.txt"
      head -c "${sizes[i]}" /dev/zero | tr '\0' 'x' > "$file"
      touch -d "${ages[i]} days ago" "$file"
    done
    printf '새 실습 폴더를 준비했습니다. 다음 줄을 터미널에 입력하세요.\ncd %q\n' "$lab"
    ;;
  check)
    if [[ $(basename "$PWD") != find-help.?????? ]]; then
      printf '위치 확인: 준비한 find-help 실습 폴더 안에서 검사하세요.\n'
      exit 1
    fi
    mistakes=0
    ask() {
      local question=$1 expected=$2 hint=$3 answer
      printf '\n%s\n> ' "$question"
      IFS= read -r answer || { printf '\n입력이 끝났습니다. 다시 시도하세요.\n'; exit 2; }
      answer=${answer#./}
      answer=${answer//[[:space:]]/}
      if [[ $answer == "$expected" ]]; then
        printf '맞았습니다.\n'
      else
        printf '다시 확인: %s\n' "$hint"
        mistakes=$((mistakes + 1))
      fi
    }
    ask '1. 이 폴더에서 가장 최근에 수정된 파일의 이름은?' "$(ls -t log-*.txt | head -n 1)" \
      'ls --help에서 수정 시각(modification time)으로 정렬하는 옵션을 찾아 ls -l과 함께 써 보세요.'
    ask '2. 이 폴더에서 크기가 가장 큰 파일의 이름은?' "$(ls -S log-*.txt | head -n 1)" \
      'ls --help에서 크기(size)로 정렬하는 옵션을 찾아보세요.'
    ask '3. 파일시스템(file system)의 사용량과 남은 공간을 보여 주는 명령의 이름은?' 'df' \
      "man -k 'file system space'로 설명에 그 낱말이 들어간 명령을 찾아보세요."
    shell=$(awk -F: -v user="$(id -un)" '$1 == user { print $7 }' /etc/passwd 2>/dev/null || true)
    if [[ -n $shell ]]; then
      ask "4. /etc/passwd에서 내 계정 줄의 마지막 필드(로그인 셸)는?" "$shell" \
        'man 5 passwd에서 필드 순서를 읽고, less /etc/passwd에서 /내계정이름 으로 검색해 내 줄을 찾아보세요.'
    else
      printf '\n4번은 건너뜁니다: 이 계정은 /etc/passwd가 아닌 다른 곳(회사 계정 서버 등)에 등록되어 있습니다.\n'
    fi
    if (( mistakes )); then
      printf '\n미확인 항목 %d개. 같은 위치에서 다시 검사할 수 있습니다.\n' "$mistakes"
      exit 1
    fi
    printf '\n완료: 도움말과 매뉴얼에서 필요한 정보를 찾아 모든 문제를 풀었습니다.\n'
    ;;
  *)
    printf '사용법: bash ~/find-help.sh setup 또는 bash ~/find-help.sh check\n'
    exit 2
    ;;
esac
