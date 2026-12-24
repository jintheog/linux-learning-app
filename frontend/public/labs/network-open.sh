#!/usr/bin/env bash
# Linux Learning App: network-open v1
set -eu

unit=lab-api.service
unit_file=/etc/systemd/system/$unit
conf=/etc/lab-api.conf
libexec=/usr/local/libexec/lab-api
webroot=/srv/lab-api
marker=/var/lib/lab-api.marker
port=8081

need_root() {
  if (( EUID != 0 )); then
    printf '이 단계는 관리자 권한이 필요합니다: sudo bash %s %s\n' "$0" "$1"
    exit 1
  fi
}

# The report lives in the home of the person who ran sudo, not in /root.
lab_user=${SUDO_USER:-root}
lab_home=$(awk -F: -v u="$lab_user" '$1 == u { print $6 }' /etc/passwd)
lab_home=${lab_home:-$HOME}
report_file=$lab_home/net-report.txt

# The zone that guards the interface of the default route, or the default zone.
lab_zone() {
  local dev zone
  dev=$(ip route show default 2>/dev/null | awk '{ for (i = 1; i < NF; i++) if ($i == "dev") { print $(i + 1); exit } }')
  zone=
  [[ -n $dev ]] && zone=$(firewall-cmd --get-zone-of-interface="$dev" 2>/dev/null || true)
  [[ -n $zone ]] || zone=$(firewall-cmd --get-default-zone)
  printf '%s\n' "$zone"
}

value_of() { sed -n "s/^$1=[[:space:]]*//p" "$2" 2>/dev/null | head -n 1 | tr -d '[:space:]'; }

case ${1:-} in
  setup)
    need_root setup
    if [[ -e $marker || -e $unit_file || -e $conf || -e $libexec || -e $webroot || -e $report_file ]]; then
      printf '이전 실습의 흔적이 남아 있습니다. 먼저 정리하세요: sudo bash %s cleanup\n' "$0"
      exit 1
    fi
    command -v python3 >/dev/null || { printf 'python3가 없습니다: sudo dnf install python3\n'; exit 1; }
    if ! systemctl is-active --quiet firewalld; then
      printf '방화벽(firewalld)이 꺼져 있습니다. 12단원에서 배운 대로 켠 뒤 다시 준비하세요: sudo systemctl enable --now firewalld\n'
      exit 1
    fi
    zone=$(lab_zone)
    if firewall-cmd --zone="$zone" --query-port=$port/tcp >/dev/null 2>&1 ||
       firewall-cmd --permanent --zone="$zone" --query-port=$port/tcp >/dev/null 2>&1; then
      printf '방화벽에 %s/tcp가 이미 열려 있어서 실습을 준비하지 않습니다. 확인: sudo firewall-cmd --list-all\n' "$port"
      exit 1
    fi
    if ss -Hltn "sport = :$port" | grep -q .; then
      printf '%s번 포트를 이미 다른 프로그램이 쓰고 있어서 실습을 준비하지 않습니다. 확인: sudo ss -ltnp sport = :%s\n' "$port" "$port"
      exit 1
    fi
    touch "$marker"
    mkdir -p "$libexec" "$webroot/html"
    cat > "$libexec/start.sh" <<'EOF'
#!/bin/bash
# lab-api: reads /etc/lab-api.conf and serves a small page
conf=/etc/lab-api.conf
port=$(sed -n 's/^port=//p' "$conf")
bind=$(sed -n 's/^bind=//p' "$conf")
echo "lab-api: $bind:$port 에서 요청을 기다립니다"
exec python3 -m http.server "$port" --bind "$bind" --directory /srv/lab-api/html
EOF
    chmod 755 "$libexec/start.sh"
    printf '%s\n' '<h1>lab-api OK</h1>' > "$webroot/html/index.html"
    chmod -R a+rX "$webroot"
    printf '%s\n' '# lab-api 설정 파일' "port=$port" 'bind=127.0.0.1' > "$conf"
    chmod 644 "$conf"
    cat > "$unit_file" <<EOF
[Unit]
Description=Linux Learning App practice API server
After=network.target

[Service]
ExecStart=$libexec/start.sh
DynamicUser=yes

[Install]
WantedBy=multi-user.target
EOF
    systemctl daemon-reload
    systemctl enable --now "$unit" >/dev/null 2>&1
    printf '%s\n' '# 내 VM의 네트워크 정보를 = 뒤에 적으세요. 예: ip=192.168.0.10' 'ip=' 'gateway=' 'dns=' > "$report_file"
    chown "$lab_user": "$report_file"
    sleep 1
    printf '준비 완료: %s 서비스가 실행 중이고, %s 를 만들었습니다.\n' "$unit" "$report_file"
    printf '상황: "VM 안에서는 lab-api가 되는데, 내 PC에서는 접속이 안 돼요."라는 요청을 받았습니다. ip -br addr 부터 시작하세요.\n'
    ;;
  check)
    need_root check
    if [[ ! -e $marker ]]; then
      printf '실습이 준비되지 않았습니다: sudo bash %s setup\n' "$0"
      exit 1
    fi
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }

    ip_ans=$(value_of ip "$report_file"); ip_ans=${ip_ans%%/*}
    gw_ans=$(value_of gateway "$report_file")
    dns_ans=$(value_of dns "$report_file")
    my_ips=$(ip -4 -o addr show scope global | awk '{ split($4, a, "/"); print a[1] }')
    my_gws=$(ip route show default | awk '{ print $3 }')
    my_dns=$(awk '$1 == "nameserver" { print $2 }' /etc/resolv.conf 2>/dev/null || true)
    if command -v nmcli >/dev/null; then
      my_dns+=$'\n'$(nmcli -g IP4.DNS device show 2>/dev/null | tr '|' '\n' | tr -d ' ' || true)
    fi
    if [[ ! -f $report_file ]]; then
      report "$report_file 이 없습니다. ip=, gateway=, dns= 세 줄을 만들어 적으세요."
    else
      grep -qxF -- "$ip_ans" <<<"$my_ips" && [[ -n $ip_ans ]] ||
        report "$report_file 의 ip 값 '$ip_ans' 은(는) 이 VM의 주소가 아닙니다. ip -br addr 에서 lo가 아닌 장치의 주소를 보세요."
      grep -qxF -- "$gw_ans" <<<"$my_gws" && [[ -n $gw_ans ]] ||
        report "$report_file 의 gateway 값 '$gw_ans' 이(가) 기본 경로의 게이트웨이와 다릅니다. ip route 의 default 줄을 보세요."
      grep -qxF -- "$dns_ans" <<<"$my_dns" && [[ -n $dns_ans ]] ||
        report "$report_file 의 dns 값 '$dns_ans' 이(가) 이 VM이 쓰는 DNS 서버가 아닙니다. /etc/resolv.conf 를 보세요."
    fi

    bind=$(value_of bind "$conf")
    [[ $bind == 0.0.0.0 ]] ||
      report "$conf 의 bind 값이 '$bind' 입니다. 127.0.0.1은 VM 자신만 접속할 수 있는 주소입니다. 모든 주소에서 받으려면 0.0.0.0으로 바꾸세요."
    if ! ss -Hltn "sport = :$port" | awk '{ print $4 }' | grep -qx "0.0.0.0:$port"; then
      now=$(ss -Hltn "sport = :$port" | awk '{ print $4 }' | head -n 1)
      report "지금 $port번 포트는 '${now:-아무도 안 들음}' 에서 듣고 있습니다. 설정을 고친 뒤 sudo systemctl restart lab-api 로 다시 시작하세요."
    fi
    zone=$(lab_zone)
    firewall-cmd --zone="$zone" --query-port=$port/tcp >/dev/null 2>&1 ||
      report "방화벽의 지금 설정(runtime)에 $port/tcp가 열려 있지 않습니다 (zone: $zone)."
    firewall-cmd --permanent --zone="$zone" --query-port=$port/tcp >/dev/null 2>&1 ||
      report "방화벽의 영구 설정(permanent)에 $port/tcp가 없습니다. 재부팅하거나 --reload 하면 다시 닫힙니다 (zone: $zone)."
    if [[ -n $ip_ans ]] && grep -qxF -- "$ip_ans" <<<"$my_ips"; then
      curl -fsS --max-time 3 "http://$ip_ans:$port/" 2>/dev/null | grep -q 'lab-api OK' ||
        report "http://$ip_ans:$port/ 에서 페이지가 오지 않습니다."
    fi

    if (( problems )); then
      printf '남은 항목 %d개. 고친 뒤 다시 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '완료: lab-api가 %s:%s 에서 응답하고, 방화벽이 지금과 재부팅 후 모두 %s/tcp를 허용합니다.\n' "$ip_ans" "$port" "$port"
    printf '내 PC(Windows)의 브라우저에서 http://%s:%s/ 를 열어 보세요. 마친 뒤 정리: sudo bash %s cleanup\n' "$ip_ans" "$port" "$0"
    ;;
  cleanup)
    need_root cleanup
    if [[ ! -e $marker ]]; then
      printf '이 VM에서 network-open 실습을 준비한 기록이 없어서 아무것도 지우지 않습니다.\n'
      exit 1
    fi
    if systemctl is-active --quiet firewalld; then
      zone=$(lab_zone)
      firewall-cmd --permanent --zone="$zone" --remove-port=$port/tcp >/dev/null 2>&1 || true
      firewall-cmd --zone="$zone" --remove-port=$port/tcp >/dev/null 2>&1 || true
    fi
    systemctl disable --now "$unit" 2>/dev/null || true
    rm -f -- "$unit_file" "$conf" "$conf.bak" "$report_file"
    systemctl daemon-reload
    systemctl reset-failed "$unit" 2>/dev/null || true
    rm -rf -- "$libexec" "$webroot"
    rm -f -- "$marker"
    printf '정리 완료: 방화벽에서 %s/tcp를 닫고, lab-api 서비스와 설정 파일, %s 를 지웠습니다.\n' "$port" "$report_file"
    ;;
  *)
    printf '사용법: sudo bash ~/network-open.sh setup | check | cleanup\n'
    exit 2
    ;;
esac
