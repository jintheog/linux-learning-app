#!/usr/bin/env bash
# Linux Learning App: log-search v1
set -eu

case ${1:-} in
  setup)
    lab=$(mktemp -d "$HOME/log-search.XXXXXX")
    ips=(192.168.10.11 192.168.10.23 192.168.10.37 192.168.10.52 192.168.10.68 10.0.0.5)
    paths=(/index.html /login /api/orders /api/users /images/logo.png /health)
    statuses=(200 200 200 200 200 200 304 404 500)
    hot=${ips[RANDOM % ${#ips[@]}]}
    {
      for i in $(seq 1 180); do
        if (( i % 4 == 0 )); then ip=$hot; else ip=${ips[RANDOM % ${#ips[@]}]}; fi
        printf '%s - - [23/Dec/2026:%02d:%02d:%02d +0900] "GET %s HTTP/1.1" %s %d\n' \
          "$ip" $((9 + i / 60)) $((i % 60)) $((RANDOM % 60)) "${paths[RANDOM % ${#paths[@]}]}" \
          "${statuses[RANDOM % ${#statuses[@]}]}" $((1000 + RANDOM % 9000))
      done
    } > "$lab/access.log"
    levels=(INFO INFO INFO INFO WARN ERROR)
    messages=('request handled' 'cache refreshed' 'slow query 2.3s' 'database connection failed' 'user login' 'disk usage 81%')
    {
      for i in $(seq 1 120); do
        printf '2026-12-23 %02d:%02d:%02d %s %s\n' $((9 + i / 60)) $((i % 60)) $((RANDOM % 60)) \
          "${levels[RANDOM % ${#levels[@]}]}" "${messages[RANDOM % ${#messages[@]}]}"
      done
    } > "$lab/app.log"
    printf '%s\n' '# 일일 점검 보고' '# 아래에 오늘의 ERROR 개수를 덧붙입니다.' > "$lab/report.txt"
    printf '새 실습 폴더를 준비했습니다. 다음 줄을 터미널에 입력하세요.\ncd %q\n' "$lab"
    ;;
  check)
    if [[ $(basename "$PWD") != log-search.?????? ]]; then
      printf '위치 확인: 준비한 log-search 실습 폴더 안에서 검사하세요.\n'
      exit 1
    fi
    for f in access.log app.log; do
      [[ -f $f ]] || { printf '%s가 없습니다. 원본 로그는 지우거나 덮어쓰지 마세요. 다시 준비하세요: bash ~/log-search.sh setup\n' "$f"; exit 1; }
    done
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }
    errors=$(grep -c ' ERROR ' app.log || true)

    # files
    if [[ ! -f errors.txt ]]; then
      report 'errors.txt가 없습니다. app.log에서 ERROR 줄만 골라 리다이렉션(>)으로 저장하세요.'
    elif [[ $(grep ' ERROR ' app.log) != "$(cat errors.txt)" ]]; then
      report 'errors.txt에는 app.log의 ERROR 줄만, 빠짐없이 원래 순서대로 들어 있어야 합니다.'
    fi
    mapfile -t rep < <(cat report.txt 2>/dev/null || true)
    if [[ ${rep[0]:-} != '# 일일 점검 보고' ]]; then
      report 'report.txt의 원래 첫 줄이 사라졌습니다. > 는 파일을 덮어씁니다. 덧붙이려면 >> 를 씁니다. setup으로 새로 시작하세요.'
    elif [[ ${rep[-1]:-} != "$errors" ]]; then
      report 'report.txt 마지막 줄에 app.log의 ERROR 줄 개수(숫자만)를 덧붙이세요. grep의 개수 세기 옵션을 찾아보세요.'
    fi
    if [[ ! -s conf-list.txt ]]; then
      report 'conf-list.txt가 없거나 비어 있습니다. /etc 아래에서 이름이 .conf로 끝나는 파일 목록을 저장하세요.'
    elif grep -q 'Permission denied' conf-list.txt; then
      report 'conf-list.txt에 Permission denied 오류가 섞여 있습니다. 오류(2번 출력)는 따로 버리세요.'
    elif grep -qv '^/etc/.*\.conf$' conf-list.txt; then
      report 'conf-list.txt에는 /etc로 시작하고 .conf로 끝나는 경로만 있어야 합니다.'
    fi

    # questions
    ask() {
      local question=$1 expected=$2 hint=$3 answer
      printf '\n%s\n> ' "$question"
      IFS= read -r answer || { printf '\n입력이 끝났습니다.\n'; exit 2; }
      answer=${answer//[[:space:]]/}
      if [[ $answer == "$expected" ]]; then printf '맞았습니다.\n'; else report "$hint"; fi
    }
    ask '1. access.log에서 상태 코드가 500인 요청은 몇 개인가요?' \
      "$(awk '$9 == 500' access.log | wc -l)" "grep ' 500 ' access.log의 결과 줄 수를 세 보세요. 개수만 필요하면 -c를 씁니다."
    ask '2. access.log에서 요청을 가장 많이 보낸 IP 주소는?' \
      "$(cut -d' ' -f1 access.log | sort | uniq -c | sort -nr | head -n 1 | awk '{ print $2 }')" \
      '첫 칸(IP)만 잘라 정렬한 뒤 같은 줄을 세고, 많은 순서로 다시 정렬해 보세요.'

    if (( problems )); then
      printf '\n남은 항목 %d개. 고친 뒤 같은 위치에서 다시 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '\n완료: grep으로 걸러 내고, >와 >>와 2>를 구분해 저장하고, 파이프로 집계까지 해냈습니다.\n'
    ;;
  *)
    printf '사용법: bash ~/log-search.sh setup 또는 bash ~/log-search.sh check\n'
    exit 2
    ;;
esac
