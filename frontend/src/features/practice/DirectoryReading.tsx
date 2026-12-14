import { useEffect, useRef } from 'react';

export function DirectoryReading({ onPractice }: { onPractice: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  return <article className="reading">
    <h2 ref={heading} tabIndex={-1}>디렉터리와 경로</h2>
    <p>윈도우 탐색기에서 폴더를 열면 그 안의 내용이 보입니다. 리눅스에서는 폴더를 <strong>디렉터리</strong>라고 부릅니다. 터미널에도 지금 열어 둔 폴더에 해당하는 <strong>현재 작업 디렉터리</strong>가 있습니다. 내 위치가 헷갈리면 <code>pwd</code>를 입력해 확인할 수 있습니다.</p>
    <h3>경로 읽기</h3>
    <p><code>/home/learner/dir1</code>을 왼쪽부터 읽어 보세요. 맨 앞의 <code>/</code>는 파일 시스템의 출발점인 루트 디렉터리입니다. 그 안의 <code>home</code>, 그 안의 <code>learner</code>, 다시 그 안의 <code>dir1</code>을 차례로 가리킵니다.</p>
    <pre aria-label="learner 아래에 나란히 있는 두 디렉터리">{`/home/learner
├── dir1  ← 시작 위치
└── dir2  ← 목적지`}</pre>
    <h3>같은 목적지를 두 가지로 표현하기</h3>
    <p><strong>절대 경로</strong>는 루트부터 적습니다. 어디에 있든 <code>/home/learner/dir2</code>는 같은 곳을 가리킵니다. <strong>상대 경로</strong>는 현재 위치를 기준으로 읽습니다. <code>dir1</code>에서 <code>dir2</code>라고만 쓰면 컴퓨터는 <code>dir1</code> 안에서 그 이름을 찾습니다.</p>
    <p>그림에서 두 디렉터리는 같은 부모를 둡니다. <code>..</code>는 부모 디렉터리이므로, <code>../dir2</code>는 “한 단계 위로 올라가서 그 안의 dir2로”라는 뜻입니다.</p>
    <h3>명령을 실행하면 무엇이 달라질까요?</h3>
    <p><code>ls ..</code>는 부모 디렉터리의 목록만 보여 줍니다. 이때 <code>pwd</code>를 실행하면 여전히 경로 끝에 <code>dir1</code>이 나옵니다. <code>cd ../dir2</code>를 실행해야 작업 위치가 바뀝니다. 이동에 성공하면 보통 아무 출력도 없으므로 <code>pwd</code>로 새 위치를 확인하세요.</p>
    <button onClick={onPractice}>터미널에서 실습하기 →</button>
  </article>;
}
