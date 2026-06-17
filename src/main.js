/**
 * main.js - Arquivo principal da aplicação.
 *
 * Aqui ficam as partes principais do funcionamento:
 *   - controle dos dados, filtros e tipos escondidos)
 *   - Bootstrap: inicializar DuckDB, carregar dados, construir UI
 *   - Filtros reativos e resize responsivo
 */

import { initDuckDB, loadAndQuery } from './db.js';
import { buildChart }               from './chart.js';
import { buildLegend }              from './legend.js';
import { renderStats, renderDistSummary } from './stats.js';
import { setStatus }                from './ui.js';

// -- Dados e estado geral -------------------------------------
let allData       = [];
let currentFilter = 'all';
const hiddenTypes = new Set();

// -- Atualização da interface ---------------------------------
function getFilteredData() {
  return allData.filter(d => {
    if (currentFilter !== 'all' && d.type !== currentFilter) return false;
    if (hiddenTypes.has(d.type)) return false;
    return true;
  });
}

function updateChart() {
  const filtered = getFilteredData();
  buildChart(filtered, () => allData.length && updateChart());
  renderStats(filtered);
  renderDistSummary(filtered);
}

// -- Parte dos filtros ----------------------------------------
document.getElementById('filterGroup').addEventListener('click', e => {
  const btn = e.target.closest('.filter-btn');
  if (!btn) return;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentFilter = btn.dataset.type;
  updateChart();
});

// -- Ajuste de tamanho da tela --------------------------------
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (allData.length) updateChart(); }, 200);
});

// -- Bootstrap -------------------------------------------------
async function main() {
  try {
    const { db, conn } = await initDuckDB();
    allData = await loadAndQuery(db, conn);
    await conn.close();
    buildLegend(hiddenTypes, updateChart);
    updateChart();
  } catch (err) {
    console.error('[Volcano Redesign] Erro:', err);
    setStatus('error', `Erro: ${err.message}`);
    const loadEl = document.getElementById('loadingState');
    if (loadEl) {
      loadEl.innerHTML = `
        <div style="text-align:center;padding:2rem">
          <div style="font-size:2rem;margin-bottom:1rem">⚠️</div>
          <p style="color:#dc2626;font-weight:600">Erro ao carregar DuckDB-WASM</p>
          <p style="color:#5a5a6a;font-size:0.8rem;margin-top:.5rem">${err.message}</p>
          <p style="color:#9a9aaa;font-size:0.75rem;margin-top:.5rem">
            Verifique se <code>volcanoes.csv</code> está na mesma pasta
            e se a página está sendo servida via servidor local (Live Server / http-server).
          </p>
        </div>
      `;
    }
  }
}

main();
