import { Transcript } from './Transcript';

export function FirstTerminal() {
  return <main>
    <h1>내가 작업하는 곳 확인하기</h1>
    <div className="workspace">
    <section aria-labelledby="concept"><h2 id="concept">터미널 이해하기</h2>
    <p>브라우저는 이 교재를 펼쳐 둔 곳입니다. 이제 VMware에서 이미 설치한 CentOS를 켜고 로그인하세요. 앱 목록에서 ‘터미널’ 또는 ‘Terminal’을 엽니다. 글자만 있는 로그인 화면이라면 로그인한 그 자리에서 시작해도 됩니다.</p>
    <figure className="diagram"><figcaption>명령이 실행되는 위치</figcaption><div className="machine">내 PC · Windows<div className="machine">VMware 안의 CentOS<div className="machine">터미널 → 셸 → 명령 실행 결과</div></div></div></figure>
    <h2>한 줄씩 입력해 보세요</h2>
    <p>터미널은 글자로 컴퓨터와 대화하는 창이고, 셸은 입력한 명령을 해석하는 프로그램입니다. 입력을 기다리는 표시를 프롬프트라고 합니다. 예시의 $는 프롬프트이므로 그 뒤의 단어만 입력하고 Enter를 누르세요.</p>
    <Transcript title="예시 · 컴퓨터 이름과 계정에 따라 결과가 달라집니다" rows={[
      ['hostname', 'server1'], ['whoami', 'minji'], ['pwd', '/home/minji'],
    ]}/>
    <p>첫 줄의 결과는 컴퓨터 이름, 두 번째는 현재 사용자, 세 번째는 셸이 작업 중인 폴더입니다. 같은 서버에서도 계정을 바꾸면 사용자가 달라지고, 다른 폴더로 이동하면 위치가 달라집니다. 결과가 빨리 지나갔다면 같은 명령을 다시 실행해도 됩니다.</p>
    </section>
    <section aria-labelledby="vm"><h2 id="vm">내 VM에서 실습하기</h2>
    <p>아래 파일을 Windows에서 받은 뒤 VMware 공유 폴더나 파일 복사 기능으로 CentOS의 홈 폴더에 옮기세요. 홈 폴더는 파일 관리자에서 ‘홈’을 눌렀을 때 열리는 곳입니다. 같은 터미널에서 아래 한 줄을 실행하세요. ~는 자신의 홈 폴더를 뜻합니다.</p>
    <a href="/labs/first-terminal.sh" download>첫 터미널 실습 스크립트 받기 (.sh · v1)</a>
    <figure className="example"><pre><code>bash ~/first-terminal.sh check</code></pre></figure>
    <p>방금 내 VM에서 확인한 값 세 가지를 차례로 입력하세요. 검사기는 현재 VM의 값과 비교해 어느 항목을 다시 볼지 알려줍니다. 관리자 권한이나 설정 변경 없이 여러 번 실행할 수 있어요.</p>
    <details><summary>파일을 찾을 수 없다고 나와요</summary><p>CentOS 파일 관리자에서 홈을 열고 first-terminal.sh가 있는지 확인하세요. Windows의 다운로드 폴더에만 있다면 VM으로 복사하세요. CentOS의 다른 폴더에 복사했다면 위 명령의 ~/first-terminal.sh를 실제 파일 경로로 바꾸세요.</p></details>
    <p><strong>성공 확인</strong> 검사기가 세 항목 모두 맞았다고 표시하고, 세 값이 각각 무엇인지 내 말로 설명할 수 있으면 됩니다.</p>
    </section></div>
  </main>;
}
