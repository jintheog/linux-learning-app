#!/usr/bin/env bash
# Linux Learning App: nfs-share v1
set -eu
export LC_ALL=C.UTF-8

nas=lab-nas
root=/srv/lab-nfs
exports=/etc/exports.d/lab.exports
share=/mnt/lab-share
auto=/lab-projects
master=/etc/auto.master.d/lab.autofs
map=/etc/auto.lab
state=/var/lib/nfs-share-lab
fstab_backup=/etc/fstab.lab.bak

need_root() {
  if (( EUID != 0 )); then
    printf '이 단계는 관리자 권한이 필요합니다: sudo bash %s %s\n' "$0" "$1"
    exit 1
  fi
}

is_on() { systemctl is-active --quiet "$1" 2>/dev/null || systemctl is-enabled --quiet "$1" 2>/dev/null; }
in_fstab() { awk -v m="$1" '$1 !~ /^#/ && ($2 == m || $2 == m "/") { f = 1 } END { exit !f }' /etc/fstab; }

case ${1:-} in
  setup)
    need_root setup
    learner=${SUDO_USER:-}
    if [[ -z $learner || $learner == root ]]; then
      printf '일반 계정으로 로그인한 뒤 sudo를 붙여 실행하세요.\n'
      exit 1
    fi
    if [[ -e $state ]]; then
      printf '이전 실습의 흔적이 남아 있습니다. 먼저 정리하세요: sudo bash %s cleanup\n' "$0"
      exit 1
    fi
    for path in "$root" "$exports" "$share" "$auto" "$master" "$map" "$fstab_backup"; do
      if [[ -e $path ]]; then
        printf '%s 이(가) 이미 있어서 준비하지 않습니다.\n' "$path"
        exit 1
      fi
    done
    if in_fstab "$share" || grep -qw "$nas" /etc/hosts; then
      printf '/etc/fstab 또는 /etc/hosts에 실습용 이름이 이미 있어서 준비하지 않습니다.\n'
      exit 1
    fi
    for unit in nfs-server autofs; do
      if is_on "$unit"; then
        printf '%s 서비스를 이미 쓰고 있어서 준비하지 않습니다. 확인: systemctl status %s\n' "$unit" "$unit"
        exit 1
      fi
    done

    new_packages=
    for package in nfs-utils autofs; do
      rpm -q "$package" >/dev/null 2>&1 || new_packages+=" $package"
    done
    rpcbind_before=off
    if is_on rpcbind.socket; then rpcbind_before=on; fi
    if [[ -n $new_packages ]]; then
      printf '필요한 패키지를 설치하는 중입니다:%s ...\n' "$new_packages"
      # shellcheck disable=SC2086
      if ! dnf -y -q install $new_packages; then
        printf '설치하지 못했습니다. 위 오류와 저장소, 인터넷 연결(13, 15단원)을 확인하세요.\n'
        exit 1
      fi
    fi

    trap 'printf "준비 중 오류가 났습니다. 정리한 뒤 다시 준비하세요: sudo bash %s cleanup\n" "$0"' ERR
    mkdir -m 755 "$state"
    printf '%s\n' "$learner" > "$state/user"
    printf '%s\n' "$new_packages" > "$state/packages"
    printf '%s\n' "$rpcbind_before" > "$state/rpcbind"

    # This VM plays both parts: the file server is reached by name, as a remote one would be.
    printf '127.0.0.1 %s\n' "$nas" >> /etc/hosts
    mkdir -p "$root/share" "$root/projects/web" "$root/projects/db"
    printf '%s\n' '팀 공유 폴더입니다.' > "$root/share/notice.txt"
    printf '%s\n' 'web 프로젝트' > "$root/projects/web/README"
    printf '%s\n' 'db 프로젝트' > "$root/projects/db/README"
    chown -R "$learner": "$root/share" "$root/projects/web" "$root/projects/db"
    mkdir -p /etc/exports.d
    printf '%s\n' "$root/share    $nas(ro,sync)" "$root/projects/web  $nas(rw,sync)" "$root/projects/db   $nas(rw,sync)" > "$exports"
    systemctl enable --now nfs-server >/dev/null 2>&1
    exportfs -ra
    trap - ERR
    printf '준비 완료: 파일 서버 %s (이 VM 자신)가 폴더 세 개를 공유하고 있습니다.\n' "$nas"
    printf '상황: "파일 서버의 팀 공유 폴더를 이 서버에 붙여 주세요. 파일도 올릴 수 있어야 해요." showmount -e %s 부터 시작하세요.\n' "$nas"
    ;;
  check)
    need_root check
    if [[ ! -d $state ]]; then
      printf '실습이 준비되지 않았습니다: sudo bash %s setup\n' "$0"
      exit 1
    fi
    learner=$(cat "$state/user")
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }

    # server
    if [[ $(systemctl is-active nfs-server || true) != active ]]; then
      report 'nfs-server 서비스가 꺼져 있습니다. sudo systemctl enable --now nfs-server'
    fi
    # exportfs -s prints one line per client with the options really in use. "host (rw)" makes two lines.
    options=$(exportfs -s | awk -v d="$root/share" '$1 == d { print $2 }')
    if [[ -z $options ]]; then
      report "$root/share 가 공유되고 있지 않습니다. $exports 와 exportfs -v 를 확인하세요."
    else
      grep -vE '^(\*|<world>)' <<<"$options" | grep -qE '[(,]rw[,)]' || report "$root/share 가 아직 읽기 전용으로 공유됩니다. $exports 를 고친 뒤 sudo exportfs -ra 를 했는지 보세요."
      [[ $options != *no_root_squash* ]] || report 'no_root_squash는 다른 서버의 root에게 이 폴더의 root 권한까지 줍니다. 빼세요.'
      if grep -qE '^(\*|<world>)' <<<"$options"; then
        report "$root/share 가 모든 컴퓨터에 열려 있습니다. $exports 에서 $nas 와 괄호 사이에 공백이 있는지 보세요."
      fi
    fi

    # fstab mount
    line=$(awk -v m="$share" '$1 !~ /^#/ && ($2 == m || $2 == m "/")' /etc/fstab)
    if [[ -z $line ]]; then
      report "/etc/fstab에 $share 줄이 없습니다. 재부팅하면 연결이 사라집니다."
    elif (( $(wc -l <<<"$line") > 1 )); then
      report "/etc/fstab에 $share 줄이 여러 개입니다. 하나만 남기세요."
    else
      read -r src _ type opts _ <<<"$line"
      [[ $src == "$nas:$root/share" || $src == "$nas:$root/share/" ]] || report "/etc/fstab의 첫 칸이 '$src' 입니다. 서버이름:경로 모양인 $nas:$root/share 여야 합니다."
      [[ $type == nfs || $type == nfs4 ]] || report "/etc/fstab의 세 번째 칸이 '$type' 입니다. nfs여야 합니다."
      [[ ,$opts, == *,_netdev,* ]] || report "/etc/fstab의 옵션이 '$opts' 입니다. 네트워크가 켜진 뒤 연결하도록 _netdev를 넣으세요."
      [[ ,$opts, == *,nofail,* ]] || report "/etc/fstab의 옵션이 '$opts' 입니다. 파일 서버가 꺼져 있어도 부팅되도록 nofail을 넣으세요."
    fi
    fstype=$(findmnt -nro FSTYPE --mountpoint "$share" 2>/dev/null || true)
    if [[ $fstype != nfs* ]]; then
      report "$share 에 NFS가 마운트되어 있지 않습니다. sudo mount -a 로 마운트하세요."
    else
      probe=$share/.lab-check.$$
      if timeout 10 runuser -u "$learner" -- touch "$probe" 2>/dev/null; then
        rm -f -- "$root/share/${probe##*/}"
      else
        report "$learner 계정이 $share 에 파일을 만들지 못합니다. 서버의 공유 옵션과 폴더 소유자를 확인하세요."
      fi
    fi

    # autofs
    [[ $(systemctl is-active autofs 2>/dev/null || true) == active ]] || report 'autofs 서비스가 꺼져 있습니다.'
    [[ $(systemctl is-enabled autofs 2>/dev/null || true) == enabled ]] || report 'autofs가 재부팅 후 자동으로 켜지지 않습니다.'
    if [[ $(findmnt -nro FSTYPE --mountpoint "$auto" 2>/dev/null | head -n 1) != autofs ]]; then
      report "autofs가 $auto 를 맡고 있지 않습니다. $master 를 확인하고 autofs를 다시 시작하세요."
    else
      for name in web db; do
        if ! timeout 20 grep -q "$name" "$auto/$name/README" 2>/dev/null; then
          report "$auto/$name 에 들어가도 연결되지 않습니다. $map 을 확인하고 autofs를 다시 시작하세요. 로그: journalctl -u autofs"
        fi
      done
    fi

    if (( problems )); then
      printf '남은 항목 %d개. 고친 뒤 다시 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '완료: 공유 폴더에 파일을 쓸 수 있고, 프로젝트 폴더는 들어갈 때 자동으로 연결됩니다.\n'
    printf '실습을 마쳤으면 정리하세요: sudo bash %s cleanup\n' "$0"
    ;;
  cleanup)
    need_root cleanup
    if [[ ! -d $state ]]; then
      printf '이 VM에서 nfs-share 실습을 준비한 기록이 없어서 아무것도 지우지 않습니다.\n'
      exit 1
    fi
    # Clients first: unmounting after the server is gone would hang.
    systemctl disable --now autofs >/dev/null 2>&1 || true
    while read -r target; do
      [[ -n $target ]] || continue
      timeout 20 umount "$target" || {
        printf '%s 를 분리하지 못했습니다. 그 안에 있는 터미널이 있다면 cd ~ 로 나온 뒤 다시 실행하세요.\n' "$target"
        exit 1
      }
    done < <(findmnt -nro TARGET,SOURCE -t nfs,nfs4 2>/dev/null | awk -v s="$nas:" 'index($2, s) == 1 { print $1 }' | sort -r)
    awk -v m="$share" -v s="$nas:" '/^[[:space:]]*#/ || !($2 == m || $2 == m "/" || index($1, s) == 1)' /etc/fstab > "$state/fstab.new"
    if ! cmp -s "$state/fstab.new" /etc/fstab; then cat "$state/fstab.new" > /etc/fstab; fi
    if [[ -f /etc/auto.master ]]; then
      awk -v m="$auto" '$1 != m' /etc/auto.master > "$state/auto.new"
      if ! cmp -s "$state/auto.new" /etc/auto.master; then cat "$state/auto.new" > /etc/auto.master; fi
    fi
    rm -f -- "$master" "$map" "$fstab_backup" "$exports"
    exportfs -ra 2>/dev/null || true
    systemctl disable --now nfs-server >/dev/null 2>&1 || true
    if [[ $(cat "$state/rpcbind") == off ]]; then
      systemctl disable --now rpcbind.socket rpcbind.service >/dev/null 2>&1 || true
    fi
    systemctl daemon-reload
    awk -v n="$nas" '!($1 == "127.0.0.1" && $2 == n && NF == 2)' /etc/hosts > "$state/hosts.new"
    if ! cmp -s "$state/hosts.new" /etc/hosts; then cat "$state/hosts.new" > /etc/hosts; fi
    packages=$(cat "$state/packages")
    if [[ -n ${packages// /} ]]; then
      # shellcheck disable=SC2086
      dnf -y -q -C remove $packages || printf '참고: 실습용 패키지(%s )를 지우지 못했습니다. 남아 있어도 문제는 없습니다.\n' "$packages"
    fi
    rm -rf -- "$root" "$state"
    for dir in "$share" "$auto"; do
      if [[ -d $dir ]] && ! rmdir "$dir" 2>/dev/null; then
        printf '참고: 마운트하지 않은 상태에서 %s 에 만든 파일이 있어서 이 디렉터리는 남겨 둡니다.\n' "$dir"
      fi
    done
    printf '정리 완료: 공유와 마운트, autofs 설정, /etc/fstab과 /etc/hosts의 실습 줄, %s 를 지웠습니다.\n' "$root"
    ;;
  *)
    printf '사용법: sudo bash ~/nfs-share.sh setup | check | cleanup\n'
    exit 2
    ;;
esac
