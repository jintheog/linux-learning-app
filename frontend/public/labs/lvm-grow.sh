#!/usr/bin/env bash
# Linux Learning App: lvm-grow v1
set -eu
export LC_ALL=C.UTF-8

disk1=/dev/loop18
disk2=/dev/loop19
vg=lab_vg
app=/srv/lab-app
logs=/srv/lab-logs
state=/var/lib/lvm-grow-lab
unit=lab-lvm-disks.service
unit_file=/etc/systemd/system/$unit
fstab_backup=/etc/fstab.lab.bak
devices_file=/etc/lvm/devices/system.devices

need_root() {
  if (( EUID != 0 )); then
    printf '이 단계는 관리자 권한이 필요합니다: sudo bash %s %s\n' "$0" "$1"
    exit 1
  fi
}

# A practice disk must be backed by our own image before anything touches it.
disk_is_ours() { [[ $(losetup -nO BACK-FILE "$1" 2>/dev/null) == "$state/${1##*/}.img" ]]; }
is_lab_pv() { [[ $1 =~ ^($disk1|$disk2)(p[0-9]+)?$ ]]; }
# "PV VG" pairs, one per line.
pv_list() { pvs --noheadings -o pv_name,vg_name 2>/dev/null | awk '{ print $1, $2 }'; }
lv_mb() { lvs --noheadings --nosuffix --units m -o lv_size "$vg/$1" 2>/dev/null | awk '{ printf "%d", $1 }'; }
in_fstab() { awk -v m="$1" '$1 !~ /^#/ && ($2 == m || $2 == m "/") { f = 1 } END { exit !f }' /etc/fstab; }

case ${1:-} in
  setup)
    need_root setup
    if [[ -e $state || -e $unit_file ]]; then
      printf '이전 실습의 흔적이 남아 있습니다. 먼저 정리하세요: sudo bash %s cleanup\n' "$0"
      exit 1
    fi
    if [[ -e $fstab_backup ]]; then
      printf '%s 이(가) 이미 있습니다. 17단원 실습이 남아 있다면 먼저 정리하세요: sudo bash ~/disk-mount.sh cleanup\n' "$fstab_backup"
      exit 1
    fi
    for dir in "$app" "$logs"; do
      if [[ -e $dir ]] || in_fstab "$dir"; then
        printf '%s 이(가) 이미 있거나 /etc/fstab에 적혀 있어서 준비하지 않습니다.\n' "$dir"
        exit 1
      fi
    done
    for disk in "$disk1" "$disk2"; do
      if losetup "$disk" >/dev/null 2>&1; then
        printf '%s 를 이미 다른 프로그램이 쓰고 있어서 준비하지 않습니다. 확인: losetup -l\n' "$disk"
        exit 1
      fi
    done
    command -v vgcreate >/dev/null || { printf 'LVM 명령이 없습니다: sudo dnf install lvm2\n'; exit 1; }
    if vgs "$vg" >/dev/null 2>&1; then
      printf '볼륨 그룹 %s 이(가) 이미 있어서 준비하지 않습니다. 확인: sudo vgs\n' "$vg"
      exit 1
    fi
    free_kb=$(df -Pk /var/lib | awk 'NR==2 { print $4 }')
    if (( free_kb < 3145728 )); then
      printf '/var/lib에 남은 공간이 3GB보다 적어서 실습 디스크를 만들지 않습니다.\n'
      exit 1
    fi

    trap 'printf "준비 중 오류가 났습니다. 정리한 뒤 다시 준비하세요: sudo bash %s cleanup\n" "$0"' ERR
    mkdir -m 755 "$state"
    [[ -e $devices_file ]] || touch "$state/no-devices-file"
    for disk in "$disk1" "$disk2"; do
      truncate -s 1G "$state/${disk##*/}.img"
      chmod 600 "$state/${disk##*/}.img"
    done
    # Loop devices disappear on reboot, so a unit attaches them again at boot like real disks.
    cat > "$unit_file" <<EOF
[Unit]
Description=Linux Learning App practice disks for LVM
DefaultDependencies=no
RequiresMountsFor=$state
After=systemd-udevd.service
Conflicts=umount.target
Before=umount.target

[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=/usr/sbin/losetup -P $disk1 $state/loop18.img
ExecStart=/usr/sbin/losetup -P $disk2 $state/loop19.img
ExecStop=/usr/sbin/losetup -d $disk1 $disk2

[Install]
WantedBy=local-fs.target
EOF
    systemctl daemon-reload
    systemctl enable --now "$unit" >/dev/null 2>&1
    disk_is_ours "$disk1"
    disk_is_ours "$disk2"
    pvcreate -q -y "$disk1" >/dev/null
    vgcreate -q "$vg" "$disk1" >/dev/null
    lvcreate -q -y -L 800M -n app "$vg" >/dev/null
    mkfs.xfs -q "/dev/$vg/app"
    mkdir "$app"
    printf '/dev/mapper/%s-app  %s  xfs  defaults,nofail  0  0\n' "$vg" "$app" >> /etc/fstab
    systemctl daemon-reload
    mount "$app"
    mkdir "$app/uploads"
    for i in $(seq -w 1 20); do head -c 256K /dev/urandom > "$app/uploads/photo-$i.jpg"; done
    (cd "$app/uploads" && sha256sum photo-*.jpg) > "$state/uploads.sha256"
    fallocate -l 640M "$app/app.db"
    restorecon -RF "$app" 2>/dev/null || true
    trap - ERR
    printf '준비 완료: LVM으로 만든 %s 가 거의 가득 찼고, 비어 있는 새 디스크 %s 를 연결했습니다.\n' "$app" "$disk2"
    printf '상황: "%s 가 꽉 차 가요. 지울 파일은 없고, 새 디스크를 붙였으니 서비스를 멈추지 말고 늘려 주세요." df -h %s 부터 시작하세요.\n' "$app" "$app"
    ;;
  check)
    need_root check
    if [[ ! -d $state ]]; then
      printf '실습이 준비되지 않았습니다: sudo bash %s setup\n' "$0"
      exit 1
    fi
    if ! disk_is_ours "$disk1" || ! disk_is_ours "$disk2"; then
      printf '실습 디스크가 연결되어 있지 않습니다. 다시 연결하세요: sudo systemctl restart %s\n' "$unit"
      exit 1
    fi
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }

    in_vg=
    while read -r pv owner; do
      [[ $pv =~ ^$disk2(p[0-9]+)?$ ]] || continue
      if [[ $owner == "$vg" ]]; then in_vg=yes; fi
      if [[ -n $owner && $owner != "$vg" ]]; then
        report "$pv 이(가) $vg 가 아니라 '$owner' 볼륨 그룹에 들어가 있습니다. 정리하기 전에 sudo vgreduce $owner $pv 로 빼세요."
      fi
    done < <(pv_list)
    [[ $in_vg == yes ]] || report "새 디스크 $disk2 가 볼륨 그룹 $vg 에 없습니다. pvcreate와 vgextend를 확인하세요."

    size=$(lv_mb app)
    if (( ${size:-0} < 1480 || ${size:-0} > 1520 )); then
      report "논리 볼륨 app의 크기가 ${size:-0}MB 입니다. 요청은 1500MB입니다."
    fi
    if [[ $(findmnt -nro SOURCE --mountpoint "$app" 2>/dev/null || true) != "/dev/mapper/$vg-app" ]]; then
      report "$app 에 논리 볼륨 app이 마운트되어 있지 않습니다."
    else
      fs_mb=$(df -Pm "$app" | awk 'NR==2 { print $2 }')
      if (( ${size:-0} - fs_mb > 200 )); then
        report "논리 볼륨은 ${size}MB인데 파일시스템은 ${fs_mb}MB 입니다. 파일시스템도 늘려야 합니다: sudo xfs_growfs $app"
      fi
      if [[ ! -e $app/app.db ]] || ! (cd "$app/uploads" 2>/dev/null && sha256sum --quiet -c "$state/uploads.sha256" >/dev/null 2>&1); then
        report "$app 의 원래 파일이 없어지거나 바뀌었습니다. 늘릴 때는 다시 포맷하지 않습니다. 정리한 뒤 처음부터 다시 해 보세요."
      fi
    fi

    size=$(lv_mb logs)
    if [[ -z $size ]]; then
      report "볼륨 그룹 $vg 에 logs 라는 논리 볼륨이 없습니다."
    else
      (( size >= 380 && size <= 420 )) || report "논리 볼륨 logs의 크기가 ${size}MB 입니다. 요청은 400MB입니다."
      fstype=$(blkid -p -s TYPE -o value "/dev/$vg/logs" 2>/dev/null || true)
      uuid=$(blkid -p -s UUID -o value "/dev/$vg/logs" 2>/dev/null || true)
      if [[ $fstype != xfs ]]; then
        report "논리 볼륨 logs의 파일시스템이 '${fstype:-없음}' 입니다. xfs로 만드세요."
      else
        line=$(awk -v m="$logs" '$1 !~ /^#/ && ($2 == m || $2 == m "/")' /etc/fstab)
        if [[ -z $line ]]; then
          report "/etc/fstab에 $logs 줄이 없습니다. 재부팅하면 마운트가 사라집니다(17단원)."
        elif (( $(wc -l <<<"$line") > 1 )); then
          report "/etc/fstab에 $logs 줄이 여러 개입니다. 하나만 남기세요."
        else
          read -r src _ type opts _ <<<"$line"
          case ${src//\"/} in
            "/dev/mapper/$vg-logs" | "/dev/$vg/logs" | "UUID=$uuid") ;;
            *) report "/etc/fstab에서 $logs 줄의 첫 칸 '$src' 이(가) 논리 볼륨 logs가 아닙니다." ;;
          esac
          [[ $type == xfs ]] || report "/etc/fstab에서 $logs 줄의 파일시스템이 '$type' 입니다. xfs여야 합니다."
          [[ ,$opts, == *,nofail,* && ,$opts, != *,noauto,* ]] ||
            report "/etc/fstab에서 $logs 줄의 옵션이 '$opts' 입니다. defaults,nofail 로 적으세요."
        fi
        [[ $(findmnt -nro SOURCE --mountpoint "$logs" 2>/dev/null || true) == "/dev/mapper/$vg-logs" ]] ||
          report "$logs 에 논리 볼륨 logs가 마운트되어 있지 않습니다. sudo mount -a 로 마운트하세요."
      fi
    fi
    in_fstab "$app" || report "/etc/fstab에서 원래 있던 $app 줄이 없어졌습니다. 백업에서 되살리세요."

    if (( problems )); then
      printf '남은 항목 %d개. 고친 뒤 다시 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '완료: 데이터를 지키면서 %s 를 1500MB로 늘렸고, 새 볼륨 %s 도 재부팅 후까지 유지됩니다.\n' "$app" "$logs"
    printf '실습을 마쳤으면 정리하세요: sudo bash %s cleanup\n' "$0"
    ;;
  cleanup)
    need_root cleanup
    if [[ ! -d $state ]]; then
      printf '이 VM에서 lvm-grow 실습을 준비한 기록이 없어서 아무것도 지우지 않습니다.\n'
      exit 1
    fi
    # Stop before touching anything if practice and real storage got mixed.
    while read -r pv owner; do
      if is_lab_pv "$pv" && [[ -n $owner && $owner != "$vg" ]]; then
        printf '실습 디스크 %s 가 다른 볼륨 그룹 %s 에 들어가 있어서 정리를 멈춥니다. 데이터를 보호하려면 먼저 빼세요: sudo vgreduce %s %s\n' "$pv" "$owner" "$owner" "$pv"
        exit 1
      fi
      if ! is_lab_pv "$pv" && [[ $owner == "$vg" ]]; then
        printf '실습용이 아닌 디스크 %s 가 %s 에 들어가 있어서 정리를 멈춥니다. 먼저 빼세요: sudo vgreduce %s %s\n' "$pv" "$vg" "$vg" "$pv"
        exit 1
      fi
    done < <(pv_list)

    uuids=
    if vgs "$vg" >/dev/null 2>&1; then
      while read -r lv; do
        [[ -n $lv ]] || continue
        uuids+=" $(blkid -p -s UUID -o value "$lv" 2>/dev/null || true)"
        while read -r target; do
          [[ -n $target ]] || continue
          umount "$target" || {
            printf '%s 를 분리하지 못했습니다. 그 안에 있는 터미널이 있다면 cd ~ 로 나온 뒤 다시 실행하세요.\n' "$target"
            exit 1
          }
        done < <(findmnt -nro TARGET -S "$(readlink -f "$lv")" 2>/dev/null || true)
      done < <(lvs --noheadings -o lv_path "$vg" | awk '{ print $1 }')
    fi
    # Drop only the lab's own fstab lines; every other line stays byte for byte.
    awk -v a="$app" -v l="$logs" -v v="$vg" -v ids="$uuids" '
      BEGIN { n = split(ids, x, " "); for (i = 1; i <= n; i++) own["UUID=" x[i]] = 1 }
      /^[[:space:]]*#/ { print; next }
      { s = $1; gsub(/"/, "", s); m = $2; sub(/\/$/, "", m) }
      m == a || m == l || s in own || index(s, "/dev/mapper/" v "-") == 1 || index(s, "/dev/" v "/") == 1 { next }
      { print }' /etc/fstab > "$state/fstab.new"
    if ! cmp -s "$state/fstab.new" /etc/fstab; then
      cat "$state/fstab.new" > /etc/fstab
    fi
    if vgs "$vg" >/dev/null 2>&1; then
      vgremove -q -f "$vg" >/dev/null
    fi
    while read -r pv _; do
      if is_lab_pv "$pv"; then pvremove -q -y "$pv" >/dev/null; fi
    done < <(pv_list)
    for disk in "$disk1" "$disk2"; do
      lvmdevices --deldev "$disk" >/dev/null 2>&1 || true
    done
    systemctl disable --now "$unit" >/dev/null 2>&1 || true
    for disk in "$disk1" "$disk2"; do
      if disk_is_ours "$disk"; then losetup -d "$disk"; fi
    done
    # LVM creates this list on the first pvcreate; an empty one would hide disks added later.
    if [[ -e $state/no-devices-file && -e $devices_file ]] && ! grep -q '^IDTYPE' "$devices_file"; then
      rm -f -- "$devices_file"
    fi
    rm -f -- "$unit_file" "$fstab_backup"
    systemctl daemon-reload
    rm -rf -- "$state"
    for dir in "$app" "$logs"; do
      if [[ -d $dir ]] && ! rmdir "$dir" 2>/dev/null; then
        printf '참고: 마운트하지 않은 상태에서 %s 에 만든 파일이 있어서 이 디렉터리는 남겨 둡니다.\n' "$dir"
      fi
    done
    printf '정리 완료: 볼륨 그룹 %s, 실습 디스크 2개, /etc/fstab의 실습 줄을 지웠습니다. 다른 줄은 그대로입니다.\n' "$vg"
    ;;
  *)
    printf '사용법: sudo bash ~/lvm-grow.sh setup | check | cleanup\n'
    exit 2
    ;;
esac
