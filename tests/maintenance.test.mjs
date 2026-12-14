import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 점검 일시별 버전. 파일명 앞 YYMMDD = 점검 시작일
const VERSIONS = [
  { file: '270105_maintenance.html', start: '2027-01-05 10:00 (UTC +9)' },
  { file: '270104_maintenance.html', start: '2027-01-04 12:00 (UTC +9)' },
];

for (const { file, start } of VERSIONS) {
  const html = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

  test(`${file}: 정적: 외부 리소스·스크립트 없음`, () => {
    assert.doesNotMatch(html, /<img|<script|<iframe|<object|<embed|<source|<video|<audio|<image|@import/i);
    // <link>는 파일 안에 넣은 favicon(base64 ico/png)만 허용
    for (const tag of html.match(/<link[^>]*>/gi) || []) {
      assert.match(tag, /rel="(icon|apple-touch-icon)"[^>]*href="data:image\/(x-icon|png);base64,/, tag);
    }
    // 주소를 받는 속성은 data:, #, mailto:만 허용 (상대 경로·//cdn 차단)
    assert.doesNotMatch(html, /\s(?:src|srcset|href|xlink:href)\s*=\s*(?!["']?(?:data:|#|mailto:))/i);
    assert.doesNotMatch(html, /url\((?!#)/i); // url(#id)만 허용
    assert.doesNotMatch(html, /https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
  });

  test(`${file}: 메타·언어·탭 제목`, () => {
    assert.match(html, /<html lang="en">/);
    assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
    assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
    assert.match(html, /<title>LumiTeach \| Maintenance<\/title>/);
  });

  test(`${file}: 문구: 제목, 본문 3줄, 라벨`, () => {
    assert.match(html, /<h1 class="title">Service Under Maintenance<\/h1>/);
    for (const s of [
      'We are updating LumiTeach to serve you better.',
      'We apologize for any inconvenience.',
      'The service will be available again as soon as maintenance is complete.',
      'Maintenance period',
    ]) assert.ok(html.includes(s), s);
  });

  test(`${file}: 점검 일시: 종료 미정 표기만`, () => {
    assert.ok(html.includes(`<span>${start}</span>`), start);
    assert.match(html, /<div class="callout-date"><span>[^<]*<\/span>\s*<span>~<\/span><\/div>/, '~ 뒤에 종료 시각 없음');
    assert.equal((html.match(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}/g) || []).length, 1, '일시는 시작 1개만');
  });

  test(`${file}: 문의: Contact us 버튼 링크 1개, focus-visible 스타일`, () => {
    assert.equal((html.match(/<a /g) || []).length, 1);
    assert.match(html, /<a class="contact" href="mailto:service@lumiteach\.ai">Contact us<\/a>/);
    assert.match(html, /\.contact:focus-visible/);
  });

  test(`${file}: 일러스트: 피그마 SVG 8개, 보조기기에서 숨김`, () => {
    assert.match(html, /<div class="illust" aria-hidden="true">/);
    for (const id of [
      'id="bg"', 'id="Star 6"', 'id="Star 7"', 'id="Star 8"', 'id="Star 3"',
      'id="Ellipse 92335"', 'id="Ellipse 92336"', 'id="art"',
    ]) assert.ok(html.includes(id), id);
  });

  test(`${file}: 구형 Safari(14.0 이하) 호환: aspect-ratio·inset·gap 미사용, 일러스트 높이는 padding-top 비율`, () => {
    const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
    assert.doesNotMatch(css, /aspect-ratio|\binset\s*:|\bgap\s*:/);
    assert.match(css, /\.illust::before\s*\{[^}]*padding-top:\s*63\.5%/);
  });

  test(`${file}: favicon: lumiteach.ai/landing과 같은 3개(ico 32, png 128, apple-touch-icon)를 data URI로`, () => {
    assert.match(html, /<link rel="icon" type="image\/x-icon" href="data:image\/x-icon;base64,AAABAA/); // ICO 헤더
    assert.match(html, /<link rel="icon" type="image\/png" sizes="128x128" href="data:image\/png;base64,iVBORw0KGgo/); // PNG 헤더
    assert.match(html, /<link rel="apple-touch-icon" href="data:image\/png;base64,iVBORw0KGgo/);
  });

  test(`${file}: 로고·다국어 흔적 없음`, () => {
    assert.doesNotMatch(html, /aria-label="LumiTeach"|data-i18n/);
  });
}

test('두 버전은 점검 시작 일시만 다르다', () => {
  const [a, b] = VERSIONS.map(({ file, start }) =>
    readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').split(start).join('{{START}}'));
  assert.equal(a, b);
});
