#!/usr/bin/env bash
# Linux Learning App: shell-script v1
set -eu
export LC_ALL=C.UTF-8

make_log() { for ((i = 1; i <= $2; i++)); do printf 'line %d\n' "$i"; done > "$1"; }

case ${1:-} in
  setup)
    command -v tar >/dev/null || { printf 'tar가 없습니다: sudo dnf install tar\n'; exit 1; }
    lab=$(mktemp -d "$HOME/shell-script.XXXXXX")
    cd "$lab"
    mkdir -p logs backup shop/html 'my photos'
    touch .shell-script-lab
    make_log logs/web.log 25
    make_log logs/db.log 4
    make_log 'logs/my app.log' 12
    printf '%s\n' '<h1>shop</h1>' > shop/html/index.html
    printf '%s\n' 'APP_ENV=production' > shop/.env
    head -c 20K /dev/urandom > 'my photos/photo-1.jpg'
    cat > check-logs.sh <<'EOF'
#!/bin/bash
# logs 폴더에서 10줄이 넘는 로그를 찾아 알려 준다.
limit = 10

for file in $(ls logs); do
  lines=$(wc -l < logs/$file)
  if [ $lines -gt $limit]; then
    echo "확인 필요: $file (${lines}줄)"
  fi
done
EOF
    chmod 644 check-logs.sh
    printf '새 실습 폴더를 준비했습니다. 다음 줄을 터미널에 입력하세요.\ncd %q\n' "$lab"
    printf '상황: "전임자가 만든 check-logs.sh가 오류만 내요. 고쳐 주시고, 폴더를 백업하는 backup.sh도 새로 만들어 주세요."\n'
    ;;
  check)
    if [[ $(basename "$PWD") != shell-script.?????? || ! -e .shell-script-lab ]]; then
      printf '위치 확인: 준비한 shell-script 실습 폴더 안에서 검사하세요.\n'
      exit 1
    fi
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }
    lab=$PWD
    tmp=$(mktemp -d)
    trap 'rm -rf -- "$tmp"' EXIT

    # Things that keep a script from starting at all. Returns 1 when there is no point in running it.
    can_run() {
      if [[ ! -f $1 ]]; then report "$1 이(가) 없습니다."; return 1; fi
      if grep -q $'\r' "$1"; then
        report "$1 의 줄 끝이 Windows 방식(CRLF)입니다. 고치기: sed -i 's/\\r\$//' $1"
        return 1
      fi
      [[ $(head -n 1 "$1") =~ ^'#!'\ *(/usr)?/bin/(env\ +)?bash ]] || report "$1 의 첫 줄이 #!/bin/bash 가 아닙니다."
      if ! errors=$(bash -n "$1" 2>&1); then
        report "$1 에 문법 오류가 있습니다: $(head -n 1 <<<"$errors")"
        return 1
      fi
      if [[ ! -x $1 ]]; then report "$1 에 실행 권한이 없습니다(6단원). chmod u+x $1"; return 1; fi
    }
    # Runs a copy of the learner's script in a scratch folder: run NAME SCRIPT ARGS...
    run() {
      local dir=$tmp/$1 script=$2
      shift 2
      cp -p "$lab/$script" "$dir/"
      status=0
      (cd "$dir" && timeout 10 "./$script" "$@") </dev/null >"$tmp/out" 2>"$tmp/err" || status=$?
    }

    # check-logs.sh: other files than the learner has, so fixed answers do not pass
    if can_run check-logs.sh; then
      mkdir -p "$tmp/logs-test/logs"
      make_log "$tmp/logs-test/logs/access.log" 31
      make_log "$tmp/logs-test/logs/ten.log" 10
      make_log "$tmp/logs-test/logs/small.log" 2
      make_log "$tmp/logs-test/logs/night batch.log" 11
      run logs-test check-logs.sh
      if (( status == 124 )); then
        report 'check-logs.sh가 10초 안에 끝나지 않습니다. 반복문이 끝나는지 보세요.'
      elif [[ -s $tmp/err ]]; then
        report "check-logs.sh가 오류를 냅니다: $(head -n 1 "$tmp/err")"
      else
        grep -qF 'access.log (31줄)' "$tmp/out" || report 'check-logs.sh가 31줄짜리 로그를 찾지 못합니다. (시험용 파일로 실행한 결과입니다)'
        grep -qF 'night batch.log (11줄)' "$tmp/out" || report 'check-logs.sh가 이름에 공백이 있는 로그를 제대로 다루지 못합니다. $(ls logs) 대신 logs/* 를 쓰고 변수를 큰따옴표로 감싸세요.'
        if grep -qE 'ten\.log|small\.log' "$tmp/out"; then
          report 'check-logs.sh가 10줄 이하인 로그까지 알려 줍니다. 10줄을 "넘는" 것만 알려야 합니다.'
        fi
      fi
    fi

    # backup.sh
    if can_run backup.sh; then
      mkdir -p "$tmp/none/backup"
      run none backup.sh
      if (( status == 124 )); then
        report 'backup.sh가 10초 안에 끝나지 않습니다. 입력을 기다리거나 반복이 끝나지 않는지 보세요.'
      else
        (( status == 1 )) || report "backup.sh를 폴더 이름 없이 실행했을 때 종료 코드가 $status 입니다. 사용법을 알리고 exit 1로 끝나야 합니다."
        [[ -s $tmp/err ]] || report 'backup.sh를 폴더 이름 없이 실행했을 때 안내가 표준 오류로 나오지 않습니다. echo "..." >&2 를 쓰세요.'
        [[ -z $(ls -A "$tmp/none/backup") ]] || report 'backup.sh를 폴더 이름 없이 실행했는데 백업 파일이 생깁니다.'

        mkdir -p "$tmp/good/backup" "$tmp/good/site" "$tmp/good/my data"
        printf 'a\n' > "$tmp/good/site/.hidden"
        printf 'b\n' > "$tmp/good/my data/note.txt"
        cp -a "$tmp/good" "$tmp/mixed"
        run good backup.sh site 'my data'
        (( status == 0 )) || report "backup.sh가 정상 폴더 두 개를 받았는데 종료 코드가 $status 입니다. 성공하면 0이어야 합니다. $(head -n 1 "$tmp/err")"
        for pair in 'site|site/.hidden' 'my data|my data/note.txt'; do
          name=${pair%%|*}
          file=$(find "$tmp/good/backup" -name "$name-[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9].tar.gz")
          if [[ -z $file ]]; then
            report "'$name' 폴더를 백업해도 backup/$name-년-월-일.tar.gz 가 생기지 않습니다. 생긴 파일: $(ls -m "$tmp/good/backup")"
          elif ! tar -tzf "$file" 2>/dev/null | sed 's|^\./||' | grep -qxF "${pair#*|}"; then
            report "'$name' 백업 안에 ${pair#*|} 이(가) 없습니다. 폴더째로 묶었는지 보세요(20단원)."
          fi
        done

        run mixed backup.sh no-such-dir site
        (( status == 1 )) || report "backup.sh가 없는 폴더를 받았는데 종료 코드가 $status 입니다. 하나라도 실패하면 마지막에 1로 끝나야 합니다."
        [[ -n $(find "$tmp/mixed/backup" -name 'site-*.tar.gz') ]] || report 'backup.sh가 없는 폴더를 만나면 그 뒤의 폴더를 백업하지 않습니다. 오류를 알리고 다음 폴더로 넘어가세요.'
        [[ -z $(find "$tmp/mixed/backup" -name 'no-such-dir*') ]] || report 'backup.sh가 없는 폴더의 빈 백업 파일을 만듭니다. tar 전에 [ -d ... ]로 확인하세요.'
        grep -q 'no-such-dir' "$tmp/err" || report 'backup.sh의 오류 메시지에 어느 폴더가 없는지 나오지 않습니다. 표준 오류(>&2)로 이름을 알려 주세요.'
      fi
    fi

    if (( problems )); then
      printf '\n남은 항목 %d개. 고친 뒤 같은 위치에서 다시 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '\n완료: 고장 난 스크립트를 고쳤고, 잘못된 입력에도 안전한 백업 스크립트를 직접 만들었습니다.\n'
    ;;
  *)
    printf '사용법: bash ~/shell-script.sh setup 또는 bash ~/shell-script.sh check\n'
    exit 2
    ;;
esac
