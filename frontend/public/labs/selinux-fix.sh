#!/usr/bin/env bash
# Linux Learning App: selinux-fix v1
set -eu
export LC_ALL=C.UTF-8

conf=/etc/httpd/conf.d/lab-site.conf
webroot=/srv/lab-site
marker=/var/lib/selinux-fix-lab.marker
port=8090
url=http://127.0.0.1:$port/

need_root() {
  if (( EUID != 0 )); then
    printf '이 단계는 관리자 권한이 필요합니다: sudo bash %s %s\n' "$0" "$1"
    exit 1
  fi
}

value_of() { sed -n "s/^$1=[[:space:]]*//p" "$2" 2>/dev/null | head -n 1 | tr -d '[:space:]'; }
home_of() { awk -F: -v u="$1" '$1 == u { print $6 }' /etc/passwd; }
type_of() { stat -c %C "$1" 2>/dev/null | cut -d: -f3; }
# The type restorecon would apply, including rules added with semanage.
policy_type_of() { matchpathcon -n "$1" 2>/dev/null | cut -d: -f3; }

case ${1:-} in
  setup)
    need_root setup
    lab_user=${SUDO_USER:-root}
    lab_home=$(home_of "$lab_user")
    [[ -d $lab_home ]] || { printf '%s 계정의 홈 디렉터리를 찾지 못했습니다.\n' "$lab_user"; exit 1; }
    report_file=$lab_home/selinux-report.txt
    if [[ -e $marker ]]; then
      printf '이전 실습의 흔적이 남아 있습니다. 먼저 정리하세요: sudo bash %s cleanup\n' "$0"
      exit 1
    fi
    if [[ -e $conf || -e $webroot || -e $report_file ]]; then
      printf '%s, %s, %s 중 이미 있는 것이 있어서 준비하지 않습니다.\n' "$conf" "$webroot" "$report_file"
      exit 1
    fi
    mode=$(getenforce 2>/dev/null || true)
    if [[ $mode != Enforcing ]]; then
      printf 'SELinux 모드가 %s 입니다. 이 실습은 Enforcing에서만 할 수 있습니다.\n' "${mode:-확인 불가}"
      printf 'Permissive라면 sudo setenforce 1 로 켠 뒤 다시 준비하세요. Disabled라면 교재의 "모드" 부분을 보세요.\n'
      exit 1
    fi
    if rpm -q httpd >/dev/null 2>&1 || rpm -q httpd-core >/dev/null 2>&1; then
      printf 'httpd가 이미 설치되어 있습니다. 쓰고 있는 웹 서버를 건드리지 않도록 준비하지 않습니다.\n'
      printf '15단원 실습에서 설치한 것이라면 먼저 정리하세요: sudo bash ~/package-install.sh cleanup\n'
      exit 1
    fi
    for p in 80 "$port"; do
      if ss -Hltn "sport = :$p" | grep -q .; then
        printf '%s번 포트를 이미 다른 프로그램이 쓰고 있어서 준비하지 않습니다. 확인: sudo ss -ltnp sport = :%s\n' "$p" "$p"
        exit 1
      fi
    done
    printf '웹 서버(httpd)를 설치하는 중입니다. 몇 분 걸릴 수 있습니다...\n'
    printf 'user=%s\n' "$lab_user" > "$marker"
    chmod 644 "$marker"
    if ! dnf -y -q install httpd; then
      rm -f -- "$marker"
      printf 'httpd를 설치하지 못했습니다. 위 오류와 저장소, 인터넷 연결(13, 15단원)을 확인하세요.\n'
      exit 1
    fi
    mkdir -p "$webroot"
    printf '%s\n' '<h1>lab-site OK</h1>' > "$webroot/index.html"
    chmod 755 "$webroot"
    chmod 644 "$webroot/index.html"
    cat > "$conf" <<EOF
# lab-site: practice site for the SELinux lesson
Listen $port
<VirtualHost *:$port>
    DocumentRoot $webroot
    <Directory $webroot>
        Require all granted
    </Directory>
</VirtualHost>
EOF
    chmod 644 "$conf"
    restorecon -RF "$webroot" "$conf"
    printf '%s\n' '# = 뒤에 찾은 값을 적으세요.' \
      '# db_boolean: 웹 서버가 네트워크로 DB 서버에 접속하는 것을 허용하는 boolean 이름' 'db_boolean=' > "$report_file"
    chown "$lab_user": "$report_file"
    systemctl enable httpd >/dev/null 2>&1
    systemctl start httpd >/dev/null 2>&1 || true
    printf '준비 완료: httpd에 lab-site 사이트(%s, %s번 포트)를 추가했습니다.\n' "$webroot" "$port"
    printf '상황: "새 사이트 설정을 넣었더니 httpd가 안 떠요. 설정 문법도 맞고 파일 권한도 맞는데요." systemctl status httpd 부터 시작하세요.\n'
    ;;
  check)
    need_root check
    if [[ ! -e $marker ]]; then
      printf '실습이 준비되지 않았습니다: sudo bash %s setup\n' "$0"
      exit 1
    fi
    report_file=$(home_of "$(value_of user "$marker")")/selinux-report.txt
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }

    # Switching SELinux off also makes the site work, so rule that out first.
    mode=$(getenforce)
    [[ $mode == Enforcing ]] || report "SELinux 모드가 $mode 입니다. 끄지 말고 sudo setenforce 1 로 되돌린 뒤 원인을 고치세요."
    boot_mode=$(value_of SELINUX /etc/selinux/config)
    [[ $boot_mode == enforcing ]] || report "/etc/selinux/config 의 SELINUX 값이 '$boot_mode' 입니다. 재부팅해도 enforcing이어야 합니다."
    if command -v semanage >/dev/null && semanage permissive -l -n 2>/dev/null | grep -qw httpd_t; then
      report 'httpd_t만 permissive로 풀려 있습니다: sudo semanage permissive -d httpd_t'
    fi

    grep -Eq "^[[:space:]]*Listen[[:space:]]+$port[[:space:]]*$" "$conf" 2>/dev/null ||
      report "$conf 의 Listen 이 $port 가 아닙니다. 요청받은 포트는 $port 입니다."
    grep -Eq "^[[:space:]]*DocumentRoot[[:space:]]+\"?$webroot/?\"?[[:space:]]*$" "$conf" 2>/dev/null ||
      report "$conf 의 DocumentRoot 가 $webroot 가 아닙니다. 파일을 옮기지 말고 그 자리에서 고치세요."

    active=$(systemctl is-active httpd 2>/dev/null || true)
    [[ $active == active ]] ||
      report "httpd 서비스 상태가 '$active' 입니다. journalctl -u httpd 와 sudo ausearch -m AVC -ts recent 를 보세요."

    for path in "$webroot" "$webroot/index.html"; do
      if [[ ! -e $path ]]; then
        report "$path 이(가) 없습니다."
        continue
      fi
      now=$(type_of "$path")
      rule=$(policy_type_of "$path")
      if [[ $rule != httpd_sys_content_t ]]; then
        report "$path 의 정책 규칙이 '$rule' 입니다. semanage fcontext 로 httpd_sys_content_t 규칙을 등록하세요. chcon만 쓰면 나중에 풀립니다."
      elif [[ $now != httpd_sys_content_t ]]; then
        report "규칙은 등록됐지만 $path 의 지금 타입은 '$now' 입니다. restorecon 으로 적용하세요."
      fi
      if [[ $(stat -c %A "$path") == ????????w? ]]; then
        report "$path 이(가) 누구나 쓸 수 있는 권한입니다. 원인은 chmod가 아니니 o-w로 되돌리세요."
      fi
    done

    if [[ $active == active ]] && ! curl -fsS --max-time 5 "$url" 2>/dev/null | grep -q 'lab-site OK'; then
      report "$url 에서 기대한 페이지가 오지 않습니다."
    fi

    answer=$(value_of db_boolean "$report_file")
    [[ $answer == httpd_can_network_connect_db ]] ||
      report "$report_file 의 db_boolean 값 '$answer' 이(가) 다릅니다. getsebool -a | grep httpd 에서 DB(db) 접속에 관한 이름을 찾으세요."

    if (( problems )); then
      printf '남은 항목 %d개. 고친 뒤 다시 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '완료: SELinux를 Enforcing으로 둔 채 포트와 파일 규칙을 고쳤고, %s 에서 페이지가 옵니다.\n' "$url"
    printf '실습을 마쳤으면 정리하세요: sudo bash %s cleanup\n' "$0"
    ;;
  cleanup)
    need_root cleanup
    if [[ ! -e $marker ]]; then
      printf '이 VM에서 selinux-fix 실습을 준비한 기록이 없어서 아무것도 지우지 않습니다.\n'
      exit 1
    fi
    report_file=$(home_of "$(value_of user "$marker")")/selinux-report.txt
    systemctl disable --now httpd >/dev/null 2>&1 || true
    if command -v semanage >/dev/null; then
      printf 'SELinux 규칙을 되돌리는 중입니다...\n'
      # Only local rules (-C) that mention the lab path or port.
      while read -r pattern; do
        if [[ -n $pattern ]]; then semanage fcontext -d "$pattern"; fi
      done < <(semanage fcontext -l -C -n | awk -v root="$webroot" 'index($1, root) == 1 { print $1 }')
      if semanage port -l -C -n | awk -v p="$port" '$2 == "tcp" { for (i = 3; i <= NF; i++) { sub(/,$/, "", $i); if ($i == p) found = 1 } } END { exit !found }'; then
        semanage port -d -p tcp "$port"
      fi
    fi
    rm -f -- "$conf" "$conf.bak"
    rm -rf -- "$webroot"
    if rpm -q httpd >/dev/null 2>&1; then
      if ! dnf -y -q -C remove httpd; then
        printf 'httpd를 지우지 못했습니다. 위 오류를 확인한 뒤 다시 cleanup 하세요.\n'
        exit 1
      fi
    fi
    rm -f -- "$report_file" "$marker"
    printf '정리 완료: lab-site 파일과 설정, 실습용 SELinux 규칙, httpd, %s 를 지웠습니다.\n' "$report_file"
    printf 'SELinux 모드는 지금 %s 입니다. semanage 도구(policycoreutils-python-utils)는 계속 쓰므로 남겨 둡니다.\n' "$(getenforce)"
    ;;
  *)
    printf '사용법: sudo bash ~/selinux-fix.sh setup | check | cleanup\n'
    exit 2
    ;;
esac
