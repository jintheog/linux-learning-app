import { Transcript } from './Transcript';

export function FileCopy() {
  return <main>
    <h1>이웃 폴더에 점검 기록 복사하기</h1>
    <div className="workspace">
      <section aria-labelledby="paths">
        <h2 id="paths">어디에서 어디로 복사할까요?</h2>
        <p>서버 점검 기록을 보관하려고 합니다. 받은 기록은 inbox에 두고 archive에도 한 부를 만들어 주세요. 리눅스에서는 이런 폴더를 디렉터리라고 합니다.</p>
        <figure><figcaption>준비 직후의 실습 공간</figcaption><pre>{`실습 폴더
├── inbox     ← 시작 위치
│   └── report.txt
└── archive   ← 사본을 보관할 곳`}</pre></figure>
        <p>현재 위치에서 이름만 쓰면 그 안에서 찾습니다. inbox에서 archive로 가려면 먼저 부모 폴더를 가리키는 <code>..</code>를 거칩니다. <code>../archive</code>는 “한 단계 위에 있는 archive”라는 상대 경로입니다. <code>pwd</code>는 루트인 /부터 시작하는 전체 경로를 보여 줍니다.</p>
        <Transcript title="목록을 보는 것과 이동하는 것의 차이" rows={[
          ['ls', 'report.txt'], ['ls ..', 'archive  inbox'], ['pwd', '/home/minji/file-copy.ABC123/inbox'],
        ]}/>
        <p><code>ls ..</code>를 실행한 뒤에도 내 위치는 inbox입니다. <code>cd</code>는 위치를 바꾸고, <code>cp 원본 목적지</code>는 파일을 복사합니다. 목적지가 이미 있는 폴더라면 원래 파일 이름으로 사본이 생깁니다.</p>
      </section>
      <section aria-labelledby="task">
        <h2 id="task">내 VM에서 기록 보관하기</h2>
        <p>스크립트를 받아 CentOS 홈 폴더에 복사하세요. 아래 명령은 홈에 새 연습 폴더를 만들고, 그 안에 기록 파일 하나를 준비합니다. 다시 실행하면 새 폴더에서 시작합니다.</p>
        <a href="/labs/file-copy.sh" download>파일 복사 실습 스크립트 받기 (.sh)</a>
        <pre><code>bash ~/file-copy.sh setup</code></pre>
        <ol>
          <li>스크립트가 출력한 <code>cd</code> 명령을 입력하세요. <code>pwd</code>로 경로 끝이 inbox인지 확인하세요.</li>
          <li>현재 폴더와 부모 폴더의 목록을 보고 원본 파일과 목적지를 찾으세요.</li>
          <li>원본을 남긴 채 이웃 폴더에 사본을 만들고, 그 폴더로 이동하세요. 목록에서 사본을 찾으세요.</li>
        </ol>
        <details><summary>복사와 이동 명령 힌트</summary><pre><code>{'cp report.txt ../archive/\ncd ../archive\nls'}</code></pre></details>
        <h2>결과 확인</h2>
        <p>archive 안에서 아래 명령을 실행하세요. 검사기는 현재 위치와 원본·사본을 확인합니다. 안내가 나오면 같은 실습 폴더에서 고친 뒤 다시 검사하세요.</p>
        <pre><code>bash ~/file-copy.sh check</code></pre>
        <p>완료 후에는 파일 관리자에서 홈을 열어 이번에 만든 file-copy 폴더의 이름을 확인하고 그 폴더를 휴지통으로 옮길 수 있습니다.</p>
      </section>
    </div>
  </main>;
}
