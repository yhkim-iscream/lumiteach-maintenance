# LumiTeach 점검 페이지 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 외부 리소스 없이 동작하는 점검 안내 HTML 한 장과, 디자인팀에 넘길 화면정의서를 만든다.

**Architecture:** `maintenance.html` 하나에 CSS·JS를 인라인한다. JS는 순수 함수(언어 선택, 날짜 포맷, 기간 문자열)와 DOM 적용(`init`)으로 나누고, 순수 함수는 Node 내장 `node:test` + `node:vm`으로 HTML에서 스크립트를 추출해 테스트한다. 의존성 설치 없음.

**Tech Stack:** HTML/CSS/바닐라 JS(ES2017, 빌드 없음), Node 18+ 내장 테스트 러너.

**Spec:** `06. Maintenance/docs/superpowers/specs/2026-11-25-maintenance-page-design.md`

모든 경로는 `06. Maintenance/` 기준.

## Global Constraints

- 외부 요청 0건: `<img src>`, `<link>`, `<script src>`, `url(`, `@import`, `http(s)://` 리소스 금지. 허용 링크는 `mailto:service@lumiteach.ai` 하나.
- 폰트: 시스템 폰트 스택만. 로고: 인라인 `<svg>`(임시 워드마크 `#204CFF` "LumiTeach", 디자인팀 SVG로 교체 예정).
- 지원 언어: `ko`, `en`, `ja`, `es`, `pt`, `vi`, `ru`. 미지원 언어 → `en`. 지역 코드 무시.
- 이번 단계 문구 사전은 `ko`만. 사전에 없는 언어는 `ko` 문구로 임시 표시.
- 시각은 한국 시각 고정, `(UTC +9)` 표기, 24시간제. `Date` 객체·타임존 변환을 쓰지 않는다.
- 날짜 형식: ko/ja `2027.01.05 12:00`, en `Jan 5, 2027 12:00`, es/pt/vi/ru `05.01.2027 12:00`.
- 일정 설정: `CONFIG.start = '2027-01-05T12:00'`, `CONFIG.end = null`.
- 한국어 문구(정확히):
  - `title`: 서비스 점검 중입니다
  - `body`: 더 나은 LumiTeach를 위해 업데이트를 진행하고 있습니다. 이용에 불편을 드려 죄송합니다.
  - `periodLabel`: 점검 일시
  - `endUnknown`: 점검이 끝나면 바로 이용하실 수 있습니다.
  - `contactLabel`: 문의
  - `pageTitle`: 서비스 점검 안내 | LumiTeach
- `<meta name="robots" content="noindex, nofollow">`. JS 비활성 시 한국어 기본 문구가 HTML에 이미 들어 있어야 한다.
- 커밋은 사용자가 요청할 때만 한다(전역 규칙). 각 Task 끝의 커밋 단계는 사용자 확인 후 실행.

## Review Focus

1. `navigator.languages`가 없거나 빈 배열(구형 브라우저·일부 웹뷰) → `navigator.language`로 판단, 그것도 없으면 `en`. (Task 1 테스트)
2. 대소문자·구분자 변형(`KO-kr`, `pt_BR`) → 각각 `ko`, `pt`. (Task 1 테스트)
3. 언어 목록 앞쪽이 미지원(`['de-DE', 'ja']`) → 목록에서 처음 나오는 지원 언어 `ja`. 지원 언어가 하나도 없을 때만 `en`. (Task 1 테스트)
4. `CONFIG.end`를 형식이 틀린 문자열로 넣은 경우 → 깨진 날짜 대신 종료 미정 상태로 표시. (Task 1 테스트)
5. 320px 폭·브라우저 글자 크기 200%에서 긴 단어(러시아어·베트남어 대비)·이메일 주소가 가로 스크롤을 만들지 않음 → `overflow-wrap: anywhere`. (Task 2 수동 확인)

---

### Task 1: 로직(언어·날짜·기간)과 테스트

**Files:**
- Create: `maintenance.html` (이 Task에서는 `<script id="maintenance-script">`와 최소 골격만)
- Test: `tests/maintenance.test.mjs`
- Create: `package.json` (`{"private": true, "scripts": {"test": "node --test tests/"}}`)

**Interfaces:**
- Produces (모두 스크립트 최상위 `function` 선언, 테스트가 `vm` 컨텍스트에서 호출):
  - `SUPPORTED: string[]` = `['ko','en','ja','es','pt','vi','ru']`
  - `CONFIG: { start: string, end: string | null }`
  - `DICT: { [lang: string]: Copy }` — 이번 단계 `ko`만. `Copy` 키는 Global Constraints의 6개.
  - `pickLang(languages: string[] | undefined, language: string | undefined): string`
  - `getCopy(lang: string): Copy` — `DICT[lang] || DICT.ko`
  - `formatDateTime(value: string, lang: string): string | null` — `'YYYY-MM-DDTHH:mm'` 파싱 실패 시 `null`. 접미사 없이 날짜·시각만.
  - `formatPeriod(start: string, end: string | null, lang: string): { range: string, endUnknown: boolean }`
    - end 유효: `range = '<start> ~ <end> (UTC +9)'`, `endUnknown = false`
    - end `null`/무효: `range = '<start> (UTC +9) ~'`, `endUnknown = true`
  - `init(): void` — `typeof document !== 'undefined'`일 때만 스크립트 끝에서 호출.

- [ ] **Step 1: 실패하는 테스트 작성** — `tests/maintenance.test.mjs`는 `maintenance.html`을 읽어 `id="maintenance-script"` 내용을 `vm.runInNewContext`로 실행하고 함수를 꺼낸다.

```js
// pickLang
assert.equal(pickLang(['ko-KR'], 'ko-KR'), 'ko');
assert.equal(pickLang(['pt-BR'], 'pt-BR'), 'pt');
assert.equal(pickLang(['KO-kr']), 'ko');
assert.equal(pickLang(['pt_BR']), 'pt');
assert.equal(pickLang(['de-DE', 'ja']), 'ja');
assert.equal(pickLang(['zh-TW', 'de']), 'en');
assert.equal(pickLang([], 'vi-VN'), 'vi');
assert.equal(pickLang(undefined, 'ru'), 'ru');
assert.equal(pickLang(undefined, undefined), 'en');
// getCopy (임시: ko만 존재)
assert.equal(getCopy('en').title, '서비스 점검 중입니다');
// formatDateTime
assert.equal(formatDateTime('2027-01-05T12:00', 'ko'), '2027.01.05 12:00');
assert.equal(formatDateTime('2027-01-05T12:00', 'ja'), '2027.01.05 12:00');
assert.equal(formatDateTime('2027-01-05T12:00', 'en'), 'Jan 5, 2027 12:00');
for (const l of ['es','pt','vi','ru']) assert.equal(formatDateTime('2027-01-05T12:00', l), '05.01.2027 12:00');
assert.equal(formatDateTime('2027-1-5 12', 'ko'), null);
// formatPeriod
assert.deepEqual(formatPeriod('2027-01-05T12:00', null, 'ko'), { range: '2027.01.05 12:00 (UTC +9) ~', endUnknown: true });
assert.deepEqual(formatPeriod('2027-01-05T12:00', '2027-01-05T18:00', 'ko'), { range: '2027.01.05 12:00 ~ 2027.01.05 18:00 (UTC +9)', endUnknown: false });
assert.deepEqual(formatPeriod('2027-01-05T12:00', 'oops', 'ko'), { range: '2027.01.05 12:00 (UTC +9) ~', endUnknown: true });
```

- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: FAIL (`maintenance.html` 없음 또는 함수 미정의)

- [ ] **Step 3: 구현** — `maintenance.html`에 스크립트 작성. `pickLang`은 각 항목을 소문자화 후 `-`/`_` 앞부분을 기본 언어로 보고 `SUPPORTED`에 있는 첫 항목 반환. `formatDateTime`은 정규식 `/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/`로만 파싱, 영어 월 약어 배열 사용.

- [ ] **Step 4: 통과 확인** — Run: `npm test` / Expected: 모든 테스트 PASS

- [ ] **Step 5: 커밋(사용자 확인 후)** — `git add "06. Maintenance/maintenance.html" "06. Maintenance/tests" "06. Maintenance/package.json"` → `feat(maintenance): 점검 페이지 언어·일시 로직 추가`

### Task 2: 화면 마크업·스타일·DOM 적용

**Files:**
- Modify: `maintenance.html`
- Test: `tests/maintenance.test.mjs` (정적 검사 추가)

**Interfaces:**
- Consumes: Task 1의 `pickLang`, `getCopy`, `formatPeriod`, `CONFIG`
- Produces: DOM에 `data-i18n="<Copy 키>"` 속성 요소들, `#period-range`, `#period-end-unknown`(`hidden` 토글), `#contact-link`. `init()`이 `document.documentElement.lang`, `document.title`, `data-i18n` 텍스트, 기간을 채운다.

- [ ] **Step 1: 실패하는 정적 테스트 추가**

```js
assert.doesNotMatch(html, /<img|<link|<script[^>]+src=|url\(|@import/i);
assert.doesNotMatch(html, /https?:\/\/(?!www\.w3\.org\/2000\/svg)/); // SVG 네임스페이스만 허용
assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
assert.match(html, /href="mailto:service@lumiteach\.ai"/);
assert.match(html, /<html lang="ko">/);
assert.match(html, /<svg[^>]*aria-label="LumiTeach"/);
// JS 없이도 보이는 기본 문구
assert.match(html, /서비스 점검 중입니다/);
assert.match(html, /2027\.01\.05 12:00 \(UTC \+9\) ~/);
assert.match(html, /점검이 끝나면 바로 이용하실 수 있습니다\./);
```

- [ ] **Step 2: 실패 확인** — Run: `npm test` / Expected: 정적 테스트 FAIL

- [ ] **Step 3: 구현** — 구성 순서: 로고 SVG → `<h1>` 제목 → 본문 `<p>` → 점검 일시(라벨 + `#period-range` + `#period-end-unknown`) → 문의(라벨 + `#contact-link`). 가운데 정렬 한 단, 본문 최대 폭 약 560px, 좌우 여백 최소 20px, 세로 중앙(`min-height: 100dvh` + `100vh` 폴백). 폰트 스택 `-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", Roboto, "Noto Sans", sans-serif`. 텍스트 `#222222`, 보조 `#5F6166`, 링크·로고 `#204CFF`. `overflow-wrap: anywhere`. 기본 문구는 마크업에 직접 넣고 `init()`이 덮어쓴다.

- [ ] **Step 4: 통과 확인** — Run: `npm test` / Expected: 모든 테스트 PASS

- [ ] **Step 5: 브라우저 수동 확인** — `open maintenance.html` 후 개발자도구에서 320·375·768·1280px 확인, 가로 스크롤 없음, 글자 200% 확대에서도 깨짐 없음, Network 탭 요청이 문서 1건뿐, `CONFIG.end`를 `'2027-01-05T18:00'`로 바꾸면 종료 시각 표시, 브라우저 언어 `pt-BR`/`de`로 바꿔도 임시로 한국어 표시·`<html lang>`은 `pt`/`en`, JS 비활성 시 한국어 기본 문구 표시.

- [ ] **Step 6: 커밋(사용자 확인 후)** — `feat(maintenance): 점검 페이지 화면 구성과 반응형 스타일`

### Task 3: 화면정의서(기획서)

**Files:**
- Create: `docs/261125_UX_maintenance_v1.0.md`

**Interfaces:**
- Consumes: Task 1·2 결과(실제 DOM id, 설정값 이름, 문구 키)

- [ ] **Step 1: 작성** — `03. Onboarding/shared/style-guide.md`·`conventions.md`·`templates/`의 UX 템플릿 형식(YAML front matter, 문서 정보 표, 변경 이력)을 따른다. 프로젝트 `maintenance`, 버전 v1.0, 상태 draft. 섹션:
  1. 목적·노출 조건(배포 중 AWS 설정으로 노출, 앱 웹뷰 제외)
  2. 화면 구성(텍스트 와이어프레임, 요소 표: 요소·내용·비고)
  3. 상태(종료 미정 / 종료 확정)와 상태별 문구
  4. 언어 판단 규칙(7개 언어, 미지원→en, 지역 무시, 전환 메뉴 없음, 이번 단계 임시 ko 표시)
  5. 날짜·시각 표기 규칙(언어별 형식, `(UTC +9)`, 24시간제)
  6. 반응형 기준(320/375/768/1280)
  7. 문구 키 표(키·한국어·용도) — 다국어 시트 작성 기준
  8. 디자인팀 전달 사항(SVG 로고 교체 위치, 외부 리소스 금지, 수정 가능 범위)
  9. 개발 전달 사항(일정 변경은 `CONFIG`만 수정, AWS: 점검 중 HTTP 503 응답·HTML 캐시 금지 권장)
  10. 다음 단계(HTML 확정 → 다국어 번역·원어민 검수)

- [ ] **Step 2: 확인** — 문서의 문구·DOM id·설정값 이름이 `maintenance.html`과 일치하는지 `grep`으로 대조(`data-i18n` 키 6개, `CONFIG.start`/`CONFIG.end`, `#period-range`).

- [ ] **Step 3: 커밋(사용자 확인 후)** — `docs(maintenance): 점검 페이지 화면정의서 v1.0 추가`
