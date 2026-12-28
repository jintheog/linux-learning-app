import { Transcript } from './Transcript';

export function LvmGrow() {
  return <main>
    <h1>서비스 중에 용량 늘리기: LVM</h1>
    <div className="workspace">
      <section aria-labelledby="what">
        <h2 id="what">왜 LVM을 쓰나?</h2>
        <p>17단원처럼 파티션에 바로 파일시스템을 만들면, 가득 찼을 때 늘리기가 어렵습니다. 바로 뒤에 빈 공간이 있어야 하고, 디스크 하나의 크기를 넘을 수도 없습니다.</p>
        <p><strong>LVM</strong>은 디스크와 파일시스템 사이에 층을 하나 더 둡니다. 여러 디스크를 <strong>하나의 큰 통</strong>에 모으고, 거기서 필요한 만큼 잘라 씁니다. 모자라면 통에 디스크를 더 넣고 늘리면 됩니다. 파일시스템을 쓰는 중에도 할 수 있습니다.</p>
        <pre>{`/srv/app     /srv/logs        마운트 지점
    │            │
  LV app      LV logs          논리 볼륨: 통에서 잘라 낸 조각
    └─────┬──────┘
       VG data_vg              볼륨 그룹: 모아 놓은 통
    ┌─────┴──────┐
 PV /dev/sdb  PV /dev/sdc      물리 볼륨: 통에 넣은 디스크`}</pre>
        <p>CentOS는 기본 설치 때도 LVM을 씁니다. 5단원에서 본 <code>cs-root</code>는 <code>cs</code>라는 VG의 <code>root</code> LV입니다.</p>

        <h2>보는 명령</h2>
        <table>
          <thead><tr><th>층</th><th>짧게</th><th>자세히</th><th>만들기</th></tr></thead>
          <tbody>
            <tr><td>PV (물리 볼륨)</td><td><code>pvs</code></td><td><code>pvdisplay</code></td><td><code>pvcreate</code></td></tr>
            <tr><td>VG (볼륨 그룹)</td><td><code>vgs</code></td><td><code>vgdisplay</code></td><td><code>vgcreate</code></td></tr>
            <tr><td>LV (논리 볼륨)</td><td><code>lvs</code></td><td><code>lvdisplay</code></td><td><code>lvcreate</code></td></tr>
          </tbody>
        </table>
        <p>모두 <code>sudo</code>가 필요합니다. 앞 글자(pv, vg, lv)가 층이고 뒤가 하는 일이라, 규칙만 알면 외울 것이 적습니다.</p>
        <Transcript title="늘릴 공간이 남아 있나" rows={[
          ['sudo vgs', `  VG     #PV #LV #SN Attr    VSize    VFree
  lab_vg   1   1   0 wz--n-- 1020.00m 220.00m`],
        ]}/>
        <p><strong><code>VFree</code></strong>가 통에 남은 공간입니다. 늘릴 만큼 남아 있으면 바로 LV를 늘리고, 모자라면 디스크를 먼저 추가합니다.</p>

        <h2>처음부터 만들기</h2>
        <pre><code>{'sudo pvcreate /dev/sdb                    # 디스크를 PV로\nsudo vgcreate data_vg /dev/sdb            # PV로 VG 만들기\nsudo lvcreate -L 10G -n app data_vg       # VG에서 10G를 잘라 app LV 만들기\nsudo mkfs.xfs /dev/data_vg/app            # 여기부터는 17단원과 같음'}</code></pre>
        <ul>
          <li>LV는 <code>/dev/VG이름/LV이름</code>이나 <code>/dev/mapper/VG이름-LV이름</code>으로 부릅니다. 둘은 같은 것입니다.</li>
          <li>이 이름은 디스크를 추가해도 바뀌지 않아서, <code>/etc/fstab</code>에 UUID 대신 그대로 써도 됩니다.</li>
          <li><code>-L 10G</code>는 크기, <code>-l 100%FREE</code>(소문자 l)는 남은 공간 전부입니다. 전부 써 버리면 나중에 나눠 줄 여유가 없으니, 실무에서는 조금 남겨 둡니다.</li>
        </ul>

        <h2>늘리기</h2>
        <pre>{`df -h 로 부족한 곳 확인
   ↓
vgs 의 VFree가 충분한가? ── 예 ──────────────┐
   ↓ 아니요                                  ↓
pvcreate 새디스크 → vgextend VG 새디스크 → lvextend -r
                                             ↓
                                       df -h 로 확인`}</pre>
        <pre><code>{'sudo pvcreate /dev/sdc\nsudo vgextend data_vg /dev/sdc\nsudo lvextend -r -L 20G /dev/data_vg/app     # 20G로 만들기\nsudo lvextend -r -L +5G /dev/data_vg/app     # 지금보다 5G 더'}</code></pre>
        <p><code>20G</code>와 <code>+5G</code>의 차이에 주의하세요. <code>+</code>가 있으면 “더하기”, 없으면 “최종 크기”입니다.</p>
        <p><strong><code>-r</code>을 빼먹지 마세요.</strong> LV만 커지고 그 안의 파일시스템은 그대로라서, <code>lvs</code>는 커졌는데 <code>df -h</code>는 똑같습니다. 이미 그렇게 했다면 파일시스템만 따로 늘리면 됩니다.</p>
        <table>
          <thead><tr><th>파일시스템</th><th>늘리기</th><th>줄이기</th></tr></thead>
          <tbody>
            <tr><td>xfs</td><td><code>sudo xfs_growfs 마운트지점</code></td><td>사실상 안 됨. 백업하고 새로 만듦</td></tr>
            <tr><td>ext4</td><td><code>sudo resize2fs /dev/VG/LV</code></td><td>가능하지만 분리해야 하고 위험함</td></tr>
          </tbody>
        </table>
        <p>줄이기가 어려우니 <strong>처음부터 크게 잡지 말고, 필요할 때 늘리세요.</strong></p>

        <h2>조심할 것</h2>
        <ul>
          <li>늘릴 때는 <code>mkfs</code>를 다시 하지 않습니다. 포맷하면 데이터가 지워집니다.</li>
          <li><code>pvcreate</code>는 그 디스크를 LVM용으로 바꿉니다. 실행 전에 <code>lsblk -f</code>로 빈 디스크가 맞는지 확인하세요.</li>
          <li>디스크 여러 개로 만든 VG는 디스크 <strong>하나만 고장 나도</strong> 데이터를 잃을 수 있습니다. LVM은 백업이나 RAID를 대신하지 않습니다.</li>
        </ul>
        <details><summary>오래된 디스크를 새 디스크로 바꾸고 싶어요</summary><p>새 디스크를 VG에 넣고(<code>pvcreate</code>, <code>vgextend</code>), <code>sudo pvmove 옛디스크 새디스크</code>로 내용을 옮긴 뒤, <code>sudo vgreduce VG이름 옛디스크</code>로 뺍니다. 서비스를 켜 둔 채로 할 수 있지만 오래 걸리고 디스크를 많이 쓰니, 백업을 확인하고 한가한 시간에 합니다.</p></details>
        <details><summary>클라우드나 VMware에서 디스크 크기 자체를 늘렸어요</summary><p>새 디스크를 붙이는 대신 기존 디스크를 키운 경우입니다. 디스크 전체를 PV로 쓴다면 <code>sudo pvresize /dev/sdb</code>로 LVM에 알린 뒤 <code>lvextend -r</code>을 하면 됩니다. 파티션을 PV로 쓴다면 <code>growpart</code>로 파티션을 먼저 늘려야 합니다. 클라우드에서 자주 하는 일이니 이런 순서가 있다는 것만 알아 두세요.</p></details>
      </section>

      <section aria-labelledby="task">
        <h2 id="task">가득 찬 볼륨을 멈추지 않고 늘리기</h2>
        <p>1GB짜리 파일 두 개를 <code>/dev/loop18</code>, <code>/dev/loop19</code> 디스크로 연결합니다. <code>loop18</code>에는 이미 <code>lab_vg</code>라는 VG가 있고, <code>loop19</code>는 새로 붙인 빈 디스크입니다. <strong><code>pvcreate</code>, <code>vgextend</code>, <code>mkfs.xfs</code>는 <code>/dev/loop19</code>와 <code>lab_vg</code>에만 쓰세요.</strong> 내 VM의 원래 VG(보통 <code>cs</code>)는 건드리지 않습니다. 시작 전에 VM 스냅샷을 찍어 두면 더 안심할 수 있습니다.</p>
        <a href="/labs/lvm-grow.sh" download>LVM 실습 스크립트 받기 (.sh · v1)</a>
        <pre><code>sudo bash ~/lvm-grow.sh setup</code></pre>
        <p><strong>요청</strong> “<code>/srv/lab-app</code>이 꽉 차 가요. 지울 파일은 없고, 새 디스크(<code>/dev/loop19</code>)를 붙였으니 서비스를 멈추지 말고 <strong>1500MB</strong>로 늘려 주세요. 그리고 로그를 따로 두게 <strong>400MB</strong>짜리 <code>/srv/lab-logs</code>도 새로 만들어 주세요.”</p>
        <ol>
          <li><code>df -h /srv/lab-app</code>, <code>lsblk</code>, <code>sudo vgs</code>로 지금 상태를 보세요. 남은 공간만으로 1500MB가 될까요?</li>
          <li>새 디스크를 PV로 만들고 <code>lab_vg</code>에 넣은 뒤 <code>VFree</code>가 늘었는지 확인하세요.</li>
          <li><code>app</code> LV를 1500MB로 늘리세요. <code>/srv/lab-app</code>은 분리하지 않습니다.</li>
          <li><code>df -h /srv/lab-app</code>으로 파일시스템까지 커졌는지 확인하세요.</li>
          <li><code>lab_vg</code>에 <code>logs</code>라는 400MB LV를 만들고 xfs로 포맷하세요.</li>
          <li>17단원에서 한 것처럼 <code>/etc/fstab</code>에 등록해 <code>/srv/lab-logs</code>에 마운트하세요.</li>
        </ol>
        <details><summary>힌트 1단계 · 헷갈리기 쉬운 곳</summary><p>순서는 PV → VG → LV → 파일시스템입니다. 1500MB는 최종 크기이므로 <code>+</code>를 붙이지 않습니다. <code>lvs</code>는 커졌는데 <code>df</code>가 그대로라면 <code>-r</code>을 빠뜨린 것입니다. <code>/etc/fstab</code>에는 <code>/srv/lab-app</code> 줄이 이미 있으니 그 모양을 참고하고, 지우지는 마세요.</p></details>
        <details><summary>힌트 2단계 · 명령 예시</summary><pre><code>{'df -h /srv/lab-app\nsudo vgs\nsudo pvcreate /dev/loop19\nsudo vgextend lab_vg /dev/loop19\nsudo vgs\nsudo lvextend -r -L 1500M /dev/lab_vg/app\ndf -h /srv/lab-app\n\nsudo lvcreate -L 400M -n logs lab_vg\nsudo mkfs.xfs /dev/lab_vg/logs\nsudo mkdir /srv/lab-logs\nsudo cp -p /etc/fstab /etc/fstab.lab.bak\nsudo vi /etc/fstab\n#   /dev/mapper/lab_vg-logs  /srv/lab-logs  xfs  defaults,nofail  0  0\nsudo systemctl daemon-reload\nsudo findmnt --verify\nsudo mount -a\nsudo restorecon -Rv /srv/lab-logs\nfindmnt /srv/lab-logs\nlsblk'}</code></pre></details>
        <h2>결과 확인</h2>
        <pre><code>sudo bash ~/lvm-grow.sh check</code></pre>
        <p>검사기는 새 디스크가 VG에 들어갔는지, LV와 파일시스템이 모두 커졌는지, 원래 파일이 그대로인지, 새 볼륨이 fstab에 등록되어 마운트되어 있는지 확인합니다.</p>
        <p><strong>성공 확인</strong> 검사기가 완료를 표시하면 재부팅한 뒤 다시 검사해 보세요. PV, VG, LV가 각각 무엇인지, <code>lvextend</code>에서 <code>-r</code>을 빼면 어떻게 되는지 내 말로 설명할 수 있으면 됩니다.</p>
        <h2>정리</h2>
        <p>마운트를 풀고 <code>lab_vg</code>와 실습 디스크를 없앤 뒤, <code>/etc/fstab</code>에서 실습 줄과 힌트대로 만든 백업(<code>/etc/fstab.lab.bak</code>)을 지웁니다. <strong>그 안의 파일도 함께 사라집니다.</strong> 실습 디스크가 다른 VG에 섞여 있으면 데이터를 보호하려고 정리를 멈추고 알려 줍니다.</p>
        <pre><code>sudo bash ~/lvm-grow.sh cleanup</code></pre>
      </section>
    </div>
  </main>;
}
