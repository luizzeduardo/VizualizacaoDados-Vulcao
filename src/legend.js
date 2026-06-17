/**
 * legend.js - Parte da legenda do gráfico, com os tipos de vulcão e seus símbolos.
 *
 * Clicar num item da legenda oculta/exibe o tipo correspondente no gráfico.
 * As formas espelham exatamente as usadas no scatterplot (com equalizações de área).
 */

import { TYPE_COLORS, TYPE_LABELS } from './config.js';

const SHAPE_SVG = type => ({
  Stratovolcano: `<circle cx="7" cy="7" r="5" fill="${TYPE_COLORS[type]}" fill-opacity="0.80" stroke="white" stroke-width="2"/><circle cx="7" cy="7" r="5" fill="${TYPE_COLORS[type]}" fill-opacity="0.80" stroke="${TYPE_COLORS[type]}" stroke-width="1.8"/>`,
  Shield:        `<rect x="3" y="3" width="8" height="8" transform="rotate(45 7 7)" fill="${TYPE_COLORS[type]}" fill-opacity="0.80" stroke="white" stroke-width="2"/><rect x="3" y="3" width="8" height="8" transform="rotate(45 7 7)" fill="${TYPE_COLORS[type]}" fill-opacity="0.80" stroke="${TYPE_COLORS[type]}" stroke-width="1.8"/>`,
  Caldera:       `<path d="M7,1.5 L12.5,12.5 L1.5,12.5 Z" fill="${TYPE_COLORS[type]}" fill-opacity="0.80" stroke="white" stroke-width="2"/><path d="M7,1.5 L12.5,12.5 L1.5,12.5 Z" fill="${TYPE_COLORS[type]}" fill-opacity="0.80" stroke="${TYPE_COLORS[type]}" stroke-width="1.8"/>`,
  Other:         `<path d="M7,1 L7,13 M1,7 L13,7" stroke="white" stroke-width="5" stroke-linecap="round"/><path d="M7,1 L7,13 M1,7 L13,7" stroke="${TYPE_COLORS[type]}" stroke-width="3" stroke-linecap="round" fill="none"/>`,
})[type] || '';

export function buildLegend(hiddenTypes, onUpdate) {
  const bar = document.getElementById('legendBar');
  bar.innerHTML = '';

  Object.entries(TYPE_LABELS).forEach(([type, label]) => {
    const item = document.createElement('div');
    item.className    = 'legend-item';
    item.dataset.type = type;
    item.setAttribute('role', 'checkbox');
    item.setAttribute('aria-checked', 'true');
    item.setAttribute('tabindex', '0');

    item.innerHTML = `
      <div class="legend-shape">
        <svg width="14" height="14" viewBox="0 0 14 14">${SHAPE_SVG(type)}</svg>
      </div>
      <span class="legend-label">${label}</span>
    `;

    item.addEventListener('click', () => {
      if (hiddenTypes.has(type)) {
        hiddenTypes.delete(type);
        item.classList.remove('hidden');
        item.setAttribute('aria-checked', 'true');
      } else {
        hiddenTypes.add(type);
        item.classList.add('hidden');
        item.setAttribute('aria-checked', 'false');
      }
      onUpdate();
    });

    item.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); item.click(); }
    });

    bar.appendChild(item);
  });
}
