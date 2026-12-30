// The CSV is an unmodified numeric PyTorch log. The chart links also work without JS.
async function setupCurves() {
  const panel = document.getElementById('drone-training');
  if (!panel) return;
  const response = await fetch(new URL('training.csv', import.meta.url));
  if (!response.ok) return;
  const [header, ...lines] = (await response.text()).trim().split(/\r?\n/);
  const keys = header.split(',');
  const records = lines.map(line => {
    const values = line.split(',').map(Number);
    return Object.fromEntries(keys.map((key, i) => [key, values[i]]));
  });
  const chart = panel.querySelector('img');
  const controls = panel.querySelector('[data-controls]');
  const cursor = panel.querySelector('[data-cursor]');
  const slider = panel.querySelector('input');
  const label = panel.querySelector('output');
  const links = Array.from(panel.querySelectorAll('a[data-metric]'));
  if (records.length !== 50 || !records.every((row, i) =>
    row.epoch === i + 1 && links.every(a => ['train','val'].every(split =>
      Number.isFinite(row[split + '/' + a.dataset.metric]))))) return;

  let metric;
  const selectEpoch = i => {
    const record = records[i];
    slider.value = String(record.epoch);
    const description = '第 ' + record.epoch + ' 轮　训练 ' +
      record['train/' + metric].toFixed(5) + '　验证 ' + record['val/' + metric].toFixed(5);
    label.textContent = description;
    slider.setAttribute('aria-valuetext', description);
    cursor.style.left = ((68 + 576 * i / 49) / 680 * 100) + '%';
    cursor.hidden = record.epoch === 47;
  };
  const selectMetric = link => {
    metric = link.dataset.metric;
    for (const a of links) a.setAttribute('aria-current', String(a === link));
    chart.src = link.href;
    chart.alt = link.textContent + '，训练与验证集各 50 轮，第 47 轮选为规划权重';
    selectEpoch(Number(slider.value) - 1);
  };
  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      selectMetric(link);
    });
  }
  slider.addEventListener('input', () => selectEpoch(Number(slider.value) - 1));
  const pick = event => {
    const bounds = chart.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * 680 / bounds.width;
    selectEpoch(Math.round(Math.max(0, Math.min(1, (x - 68) / 576)) * 49));
  };
  chart.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') pick(e); });
  chart.addEventListener('click', pick);
  selectMetric(links[0]);
  controls.hidden = false;
  panel.classList.add('interactive');
}
setupCurves().catch(() => { /* The figures and the raw CSV remain available offline. */ });
