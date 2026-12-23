#!/usr/bin/env bash
# Linux Learning App: vi-edit v1
set -eu

case ${1:-} in
  setup)
    lab=$(mktemp -d "$HOME/vi-edit.XXXXXX")
    cat > "$lab/server.conf" <<'EOF'
# 실습용 웹 서비스 설정
port=8080
log_level=debug
max_clients=100
old_option=yes
EOF
    printf '새 실습 폴더를 준비했습니다. 다음 줄을 터미널에 입력하세요.\ncd %q\n' "$lab"
    ;;
  check)
    if [[ $(basename "$PWD") != vi-edit.?????? ]]; then
      printf '위치 확인: 준비한 vi-edit 실습 폴더 안에서 검사하세요.\n'
      exit 1
    fi
    if [[ -e .server.conf.swp ]]; then
      printf '%s\n' '.server.conf.swp 파일이 있습니다. vi가 아직 열려 있거나, 저장하지 않고 창을 닫은 흔적입니다.' \
        '다른 터미널에 vi가 열려 있다면 :wq로 닫으세요. 열린 곳이 없다면 rm .server.conf.swp로 지운 뒤 다시 검사하세요.'
      exit 1
    fi
    if [[ ! -f server.conf ]]; then
      printf 'server.conf가 없습니다. 다시 준비하세요: bash ~/vi-edit.sh setup\n'
      exit 1
    fi
    mapfile -t lines < <(sed 's/[[:space:]]*$//' server.conf | grep -v '^$')
    has() { local l; for l in "${lines[@]}"; do [[ $l == "$1" ]] && return 0; done; return 1; }
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }

    has '# 실습용 웹 서비스 설정' || report '첫 줄의 주석(# 실습용 웹 서비스 설정)은 그대로 두세요. vi 안에서는 u로 되돌릴 수 있고, 이미 저장하고 나왔다면 setup으로 새로 시작하세요.'
    has 'port=9090' || report 'port 값을 9090으로 바꾸세요.'
    ! has 'port=8080' || report 'port=8080 줄이 아직 남아 있습니다.'
    has 'log_level=info' || report 'log_level 값을 info로 바꾸세요.'
    has 'max_clients=100' || report 'max_clients=100 줄은 바꾸지 마세요.'
    ! grep -q 'old_option' server.conf || report 'old_option 줄을 통째로 지우세요. 그 줄로 가서 일반 모드에서 dd를 누릅니다.'
    last=''
    (( ${#lines[@]} == 0 )) || last=${lines[-1]}
    [[ $last == 'timeout=30' ]] || report '파일 마지막 줄에 timeout=30을 추가하세요.'
    (( ${#lines[@]} == 5 )) || report "내용이 있는 줄이 ${#lines[@]}개입니다. 주석, port, log_level, max_clients, timeout 다섯 줄이어야 합니다. cat server.conf로 확인하세요."

    if (( problems )); then
      printf '남은 항목 %d개. vi server.conf로 다시 열어 고친 뒤 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '완료: vi로 값 바꾸기, 줄 지우기, 줄 추가하기, 저장하기를 모두 해냈습니다.\n'
    ;;
  *)
    printf '사용법: bash ~/vi-edit.sh setup 또는 bash ~/vi-edit.sh check\n'
    exit 2
    ;;
esac
