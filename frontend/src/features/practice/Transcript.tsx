export function Transcript({ title, rows }: { title: string; rows: [string, string?][] }) {
  return <figure className="example"><figcaption>{title}</figcaption>
    <pre><code>{rows.map(([command, output], index) => <span key={index}><b><span className="prompt">$</span> {command}</b>{'\n'}{output && output + '\n'}</span>)}</code></pre>
    <small>$ 뒤가 입력할 명령이고, 그 아래가 실행 결과입니다.</small></figure>;
}
