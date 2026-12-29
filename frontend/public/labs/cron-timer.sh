#!/usr/bin/env bash
# Linux Learning App: cron-timer v1
set -eu
export LC_ALL=C.UTF-8

backup_cmd=/usr/local/bin/lab-backup
prune_cmd=/usr/local/bin/lab-prune
shop=/srv/lab-shop
backups=/srv/lab-backup
cron_file=/etc/cron.d/lab-backup
service_file=/etc/systemd/system/lab-prune.service
timer=lab-prune.timer
timer_file=/etc/systemd/system/$timer
marker=/var/lib/cron-timer-lab.marker

need_root() {
  if (( EUID != 0 )); then
    printf '이 단계는 관리자 권한이 필요합니다: sudo bash %s %s\n' "$0" "$1"
    exit 1
  fi
}

case ${1:-} in
  setup)
    need_root setup
    for path in "$marker" "$backup_cmd" "$prune_cmd" "$shop" "$backups" "$cron_file" "$service_file" "$timer_file"; do
      if [[ -e $path ]]; then
        printf '%s 이(가) 이미 있습니다. 이전 실습의 흔적이라면 먼저 정리하세요: sudo bash %s cleanup\n' "$path" "$0"
        exit 1
      fi
    done
    if ! systemctl is-active --quiet crond; then
      printf 'cron 서비스가 꺼져 있습니다. 먼저 켜세요: sudo dnf install cronie; sudo systemctl enable --now crond\n'
      exit 1
    fi
    command -v tar >/dev/null || { printf 'tar가 없습니다: sudo dnf install tar\n'; exit 1; }

    touch "$marker"
    mkdir -m 755 "$shop" "$backups"
    printf '%s\n' '<h1>shop</h1>' > "$shop/index.html"
    for days in 2 10 30; do
      old=$backups/shop-$(date -d "$days days ago" +%F-%H%M).tar.gz
      tar -czf "$old" -C /srv lab-shop
      touch -d "$days days ago" "$old"
    done
    cat > "$backup_cmd" <<'EOF'
#!/bin/bash
# Packs /srv/lab-shop into /srv/lab-backup.
set -e
file=/srv/lab-backup/shop-$(date +%F-%H%M).tar.gz
tar -czf "$file" -C /srv lab-shop
echo "lab-backup: $file 저장 완료"
EOF
    cat > "$prune_cmd" <<'EOF'
#!/bin/bash
# Deletes backups older than 7 days.
find /srv/lab-backup -name 'shop-*.tar.gz' -mtime +7 -print -delete
echo "lab-prune: 7일 지난 백업 정리 완료"
EOF
    chmod 755 "$backup_cmd" "$prune_cmd"
    cat > "$service_file" <<EOF
[Unit]
Description=Linux Learning App: delete old lab backups

[Service]
Type=oneshot
ExecStart=$prune_cmd
EOF
    systemctl daemon-reload
    # The broken job: cron's PATH does not include /usr/local/bin.
    printf '%s\n' '# 쇼핑몰 백업 (시험 중이라 매분 실행)' '* * * * * root lab-backup' > "$cron_file"
    chmod 644 "$cron_file"
    printf '준비 완료: cron 작업 %s 와 서비스 lab-prune.service 를 만들었습니다.\n' "$cron_file"
    printf '상황: "백업을 cron에 등록했는데 파일이 안 생겨요. 직접 실행하면 잘 되는데요." 1~2분 기다린 뒤 sudo journalctl -u crond -n 10 부터 보세요.\n'
    ;;
  check)
    if [[ ! -e $marker ]]; then
      printf '실습이 준비되지 않았습니다: sudo bash %s setup\n' "$0"
      exit 1
    fi
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }

    # cron
    [[ $(systemctl is-active crond 2>/dev/null || true) == active ]] || report 'cron 서비스(crond)가 꺼져 있습니다.'
    if [[ ! -f $cron_file ]]; then
      report "$cron_file 이(가) 없습니다."
    else
      lines=$(grep -E '^[[:space:]]*[^#[:space:]]' "$cron_file" | grep lab-backup || true)
      if [[ -z $lines ]]; then
        report "$cron_file 에 lab-backup을 실행하는 줄이 없습니다."
      elif (( $(wc -l <<<"$lines") > 1 )); then
        report "$cron_file 에 lab-backup 줄이 여러 개입니다. 하나만 남기세요."
      else
        read -r min hour dom mon dow user cmd <<<"$lines"
        when="$min $hour $dom $mon $dow"
        [[ $when =~ ^0?30\ 0?2\ \*\ \*\ \*$ ]] ||
          report "실행 시각이 '$when' 입니다. 매일 새벽 2시 30분이 되도록 고치세요. 순서는 분, 시, 일, 월, 요일입니다."
        [[ $user == root ]] ||
          report "여섯 번째 칸이 '$user' 입니다. /etc/cron.d 파일에는 실행할 계정(root)을 적어야 합니다."
        if [[ $cmd != "$backup_cmd" && $cmd != "$backup_cmd "* ]] && ! grep -Eq '^[[:space:]]*PATH=.*/usr/local/bin' "$cron_file"; then
          report "명령이 '$cmd' 입니다. cron은 내 셸과 PATH가 다르니 전체 경로로 적으세요. 경로 찾기: command -v lab-backup"
        fi
      fi
      if [[ $(stat -c '%U %a' "$cron_file") != 'root 644' && $(stat -c '%U %a' "$cron_file") != 'root 600' ]]; then
        report "$cron_file 의 소유자와 권한이 '$(stat -c '%U %a' "$cron_file")' 입니다. root 소유, 644여야 cron이 읽습니다."
      fi
    fi
    for extra in "$cron_file"?*; do
      [[ -e $extra ]] || continue
      report "$extra 도 cron이 실행할 수 있습니다. /etc/cron.d 안에는 백업 사본을 두지 마세요."
    done
    if [[ -z $(find "$backups" -name 'shop-*.tar.gz' -newer "$marker" -size +0 2>/dev/null | head -n 1) ]]; then
      report "$backups 에 새 백업이 없습니다. 매분 실행 상태에서 실제로 생기는지 본 뒤 시각을 바꾸세요."
    fi

    # timer
    if [[ ! -f $timer_file ]]; then
      report "$timer_file 이(가) 없습니다."
    else
      show() { systemctl show -p "$1" --value "$timer" 2>/dev/null || true; }
      if [[ $(show NeedDaemonReload) == yes ]]; then
        report '타이머 파일을 고친 뒤 systemd에 알리지 않았습니다: sudo systemctl daemon-reload 후 restart'
      fi
      calendar=$(show TimersCalendar)
      if [[ $calendar != *'OnCalendar=Sun *-*-* 03:00:00 ;'* ]]; then
        now=$(sed -n 's/.*OnCalendar=\([^;]*\) ;.*/\1/p' <<<"$calendar" | head -n 1)
        report "타이머의 실행 시각이 '${now:-없음}' 입니다. 매주 일요일 새벽 3시여야 합니다. 확인: systemd-analyze calendar \"Sun 03:00\""
      fi
      [[ $(show Persistent) == yes ]] || report '타이머에 Persistent=true가 없습니다. 서버가 꺼져 있어 놓친 작업을 켜진 뒤 실행하게 하세요.'
      [[ $(show Unit) == lab-prune.service ]] || report "타이머가 실행하는 서비스가 '$(show Unit)' 입니다. lab-prune.service여야 합니다."
      [[ $(systemctl is-active "$timer" 2>/dev/null || true) == active ]] || report "$timer 가 켜져 있지 않습니다."
      [[ $(systemctl is-enabled "$timer" 2>/dev/null || true) == enabled ]] ||
        report "$timer 가 재부팅 후 자동으로 켜지지 않습니다. [Install] 부분과 enable을 확인하세요."
    fi
    if [[ -n $(find "$backups" -name 'shop-*.tar.gz' -mtime +7 2>/dev/null | head -n 1) ]]; then
      report "$backups 에 7일 지난 백업이 남아 있습니다. 일요일까지 기다리지 말고 서비스를 직접 한 번 실행해 시험하세요."
    fi
    if [[ -z $(find "$backups" -name 'shop-*.tar.gz' ! -newer "$marker" -mtime -7 2>/dev/null | head -n 1) ]]; then
      report "$backups 에서 이틀 전 백업까지 없어졌습니다. 7일 안의 백업은 남아 있어야 합니다. 정리 후 다시 준비하세요."
    fi

    if (( problems )); then
      printf '남은 항목 %d개. 고친 뒤 다시 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '완료: 백업은 매일 02:30에 cron으로, 오래된 백업 정리는 일요일 03:00에 타이머로 실행됩니다.\n'
    printf '실습을 마쳤으면 정리하세요: sudo bash %s cleanup\n' "$0"
    ;;
  cleanup)
    need_root cleanup
    if [[ ! -e $marker ]]; then
      printf '이 VM에서 cron-timer 실습을 준비한 기록이 없어서 아무것도 지우지 않습니다.\n'
      exit 1
    fi
    rm -f -- "$cron_file" "$cron_file".*
    systemctl disable --now "$timer" >/dev/null 2>&1 || true
    rm -f -- "$timer_file" "$service_file" "/var/lib/systemd/timers/stamp-$timer"
    systemctl daemon-reload
    systemctl reset-failed "$timer" lab-prune.service 2>/dev/null || true
    rm -f -- "$backup_cmd" "$prune_cmd"
    rm -rf -- "$shop" "$backups"
    rm -f -- "$marker"
    printf '정리 완료: 실습용 cron 작업, 타이머와 서비스, %s, %s 를 지웠습니다.\n' "$shop" "$backups"
    ;;
  *)
    printf '사용법: sudo bash ~/cron-timer.sh setup | bash ~/cron-timer.sh check | sudo bash ~/cron-timer.sh cleanup\n'
    exit 2
    ;;
esac
