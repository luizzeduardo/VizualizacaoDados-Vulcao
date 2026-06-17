
import { TYPE_LABELS } from './config.js';

export function initFullscreen(updateChart) {
  const fsBtn = document.getElementById('fullscreenBtn');
  if (!fsBtn) return;

  fsBtn.onclick = async () => {
    const target = document.getElementById('chartWrapper');

    if (!document.fullscreenElement) {
      await target.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  document.addEventListener('fullscreenchange', () => {
    setTimeout(updateChart, 80);
  });
}

export function bindTooltip(dotGroups, tooltip, g, xScale, yScale, DOT_R, colorScale) {
  let activeLabel = null;

  dotGroups
    .on('mouseenter', function(event, d) {
      d3.select(this).raise();

      document.getElementById('ttName').textContent = d.name;
      document.getElementById('ttCountry').textContent = d.country;
      document.getElementById('ttType').textContent = TYPE_LABELS[d.type] || d.type;
      document.getElementById('ttErup').textContent = d.eruptions.toLocaleString('pt-BR');
      document.getElementById('ttElev').textContent = `${d.elevation.toLocaleString('pt-BR')} m`;
      tooltip.classList.add('visible');

      if (activeLabel) activeLabel.remove();
      activeLabel = g.append('text')
        .attr('class', 'hover-label')
        .attr('x', xScale(d.eruptions) + DOT_R + 7)
        .attr('y', yScale(d.elevation) + 4)
        .attr('fill', colorScale(d.type))
        .attr('paint-order', 'stroke')
        .attr('stroke', 'white')
        .attr('stroke-width', '3')
        .text(d.name);
    })
    .on('mousemove', function(event) {
      const tooltip = document.getElementById('tooltip');
      const tooltipRect = tooltip.getBoundingClientRect();
      const isFullscreen = !!document.fullscreenElement;

      if (isFullscreen) {
        // No modo tela cheia o tooltip acompanha a área do gráfico.
        const wrapper = document.getElementById('chartWrapper');
        const wrapperRect = wrapper.getBoundingClientRect();
        const rx = event.clientX - wrapperRect.left;
        const ry = event.clientY - wrapperRect.top;
        const x = Math.min(rx + 18, wrapperRect.width  - tooltipRect.width  - 12);
        const y = Math.max(12,       ry - tooltipRect.height - 12);
        tooltip.style.left = `${x}px`;
        tooltip.style.top  = `${y}px`;
      } else {
        const x = Math.min(event.clientX + 18, window.innerWidth - tooltipRect.width - 12);
        const y = Math.max(12, event.clientY - tooltipRect.height - 12);
        tooltip.style.left = `${x}px`;
        tooltip.style.top  = `${y}px`;
      }
    })
    .on('mouseleave', function() {
      tooltip.classList.remove('visible');
      if (activeLabel) {
        activeLabel.remove();
        activeLabel = null;
      }
    });
}
