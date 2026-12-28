#!/usr/bin/env bash
# Linux Learning App: ssh-key v1
set -eu

remote=labremote
dropin=/etc/ssh/sshd_config.d/10-lab-remote.conf
marker=/var/lib/ssh-key-lab.marker
alias_name=lab-remote

# sshd blocks a source address for a while after repeated failures. Probing from a
# random loopback address keeps the checker from blocking the learner's 127.0.0.1.
probe_source() { printf '127.%d.%d.%d\n' $((RANDOM % 254 + 1)) $((RANDOM % 256)) $((RANDOM % 254 + 1)); }

need_root() {
  if (( EUID != 0 )); then
    printf '이 단계는 관리자 권한이 필요합니다: sudo bash %s %s\n' "$0" "$1"
    exit 1
  fi
}

# Prints the login methods sshd offers to an account, without trying to log in.
offered_methods() {
  LC_ALL=C ssh -F /dev/null -b "$(probe_source)" -o BatchMode=yes -o PreferredAuthentications=none -o ConnectTimeout=5 \
    -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR \
    "$1@127.0.0.1" true 2>&1 | sed -n 's/.*Permission denied (\(.*\)).*/\1/p' || true
}

has_alias() { [[ -f $1 ]] && grep -Eiq "^[[:space:]]*Host[[:space:]]+$alias_name[[:space:]]*\$" "$1"; }

case ${1:-} in
  setup)
    need_root setup
    lab_user=${SUDO_USER:-root}
    if [[ $lab_user == root ]]; then
      printf 'root로 로그인하지 말고, 평소 쓰는 일반 계정에서 sudo로 실행하세요.\n'
      exit 1
    fi
    lab_home=$(awk -F: -v u="$lab_user" '$1 == u { print $6 }' /etc/passwd)
    [[ -d $lab_home ]] || { printf '%s 계정의 홈 디렉터리를 찾지 못했습니다.\n' "$lab_user"; exit 1; }
    if [[ -e $marker ]]; then
      printf '이전 실습의 흔적이 남아 있습니다. 먼저 정리하세요: sudo bash %s cleanup\n' "$0"
      exit 1
    fi
    if id "$remote" >/dev/null 2>&1 || [[ -e /home/$remote || -e $dropin ]]; then
      printf '%s 계정, /home/%s, %s 중 하나가 이미 있어서 준비하지 않습니다.\n' "$remote" "$remote" "$dropin"
      exit 1
    fi
    if [[ -e $lab_home/.ssh/lab_ed25519 || -e $lab_home/.ssh/lab_ed25519.pub ]] || has_alias "$lab_home/.ssh/config"; then
      printf '%s/.ssh 에 lab_ed25519 키나 Host %s 설정이 이미 있어서 준비하지 않습니다.\n' "$lab_home" "$alias_name"
      exit 1
    fi
    if ! systemctl is-active --quiet sshd; then
      printf 'SSH 서버(sshd)가 꺼져 있습니다. 켠 뒤 다시 준비하세요: sudo systemctl enable --now sshd\n'
      exit 1
    fi
    settings=$(sshd -T -C "user=$remote,host=localhost,addr=127.0.0.1")
    if ! grep -qx 'passwordauthentication yes' <<<"$settings" || ! grep -qx 'port 22' <<<"$settings"; then
      printf '이 실습은 sshd가 22번 포트에서 비밀번호 로그인을 허용하는 기본 상태를 기준으로 합니다. 지금 설정이 달라서 준비하지 않습니다.\n'
      exit 1
    fi
    own=$(sshd -T -C "user=$lab_user,host=localhost,addr=127.0.0.1" | awk '$1 == "passwordauthentication" { print $2 }')

    printf 'user=%s\nown_password=%s\n' "$lab_user" "$own" > "$marker"
    chmod 644 "$marker"
    useradd -m -c 'Linux Learning App practice account' "$remote"
    password=lab-$(od -An -N4 -tx1 /dev/urandom | tr -d ' \n')
    printf '%s:%s\n' "$remote" "$password" | chpasswd
    install -d -o "$remote" -g "$remote" -m 777 "/home/$remote/.ssh"
    command -v restorecon >/dev/null && restorecon -R "/home/$remote" || true
    printf '준비 완료: 원격 서버 역할을 할 %s 계정을 만들었습니다.\n' "$remote"
    printf '  접속 주소: %s@127.0.0.1\n  임시 비밀번호: %s\n' "$remote" "$password"
    printf '상황: "%s 계정에 키로만 접속하게 해 주세요. 키를 등록해도 계속 비밀번호를 물어봐요."\n' "$remote"
    ;;
  check)
    if [[ ! -e $marker ]]; then
      printf '실습이 준비되지 않았습니다: sudo bash %s setup\n' "$0"
      exit 1
    fi
    lab_user=$(sed -n 's/^user=//p' "$marker")
    if [[ $(id -un) != "$lab_user" ]]; then
      printf '검사는 내 키로 접속해 보는 방식이라 sudo 없이 %s 계정으로 실행하세요: bash %s check\n' "$lab_user" "$0"
      exit 1
    fi
    problems=0
    report() { printf '다시 확인: %s\n' "$1"; problems=$((problems + 1)); }
    key=$HOME/.ssh/lab_ed25519

    if [[ ! -f $key || ! -f $key.pub ]]; then
      report "$key 와 $key.pub 가 없습니다. ssh-keygen으로 이 이름의 키를 만드세요."
    else
      mode=$(stat -c %a "$key")
      [[ $mode == 600 || $mode == 400 ]] || report "개인 키의 권한이 $mode 입니다. 나만 읽을 수 있게 600으로 바꾸세요."
      if ! LC_ALL=C ssh -F /dev/null -b "$(probe_source)" -i "$key" -o IdentitiesOnly=yes -o BatchMode=yes -o PreferredAuthentications=publickey \
          -o ConnectTimeout=5 -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR \
          "$remote@127.0.0.1" true >/dev/null 2>&1 </dev/null; then
        report "키로 $remote 에 접속되지 않습니다. 공개 키를 등록했는지, 서버 로그(sudo journalctl -u sshd -n 20)에 거절 이유가 있는지 보세요. 키에 암호를 걸었다면 ssh-add가 필요합니다."
      fi
    fi

    if ! has_alias "$HOME/.ssh/config"; then
      report "$HOME/.ssh/config 에 Host $alias_name 항목이 없습니다."
    elif ! resolved=$(ssh -G "$alias_name" 2>/dev/null); then
      report "$HOME/.ssh/config 를 ssh가 읽지 못합니다. ssh $alias_name 을 실행해 오류를 보세요."
    else
      grep -qx "user $remote" <<<"$resolved" || report "Host $alias_name 의 User가 $remote 가 아닙니다."
      grep -qx 'hostname 127.0.0.1' <<<"$resolved" || report "Host $alias_name 의 HostName이 127.0.0.1이 아닙니다."
      grep -Eqx "identityfile (~|$HOME)/\.ssh/lab_ed25519" <<<"$resolved" || report "Host $alias_name 의 IdentityFile이 ~/.ssh/lab_ed25519가 아닙니다."
    fi

    methods=$(offered_methods "$remote")
    if [[ -z $methods ]]; then
      report "sshd의 응답을 받지 못했습니다. systemctl status sshd 를 보고, 실행 중이면 잠시 뒤 다시 검사하세요."
    elif [[ ,$methods, == *,password,* || ,$methods, == *,keyboard-interactive,* ]]; then
      report "$remote 계정이 아직 비밀번호 로그인을 허용합니다. $dropin 을 확인하고 sudo sshd -t 후 sudo systemctl reload sshd 하세요."
    fi
    if grep -qx 'own_password=yes' "$marker"; then
      mine=$(offered_methods "$lab_user")
      if [[ -n $mine && ,$mine, != *,password,* ]]; then
        report "내 계정($lab_user)의 비밀번호 로그인까지 막혔습니다. 설정 앞에 Match User $remote 줄이 있는지 보고, 있다면 sudo systemctl reload sshd 로 반영하세요."
      fi
    fi

    if (( problems )); then
      printf '남은 항목 %d개. 고친 뒤 다시 검사하세요.\n' "$problems"
      exit 1
    fi
    printf '완료: %s 계정은 키로만 접속되고, ssh %s 한 줄로 들어갈 수 있습니다.\n' "$remote" "$alias_name"
    printf '실습을 마쳤으면 정리하세요: sudo bash %s cleanup\n' "$0"
    ;;
  cleanup)
    need_root cleanup
    if [[ ! -e $marker ]]; then
      printf '이 VM에서 ssh-key 실습을 준비한 기록이 없어서 아무것도 지우지 않습니다.\n'
      exit 1
    fi
    lab_user=$(sed -n 's/^user=//p' "$marker")
    lab_home=$(awk -F: -v u="$lab_user" '$1 == u { print $6 }' /etc/passwd)
    rm -f -- "$dropin"
    if sshd -t; then
      systemctl reload-or-restart sshd
    else
      printf '주의: sshd 설정에 이 실습과 무관한 오류가 있어 다시 읽지 않았습니다. 위 메시지를 확인하세요.\n'
    fi
    if id "$remote" >/dev/null 2>&1; then
      pkill -KILL -u "$remote" 2>/dev/null || true
      sleep 1
      userdel -r "$remote" 2>/dev/null || true
    fi
    if [[ -n $lab_home ]]; then
      # Work in the home directory as its owner, never as root.
      runuser -u "$lab_user" -- bash -s "$lab_home/.ssh" "$alias_name" <<'EOF'
set -eu
rm -f -- "$1/lab_ed25519" "$1/lab_ed25519.pub"
config=$1/config
if [[ -f $config ]]; then
  # Drop only the "Host lab-remote" block, up to the next Host or Match line.
  rest=$(awk -v name="$2" '
    tolower($1) == "host" || tolower($1) == "match" { skip = (tolower($1) == "host" && $2 == name && NF == 2) }
    !skip' "$config")
  if [[ -n $rest ]]; then printf '%s\n' "$rest" > "$config"; else rm -f -- "$config"; fi
fi
EOF
    fi
    if id "$remote" >/dev/null 2>&1; then
      printf '%s 계정을 지우지 못했습니다. 접속을 모두 끊고 다시 cleanup 하세요.\n' "$remote"
      exit 1
    fi
    rm -f -- "$marker"
    printf '정리 완료: %s 계정, sshd 추가 설정, 실습 키, Host %s 항목을 지웠습니다.\n' "$remote" "$alias_name"
    ;;
  *)
    printf '사용법: sudo bash ~/ssh-key.sh setup | bash ~/ssh-key.sh check | sudo bash ~/ssh-key.sh cleanup\n'
    exit 2
    ;;
esac
