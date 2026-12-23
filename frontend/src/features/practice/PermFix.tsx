import { Transcript } from './Transcript';

export function PermFix() {
  return <main>
    <h1>Permission denied: 권한 읽고 고치기</h1>
    <div className="workspace">
      <section aria-labelledby="read">
        <h2 id="read">ls -l의 첫 칸 읽기</h2>
        <p>리눅스의 모든 파일과 디렉터리에는 <strong>누가</strong> <strong>무엇을</strong> 할 수 있는지 적혀 있습니다. 권한이 없으면 파일이 눈앞에 있어도 <code>Permission denied</code>가 나옵니다. 실무에서 아주 흔한 오류라서, 이 열 글자를 읽을 줄 알아야 원인을 찾을 수 있습니다.</p>
        <figure><figcaption>-rwxr-x--- 를 나눠 읽기</figcaption><pre>{`  -     rwx      r-x      ---
  │      │        │        │
종류   소유자    그룹    그 밖의 사용자
       (user)  (group)   (others)

종류: - 일반 파일   d 디렉터리   l 링크
r 읽기   w 쓰기   x 실행   - 권한 없음`}</pre></figure>
        <p>위 예시는 소유자는 읽기·쓰기·실행 모두, 그룹은 읽기와 실행만, 그 밖의 사용자는 아무것도 못 한다는 뜻입니다. 소유자와 그룹 이름은 <code>ls -l</code>의 세 번째, 네 번째 칸에 있습니다.</p>

        <h2>파일과 디렉터리에서 뜻이 다릅니다</h2>
        <table>
          <thead><tr><th>권한</th><th>파일에서</th><th>디렉터리에서</th></tr></thead>
          <tbody>
            <tr><td><code>r</code></td><td>내용 읽기 (<code>cat</code>)</td><td>안에 있는 이름 목록 보기 (<code>ls</code>)</td></tr>
            <tr><td><code>w</code></td><td>내용 고치기</td><td>안에서 파일 만들기·지우기·이름 바꾸기</td></tr>
            <tr><td><code>x</code></td><td>프로그램으로 실행하기</td><td>안으로 들어가기 (<code>cd</code>), 안의 파일에 접근하기</td></tr>
          </tbody>
        </table>
        <p>디렉터리의 <code>x</code>가 가장 헷갈립니다. <code>r</code>만 있고 <code>x</code>가 없으면 이름 목록은 보여도 들어갈 수 없고, 안의 파일도 열 수 없습니다. 그래서 디렉터리는 보통 <code>r</code>과 <code>x</code>를 함께 줍니다.</p>

        <h2>chmod: 권한 바꾸기 두 가지 방법</h2>
        <p><strong>기호 방식</strong>은 누구에게(<code>u</code> 소유자, <code>g</code> 그룹, <code>o</code> 그 밖, <code>a</code> 모두) 무엇을 더하거나(<code>+</code>) 빼는지(<code>-</code>) 씁니다. 지금 권한에서 조금만 바꿀 때 편합니다.</p>
        <p><strong>숫자 방식</strong>은 r=4, w=2, x=1을 더한 숫자 세 개로 소유자·그룹·그 밖의 권한을 한 번에 정합니다. rwx는 4+2+1=7, r-x는 4+1=5, rw-는 4+2=6입니다. 최종 권한을 정확히 정할 때 씁니다.</p>
        <Transcript title="기호 방식과 숫자 방식" rows={[
          ['ls -l run.sh', '-rw-r--r--. 1 minji minji 40 Dec 23 10:00 run.sh'],
          ['chmod u+x run.sh', ''],
          ['ls -l run.sh', '-rwxr--r--. 1 minji minji 40 Dec 23 10:00 run.sh'],
          ['chmod 750 run.sh', ''],
          ['ls -l run.sh', '-rwxr-x---. 1 minji minji 40 Dec 23 10:00 run.sh'],
        ]}/>
        <p>자주 쓰는 조합은 실행 파일과 디렉터리의 <code>755</code>, 일반 파일의 <code>644</code>, 나만 볼 파일의 <code>600</code>입니다. 반대로 <code>777</code>(누구나 모든 것 가능)은 문제를 덮을 뿐 보안 구멍을 만들기 때문에 실무에서 쓰면 안 됩니다. 필요한 사람에게 필요한 권한만 줍니다.</p>

        <h2>내가 만든 스크립트 실행하기</h2>
        <p>실행 권한이 있는 스크립트는 <code>./hello.sh</code>처럼 경로를 붙여 실행합니다. <code>./</code>는 “지금 디렉터리에 있는”이라는 뜻입니다. 셸은 <code>ls</code> 같은 명령을 정해진 몇 곳에서만 찾기 때문에, 이름만 쓰면 현재 디렉터리의 스크립트는 찾지 못합니다.</p>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">내 VM에서 권한 문제 고치기</h2>
        <p>스크립트를 받아 홈 폴더에 두세요. 아래 명령은 권한이 잘못 설정된 실습 폴더를 만듭니다. 내 계정의 파일만 다루므로 <code>sudo</code>는 필요 없습니다. root로는 권한 검사가 생략되어 실습이 되지 않으니 일반 계정으로 하세요.</p>
        <a href="/labs/perm-fix.sh" download>권한 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>bash ~/perm-fix.sh setup</code></pre>
        <ol>
          <li>출력된 <code>cd</code> 명령으로 들어가 <code>ls -l</code>로 세 항목의 권한을 읽으세요. 고치기 전에 무엇이 문제인지 먼저 말로 정리합니다.</li>
          <li><code>scripts/hello.sh</code>를 <code>./scripts/hello.sh</code>로 실행해 보세요. Permission denied가 나옵니다. 소유자에게 실행 권한을 더한 뒤 <code>scripts</code> 안에서 <code>./hello.sh</code>로 실행하세요.</li>
          <li><code>cd reports</code>가 거부되는 이유를 권한에서 찾고, 소유자가 들어가서 목록을 보고 <code>summary.txt</code>를 읽을 수 있게 고치세요.</li>
          <li><code>secret.txt</code>에는 비밀번호가 있습니다. 지금은 누구나 읽을 수 있으니, 숫자 방식으로 소유자만 읽고 쓸 수 있게 바꾸세요.</li>
        </ol>
        <details><summary>힌트 1단계 · 무엇이 빠졌나</summary><p>hello.sh는 <code>x</code>가 없습니다. reports는 디렉터리인데 <code>rw-</code>라서 들어가는 권한인 <code>x</code>가 없습니다. secret.txt는 <code>rw-r--r--</code>라서 그룹과 그 밖의 사용자도 읽을 수 있습니다.</p></details>
        <details><summary>힌트 2단계 · 명령 예시</summary><pre><code>{'chmod u+x scripts/hello.sh\ncd scripts\n./hello.sh\ncd ..\nchmod 700 reports\ncat reports/summary.txt\nchmod 600 secret.txt\nls -l . scripts reports'}</code></pre></details>
        <h2>결과 확인</h2>
        <p>실습 폴더 안(scripts나 reports가 아니라 그 위)에서 검사하세요.</p>
        <pre><code>bash ~/perm-fix.sh check</code></pre>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하고, 디렉터리에 <code>x</code>가 없을 때 무엇이 안 되는지, <code>chmod 600</code>이 어떤 권한인지 내 말로 설명할 수 있으면 됩니다.</p>
        <p>다음 단원에서는 다른 사용자와 그룹을 만들고 <code>sudo</code>와 <code>chown</code>으로 소유자를 바꿔, 웹 서버가 파일을 읽지 못해 403 오류가 나는 상황을 다룹니다.</p>
      </section>
    </div>
  </main>;
}
