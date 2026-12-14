// 로컬 확인용 정적 서버 (의존성 없음). 점검 페이지 버전(YYMMDD_maintenance.html)만 제공한다. / 는 첫 번째 버전.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const port = Number(process.env.PORT) || 4173;
const FILES = ['270105_maintenance.html', '270104_maintenance.html'];

createServer(async (req, res) => {
  try {
    const name = new URL(req.url, 'http://x').pathname.slice(1) || FILES[0]; // 파일명이 ASCII라 디코딩하지 않는다 (잘못된 %xx로 500이 나지 않게)
    if (!FILES.includes(name)) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(`없음. 가능한 경로: /${FILES.join(', /')}`); return; }
    const html = await readFile(new URL(`../${name}`, import.meta.url)); // 요청마다 읽어서 수정 내용이 새로고침에 바로 반영된다
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(html);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(String(err));
  }
}).listen(port, '127.0.0.1', () => {
  for (const f of FILES) console.log(`점검 페이지: http://localhost:${port}/${f}`);
});
