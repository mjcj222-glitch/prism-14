export type SkillKey =
  | 'starlight_peek'
  | 'foxfire_snatch'
  | 'fate_transmute'
  | 'void_scribe'
  | 'reroll_rail'
  | 'shift_number'
  | 'add_dora';

interface SkillVisualSpec {
  readonly icon: string;
  readonly name: string;
  readonly shortTag: string;
  readonly cost: number;
  readonly fromBadge: string;
  readonly toBadge: string;
  readonly accent: string;
  readonly summary: string;
}

export function getSkillVisualSpec(key: SkillKey, hasShiftUpgrade = false): SkillVisualSpec {
  switch (key) {
    case 'starlight_peek':
      return {
        icon: '🌠',
        name: '성좌 투시',
        shortTag: '숨은 패 끌어오기',
        cost: 1,
        fromBadge: '패산 2~3줄',
        toBadge: '앞줄 즉시 이동',
        accent: '#22d3ee',
        summary: '숨겨진 3번째 줄까지 투시하고 원하는 1장을 앞줄로 교체합니다.',
      };
    case 'foxfire_snatch':
      return {
        icon: '🦊',
        name: '여우불 채가기',
        shortTag: '궤도 패 0턴 훔치기',
        cost: 1,
        fromBadge: '유실 궤도 1장',
        toBadge: '내 손패 (0턴)',
        accent: '#ff4778',
        summary: '울기 조건 없이 궤도의 패 1장을 즉시 내 손패로 가져옵니다.',
      };
    case 'fate_transmute':
      return {
        icon: '⚙️',
        name: '운명 치환',
        shortTag: '손패 → 도라 변성',
        cost: 2,
        fromBadge: '손패 아무 1장',
        toBadge: '✨ 현재 도라',
        accent: '#10e88a',
        summary: '선택한 손패 1장을 현재 행운 패(도라)로 완전히 바꿉니다.',
      };
    case 'void_scribe':
      return {
        icon: '🌌',
        name: '공허 각인',
        shortTag: '손패 → 최적 성물',
        cost: 1,
        fromBadge: '손패 아무 1장',
        toBadge: '✨ 백·발·중 성물',
        accent: '#a78bfa',
        summary: '선택한 손패 1장을 현재 손패와 시너지가 가장 높은 3성물(백·발·중)로 각인합니다.',
      };
    case 'reroll_rail':
      return {
        icon: '🔄',
        name: '패산 리롤',
        shortTag: '앞줄 4장 교체',
        cost: 1,
        fromBadge: '앞줄 4장 + 동결',
        toBadge: '새 패 4장 + 해동',
        accent: '#38bdf8',
        summary: '앞줄 4장을 새 패로 갈아엎고, 빙결·서리도 모두 해동합니다.',
      };
    case 'shift_number':
      return {
        icon: '✨',
        name: `숫자 ±${hasShiftUpgrade ? 2 : 1}`,
        shortTag: `숫자 ${hasShiftUpgrade ? '±2' : '±1'} 변조`,
        cost: 1,
        fromBadge: '◆ 5',
        toBadge: hasShiftUpgrade ? '◆ 3·4·6·7' : '◆ 4 / ◆ 6',
        accent: '#34d399',
        summary: `손패의 숫자 패 1장을 ${hasShiftUpgrade ? '±2' : '±1'} 조절해 묶음·텐파이를 완성합니다.`,
      };
    case 'add_dora':
      return {
        icon: '🌟',
        name: '도라 추가',
        shortTag: '행운 패 +1종',
        cost: 1,
        fromBadge: '도라 슬롯',
        toBadge: '+1판 & +200칩',
        accent: '#f5c65c',
        summary: '이번 라운드 행운 패(도라)를 1종 더 개방해 화력을 올립니다.',
      };
  }
}

export function SkillVisualCard({
  skillKey,
  hasShiftUpgrade,
}: {
  readonly skillKey: SkillKey;
  readonly hasShiftUpgrade: boolean;
}) {
  const spec = getSkillVisualSpec(skillKey, hasShiftUpgrade);

  return (
    <div
      className="pointer-events-none absolute left-[260px] bottom-3 z-40 w-72 animate-punch rounded-2xl border bg-[#0b1020]/96 p-3.5 shadow-2xl backdrop-blur-md"
      style={{ borderColor: `${spec.accent}66` }}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-black text-white">
          {spec.icon} {spec.name}
        </span>
        <span className="rounded-md bg-amber-400/20 px-2 py-0.5 text-xs font-black text-amber-300">
          ⚡ {spec.cost}
        </span>
      </div>

      {/* Visual Diagram: [Before] -> [After] */}
      <div className="mt-2.5 flex items-center justify-between gap-1.5 rounded-xl bg-slate-950/90 border border-slate-800 px-3 py-2 text-xs font-black">
        <span className="rounded-md bg-slate-800 px-2 py-1 text-slate-100">{spec.fromBadge}</span>
        <span style={{ color: spec.accent }}>➜</span>
        <span
          className="rounded-md px-2 py-1 text-slate-950"
          style={{ backgroundColor: spec.accent }}
        >
          {spec.toBadge}
        </span>
      </div>

      <p className="mt-2.5 text-[13px] leading-relaxed text-slate-200">{spec.summary}</p>
    </div>
  );
}
