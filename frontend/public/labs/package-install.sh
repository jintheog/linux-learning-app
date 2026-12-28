#!/usr/bin/env bash
# Linux Learning App: package-install v1
set -eu
export LC_ALL=C.UTF-8

repo_file=/etc/yum.repos.d/lab-old.repo
marker=/var/lib/package-install-lab.marker

need_root() {
  if (( EUID != 0 )); then
    printf '이 단계는 관리자 권한이 필요합니다: sudo bash %s %s\n' "$0" "$1"
    exit 1
  fi
}

# Repository IDs only, from local settings (-C: no download).
enabled_repos() { dnf -q -C repolist --enabled | awk 'NR > 1 { print $1 }'; }
value_of() { sed -n "s/^$1=[[:space:]]*//p" "$2" 2>/dev/null | head -n 1 | tr -d '[:space:]'; }
home_of() { awk -F: -v u="$1" '$1 == u { print $6 }' /etc/passwd; }

case ${1:-} in
  setup)
    need_root setup
    lab_user=${SUDO_USER:-root}
    lab_home=$(home_of "$lab_user")
    [[ -d $lab_home ]] || { printf '%s 계정의 홈 디렉터리를 찾지 못했습니다.\n' "$lab_user"; exit 1; }
    report_file=$lab_home/pkg-report.txt
    if [[ -e $marker ]]; then
      printf '이전 실습의 흔적이 남아 있습니다. 먼저 정리하세요: sudo bash %s cleanup\n' "$0"
      exit 1
    fi
    if [[ -e $repo_file || -e $report_file ]]; then
      printf '%s 또는 %s 이(가) 이미 있어서 준비하지 않습니다.\n' "$repo_file" "$report_file"
      exit 1
    fi
    if rpm -q httpd >/dev/null 2>&1 || rpm -q httpd-core >/dev/null 2>&1; then
      printf 'httpd가 이미 설치되어 있습니다. 쓰고 있는 웹 서버를 건드리지 않도록 준비하지 않습니다.\n'
      exit 1
    fi
    if ss -Hltn 'sport = :80' | grep -q .; then
      printf '80번 포트를 이미 다른 프로그램이 쓰고 있어서 준비하지 않습니다. 확인: sudo ss -ltnp sport = :80\n'
      exit 1
    fi
    printf '저장소에 연결되는지 확인하는 중입니다. 1분쯤 걸릴 수 있습니다...\n'
    if ! dnf -q makecache; then
      printf '실습을 준비하기 전인데 이미 저장소에 연결되지 않습니다. 위 오류와 인터넷 연결(13단원)을 먼저 확인하세요.\n'
      exit 1
    fi
    repos=$(enabled_repos | tr '\n' ' ')
    printf 'user=%s\nrepos=%s\n' "$lab_user" "$repos" > "$marker"
    chmod 644 "$marker"
    cat > "$repo_file" <<'EOF'
[lab-old]
name=Lab old internal repository
baseurl=file:///srv/lab-old-repo/
enabled=1
gpgcheck=1
skip_if_unavailable=False
EOF
    chmod 644 "$repo_file"
    printf '%s\n' '# = 뒤에 찾은 값을 적으세요.' \
      '# config_owner: /etc/httpd/conf/httpd.conf 파일을 설치한 패키지 이름' 'config_owner=' \
      '# history_id: httpd를 설치한 작업의 dnf history ID 번호' 'history_id=' > "$report_file"
    chown "$lab_user": "$report_file"
    printf '준비 완료: %s 를 만들었습니다.\n' "$report_file"
    printf '상황: "웹 서버(httpd)를 설치해 주세요. 그런데 이 서버에서는 dnf install이 자꾸 실패해요."\n'
    ;;
  check)
    if [[ ! -e $marker ]]; then
      printf '실습이 준비되지 않았습니다: sudo bash %s setup\n' "$0"
      exit 1
    fi
    report_file=$(home_of "$(sed -n 's/^user=//p' "$marker")")/pkg-report.txt
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }

    now=$(enabled_repos || true)
    if grep -qx lab-old <<<"$now"; then
      report "없어진 저장소 lab-old가 아직 켜져 있습니다. $repo_file 의 enabled 값을 바꾸세요."
    fi
    for repo in $(sed -n 's/^repos=//p' "$marker"); do
      grep -qxF -- "$repo" <<<"$now" || report "원래 켜져 있던 저장소 $repo 이(가) 꺼졌습니다. 고장 난 lab-old만 끄세요."
    done

    if ! rpm -q httpd >/dev/null 2>&1; then
      report 'httpd 패키지가 설치되어 있지 않습니다.'
    else
      active=$(systemctl is-active httpd 2>/dev/null || true)
      [[ $active == active ]] || report "httpd 서비스 상태가 '$active' 입니다. 설치만으로는 시작되지 않습니다(12단원)."
      enabled=$(systemctl is-enabled httpd 2>/dev/null || true)
      [[ $enabled == enabled ]] || report "httpd의 부팅 시 자동 시작이 '$enabled' 입니다."
      if [[ $active == active ]] && ! curl -sI --max-time 3 http://127.0.0.1/ | grep -qi '^Server: Apache'; then
        report 'http://127.0.0.1/ 에서 Apache가 응답하지 않습니다.'
      fi

      owner=$(value_of config_owner "$report_file")
      real=$(rpm -qf --qf '%{NAME} %{NAME}-%{VERSION}-%{RELEASE}.%{ARCH}\n' /etc/httpd/conf/httpd.conf 2>/dev/null || true)
      if [[ -z $owner || " $real " != *" $owner "* ]]; then
        report "$report_file 의 config_owner 값 '$owner' 이(가) 실제와 다릅니다. 파일 → 패키지를 찾는 rpm 옵션을 쓰세요."
      fi
      id=$(value_of history_id "$report_file")
      if [[ ! $id =~ ^[0-9]+$ ]]; then
        report "$report_file 의 history_id 에 dnf history의 ID 번호를 적으세요."
      elif ! dnf -q -C history info "$id" 2>/dev/null | grep -Eq '^ *Install +httpd-[0-9]'; then
        report "dnf history의 $id 번은 httpd를 설치한 작업이 아닙니다. dnf history info $id 로 내용을 보세요."
      fi
    fi

    if (( problems )); then
      printf '남은 항목 %d개. 고친 뒤 다시 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '완료: 고장 난 저장소만 껐고, httpd가 설치되어 지금과 재부팅 후 모두 실행됩니다.\n'
    printf '실습을 마쳤으면 정리하세요: sudo bash %s cleanup\n' "$0"
    ;;
  cleanup)
    need_root cleanup
    if [[ ! -e $marker ]]; then
      printf '이 VM에서 package-install 실습을 준비한 기록이 없어서 아무것도 지우지 않습니다.\n'
      exit 1
    fi
    report_file=$(home_of "$(sed -n 's/^user=//p' "$marker")")/pkg-report.txt
    rm -f -- "$repo_file" "$repo_file.bak"
    if rpm -q httpd >/dev/null 2>&1; then
      systemctl disable --now httpd >/dev/null 2>&1 || true
      if ! dnf -y -q -C remove httpd; then
        printf 'httpd를 지우지 못했습니다. 위 오류를 확인한 뒤 다시 cleanup 하세요.\n'
        exit 1
      fi
    fi
    rm -f -- "$report_file" "$marker"
    printf '정리 완료: lab-old 저장소 설정, httpd와 함께 설치된 패키지, %s 를 지웠습니다.\n' "$report_file"
    if [[ -d /etc/httpd || -d /var/www ]]; then
      printf '참고: 직접 만들거나 고친 파일은 /etc/httpd 또는 /var/www 에 남아 있습니다.\n'
    fi
    ;;
  *)
    printf '사용법: sudo bash ~/package-install.sh setup | bash ~/package-install.sh check | sudo bash ~/package-install.sh cleanup\n'
    exit 2
    ;;
esac
