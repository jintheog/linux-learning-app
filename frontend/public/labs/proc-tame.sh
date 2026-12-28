#!/usr/bin/env bash
# Linux Learning App: proc-tame v1
set -eu
export LC_ALL=C.UTF-8

libexec=/usr/local/libexec/lab-proc
state=/var/lib/proc-tame-lab
lock=/var/tmp/lab-report.lock
unit=lab-sync.service
unit_file=/etc/systemd/system/$unit

need_root() {
  if (( EUID != 0 )); then
    printf '이 단계는 관리자 권한이 필요합니다: sudo bash %s %s\n' "$0" "$1"
    exit 1
  fi
}

# PIDs of one lab program, matched by its full path so nothing else can match.
pids_of() { pgrep -f "^/bin/bash $libexec/$1( |\$)" || true; }
# A PID can be reused, so remember when the process started too.
start_of() { ps -o lstart= -p "$1" 2>/dev/null || true; }

case ${1:-} in
  setup)
    need_root setup
    learner=${SUDO_USER:-}
    if [[ -z $learner || $learner == root ]]; then
      printf '일반 계정으로 로그인한 뒤 sudo를 붙여 실행하세요.\n'
      exit 1
    fi
    if [[ -e $state || -e $libexec || -e $unit_file || -e $lock ]]; then
      printf '이전 실습의 흔적이 남아 있습니다. 먼저 정리하세요: sudo bash %s cleanup\n' "$0"
      exit 1
    fi
    trap 'printf "준비 중 오류가 났습니다. 정리한 뒤 다시 준비하세요: sudo bash %s cleanup\n" "$0"' ERR
    mkdir -m 755 "$state" "$libexec"

    cat > "$libexec/lab-report" <<'EOF'
#!/bin/bash
# Runaway report job: burns one CPU, and removes its lock file when asked to stop.
lock=/var/tmp/lab-report.lock
echo $$ > "$lock"
trap 'rm -f "$lock"; exit 0' TERM INT HUP
while :; do :; done
EOF
    cat > "$libexec/lab-stuck" <<'EOF'
#!/bin/bash
# Hung program: ignores polite requests to stop.
trap '' TERM INT HUP
while :; do sleep 2; done
EOF
    cat > "$libexec/lab-batch" <<'EOF'
#!/bin/bash
# Payroll batch: moderate CPU use, must keep running.
trap '' HUP
while :; do
  for ((i = 0; i < 60000; i++)); do :; done
  sleep 0.3
done
EOF
    cat > "$libexec/lab-sync" <<'EOF'
#!/bin/bash
# Retired sync tool, kept alive by systemd.
while :; do sleep 2; done
EOF
    chmod 755 "$libexec"/lab-*
    cat > "$unit_file" <<EOF
[Unit]
Description=Linux Learning App retired sync tool

[Service]
ExecStart=$libexec/lab-sync
User=$learner
Restart=always
RestartSec=1

[Install]
WantedBy=multi-user.target
EOF
    systemctl daemon-reload
    systemctl enable --now "$unit" >/dev/null 2>&1
    for name in lab-report lab-stuck lab-batch; do
      (cd /; setsid setpriv --reuid "$learner" --regid "$(id -g "$learner")" --init-groups "$libexec/$name" </dev/null >/dev/null 2>&1 &)
    done
    sleep 1
    batch=$(pids_of lab-batch)
    [[ $batch =~ ^[0-9]+$ ]]
    printf '%s\n' "$batch" > "$state/batch.pid"
    start_of "$batch" > "$state/batch.start"
    trap - ERR
    printf '준비 완료: lab-으로 시작하는 프로그램 네 개가 내 계정으로 실행 중입니다.\n'
    printf '상황: "서버가 느려요. CPU를 잡아먹는 게 뭔지 찾아서 정리해 주세요." top 부터 시작하세요. (top은 q로 끝냅니다)\n'
    ;;
  check)
    if [[ ! -d $state ]]; then
      printf '실습이 준비되지 않았습니다: sudo bash %s setup\n' "$0"
      exit 1
    fi
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }

    batch=$(cat "$state/batch.pid")
    if [[ $(start_of "$batch") != "$(cat "$state/batch.start")" ]]; then
      report "급여 작업 lab-batch가 꺼졌습니다. 끄면 안 되는 작업이었습니다. (재부팅해도 꺼집니다) 정리한 뒤 다시 준비하세요: sudo bash $0 cleanup → setup"
    else
      nice=$(ps -o ni= -p "$batch" | tr -d ' ')
      [[ $nice == 10 ]] || report "lab-batch의 nice 값이 $nice 입니다. 끄지 말고 우선순위만 10으로 낮추세요."
    fi

    if [[ -n $(pids_of lab-report) ]]; then
      report 'CPU를 가장 많이 쓰는 lab-report가 아직 실행 중입니다.'
    elif [[ -e $lock ]]; then
      report "lab-report가 정리할 틈 없이 강제로 끝나서 잠금 파일이 남았습니다: rm $lock. 다음에는 -9 없이 먼저 kill 하세요."
    fi

    [[ -z $(pids_of lab-stuck) ]] ||
      report 'lab-stuck이 아직 실행 중입니다. 일반 kill에 반응하지 않으면 마지막 방법을 쓰세요.'

    active=$(systemctl is-active "$unit" 2>/dev/null || true)
    enabled=$(systemctl is-enabled "$unit" 2>/dev/null || true)
    if [[ $active == active || $active == activating || -n $(pids_of lab-sync) ]]; then
      report 'lab-sync가 아직 살아 있습니다. kill 해도 다시 살아난다면 누가 되살리는지 systemctl status PID 로 확인하세요.'
    fi
    [[ $enabled == disabled ]] || report "lab-sync 서비스의 자동 시작이 '$enabled' 입니다. 재부팅해도 켜지지 않게 하세요(12단원)."

    if (( problems )); then
      printf '남은 항목 %d개. 고친 뒤 다시 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '완료: 문제 프로그램 세 개를 알맞은 방법으로 멈췄고, 급여 작업은 우선순위만 낮춰 계속 실행 중입니다.\n'
    printf '실습을 마쳤으면 정리하세요: sudo bash %s cleanup\n' "$0"
    ;;
  cleanup)
    need_root cleanup
    if [[ ! -d $state ]]; then
      printf '이 VM에서 proc-tame 실습을 준비한 기록이 없어서 아무것도 지우지 않습니다.\n'
      exit 1
    fi
    systemctl disable --now "$unit" >/dev/null 2>&1 || true
    for name in lab-report lab-stuck lab-batch lab-sync; do
      for pid in $(pids_of "$name"); do kill -KILL "$pid" 2>/dev/null || true; done
    done
    rm -f -- "$unit_file" "$lock"
    systemctl daemon-reload
    systemctl reset-failed "$unit" 2>/dev/null || true
    rm -rf -- "$libexec" "$state"
    printf '정리 완료: 실습 프로그램 네 개와 lab-sync 서비스를 모두 멈추고 지웠습니다.\n'
    ;;
  *)
    printf '사용법: sudo bash ~/proc-tame.sh setup | bash ~/proc-tame.sh check | sudo bash ~/proc-tame.sh cleanup\n'
    exit 2
    ;;
esac
