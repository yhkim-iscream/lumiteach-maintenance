# 점검 페이지 피그마 디자인 반영 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `maintenance.html`을 피그마 "종료 미정" 화면대로 다시 만든다(영어 고정, 스크립트 없음).

**Architecture:** CSS 인라인 정적 HTML 1개. 일러스트는 피그마 SVG 8개를 원본 그대로 HTML 안에 넣고, 피그마의 % 위치(inset)로 400:254 상자 안에 겹쳐 배치한다. 테스트는 `node:test`로 HTML 문자열을 검사한다.

**Tech Stack:** HTML, CSS, Node 내장 테스트(`npm test`), Chrome headless(화면 확인).

**Spec:** `docs/superpowers/specs/2026-12-14-maintenance-figma-design.md`

## Global Constraints

- 파일 1개. 외부 이미지·폰트·스크립트·스타일시트 요청 0건. `<script>` 없음.
- 폰트: 시스템 기본 폰트(기존 `font-family` 스택 유지).
- `<html lang="en">`, `<meta name="robots" content="noindex, nofollow">`, viewport 메타, `<title>LumiTeach | Maintenance</title>`.
- 문구(피그마 그대로):
  - 제목 `Service Under Maintenance`
  - 본문 3줄: `We are updating LumiTeach to serve you better.` / `We apologize for any inconvenience.` / `The service will be available again as soon as maintenance is complete.`
  - 라벨 `Maintenance period`, 일시 `2027-01-05 10:00 (UTC +9)` + `~`
  - 버튼 `Contact us` → `mailto:service@lumiteach.ai`
- 종료 확정 화면, 로고, 상태 전환 주석, 다국어 사전은 넣지 않는다.
- 피그마 SVG 원본: `/private/tmp/claude-501/s/810300176109/scratchpad/figma-assets/{bg,star6,star7,star8,star3,ellipse92335,ellipse92336,art}.svg`. 경로·도형·색을 고치지 않는다. 루트 `width`/`height` 속성도 그대로 둔다(크기는 감싸는 요소와 CSS로 맞춘다). 루트의 `style="display: block;"` 은 유지한다.

## Review Focus

1. 화면 폭 320px: 본문·일시가 넘치지 않고 줄바꿈되며 가로 스크롤이 생기지 않아야 한다. → Task 2 확인 항목.
2. 화면 높이가 콘텐츠보다 낮을 때(가로 모바일): 위가 잘리지 않고 세로 스크롤되어야 한다(`min-height` 사용, `height` 고정 금지). → Task 2 확인 항목.
3. 일러스트 SVG의 `url(#…)` 참조(그라데이션·그림자 필터)가 외부 리소스 검사에 걸리지 않으면서 외부 `url(http…)`는 계속 막아야 한다. → Task 1 테스트.
4. 문의 버튼 키보드 포커스가 보여야 한다(`:focus-visible` 외곽선). → Task 1 테스트.
5. 일러스트는 보조기기에서 읽히지 않아야 한다(`aria-hidden="true"`). → Task 1 테스트.

---

### Task 1: 피그마 디자인으로 HTML과 테스트 다시 쓰기

**Files:**
- Modify (전체 재작성): `maintenance.html`
- Modify (전체 재작성): `tests/maintenance.test.mjs`

**Interfaces:**
- Produces: `maintenance.html` 클래스 — `.page`, `.content`, `.hero`(일러스트+텍스트), `.illust`(400:254 상자), `h1.title`, `p.body`, `.callout`, `.callout-label`, `.callout-date`, `a.contact`.

- [ ] **Step 1: 테스트 다시 쓰기** — 스크립트 실행(`vm`) 부분은 지운다. 테스트:

```js
test('정적: 외부 리소스·스크립트 없음', () => {
  assert.doesNotMatch(html, /<img|<link|<script|@import/i);
  assert.doesNotMatch(html, /url\((?!#)/i);             // url(#id)만 허용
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
  for (const s of ['We are updating LumiTeach to serve you better.',
    'We apologize for any inconvenience.',
    'The service will be available again as soon as maintenance is complete.',
    'Maintenance period']) assert.ok(html.includes(s), s);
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
  for (const id of ['id="bg"', 'id="Star 6"', 'id="Star 7"', 'id="Star 8"', 'id="Star 3"',
    'id="Ellipse 92335"', 'id="Ellipse 92336"', 'id="art"']) assert.ok(html.includes(id), id);
});
test('로고·다국어 흔적 없음', () => {
  assert.doesNotMatch(html, /aria-label="LumiTeach"|data-i18n/);
});
```

- [ ] **Step 2: 실패 확인** — `npm test` → 실패(새 클래스·SVG 없음).

- [ ] **Step 3: `maintenance.html` 재작성** — 구조: `main.page > div.content > (div.hero > (div.illust, div.text > (h1.title, p.body))) + div.callout > (div.callout-label, div.callout-date > span×2) + a.contact`. 본문 3줄은 `<br>`로 나눈다.
  - 수치는 spec "디자인 수치"를 그대로 쓴다. `.page`: flex 중앙 정렬, `min-height: 100vh; min-height: 100dvh;`, `padding: 40px 16px`; `@media (min-width: 480px)` 좌우 24px; `@media (min-width: 768px)` 좌우 40px.
  - `.content` gap 32px, `.hero` gap 16px, `.text` gap 8px. `.callout-date`: `display:flex; flex-wrap:wrap; justify-content:center; gap:4px`.
  - `.illust`: `position:relative; width:100%; max-width:400px; aspect-ratio:400/254`. 각 SVG를 `div`로 감싸 `position:absolute`와 아래 inset(top right bottom left)을 주고, 안의 `svg`는 CSS로 `width:100%; height:100%`.
    - bg `7.25% 11.43% 2.51% 13.1%`
    - deco 묶음 `3.13% 0 25.94% 0` 안에: star6 `29.07% 77.58% 62.11% 19.25%`, star7 `41.41% 74.8% 52.86% 23.21%`, star8 `106.07% 24.01% -10.65% 74.4%`, star3 `40.53% 18.65% 53.3% 78.97%`, ellipse92335 `21.15% 38.89% 75.33% 59.52%`, ellipse92336 `85.46% 74.21% 11.89% 24.6%`
    - art `0 0 0.01% 0` (deco 뒤, 맨 위에 그린다)
  - `.contact`: `display:inline-flex; align-items:center; height:40px; padding:0 16px`, 흰 배경, `1px solid #EDEEEF`, radius 8px, 14px/18px bold #222, 밑줄 없음. `:focus-visible`은 `outline: 2px solid #204CFF; outline-offset: 2px`.
  - 줄바꿈: `word-break: keep-all; overflow-wrap: anywhere` 유지.

- [ ] **Step 4: 통과 확인** — `npm test` → 모든 테스트 PASS.

- [ ] **Step 5: 커밋**

```bash
git add maintenance.html tests/maintenance.test.mjs docs/superpowers/specs/2026-12-14-maintenance-figma-design.md docs/superpowers/plans/2026-12-14-maintenance-figma-design.md
git commit -m "feat(maintenance): 피그마 종료 미정 화면으로 점검 페이지 재작성"
```

### Task 2: 네 가지 폭에서 화면 확인

**Files:** 없음(문제 발견 시 `maintenance.html` 수정 후 Task 1 테스트 재실행·커밋).

- [ ] **Step 1: 스크린샷** — 스크래치패드에 저장:

```bash
C="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; S=/private/tmp/claude-501/s/810300176109/scratchpad
for wh in 1280,800 768,1024 480,900 360,800 320,568 640,320; do
  "$C" --headless=new --disable-gpu --hide-scrollbars --window-size=$wh --screenshot="$S/shot-${wh/,/x}.png" "file://$PWD/maintenance.html"; done
```

- [ ] **Step 2: 대조** — 1280·768·480·360 스크린샷을 피그마 화면(19:205, 19:282, 19:359, 19:436)과 비교: 일러스트 위치·비율(별·점이 제자리), 간격, 박스·버튼 모양, 세로 중앙. 320×568은 가로 넘침 없음, 640×320은 위 잘림 없음(Review Focus 1·2). 차이는 폰트(Inter→시스템)만 허용.
