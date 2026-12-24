export interface StatGlossaryEntry {
  code: string;
  name: string;
  meaning: string;
  formula: string;
  note?: string;
}

export const ADVANCED_STAT_GLOSSARY: Record<string, StatGlossaryEntry> = {
  tsPct: {
    code: 'TS%',
    name: '真实命中率',
    meaning:
      '衡量综合得分终结效率，把两分、三分和罚球统一折算成单次终结回合的得分水平。一般 55% 以上偏高效，60% 以上属顶级终结。',
    formula: 'PTS ÷ [2 × (FGA + 0.44 × FTA)] × 100%',
    note: '系数 0.44 用于估算实际消耗球权的罚球回合（含加罚与技术罚球修正）。',
  },
  efgPct: {
    code: 'eFG%',
    name: '有效命中率',
    meaning:
      '只看运动战投篮效率（不含罚球），给三分球 1.5 倍权重，更公平地比较外线射手与内线球员的投射价值。',
    formula: '(FGM + 0.5 × 3PM) ÷ FGA × 100%',
  },
  usgPct: {
    code: 'USG%',
    name: '球权使用率',
    meaning:
      '球员在场上时，全队多少比例的进攻回合由他以出手、造罚球或失误方式终结。约 20% 为平均水平，28%+ 通常为绝对核心。',
    formula:
      '[(FGA + 0.44×FTA + TOV) × (全队总分钟÷5)] ÷ [个人分钟 × (全队FGA + 0.44×全队FTA + 全队TOV)] × 100%',
    note: '仅对赛季累计出场 ≥3 分钟的球员计算，避免极小样本失真。',
  },
  tovPct: {
    code: 'TOV%',
    name: '失误率',
    meaning:
      '衡量每 100 次个人终结回合中出现多少次失误，数值越低说明控球与出球越稳健。',
    formula: 'TOV ÷ (FGA + 0.44 × FTA + TOV) × 100%',
    note: '负向指标：越低越优。',
  },
  astToRatio: {
    code: 'AST/TO',
    name: '助攻失误比',
    meaning:
      '每出现 1 次失误能送出多少次助攻，用于评估后卫或组织核心的控场稳定性。一般 ≥2.0 为优秀，≥3.0 属顶级指挥官。',
    formula: 'AST ÷ TOV',
    note: '0 失误时显示 —。',
  },
  threePar: {
    code: '3PAr',
    name: '三分出手占比',
    meaning:
      '球员所有运动战出手中三分球所占比例，直观反映打法倾向：越高越偏向外线空间型射手，越低越偏向突破或内线终结。',
    formula: '3PA ÷ FGA × 100%',
  },
  ftr: {
    code: 'FTr',
    name: '造罚球率',
    meaning:
      '每次运动战出手平均换来多少次罚球机会，衡量突破侵略性与内线造杀伤能力。一般 35%+ 说明造犯规能力很强。',
    formula: 'FTA ÷ FGA × 100%',
  },
  gmSc: {
    code: 'GmSc',
    name: '场均综合评分',
    meaning:
      '由 John Hollinger 提出的单场综合贡献指标（取赛季场均），正向计入得分、篮板、助攻、断帽，扣除打铁、失误与犯规。约 10 分为合格轮换，15+ 为明星级，20+ 属统治级表现。',
    formula:
      '(PTS + 0.4×FGM − 0.7×FGA − 0.4×(FTA−FTM) + 0.7×OREB + 0.3×DREB + STL + 0.7×AST + 0.7×BLK − 0.4×PF − TOV) ÷ GP',
  },
  ptsPer40: {
    code: '得分/40',
    name: '每 40 分钟得分',
    meaning:
      '按 FIBA / 大学联赛标准全场 40 分钟等比换算的得分产出，方便对比出场时间有限的替补与低年级新星的单位时间火力。',
    formula: '(总得分 PTS ÷ 总出场分钟) × 40',
    note: '仅对累计出场 ≥5 分钟的球员计算。',
  },
  rebPer40: {
    code: '篮板/40',
    name: '每 40 分钟篮板',
    meaning:
      '按全场 40 分钟等比换算的总篮板产出，排除上场时间长短干扰，直接比较护框与卡位拼抢效率。',
    formula: '(总篮板 REB ÷ 总出场分钟) × 40',
    note: '仅对累计出场 ≥5 分钟的球员计算。',
  },
  astPer40: {
    code: '助攻/40',
    name: '每 40 分钟助攻',
    meaning:
      '按全场 40 分钟等比换算的助攻产出，用于发掘上场时间不多但传球串联高效的替补控卫。',
    formula: '(总助攻 AST ÷ 总出场分钟) × 40',
    note: '仅对累计出场 ≥5 分钟的球员计算。',
  },
  defPer40: {
    code: '断帽/40',
    name: '每 40 分钟抢断+盖帽',
    meaning:
      '按全场 40 分钟等比换算的抢断与盖帽合计次数，粗略反映单位时间内的防守破坏力与护框存在感。',
    formula: '((总抢断 STL + 总盖帽 BLK) ÷ 总出场分钟) × 40',
    note: '仅对累计出场 ≥5 分钟的球员计算。',
  },
};
