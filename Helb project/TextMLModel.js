// TextMLModel.js : TF-IDF + k-Nearest Neighbours (cosine) appeal-reason classifier
const ML = (() => {
  const TRAIN = {
    orphan: ['I am a total orphan, both parents died', 'My father passed away and my mother cannot manage', 'I lost both parents and stay with my grandmother', 'After the death of my mum my guardian struggles to pay fees'],
    disability: ['I live with a physical disability and use a wheelchair', 'I am visually impaired and need assistive devices', 'My hearing impairment makes my costs high, I am registered with NCPWD', 'Due to my disability I need extra transport support'],
    low_income: ['My parents are unemployed and have no income', 'My mother does casual work and earns very little', 'We are peasant farmers and drought destroyed our crops', 'My father lost his job and we cannot afford fees'],
    siblings: ['I have four siblings in school and my parents cannot pay for all of us', 'My brothers and sisters are in university and secondary school', 'Many siblings depend on one salary for school fees', 'Three of my siblings are also studying'],
    health: ['My mother has cancer and medical bills take all our money', 'My father is on dialysis for kidney disease', 'I have a chronic illness and pay for treatment', 'Hospital bills for sickle cell have drained our family']
  };

  let docs = [], idf = {};

  function vector(tokens) {
    const tf = {}, v = {};
    tokens.forEach(t => tf[t] = (tf[t] || 0) + 1);
    let norm = 0;
    for (const t in tf) if (idf[t]) { v[t] = tf[t] * idf[t]; norm += v[t] ** 2; }
    for (const t in v) v[t] /= Math.sqrt(norm);
    return v;
  }
  const cosine = (a, b) => Object.keys(a).reduce((s, t) => s + a[t] * (b[t] || 0), 0);

  function fit(samples) {
    const df = {};
    samples.forEach(d => new Set(d.tokens).forEach(t => df[t] = (df[t] || 0) + 1));
    idf = {};
    for (const t in df) idf[t] = Math.log((1 + samples.length) / (1 + df[t])) + 1;
    docs = samples.map(d => ({ label: d.label, v: vector(d.tokens) }));
  }

  function predict(text, k = 3) {
    const q = vector(NLP.ngrams(text));
    const near = docs.map(d => ({ label: d.label, sim: cosine(q, d.v) }))
      .sort((a, b) => b.sim - a.sim).slice(0, k);
    const total = near.reduce((s, n) => s + n.sim, 0);
    const probs = {};
    Object.keys(TRAIN).forEach(l => probs[l] = 0);
    if (total) near.forEach(n => probs[n.label] += n.sim / total);
    return { probs, best: total ? near[0].label : 'none', confidence: total ? near[0].sim : 0 };
  }

  const data = Object.entries(TRAIN).flatMap(([label, list]) => list.map(t => ({ label, text: t, tokens: NLP.ngrams(t) })));

  // leave-one-out accuracy, for the ML evaluation section of the report
  function evaluate() {
    let ok = 0;
    data.forEach((d, i) => {
      fit(data.filter((_, j) => j !== i));
      if (predict(d.text).best === d.label) ok++;
    });
    fit(data);
    return ok / data.length;
  }

  fit(data);
  return { predict, evaluate };
})();
