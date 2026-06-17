/**
 * stats.js - Mostra os cards com estatísticas e um resumo dos dados.
 *
 * Usa mediana + IQR em vez de média, pois a distribuição de erupções
 * é fortemente assimétrica (Tukey, 1977; Munzner, 2014).
 */

export function renderStats(data) {
  const grid = document.getElementById('statsGrid');
  if (!data.length) { grid.innerHTML = ''; return; }

  const sorted   = [...data].sort((a, b) => a.eruptions - b.eruptions);
  const n        = sorted.length;
  const median   = sorted[Math.floor(n / 2)].eruptions;
  const maxErupt = d3.max(data, d => d.eruptions);
  const maxElev  = d3.max(data, d => d.elevation);
  const topActive = data.find(d => d.eruptions === maxErupt);
  const topHigh   = data.find(d => d.elevation  === maxElev);

  const stats = [
    { label: 'Vulcões visíveis',  value: n,                               sub: 'do dataset',          highlight: false },
    { label: 'Mais ativo',        value: `${maxErupt}×`,                  sub: topActive?.name || '',  highlight: true  },
    { label: 'Mais alto',         value: `${d3.format(',d')(maxElev)} m`, sub: topHigh?.name  || '',   highlight: false },
    { label: 'Mediana erupções',  value: `${median}×`,                    sub: 'estatística robusta',  highlight: false },
  ];

  grid.innerHTML = stats.map(s => `
    <div class="stat-card${s.highlight ? ' highlight' : ''}">
      <div class="stat-label">${s.label}</div>
      <div class="stat-value">${s.value}</div>
      <div class="stat-sub">${s.sub}</div>
    </div>
  `).join('');
}

export function renderDistSummary(data) {
  const el = document.getElementById('distSummary');
  if (!data.length) { el.innerHTML = ''; return; }

  const sorted = [...data].sort((a, b) => a.eruptions - b.eruptions);
  const n      = sorted.length;
  const q1     = sorted[Math.floor(n * 0.25)].eruptions;
  const q2     = sorted[Math.floor(n * 0.50)].eruptions;
  const q3     = sorted[Math.floor(n * 0.75)].eruptions;
  const iqr    = q3 - q1;
  const maxE   = d3.max(data, d => d.eruptions);

  const q1Pct    = (q1 / maxE * 100).toFixed(1);
  const q2Pct    = (q2 / maxE * 100).toFixed(1);
  const iqrWidth = ((q3 - q1) / maxE * 100).toFixed(1);

  el.innerHTML = `
    <div class="dist-title">Distribuição de Erupções - Estatísticas Robustas (Munzner: evitar média em distribuições assimétricas)</div>
    <div class="dist-row">
      <div class="dist-item">
        <span class="dist-item-label">Q1 (25%)</span>
        <span class="dist-item-value">${q1}×</span>
      </div>
      <div class="dist-item">
        <span class="dist-item-label">Mediana</span>
        <span class="dist-item-value">${q2}×</span>
      </div>
      <div class="dist-item">
        <span class="dist-item-label">Q3 (75%)</span>
        <span class="dist-item-value">${q3}×</span>
      </div>
      <div class="dist-item">
        <span class="dist-item-label">IQR</span>
        <span class="dist-item-value">${iqr}×</span>
      </div>
      <div class="iqr-bar-container">
        <span class="dist-item-label" style="white-space:nowrap">0×</span>
        <div class="iqr-bar-track">
          <div class="iqr-bar-fill" style="left:${q1Pct}%;width:${iqrWidth}%"></div>
          <div class="iqr-median-line" style="left:${q2Pct}%"></div>
        </div>
        <span class="dist-item-label" style="white-space:nowrap">${maxE}×</span>
      </div>
    </div>
  `;
}
