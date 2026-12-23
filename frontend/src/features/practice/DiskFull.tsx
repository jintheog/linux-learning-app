import { Transcript } from './Transcript';

export function DiskFull() {
  return <main>
    <h1>장애 대응: 디스크가 가득 찼어요</h1>
    <div className="workspace">
      <section aria-labelledby="why">
        <h2 id="why">왜 자주 일어나고, 왜 급할까요?</h2>
        <p>디스크가 가득 차면 프로그램이 로그를 쓰지 못하고, 데이터베이스가 멈추고, 사용자는 파일을 올리지 못합니다. 원인은 대부분 정리되지 않고 쌓인 로그나 임시 파일입니다. 주니어 엔지니어가 혼자 처리하게 되는 가장 흔한 장애 중 하나라서, 순서를 정해 두고 그대로 따라가는 것이 중요합니다.</p>

        <h2>대응 순서</h2>
        <figure><figcaption>넓은 곳에서 좁은 곳으로</figcaption><pre>{`1. 어느 파일시스템이?     df -h
        ↓
2. 그 안의 어느 디렉터리가? du -sh * | sort -hr
        ↓
3. 어떤 파일이?            find 경로 -type f -size +50M -mtime +7
        ↓
4. 지워도 되나? 확인 → 삭제 (모르면 묻는다)
        ↓
5. 다시 확인               df -h
        ↓ 지웠는데 안 줄었다면
6. 지운 파일을 잡은 프로세스  sudo lsof +L1
        ↓
7. 기록과 보고`}</pre></figure>

        <h2>1~3단계에서 쓰는 명령</h2>
        <Transcript title="예시 · 실습 디스크에서" rows={[
          ['df -h /srv/lab-data', `Filesystem      Size  Used Avail Use% Mounted on
/dev/loop0      448M  423M   26M  95% /srv/lab-data`],
          ['cd /srv/lab-data/app', ''],
          ['du -sh * | sort -hr', `303M    logs
5.1M    uploads
0       cache`],
          ['find /srv/lab-data -type f -size +50M -mtime +7 -ls', '... 104857600 Nov  1 23:59 /srv/lab-data/app/logs/debug-2026-11-01.log\n...'],
        ]}/>
        <ul>
          <li><code>df -h</code>: 파일시스템마다 사용률을 봅니다(5단원). 90%가 넘는 곳이 범인입니다.</li>
          <li><code>du -sh *</code>: 현재 디렉터리의 항목마다 실제로 쓰는 크기를 합쳐 보여 줍니다. <code>-s</code>는 합계만, <code>-h</code>는 읽기 쉬운 단위입니다.</li>
          <li><code>|</code>(파이프): 앞 명령의 출력을 뒤 명령의 입력으로 넘깁니다. <code>sort -hr</code>은 그 출력을 크기(<code>-h</code>) 기준 큰 순서(<code>-r</code>)로 정렬합니다. 큰 디렉터리부터 따라 내려가면 됩니다.</li>
          <li><code>find</code>: 조건에 맞는 파일을 찾습니다. <code>-size +50M</code>은 50MB보다 큰, <code>-mtime +7</code>은 수정한 지 7일이 넘은 파일입니다. <code>-ls</code>를 붙이면 <code>ls -l</code>처럼 자세히 보여 줍니다.</li>
        </ul>

        <h2>4단계: 지우기 전에 확인할 것</h2>
        <ul>
          <li><strong>지금 쓰고 있는 파일인가?</strong> 오늘 날짜의 로그(<code>app.log</code>)는 프로그램이 쓰는 중입니다.</li>
          <li><strong>고객 데이터인가?</strong> 업로드, 데이터베이스 파일은 용량 확보 대상이 아닙니다. 담당자에게 알리고 디스크 증설을 요청합니다.</li>
          <li><strong>확신이 없으면 지우지 않고 묻습니다.</strong> 지운 파일은 되돌릴 수 없지만, 물어보는 데는 몇 분이면 됩니다.</li>
        </ul>
        <p>오래된 debug 로그처럼 분명히 필요 없는 파일만 지웁니다. 찾은 목록을 먼저 확인한 뒤(<code>-ls</code>) 지우세요. <code>find ... -delete</code>는 목록을 확인하지 않고 바로 지우므로 조건이 확실할 때만 씁니다.</p>

        <h2>6단계: 지웠는데 왜 공간이 안 돌아오죠?</h2>
        <p>9단원에서 배운 것처럼 파일 이름은 이름표일 뿐입니다. 어떤 프로그램이 파일을 열어 둔 채로 이름표를 지우면, 데이터는 프로그램이 파일을 닫을 때까지 디스크에 남아 있습니다. 그래서 <code>du</code>(이름이 있는 파일만 합산)는 작게, <code>df</code>(실제로 쓰인 공간)는 크게 나옵니다. 두 숫자가 크게 다르면 이 상황을 의심하세요.</p>
        <Transcript title="이름표는 없는데 아직 열려 있는 파일 찾기" rows={[
          ['sudo lsof +L1', `COMMAND   PID  USER  FD  TYPE DEVICE SIZE/OFF NLINK  NODE NAME
lab-cache 130 minji  3r  REG    7,2 83886080     0 786561 /srv/lab-data/app/cache/session.cache (deleted)`],
        ]}/>
        <p><code>+L1</code>은 “이름표(링크 수)가 1개 미만”, 즉 지워졌지만 열려 있는 파일만 보여 줍니다. NAME 칸 끝의 <code>(deleted)</code>와 SIZE를 보고, PID 칸의 프로세스를 확인합니다. 결과가 여러 줄이면 NAME이 문제의 경로로 시작하는 줄을 찾으세요. <code>lsof</code>가 없다고 나오면 <code>sudo dnf install lsof</code>로 설치합니다.</p>
        <p><strong>실무에서는</strong> 그 프로세스가 웹 서버나 DB 같은 서비스라면 마음대로 끝내지 않습니다. 담당자와 협의해 서비스를 재시작하는 것이 일반적입니다. 이번 실습의 프로세스는 실습 전용이라 <code>kill PID</code>로 끝내도 됩니다.</p>

        <h2>7단계: 같은 일이 다시 안 생기게</h2>
        <p>지우는 것은 응급처치입니다. 실무에서는 원인을 기록하고 재발을 막습니다. 로그가 쌓여서 생긴 일이라면 <code>logrotate</code>가 그 로그를 관리하고 있는지 확인하는 것이 다음 할 일입니다(서비스 운영 단원에서 다룹니다).</p>
        <pre>{`[장애 기록] 2026-12-23 /srv/lab-data 사용률 95%
원인: 11월 debug 로그 3개(300MB) 미정리, 지운 캐시 파일을 잡은 프로세스(80MB)
조치: debug 로그 삭제, 해당 프로세스 종료 → 사용률 10%
남은 일: debug 로그 생성 설정 확인, logrotate 적용 여부 확인`}</pre>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">내 VM에서 장애 대응하기</h2>
        <p>이 실습은 VM의 진짜 디스크를 건드리지 않습니다. <code>/var/tmp</code>에 512MB짜리 실습용 디스크 파일을 만들고 <code>/srv/lab-data</code>에 연결해, 그 안만 가득 채웁니다. 그래서 준비와 정리에는 <code>sudo</code>가 필요하고, <code>/var/tmp</code>에 1GB 이상 여유가 있어야 합니다.</p>
        <a href="/labs/disk-full.sh" download>디스크 장애 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>sudo bash ~/disk-full.sh setup</code></pre>
        <p><strong>상황</strong> “/srv/lab-data에 파일을 저장할 수 없어요”라는 연락을 받았습니다. 왼쪽의 순서대로 원인을 찾아 해결하세요. 정답 경로는 알려 주지 않습니다.</p>
        <ol>
          <li><code>df -h</code>로 가득 찬 파일시스템과 사용률을 확인하세요.</li>
          <li><code>/srv/lab-data</code> 안에서 <code>du</code>로 큰 디렉터리를 따라 내려가세요.</li>
          <li><code>find</code>로 크고 오래된 파일을 찾고, 지워도 되는 것만 지우세요. 지금 쓰는 로그와 업로드 파일은 남겨야 합니다.</li>
          <li><code>df -h</code>를 다시 보고, <code>du -sh /srv/lab-data</code>와 비교하세요. 숫자가 다르면 이유를 찾아 해결하세요.</li>
          <li>왼쪽 7단계의 형식으로 장애 기록을 써 보세요.</li>
        </ol>
        <details><summary>힌트 1단계 · 어디를 볼까</summary><p>logs 디렉터리가 가장 큽니다. 그 안의 파일 이름과 날짜를 <code>ls -lh</code>로 보세요. 지운 뒤에도 <code>du</code>와 <code>df</code>가 크게 다르면 6단계입니다.</p></details>
        <details><summary>힌트 2단계 · 명령 예시</summary><pre><code>{'df -h\ncd /srv/lab-data/app\ndu -sh * | sort -hr\nfind /srv/lab-data -type f -size +50M -mtime +7 -ls\nfind /srv/lab-data -type f -size +50M -mtime +7 -delete\ndf -h /srv/lab-data\ndu -sh /srv/lab-data\nsudo lsof +L1\nkill PID번호\ndf -h /srv/lab-data'}</code></pre></details>
        <h2>결과 확인</h2>
        <pre><code>bash ~/disk-full.sh check</code></pre>
        <p>검사기는 사용률만 보지 않습니다. 오래된 로그가 사라졌는지, 지금 쓰는 로그와 업로드 파일이 원래 그대로인지, 지운 파일을 잡은 프로세스가 끝났는지 모두 확인합니다. 업로드 파일을 지우면 용량은 늘어도 통과하지 못합니다.</p>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하고, <code>du</code>와 <code>df</code>가 다를 때 무엇을 의심해야 하는지, 무엇은 지우면 안 되는지 내 말로 설명할 수 있으면 됩니다.</p>
        <h2>정리</h2>
        <p>터미널이 <code>/srv/lab-data</code> 안에 있으면 분리되지 않으니 먼저 <code>cd ~</code>로 나온 뒤 실행하세요. 실습 디스크, 연결 지점, 실습 프로세스를 모두 지웁니다. VM을 재부팅하면 연결이 풀리므로 그때도 정리 후 다시 준비하면 됩니다.</p>
        <pre><code>{'cd ~\nsudo bash ~/disk-full.sh cleanup'}</code></pre>
      </section>
    </div>
  </main>;
}
