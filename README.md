# PRISM 14 : 운명의 공명 (Neon Oracle Roguelike)

> **숫자 1~7 + 3성물(총 96장) 캐주얼 마작 로그라이크 · 주인공 4인의 실시간 표정 변화 & 반전 각성 컷인 · 족보별 고유 VFX · 보스 6종 시네마틱 등장 연출**

---

## 🎮 바로 플레이하기 (3가지 플랫폼 지원)

### 1. 🖥️ Windows PC 버전 (설치 불필요 · 원클릭 독립 창 실행)
- 다운로드: [`releases/PRISM14-PC.zip`](./releases/PRISM14-PC.zip)
- 압축을 푼 뒤 **`PRISM14.bat`** 를 더블클릭하면 Node.js나 추가 프로그램 설치 없이 전용 데스크톱 창(`1300×770`)으로 즉시 실행됩니다.
- 진행 내역(해금 캐릭터, 오라클 축복, 도감, 자동 저장 런)은 PC에 자동 저장되며, 게임 창을 닫으면 로컬 서버도 자동 종료됩니다.

### 2. 🌐 웹 버전 (정적 호스팅 & GitHub Pages 자동 배포)
- **GitHub Pages 라이브 웹:** `https://mjcj222-glitch.github.io/prism-14/` *(GitHub 저장소 Settings → Pages → Source: GitHub Actions 활성화 시 `main` 푸시마다 자동 배포)*
- **정적 웹 번들:** [`releases/PRISM14-Web.zip`](./releases/PRISM14-Web.zip) (Netlify Drop, Cloudflare Pages, Vercel 등 어디든 압축 해제 후 바로 배포 가능)

### 3. 📱 안드로이드 APK (오프라인 가로형 풀스크린)
- 다운로드: [`releases/PRISM14.apk`](./releases/PRISM14.apk)
- `main` 브랜치 푸시 시 GitHub Actions에서도 자동으로 최신 테스트 & APK를 빌드합니다 (`Actions → Build Web & Android APK → Artifacts`).

---

## 🏠 집(다른 PC)에서 개발환경 그대로 이어서 작업하기

1. **저장소 클론** (Node.js v20+ 와 Git만 있으면 됩니다):
   ```powershell
   git clone https://github.com/mjcj222-glitch/prism-14.git
   cd prism-14
   ```
2. **원클릭 개발환경 자동 복구 스크립트 실행** (`npm ci` + 포터블 JDK 21 + Android SDK 36 + `android/local.properties` 자동 생성 + 단위 테스트 검증):
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\setup-dev-env.ps1
   ```
3. **개발 & 전체 플랫폼 빌드 명령어**:
   ```powershell
   npm run dev             # 로컬 웹 개발 서버 실행 (http://localhost:5173)
   npm test                # Vitest 핵심 마작 엔진 단위 테스트 (29개 테스트)
   npm run build           # TypeScript 검사 및 프로덕션 웹 빌드 (dist/)
   npm run build:releases  # 웹(PRISM14-Web.zip) + PC(PRISM14-PC.zip) 원클릭 빌드
   npm run build:apk       # 안드로이드 APK(releases/PRISM14.apk) 원클릭 빌드
   ```

---

## ✨ 최신 구현 기능 하이라이트 (v2.2)
- **캐주얼 컴팩트 96장 룰 (`1~7` + `백·발·중`):** `8·9`와 `동·남·서·북`을 제거해 조합 성공률을 대폭 높이고, `연속 스트림(핑후)`·`쌍둥이 스트림(이페코)`을 울기 허용으로 개편. `1~7 스트레이트`, `성물 쌍극(소삼원)`, `🌟 네온 스안커(4암각)`, 9종 경량 `🌟 아르카나 제로(국사무쌍)` 지원.
- **플레이어블 주인공 4인 & 실시간 표정 변화:**
  - `🌠 루나`(멘젠·리치), `🦊 코하쿠`(0턴 속공 울기), `⚙️ 미로`(도라 연성 퍼즐), `🌌 노아`(공허의 은하 서기관 · 3성물 각인 & 역만 증폭)
  - 전 캐릭터 6종 셀 애니메이션 일러스트(`sd`, `think`, `excited`, `eye`, `awaken`, `victory`) 실시간 표정 전환
- **족보별 시그니처 Canvas 2D VFX & 판수 6단계 스펙터클:** 일반 → 만관 → 하네만 → 배만(캐릭터 피니셔) → 삼배만 → 역만(12방위 천체 마법진 + 화면 파쇄)
- **보스 6종 전용 일러스트 & 3단계 시네마틱 등장 컷인:** 글라시우스·미라주·템페스트·크로노스·아우레우스·아카식 (도감에서 `🎬 등장 컷인` 즉시 감상 가능)
- **쾌적한 UX & 로그라이크 메타:** 진행 중 런 자동 저장 & 원클릭 `▶ 이어하기`, 라운드 내 연속 화료 콤보, `가+ 큰글씨` 토글, 실시간 텐파이 대기패 미니 바, `NEW` 드로우 모션 & 리치 오버드라이브 오라, 오라클 축복 영구 강화, 승천(마도 계위 Lv.0~10), 16종 상점 유물 & 10종 이벤트

---

## 📂 프로젝트 구조
- `docs/GDD.md`, `GEMINI.md` — 마스터 기획서 및 워크스페이스 개발 규칙
- `src/data/` — 게임 설정, 캐릭터 4인, 캐주얼 역 21종, 유물·이벤트, 보스 6종, 메타 축복·승천 JSON 데이터팩
- `src/engine/` — React/DOM 의존성이 없는 순수 TypeScript 판정·점수·코치·보스·상태머신 엔진 + `src/engine/__tests__/` (29 Vitest 테스트)
- `src/vfx/` — HTML5 Canvas 2D 족보/판수/스킬/보스 VFX 엔진 & 0.1초 타임라인 컨트롤러
- `src/audio/` — Web Audio API 프로시저럴 신스 SFX & 상황별 BGM 엔진
- `src/components/` — 네온 옵시디언 글래스 UI (캐릭터 선택, 7층 탑 지도, 전투 보드, 도감, 상점, 성소, 컷신)
- `public/assets/` — 캐릭터 4인 24종 PNG + 보스 6종 PNG
- `android/` — Capacitor Android 네이티브 프로젝트
- `scripts/` — `setup-dev-env.ps1`, `build-releases.ps1`, `build-apk.ps1`, `pc-launcher/`
- `releases/` — `PRISM14.apk`, `PRISM14-PC.zip`, `PRISM14-Web.zip`
- `.github/workflows/` — `build-apk.yml` (자동 테스트·APK 빌드), `deploy-web.yml` (GitHub Pages 자동 배포)
