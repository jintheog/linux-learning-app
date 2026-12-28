#!/usr/bin/env bash
# Linux Learning App: tar-backup v1
set -eu
export LC_ALL=C.UTF-8

# Checksums of every file under shop except the cache, sorted by path.
sums_of() { (cd "$1" && find shop -path shop/cache -prune -o -type f -print0 | sort -z | xargs -0r sha256sum); }

case ${1:-} in
  setup)
    command -v tar >/dev/null || { printf 'tar가 없습니다: sudo dnf install tar\n'; exit 1; }
    lab=$(mktemp -d "$HOME/tar-backup.XXXXXX")
    cd "$lab"
    mkdir -p shop/config shop/html shop/uploads shop/cache backup .lab

    # Yesterday: everything works, and the nightly backup runs.
    printf '%s\n' '# shop 설정' 'port=8080' 'db_host=192.168.10.20' "session_key=$RANDOM$RANDOM" > shop/config/app.conf
    chmod 640 shop/config/app.conf
    printf '%s\n' '# 숨김 파일: 환경 변수' 'APP_ENV=production' > shop/.env
    chmod 600 shop/.env
    printf '%s\n' '<h1>shop</h1>' '<p>공지: 어제 버전</p>' > shop/html/index.html
    for i in 1 2 3; do head -c 40K /dev/urandom > "shop/uploads/photo-$i.jpg"; done
    touch -d yesterday shop/.env shop/config/app.conf shop/html/index.html shop/uploads/*
    tar -czf backup/shop-yesterday.tar.gz shop
    sha256sum shop/config/app.conf > .lab/good-conf

    # Today: new content arrives, the cache grows, and someone breaks app.conf.
    printf '%s\n' '<h1>shop</h1>' '<p>공지: 오늘 새로 올린 버전</p>' > shop/html/index.html
    head -c 40K /dev/urandom > shop/uploads/photo-4.jpg
    head -c 8M /dev/urandom > shop/cache/thumbnails.bin
    printf '%s\n' 'port=' > shop/config/app.conf
    sums_of . | grep -v ' shop/config/app.conf$' > .lab/live
    sha256sum backup/shop-yesterday.tar.gz > .lab/yesterday

    printf '새 실습 폴더를 준비했습니다. 다음 줄을 터미널에 입력하세요.\ncd %q\n' "$lab"
    printf '상황: "누가 shop/config/app.conf를 망가뜨렸어요. 어제 백업에서 그 파일만 살려 주세요. 오늘 올린 공지와 사진은 그대로여야 해요."\n'
    ;;
  check)
    if [[ $(basename "$PWD") != tar-backup.?????? || ! -d .lab ]]; then
      printf '위치 확인: 준비한 tar-backup 실습 폴더 안에서 검사하세요.\n'
      exit 1
    fi
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }
    new=backup/shop-today.tar.gz

    if ! sha256sum --status -c .lab/yesterday 2>/dev/null; then
      report '어제 백업(backup/shop-yesterday.tar.gz)이 없어지거나 바뀌었습니다. 백업 원본은 건드리지 마세요. 처음부터 다시 준비하세요: bash ~/tar-backup.sh setup'
    fi

    # backup
    if [[ ! -f $new ]]; then
      report "$new 이(가) 없습니다."
    elif ! gzip -t "$new" 2>/dev/null; then
      report "$new 이(가) gzip으로 압축되어 있지 않거나 깨졌습니다. 만들 때 z 옵션을 넣었는지 보세요."
    elif ! names=$(tar -tzf "$new" 2>/dev/null); then
      report "$new 의 목록을 읽지 못했습니다. tar로 만든 파일인지 확인하세요."
    else
      if grep -qvE '^(\./)?shop(/|$)' <<<"$names"; then
        report "$new 안의 경로가 shop/ 으로 시작하지 않습니다. shop의 바깥(지금 이 폴더)에서 shop 폴더째로 묶으세요. 지금 첫 줄: $(head -n 1 <<<"$names")"
      else
        if grep -qE '^(\./)?shop/cache/.' <<<"$names"; then
          report "$new 에 shop/cache의 파일이 들어 있습니다. --exclude로 빼세요."
        fi
        tmp=$(mktemp -d)
        trap 'chmod -R u+rwX "$tmp"; rm -rf -- "$tmp"' EXIT
        tar -xzf "$new" -C "$tmp"
        missing=$(cd "$tmp" && sha256sum -c "$OLDPWD/.lab/live" 2>/dev/null | sed -n 's/: FAILED.*//p' | tr '\n' ' ') || true
        [[ -z $missing ]] || report "$new 에 빠졌거나 내용이 다른 파일이 있습니다: $missing"
        [[ -f $tmp/shop/config/app.conf ]] || report "$new 에 shop/config/app.conf가 없습니다."
      fi
    fi
    sum=$new.sha256
    if [[ ! -s $sum ]]; then
      report "$sum 이(가) 없습니다. sha256sum의 결과를 저장하세요."
    elif [[ -f $new && $(awk 'NR == 1 { print $1 }' "$sum") != "$(sha256sum "$new" | awk '{ print $1 }')" ]]; then
      report "$sum 의 값이 지금 백업 파일과 다릅니다. 백업을 다시 만들었다면 체크섬도 다시 저장하세요."
    fi

    # restore
    if [[ ! -f restore/shop/config/app.conf ]]; then
      report '어제의 app.conf를 먼저 restore 폴더에 풀어 확인하세요. (restore/shop/config/app.conf)'
    elif (( $(find restore -type f | wc -l) > 1 )); then
      report 'restore에 파일이 여러 개 풀렸습니다. 필요한 파일 하나만 푸세요. rm -r restore 후 다시 해 보세요.'
    fi
    sha256sum --status -c .lab/good-conf 2>/dev/null ||
      report 'shop/config/app.conf가 어제의 정상 파일과 다릅니다.'
    if [[ -f shop/config/app.conf && $(stat -c %a shop/config/app.conf) != 640 ]]; then
      report "shop/config/app.conf의 권한이 $(stat -c %a shop/config/app.conf) 입니다. 원래는 640이었습니다."
    fi
    changed=$(sha256sum -c .lab/live 2>/dev/null | sed -n 's/: FAILED.*//p' | tr '\n' ' ') || true
    [[ -z $changed ]] ||
      report "오늘의 파일이 없어지거나 옛날 내용으로 바뀌었습니다: $changed 어제 백업을 shop에 통째로 풀면 이렇게 됩니다. 오늘 백업을 제대로 만들어 두었다면 거기서 되살리세요."

    if (( problems )); then
      printf '\n남은 항목 %d개. 고친 뒤 같은 위치에서 다시 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '\n완료: 캐시를 뺀 백업을 만들어 검증했고, 어제 백업에서 필요한 파일 하나만 되살렸습니다.\n'
    ;;
  *)
    printf '사용법: bash ~/tar-backup.sh setup 또는 bash ~/tar-backup.sh check\n'
    exit 2
    ;;
esac
