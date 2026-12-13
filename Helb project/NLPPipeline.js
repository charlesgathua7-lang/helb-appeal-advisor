// NLPPipeline.js : segmentation, tokens, stop words, stemming, NER
const NLP = (() => {
  const STOP = new Set('a an the and or but i my me we our is am are was were be been to of in on at for with from that this it as have has had so he she they them his her your you do does please kindly sir madam dear'.split(' '));

  const sentences = t => t.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
  const tokenize = t => (t.toLowerCase().match(/[a-z]+|\d+/g) || []);
  // light suffix-stripping stemmer
  const stem = w => w.length > 4 ? w.replace(/(ations?|ments?|ness|ings?|ied|ed|ies|es|s)$/, '') : w;
  const clean = t => tokenize(t).filter(w => !STOP.has(w)).map(stem);
  const ngrams = t => { const u = clean(t); return u.concat(u.slice(1).map((w, i) => u[i] + '_' + w)); };

  // gazetteer: fact name -> pattern
  const GAZ = {
    total_orphan: /total orphan|both (of )?(my )?parents (have )?(died|passed|are (dead|deceased))|lost both/i,
    partial_orphan: /partial orphan|(father|mother|dad|mum) (has )?(died|passed|is deceased)|lost my (father|mother|dad|mum)/i,
    single_parent: /single (parent|mother|father)|raised by my (mother|mum|father) alone/i,
    disability: /disab|wheelchair|visually impaired|hearing impair|ncpwd/i,
    chronic_illness: /chronic|cancer|dialysis|diabet|sickle|hiv|kidney/i,
    unemployed: /unemployed|jobless|lost (his|her|their) job|no (job|income)|retrenched/i,
    casual_work: /casual|manual (work|labour)|peasant|small ?scale|hawk/i,
    guardian: /guardian|grandmother|grandfather|aunt|uncle|well ?wisher/i,
    sponsored: /sponsor|bursary|scholarship/i,
    private_school: /private (high |secondary )?school/i,
    arrears: /fee (balance|arrears)|defer|sent home|unable to (pay|register)/i,
    upkeep_issue: /upkeep|rent|food|accommodation/i
  };
  const NEG = /\b(not|never|no longer)\s+(an?\s+)?$/i;
  const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };

  function entities(text) {
    const found = [];
    for (const s of sentences(text)) {
      for (const [type, re] of Object.entries(GAZ)) {
        const m = s.match(re);
        if (m && !NEG.test(s.slice(0, m.index)) && !found.some(f => f.type === type))
          found.push({ type, value: m[0] });
      }
    }
    const sib = text.match(/(\d+|one|two|three|four|five|six)\s+(other\s+)?(siblings?|brothers?|sisters?)/i);
    if (sib) found.push({ type: 'siblings', value: NUM[sib[1].toLowerCase()] || +sib[1] });
    const inc = text.match(/(?:ksh|kes|shillings?)\.?\s*([\d,]+)/i);
    if (inc) found.push({ type: 'income', value: +inc[1].replace(/,/g, '') });
    const band = text.match(/band\s*([1-5])/i);
    if (band) found.push({ type: 'band', value: +band[1] });
    return found;
  }

  return { sentences, tokenize, stem, clean, ngrams, entities };
})();
