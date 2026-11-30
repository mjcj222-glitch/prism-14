# PRISM 14 : 운명의 공명 (Neon Oracle Roguelike)

> **네온 프리즘 타일 · 유실 궤도 0턴 울기 · 진짜 리치 · 귀여운 주인공 3인의 반전 각성 컷씬이 살아 숨 쉬는 1인 마작 로그라이크 퍼즐**

## 주요 특징
- **34종 네온 옵시디언 타일 (136장):** 루비(`◆`), 코발트(`◎`), 에메랄드(`❖`), 4방위(`동·남·서·북`), 3성물(`백·발·중`)
- **이원화 중앙 보드:** 유실 궤도(0턴 치·펑·명깡·론) + 4열 공개 패산(앞줄 선택 / 뒷줄 예고)
- **주인공 3인 & 조건 해금:** 루나(멘젠·리치), 코하쿠(0턴 울기 속공), 미로(도라·연금 퍼즐) + 4단계 반전 각성 컷씬
- **입문자 5대 UX 장치:** 10초 컷 튜토리얼, 14장 자동 묶음 시각화, 실시간 천리안 버림패 코치, 울기 '역 없음' 사전 경고, 2단계 턴 페이즈 강조
- **Act 1~3 로그라이크 메타:** 7층 분기형 마법 탑, 리밸런싱 역 20종, 유물 8종+, 성소 3택, 랜덤 이벤트 6종, 보스 6종 고유 기믹
- **모바일 가로형 Android APK 지원:** Capacitor 기반 풀스크린 가로형 및 터치 2탭 버림패 코치 지원

## 실행 및 빌드

```bash
# 의존성 설치
npm install

# 로컬 웹 개발 서버 실행
npm run dev

# 핵심 마작 엔진 단위 테스트 (Vitest)
npm test

# TypeScript 검사 및 프로덕션 빌드
npm run build
```

### Android APK 빌드 (Windows)
```powershell
powershell -ExecutionPolicy Bypass -File scripts\build-apk.ps1
```

## 프로젝트 구조
- `src/data/` — 게임 설정, 캐릭터, 역 20종, 유물·이벤트, 보스 6종 JSON 데이터팩
- `src/engine/` — React/DOM 의존성이 없는 순수 TypeScript `int[34]` 판정·점수·코치·상태머신 엔진
- `src/vfx/` — HTML5 Canvas 2D 파티클/셰이더(Shockwave·Slash·Screen Shatter) 및 0.1초 타임라인 컨트롤러
- `src/audio/` — Web Audio API 프로시저럴 신스 및 외부 에셋 오버라이드 매니저
- `src/components/` — 네온 옵시디언 글래스 UI 컴포넌트
- `public/assets/characters/` — 주인공 3인(`luna`, `kohaku`, `miro`) 일러스트 4파츠 (`sd`, `eye`, `awaken`, `victory`)
- `android/` — Capacitor Android 네이티브 프로젝트
