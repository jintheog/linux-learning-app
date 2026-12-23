#!/usr/bin/env bash
set -eu

case ${1:-} in
  setup)
    lab=$(mktemp -d "$HOME/file-copy.XXXXXX")
    mkdir "$lab/inbox" "$lab/archive"
    printf '%s\n' 'Morning server check' > "$lab/inbox/report.txt"
    printf '새 실습 폴더를 준비했습니다. 다음 줄을 터미널에 입력하세요.\ncd %q\n' "$lab/inbox"
    ;;
  check)
    if [[ $(basename "$PWD") != archive || $(basename "$(dirname "$PWD")") != file-copy.?????? ]]; then
      printf '위치 확인: 준비한 실습 폴더의 archive 안에서 검사하세요.\n'
      exit 1
    fi
    if [[ ! -f ../inbox/report.txt ]]; then
      printf '원본 확인: inbox에 report.txt가 남아 있어야 합니다.\n'
      exit 1
    fi
    if [[ ! -f report.txt || -L report.txt || report.txt -ef ../inbox/report.txt ]] || [[ $(sha256sum < ../inbox/report.txt) != $(sha256sum < report.txt) ]]; then
      printf '사본 확인: archive에 원본과 내용이 같은 별도의 report.txt를 만드세요.\n'
      exit 1
    fi
    printf '완료: archive에 도착했고 원본과 사본의 위치와 내용을 확인했습니다.\n'
    ;;
  *)
    printf '사용법: bash ~/file-copy.sh setup 또는 bash ~/file-copy.sh check\n'
    exit 2
    ;;
esac
