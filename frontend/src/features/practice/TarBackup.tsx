import { Transcript } from './Transcript';

export function TarBackup() {
  return <main>
    <h1>백업하고 되살리기: tar</h1>
    <div className="workspace">
      <section aria-labelledby="what">
        <h2 id="what">묶기와 압축은 다른 일</h2>
        <p><strong>tar</strong>는 여러 파일과 폴더를 파일 하나로 <strong>묶습니다</strong>. 이때 폴더 구조, 권한, 수정 시각도 함께 저장합니다. <strong>gzip</strong>은 파일 하나를 작게 <strong>압축</strong>합니다. 둘을 이어서 쓴 결과가 <code>.tar.gz</code>(또는 <code>.tgz</code>)입니다.</p>
        <pre>{`shop/ (폴더)  ──tar──→  shop.tar  ──gzip──→  shop.tar.gz
                └────── tar -czf 한 번에 ──────┘`}</pre>

        <h2>세 가지 동작</h2>
        <table>
          <thead><tr><th>하고 싶은 일</th><th>명령</th></tr></thead>
          <tbody>
            <tr><td>만들기 (<strong>c</strong>reate)</td><td><code>tar -czf 백업.tar.gz 폴더</code></td></tr>
            <tr><td>목록 보기 (lis<strong>t</strong>)</td><td><code>tar -tzf 백업.tar.gz</code></td></tr>
            <tr><td>풀기 (e<strong>x</strong>tract)</td><td><code>tar -xzf 백업.tar.gz</code></td></tr>
          </tbody>
        </table>
        <ul>
          <li><code>z</code>는 gzip 압축, <code>f</code>는 “바로 뒤가 파일 이름”이라는 뜻입니다. 그래서 <strong><code>f</code>는 맨 끝에</strong> 씁니다.</li>
          <li><code>v</code>를 넣으면(<code>-tvzf</code>, <code>-czvf</code>) 처리하는 파일을 자세히 보여 줍니다.</li>
          <li><code>-c</code>는 같은 이름의 파일이 있으면 <strong>묻지 않고 덮어씁니다</strong>. <code>c</code>와 <code>x</code>를 바꿔 쓰지 않도록 조심하세요.</li>
        </ul>
        <details><summary>다른 확장자를 만났어요</summary><table>
          <thead><tr><th>확장자</th><th>만들 때</th><th>특징</th></tr></thead>
          <tbody>
            <tr><td><code>.tar.gz</code></td><td><code>-z</code></td><td>가장 흔하고 어디서나 열림</td></tr>
            <tr><td><code>.tar.xz</code></td><td><code>-J</code></td><td>더 작지만 느림. 소스 코드 배포에 많이 씀</td></tr>
            <tr><td><code>.tar.zst</code></td><td><code>--zstd</code></td><td>빠르고 잘 줄어듦. 새 시스템에서 늘어나는 중</td></tr>
            <tr><td><code>.tar.bz2</code></td><td><code>-j</code></td><td>옛 자료에서 만남. 새로 만들 때는 거의 안 씀</td></tr>
            <tr><td><code>.zip</code></td><td><code>zip -r</code></td><td>Windows와 주고받을 때. 풀기는 <code>unzip</code></td></tr>
          </tbody>
        </table><p>목록을 보거나 풀 때는 <code>tar -tf</code>, <code>tar -xf</code>만 써도 압축 형식을 알아서 맞춥니다. <code>gzip 파일</code>은 묶지 않고 파일 하나만 압축하며, 원본을 <code>.gz</code>로 <strong>바꿔 놓습니다</strong>. 원본을 남기려면 <code>gzip -k</code>를 쓰세요.</p></details>

        <h2>어디서 묶느냐가 중요합니다</h2>
        <p>tar에는 내가 적은 경로가 그대로 저장되고, 풀 때는 <strong>지금 위치에</strong> 그 경로대로 생깁니다. 그래서 백업할 폴더의 <strong>바깥에서 폴더째로</strong> 묶는 것이 깔끔합니다.</p>
        <table>
          <thead><tr><th>이렇게 묶으면</th><th>풀었을 때</th></tr></thead>
          <tbody>
            <tr><td><code>tar -czf b.tar.gz shop</code></td><td><code>shop/</code> 폴더 하나가 생김</td></tr>
            <tr><td><code>cd shop; tar -czf ../b.tar.gz *</code></td><td>파일들이 현재 폴더에 흩어짐. 게다가 <code>.env</code> 같은 <strong>숨김 파일이 빠짐</strong></td></tr>
          </tbody>
        </table>
        <p>멀리 있는 폴더는 <code>-C</code>로 그 바깥 위치를 알려 주면 됩니다. <code>tar -czf b.tar.gz -C /srv shop</code>은 <code>/srv</code>로 가서 <code>shop</code>을 묶으라는 뜻입니다. <code>/srv/shop</code>처럼 <code>/</code>로 시작하는 경로를 적으면 tar가 맨 앞 <code>/</code>를 떼고 저장합니다. 풀 때 실제 <code>/srv</code>를 덮어쓰지 않게 하는 안전장치입니다.</p>
        <p>다시 만들 수 있는 캐시나 임시 파일은 <code>--exclude</code>로 뺍니다. 백업할 폴더 이름보다 <strong>앞에</strong> 적으세요.</p>
        <pre><code>{'tar -czf shop.tar.gz --exclude=shop/cache shop'}</code></pre>

        <h2>만든 뒤에는 확인</h2>
        <p>확인하지 않은 백업은 백업이 아닙니다. 필요한 날에 열어 보니 비어 있거나 깨진 경우가 정말 있습니다.</p>
        <Transcript title="목록과 체크섬" rows={[
          ['tar -tvzf backup/shop-yesterday.tar.gz', `drwxr-xr-x student/student     0 2026-12-28 16:31 shop/
-rw------- student/student    59 2026-12-27 16:31 shop/.env
drwxr-xr-x student/student     0 2026-12-28 16:31 shop/config/
-rw-r----- student/student    72 2026-12-27 16:31 shop/config/app.conf
...`],
          ['sha256sum backup/shop.tar.gz > backup/shop.tar.gz.sha256'],
          ['sha256sum -c backup/shop.tar.gz.sha256', 'backup/shop.tar.gz: OK'],
        ]}/>
        <p><strong>체크섬</strong>은 파일 내용으로 계산한 지문입니다. 한 글자만 달라도 값이 완전히 바뀝니다. 다른 서버로 복사한 뒤 <code>-c</code>로 비교하면 전송 중에 깨지지 않았는지 알 수 있습니다.</p>

        <h2>안전하게 되살리기</h2>
        <p>백업을 원래 자리에 통째로 풀면 <strong>같은 이름의 파일을 묻지 않고 옛날 내용으로 덮어씁니다</strong>. 백업 뒤에 바뀐 내용은 사라집니다. 그래서 다른 폴더에, 필요한 것만 풀어서 비교한 뒤 옮깁니다.</p>
        <pre>{`tar -t 로 정확한 경로 찾기
   ↓
별도 폴더에 필요한 파일만 풀기    tar -xzf 백업 -C restore 경로
   ↓
diff 로 지금 파일과 비교
   ↓
맞으면 제자리로 복사               cp -p`}</pre>
        <ul>
          <li><code>-C 폴더</code>는 그 폴더에 풀라는 뜻이고, 폴더는 <strong>미리 있어야</strong> 합니다.</li>
          <li>맨 뒤에 경로를 적으면 그것만 풉니다. <code>-t</code>에 나온 글자와 <strong>똑같이</strong> 적어야 합니다. 다르면 <code>Not found in archive</code>가 나옵니다.</li>
        </ul>

        <h2>백업을 어디에 둘까: 3-2-1</h2>
        <p>같은 디스크에 둔 백업은 디스크가 고장 나면 함께 사라집니다. 흔히 <strong>사본 3개, 서로 다른 저장 장치 2곳, 그중 1개는 다른 장소</strong>를 기준으로 삼습니다. 14단원에서 만든 SSH 키가 있으면 <code>scp</code>로 다른 서버에 보낼 수 있습니다.</p>
        <pre><code>{'scp shop.tar.gz shop.tar.gz.sha256 backup@192.168.0.20:/backup/\nrsync -av shop/ backup@192.168.0.20:/backup/shop/     # 바뀐 파일만 보냄'}</code></pre>
        <details><summary>DB도 tar로 백업하면 되나요?</summary><p>실행 중인 DB의 데이터 폴더를 그대로 묶으면 안 됩니다. 묶는 동안에도 파일이 바뀌어 되살릴 수 없는 백업이 될 수 있습니다. <code>mysqldump</code>나 <code>pg_dump</code> 같은 DB 전용 도구로 뽑은 파일을 백업하세요.</p></details>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">망가진 설정 파일 하나만 되살리기</h2>
        <p>실습은 홈 아래 새 폴더에서만 진행하고 <code>sudo</code>는 쓰지 않습니다.</p>
        <a href="/labs/tar-backup.sh" download>백업 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>bash ~/tar-backup.sh setup</code></pre>
        <p>출력된 <code>cd</code> 줄을 입력해 실습 폴더로 들어가세요. 끝까지 이 위치에서 작업합니다.</p>
        <pre>{`tar-backup.??????/       ← 여기서 작업
├─ shop/                   운영 중인 쇼핑몰
│  ├─ .env  config/  html/  uploads/
│  └─ cache/               다시 만들 수 있는 캐시
└─ backup/
   └─ shop-yesterday.tar.gz  어제 밤 백업`}</pre>
        <p><strong>요청</strong> “누가 <code>shop/config/app.conf</code>를 망가뜨렸어요. 어제 백업에서 <strong>그 파일만</strong> 살려 주세요. 오늘 올린 공지와 사진은 그대로여야 해요.”</p>
        <ol>
          <li>고치기 전에 지금 상태부터 백업하세요. <code>shop</code>을 폴더째로, <code>shop/cache</code>는 빼고 <code>backup/shop-today.tar.gz</code>로 묶습니다.</li>
          <li>목록을 열어 <code>shop/.env</code>가 있고 <code>cache</code>의 파일은 없는지 확인하세요.</li>
          <li>체크섬을 <code>backup/shop-today.tar.gz.sha256</code>에 저장하고 <code>-c</code>로 확인하세요.</li>
          <li><code>restore</code> 폴더를 만들고, 어제 백업에서 <code>app.conf</code> <strong>하나만</strong> 그 안에 푸세요.</li>
          <li><code>diff</code>로 망가진 파일과 비교한 뒤, 권한을 유지한 채 제자리로 복사하세요.</li>
        </ol>
        <details><summary>힌트 1단계 · 헷갈리기 쉬운 곳</summary><p><code>shop</code> 안으로 들어가지 말고 실습 폴더에서 묶으세요. 어제 백업 속 정확한 경로는 <code>tar -tzf</code>에 나온 <code>shop/config/app.conf</code>입니다. 풀면 폴더 구조까지 생겨서 <code>restore/shop/config/app.conf</code>가 됩니다. 권한을 유지하는 복사는 3단원의 <code>cp -p</code>입니다.</p></details>
        <details><summary>힌트 2단계 · 명령 예시</summary><pre><code>{'tar -czf backup/shop-today.tar.gz --exclude=shop/cache shop\ntar -tvzf backup/shop-today.tar.gz\nls -lh backup\nsha256sum backup/shop-today.tar.gz > backup/shop-today.tar.gz.sha256\nsha256sum -c backup/shop-today.tar.gz.sha256\n\ntar -tzf backup/shop-yesterday.tar.gz\nmkdir restore\ntar -xzf backup/shop-yesterday.tar.gz -C restore shop/config/app.conf\ndiff shop/config/app.conf restore/shop/config/app.conf\ncp -p restore/shop/config/app.conf shop/config/app.conf\nls -l shop/config\ncat shop/html/index.html        # 오늘 공지가 그대로인지'}</code></pre></details>
        <details><summary>어제 백업을 <code>shop</code>에 통째로 풀어 버렸어요</summary><p>오늘 공지가 어제 내용으로 덮였을 것입니다. 1번에서 오늘 백업을 제대로 만들었다면 되살릴 수 있습니다. <code>tar -xzf backup/shop-today.tar.gz shop/html/index.html</code>을 실행하세요. 작업 전에 지금 상태를 먼저 백업하는 이유가 이것입니다.</p></details>
        <h2>결과 확인</h2>
        <pre><code>bash ~/tar-backup.sh check</code></pre>
        <p>검사기는 오늘 백업을 임시 폴더에 <strong>실제로 풀어</strong> 빠진 파일이 없는지 비교하고, 체크섬, 되살린 파일의 내용과 권한, 오늘의 공지와 사진이 그대로인지 확인합니다.</p>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하고, <code>-c</code>, <code>-t</code>, <code>-x</code>의 차이와 왜 백업을 별도 폴더에 먼저 푸는지 내 말로 설명할 수 있으면 됩니다.</p>
        <p>매일 밤 손으로 백업할 수는 없습니다. 다음 단원에서는 이런 작업을 정해진 시각에 자동으로 실행합니다. 다 끝나면 홈의 <code>tar-backup.</code>으로 시작하는 폴더는 휴지통으로 옮겨도 됩니다.</p>
      </section>
    </div>
  </main>;
}
