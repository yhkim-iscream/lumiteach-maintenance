import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../maintenance.html', import.meta.url), 'utf8');

test('정적: 외부 리소스·스크립트 없음', () => {
  assert.doesNotMatch(html, /<img|<link|<script|@import/i);
  assert.doesNotMatch(html, /url\((?!#)/i); // url(#id)만 허용
  assert.doesNotMatch(html, /https?:\/\/(?!www\.w3\.org\/2000\/svg)/);
});

test('메타·언어·탭 제목', () => {
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
  assert.match(html, /<title>LumiTeach \| Maintenance<\/title>/);
});

test('문구: 제목, 본문 3줄, 라벨', () => {
  assert.match(html, /<h1 class="title">Service Under Maintenance<\/h1>/);
  for (const s of [
    'We are updating LumiTeach to serve you better.',
    'We apologize for any inconvenience.',
    'The service will be available again as soon as maintenance is complete.',
    'Maintenance period',
  ]) assert.ok(html.includes(s), s);
});

test('점검 일시: 종료 미정 표기만', () => {
  assert.match(html, /2027-01-05 10:00 \(UTC \+9\)<\/span>\s*<span>~<\/span>/);
  assert.doesNotMatch(html, /18:00/);
});

test('문의: Contact us 버튼 링크 1개, focus-visible 스타일', () => {
  assert.equal((html.match(/<a /g) || []).length, 1);
  assert.match(html, /<a class="contact" href="mailto:service@lumiteach\.ai">Contact us<\/a>/);
  assert.match(html, /\.contact:focus-visible/);
});

test('일러스트: 피그마 SVG 8개, 보조기기에서 숨김', () => {
  assert.match(html, /<div class="illust" aria-hidden="true">/);
  for (const id of [
    'id="bg"', 'id="Star 6"', 'id="Star 7"', 'id="Star 8"', 'id="Star 3"',
    'id="Ellipse 92335"', 'id="Ellipse 92336"', 'id="art"',
  ]) assert.ok(html.includes(id), id);
});

test('구형 Safari(14.0 이하) 호환: aspect-ratio·inset·gap 미사용, 일러스트 높이는 padding-top 비율', () => {
  const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  assert.doesNotMatch(css, /aspect-ratio|\binset\s*:|\bgap\s*:/);
  assert.match(css, /\.illust::before\s*\{[^}]*padding-top:\s*63\.5%/);
});

test('로고·다국어 흔적 없음', () => {
  assert.doesNotMatch(html, /aria-label="LumiTeach"|data-i18n/);
});
