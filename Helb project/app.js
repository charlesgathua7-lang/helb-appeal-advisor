// app.js : A-Frame components that are driven by the NLP, ML and logic layers
const make = (tag, attrs, parent) => {
  const el = document.createElement(tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  parent.appendChild(el);
  return el;
};
const label = (parent, value, position, width = 3, color = '#fff') =>
  make('a-text', { value, position, width, color, align: 'center' }, parent);

AFRAME.registerComponent('band-pillars', {
  init() {
    this.bars = [1, 2, 3, 4, 5].map(n => {
      const x = (n - 3) * 0.9;
      const bar = make('a-cylinder', { radius: 0.3, height: 1.8 - n * 0.25, position: `${x} ${(1.8 - n * 0.25) / 2} 0`, color: '#5b6b8c' }, this.el);
      label(this.el, 'Band ' + n, `${x} ${2.0 - n * 0.25} 0`, 2.5);
      return bar;
    });
    this.el.sceneEl.addEventListener('result', e => {
      const current = e.detail.entities.find(x => x.type === 'band');
      this.bars.forEach((b, i) => b.setAttribute('color', current && current.value === i + 1 ? '#f2b134' : '#5b6b8c'));
    });
  }
});

AFRAME.registerComponent('doc-nodes', {
  init() {
    this.el.sceneEl.addEventListener('result', e => {
      this.el.innerHTML = '';
      e.detail.result.documents.forEach((d, i) => {
        const y = 3 - i * 0.45;
        const node = make('a-sphere', { class: 'doc', radius: 0.14, position: `0 ${y} 0`, color: '#e0565b',
          animation: 'property: scale; to: 1.25 1.25 1.25; dir: alternate; loop: true; dur: 900' }, this.el);
        node.addEventListener('click', () => node.setAttribute('color', '#3fbf7f'));
        make('a-text', { value: d, position: `0.25 ${y} 0`, width: 2.8 }, this.el);
      });
    });
  }
});

AFRAME.registerComponent('xai-board', {
  init() {
    make('a-plane', { width: 4.2, height: 4, color: '#14213d' }, this.el);
    const text = make('a-text', { position: '-1.95 1.85 0.02', width: 3.9, 'wrap-count': 62, baseline: 'top', value: 'Submit an appeal to see the proof.' }, this.el);
    this.el.sceneEl.addEventListener('result', e => {
      const { entities, ml, result, tokens } = e.detail;
      text.setAttribute('value', [
        'TOKENS: ' + tokens.slice(0, 14).join(', '),
        'ENTITIES: ' + entities.map(x => `${x.type}=${x.value}`).join('; '),
        'k-NN: ' + Object.entries(ml.probs).map(([k, p]) => `${k} ${(p * 100).toFixed(0)}%`).join(', '),
        'RULES FIRED:',
        ...result.trace.filter(t => !t.text.includes('=> doc_')).map(t => `${t.id} ${t.text} [${t.cf.toFixed(2)}]`),
        `VERDICT: ${result.verdict} (CF ${result.review.toFixed(2)})`,
        `URGENCY CF: ${result.urgent.toFixed(2)}`
      ].join('\n'));
    });
  }
});

function analyse() {
  const appeal = document.getElementById('appeal').value.trim();
  if (!appeal) return;
  const entities = NLP.entities(appeal);
  const ml = ML.predict(appeal);
  const result = Engine.run(Engine.facts(entities, ml));
  document.getElementById('summary').textContent = `${result.verdict} (CF ${result.review.toFixed(2)})`;
  document.getElementById('letter').setAttribute('value', appeal.slice(0, 280));
  document.querySelector('a-scene').emit('result', { entities, ml, result, tokens: NLP.clean(appeal) });
}

window.addEventListener('load', () => {
  document.getElementById('go').addEventListener('click', analyse);
  document.getElementById('accuracy').textContent = 'k-NN leave-one-out accuracy: ' + (ML.evaluate() * 100).toFixed(0) + '%';
});
