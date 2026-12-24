#!/usr/bin/env bash
# Linux Learning App: service-fix v1
set -eu

unit=lab-web.service
unit_file=/etc/systemd/system/$unit
conf=/etc/lab-web.conf
libexec=/usr/local/libexec/lab-web
webroot=/srv/lab-web
marker=/var/lib/lab-web.marker
url=http://127.0.0.1:8080/

need_root() {
  if (( EUID != 0 )); then
    printf '이 단계는 관리자 권한이 필요합니다: sudo bash %s %s\n' "$0" "$1"
    exit 1
  fi
}

case ${1:-} in
  setup)
    need_root setup
    if [[ -e $marker || -e $unit_file || -e $conf || -e $libexec || -e $webroot ]]; then
      printf '이전 실습의 흔적이 남아 있습니다. 먼저 정리하세요: sudo bash %s cleanup\n' "$0"
      exit 1
    fi
    command -v python3 >/dev/null || { printf 'python3가 없습니다: sudo dnf install python3\n'; exit 1; }
    if ss -Hltn 'sport = :8080' | grep -q .; then
      printf '8080번 포트를 이미 다른 프로그램이 쓰고 있어서 실습을 준비하지 않습니다. 확인: sudo ss -ltnp sport = :8080\n'
      exit 1
    fi
    touch "$marker"
    mkdir -p "$libexec" "$webroot/html"
    cat > "$libexec/start.sh" <<'EOF'
#!/bin/bash
# lab-web: reads /etc/lab-web.conf and serves a small page on 127.0.0.1
conf=/etc/lab-web.conf
port=$(sed -n 's/^port=//p' "$conf")
root=$(sed -n 's/^root=//p' "$conf")
if [[ ! $port =~ ^[0-9]+$ ]]; then
  echo "lab-web: 설정 오류: port 값 '$port' 은(는) 숫자가 아닙니다 ($conf)" >&2
  exit 1
fi
if [[ ! -d $root ]]; then
  echo "lab-web: 설정 오류: root 디렉터리 '$root' 이(가) 없습니다 ($conf)" >&2
  exit 1
fi
echo "lab-web: $root 를 127.0.0.1:$port 에서 제공합니다"
exec python3 -m http.server "$port" --bind 127.0.0.1 --directory "$root"
EOF
    chmod 755 "$libexec/start.sh"
    printf '%s\n' '<h1>lab-web OK</h1>' > "$webroot/html/index.html"
    chmod -R a+rX "$webroot"
    printf '%s\n' '# lab-web 설정 파일' 'port=8080;' 'root=/srv/lab-web/htlm' > "$conf"
    chmod 644 "$conf"
    cat > "$unit_file" <<EOF
[Unit]
Description=Linux Learning App practice web server
After=network.target

[Service]
ExecStart=$libexec/start.sh
DynamicUser=yes

[Install]
WantedBy=multi-user.target
EOF
    systemctl daemon-reload
    systemctl start "$unit" 2>/dev/null || true
    sleep 1
    printf '준비 완료: %s 서비스를 만들었습니다.\n' "$unit"
    printf '상황: "lab-web 서비스가 안 떠요. 재부팅해도 켜져 있어야 해요."라는 요청을 받았습니다. systemctl status lab-web 부터 시작하세요.\n'
    ;;
  check)
    if [[ ! -e $marker ]]; then
      printf '실습이 준비되지 않았습니다: sudo bash %s setup\n' "$0"
      exit 1
    fi
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }
    port=$(sed -n 's/^port=//p' "$conf" 2>/dev/null || true)
    root=$(sed -n 's/^root=//p' "$conf" 2>/dev/null || true)
    [[ $port == 8080 ]] || report "$conf 의 port 값이 '$port' 입니다. 숫자 8080만 남기세요."
    [[ $root == "$webroot/html" ]] || report "$conf 의 root 값 '$root' 이(가) 실제 디렉터리와 다릅니다. ls $webroot 로 이름을 확인하세요."
    active=$(systemctl is-active "$unit" 2>/dev/null || true)
    [[ $active == active ]] || report "서비스 상태가 '$active' 입니다. 설정을 고친 뒤 다시 시작하고, 실패하면 journalctl -u lab-web 으로 이유를 보세요."
    enabled=$(systemctl is-enabled "$unit" 2>/dev/null || true)
    [[ $enabled == enabled ]] || report "부팅할 때 자동 시작 설정이 '$enabled' 입니다. 재부팅해도 켜지게 하세요."
    if [[ $active == active ]]; then
      if ! curl -fsS --max-time 3 "$url" 2>/dev/null | grep -q 'lab-web OK'; then
        report "서비스는 실행 중인데 $url 에서 기대한 페이지가 오지 않습니다. 설정을 고친 뒤 재시작했는지 확인하세요."
      fi
    fi
    if (( problems )); then
      printf '남은 항목 %d개. 고친 뒤 다시 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '완료: lab-web이 실행 중이고, 부팅 시 자동 시작되며, %s 에서 응답합니다.\n' "$url"
    printf '실습을 마쳤으면 정리하세요: sudo bash %s cleanup\n' "$0"
    ;;
  cleanup)
    need_root cleanup
    if [[ ! -e $marker ]]; then
      printf '이 VM에서 service-fix 실습을 준비한 기록이 없어서 아무것도 지우지 않습니다.\n'
      exit 1
    fi
    systemctl disable --now "$unit" 2>/dev/null || true
    rm -f -- "$unit_file" "$conf" "$conf.bak"
    systemctl daemon-reload
    systemctl reset-failed "$unit" 2>/dev/null || true
    rm -rf -- "$libexec" "$webroot"
    rm -f -- "$marker"
    printf '정리 완료: lab-web 서비스, 설정 파일, 실습 파일을 모두 지웠습니다.\n'
    ;;
  *)
    printf '사용법: sudo bash ~/service-fix.sh setup | bash ~/service-fix.sh check | sudo bash ~/service-fix.sh cleanup\n'
    exit 2
    ;;
esac
