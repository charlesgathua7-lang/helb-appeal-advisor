// InferenceEngine.js : backward chaining, certainty factors, fuzzy sets
// NOTE: these rules are illustrative for coursework, not official HELB criteria.
const Engine = (() => {
  // [id, premises (all must hold, "!" = not), conclusion, certainty factor]
  const RULES = [
    ['R1', ['total_orphan'], 'high_vulnerability', 0.95],
    ['R2', ['partial_orphan', 'low_income'], 'high_vulnerability', 0.8],
    ['R3', ['partial_orphan'], 'family_hardship', 0.6],
    ['R4', ['disability'], 'high_vulnerability', 0.75],
    ['R5', ['chronic_illness'], 'family_hardship', 0.65],
    ['R6', ['single_parent', 'low_income'], 'family_hardship', 0.75],
    ['R7', ['unemployed'], 'low_income', 0.8],
    ['R8', ['casual_work'], 'low_income', 0.6],
    ['R9', ['income_low'], 'low_income', 0.9],
    ['R10', ['intent_low_income'], 'low_income', 0.5],
    ['R11', ['intent_orphan', 'guardian'], 'family_hardship', 0.6],
    ['R12', ['intent_disability'], 'high_vulnerability', 0.4],
    ['R13', ['intent_health'], 'family_hardship', 0.4],
    ['R14', ['many_siblings'], 'high_dependency', 0.85],
    ['R15', ['intent_siblings'], 'high_dependency', 0.4],
    ['R16', ['high_dependency', 'low_income'], 'financial_need', 0.85],
    ['R17', ['low_income'], 'financial_need', 0.6],
    ['R18', ['family_hardship'], 'financial_need', 0.55],
    ['R19', ['guardian', '!sponsored'], 'financial_need', 0.3],
    ['R20', ['arrears'], 'urgent', 0.8],
    ['R21', ['upkeep_issue', 'financial_need'], 'urgent', 0.6],
    ['R22', ['high_vulnerability'], 'band_review', 0.85],
    ['R23', ['financial_need'], 'band_review', 0.75],
    ['R24', ['arrears', 'financial_need'], 'band_review', 0.4],
    ['R25', ['income_high'], 'band_review', -0.7],
    ['R26', ['private_school', '!sponsored'], 'band_review', -0.3],
    ['R27', ['band_1'], 'band_review', -0.6],
    ['R28', ['income_mid', '!high_dependency'], 'band_review', -0.2],
    ['R29', ['total_orphan'], 'doc_death_certificates_of_both_parents', 1],
    ['R30', ['partial_orphan'], 'doc_death_certificate_of_parent', 1],
    ['R31', ['disability'], 'doc_NCPWD_card', 1],
    ['R32', ['chronic_illness'], 'doc_medical_report', 1],
    ['R33', ['high_dependency'], 'doc_sibling_fee_structures', 0.9],
    ['R34', ['low_income'], 'doc_income_affidavit', 0.9],
    ['R35', ['guardian'], 'doc_guardian_affidavit', 0.9],
    ['R36', ['single_parent'], 'doc_single_parent_affidavit', 0.9],
    ['R37', ['sponsored'], 'doc_sponsorship_letter', 0.8],
    ['R38', ['band_review'], 'doc_chief_recommendation_letter', 0.9]
  ];

  // fuzzy membership: ramps down from 1 at a to 0 at b
  const down = (x, a, b) => x <= a ? 1 : x >= b ? 0 : (b - x) / (b - a);

  function facts(entities, ml) {
    const f = {};
    for (const e of entities) {
      if (e.type === 'income') {
        f.income_low = down(e.value, 10000, 40000);
        f.income_high = 1 - down(e.value, 40000, 80000);
        f.income_mid = Math.max(0, 1 - f.income_low - f.income_high);
      } else if (e.type === 'siblings') f.many_siblings = 1 - down(e.value, 1, 4);
      else if (e.type === 'band') f['band_' + e.value] = 1;
      else f[e.type] = 0.9;
    }
    for (const [label, p] of Object.entries(ml.probs)) if (p > 0.3) f['intent_' + label] = p * Math.min(1, ml.confidence * 3);
    return f;
  }

  const combine = (a, b) =>
    a >= 0 && b >= 0 ? a + b * (1 - a) :
    a < 0 && b < 0 ? a + b * (1 + a) :
    (a + b) / (1 - Math.min(Math.abs(a), Math.abs(b)) || 1);

  function run(f) {
    const memo = {}, trace = [];
    function prove(goal) {
      if (goal in memo) return memo[goal];
      memo[goal] = 0; // guards against cycles
      let cf = f[goal] || 0;
      for (const [id, prem, head, rcf] of RULES.filter(r => r[2] === goal)) {
        const strength = Math.min(...prem.map(p => p[0] === '!' ? 1 - Math.max(0, prove(p.slice(1))) : prove(p)));
        if (strength <= 0.2) continue;
        cf = combine(cf, strength * rcf);
        trace.push({ id, text: `${prem.map(p => p + '(s)').join(' & ')} => ${head}(s)`, cf: strength * rcf });
      }
      return memo[goal] = cf;
    }
    const review = prove('band_review'), urgent = prove('urgent');
    const documents = [...new Set(RULES.map(r => r[2]).filter(h => h.startsWith('doc_')))]
      .filter(d => prove(d) > 0.2).map(d => d.slice(4).replace(/_/g, ' '));
    const verdict = review >= 0.6 ? 'Recommend band review' : review >= 0.2 ? 'Weak case: add evidence' : 'Not enough grounds';
    return { review, urgent, verdict, documents, trace };
  }

  return { facts, run, RULES };
})();
