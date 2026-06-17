/**
 * chart.js - Arquivo principal da construção do gráfico de dispersão.
 */

import { TYPE_COLORS, TYPE_SHAPES, INSIGHT_NAMES, MARGIN, HIST_H, HIST_W, HIST_PAD, SVG_HEIGHT_BASE } from './config.js';
import { initFullscreen, bindTooltip } from './interactions.js';
import { buildDensityContours } from './density.js';

// A proporção do gráfico foi mantida para não deformar a visualização.
// Quando entra em tela cheia, largura e altura aumentam juntas para manter o formato.
// Assim o gráfico continua parecido nos dois modos.
const NORMAL_W       = 720;
const NORMAL_CHART_W = NORMAL_W - MARGIN.left - MARGIN.right - HIST_W - HIST_PAD;
const NORMAL_CHART_H = SVG_HEIGHT_BASE - MARGIN.top - MARGIN.bottom - HIST_H - HIST_PAD;
const ASPECT_RATIO   = NORMAL_CHART_W / NORMAL_CHART_H;

const DOT_R = 5.5;

// Pequeno deslocamento dos pontos para evitar sobreposição.
// Amplitude ±8px preserva posição relativa dos pontos.
function seededJitter(index, axis, amplitude = 8) {
  let seed = (index * 2654435761 + (axis === 'x' ? 0 : 1234567)) >>> 0;
  seed = (seed ^ (seed >>> 16)) >>> 0;
  seed = (seed * 2246822519) >>> 0;
  seed = (seed ^ (seed >>> 13)) >>> 0;
  return ((seed / 0xFFFFFFFF) * 2 - 1) * amplitude;
}

export function buildChart(data, onUpdateChart) {
  const svgEl   = document.getElementById('scatterSvg');
  const wrapper = document.getElementById('chartWrapper');
  const svgW    = wrapper.clientWidth || 720;

  const chartW = svgW - MARGIN.left - MARGIN.right - HIST_W - HIST_PAD;
  const chartH = Math.round(chartW / ASPECT_RATIO);
  const totalW = svgW;
  const totalH = MARGIN.top + HIST_H + HIST_PAD + chartH + MARGIN.bottom;

  d3.select(svgEl)
    .attr('width',  totalW)
    .attr('height', totalH)
    .attr('viewBox', `0 0 ${totalW} ${totalH}`)
    .attr('preserveAspectRatio', 'xMidYMid meet');

  d3.select(svgEl).selectAll('*').remove();

  // -- Escalas --------------------------------------------------
  const xMax = d3.max(data, d => d.eruptions) * 1.08 || 100;
  const xScale = d3.scaleLinear().domain([0, xMax]).range([0, chartW]).nice();

  const yMin = d3.min(data, d => d.elevation) - 400;
  const yMax = d3.max(data, d => d.elevation) + 400;
  const yScale = d3.scaleLinear().domain([yMin, yMax]).range([chartH, 0]).nice();

  const colorScale = d3.scaleOrdinal()
    .domain(['Stratovolcano', 'Shield', 'Caldera', 'Other'])
    .range([TYPE_COLORS.Stratovolcano, TYPE_COLORS.Shield, TYPE_COLORS.Caldera, TYPE_COLORS.Other]);

  // -- Grupos SVG -----------------------------------------------
  const svg = d3.select(svgEl);

  const gHistX = svg.append('g').attr('transform', `translate(${MARGIN.left}, ${MARGIN.top})`);
  const plotOffsetY = MARGIN.top + HIST_H + HIST_PAD;
  const g = svg.append('g').attr('transform', `translate(${MARGIN.left}, ${plotOffsetY})`);
  const gHistY = svg.append('g').attr('transform', `translate(${MARGIN.left + chartW + HIST_PAD}, ${plotOffsetY})`);

  svg.append('defs').append('clipPath').attr('id', 'plotClip')
    .append('rect').attr('width', chartW).attr('height', chartH);

  // -- Histogramas marginais -------------------------------------
  drawHistogramX(gHistX, data, xScale);
  drawHistogramY(gHistY, data, yScale);

  // -- Grid e linha do nível do mar ------------------------------
  drawGrid(g, xScale, yScale, chartW, chartH);

  // -- Contornos de densidade ------------------------------------
  const { contours, maxDensity } = buildDensityContours(data, xScale, yScale);
  drawContours(g, contours, maxDensity);

  // -- Pontos ---------------------------------------------------
  const dotGroups = drawDots(g, data, xScale, yScale, colorScale);

  // -- Eixos ----------------------------------------------------
  drawAxes(g, xScale, yScale, chartW, chartH);

  // -- Tooltip e fullscreen --------------------------------------
  initFullscreen(onUpdateChart);
  const tooltip = document.getElementById('tooltip');
  bindTooltip(dotGroups, tooltip, g, xScale, yScale, DOT_R, colorScale);

  // -- Anotações de insights -------------------------------------
  drawAnnotations(g, data, xScale, yScale, colorScale);

  document.getElementById('loadingState').style.display = 'none';
}

// -------------------------------------------------------------
// Funções auxiliares de desenho
// -------------------------------------------------------------

function drawHistogramX(gHistX, data, xScale) {
  const xBins = d3.bin()
    .domain(xScale.domain())
    .thresholds(xScale.ticks(20))
    .value(d => d.eruptions)(data);

  const xHistScale = d3.scaleLinear()
    .domain([0, d3.max(xBins, d => d.length)])
    .range([HIST_H, 0]);

  gHistX.selectAll('.hist-bar-x')
    .data(xBins).join('rect')
    .attr('class', 'hist-bar-x marginal-bar')
    .attr('x', d => xScale(d.x0) + 0.5)
    .attr('y', d => xHistScale(d.length))
    .attr('width', d => Math.max(0, xScale(d.x1) - xScale(d.x0) - 1))
    .attr('height', d => HIST_H - xHistScale(d.length))
    .attr('fill', 'rgba(37,99,235,0.18)')
    .attr('stroke', 'rgba(37,99,235,0.35)')
    .attr('stroke-width', 0.5);

  gHistX.append('text')
    .attr('x', 0).attr('y', -2)
    .attr('font-size', '9px').attr('fill', '#9a9aaa')
    .attr('font-family', 'var(--font-sans, sans-serif)')
    .text('distribuição ↑');
}

function drawHistogramY(gHistY, data, yScale) {
  const yBins = d3.bin()
    .domain(yScale.domain())
    .thresholds(yScale.ticks(16))
    .value(d => d.elevation)(data);

  const yHistScale = d3.scaleLinear()
    .domain([0, d3.max(yBins, d => d.length)])
    .range([0, HIST_W]);

  gHistY.selectAll('.hist-bar-y')
    .data(yBins).join('rect')
    .attr('class', 'hist-bar-y marginal-bar')
    .attr('x', 0)
    .attr('y', d => yScale(d.x1))
    .attr('width', d => yHistScale(d.length))
    .attr('height', d => Math.max(0, yScale(d.x0) - yScale(d.x1) - 0.5))
    .attr('fill', 'rgba(0,158,115,0.18)')
    .attr('stroke', 'rgba(0,158,115,0.35)')
    .attr('stroke-width', 0.5);

  gHistY.append('text')
    .attr('x', 4).attr('y', -4)
    .attr('font-size', '9px').attr('fill', '#9a9aaa')
    .attr('font-family', 'var(--font-sans, sans-serif)')
    .text('→ dist.');
}

function drawGrid(g, xScale, yScale, chartW, chartH) {
  const gridX = g.append('g').attr('transform', `translate(0, ${chartH})`);
  gridX.call(d3.axisBottom(xScale).ticks(8).tickSize(-chartH).tickFormat(''));
  gridX.selectAll('line').attr('class', 'grid-line');
  gridX.select('.domain').remove();

  const gridY = g.append('g');
  gridY.call(d3.axisLeft(yScale).ticks(8).tickSize(-chartW).tickFormat(''));
  gridY.selectAll('line').attr('class', 'grid-line');
  gridY.select('.domain').remove();

  if (yScale(0) >= 0 && yScale(0) <= chartH) {
    g.append('line')
      .attr('class', 'zero-line')
      .attr('x1', 0).attr('y1', yScale(0))
      .attr('x2', chartW).attr('y2', yScale(0));

    g.append('text')
      .attr('x', 4).attr('y', yScale(0) - 5)
      .attr('font-size', '9px').attr('fill', 'rgba(0,0,0,0.3)')
      .attr('font-family', 'var(--font-sans, sans-serif)')
      .text('nível do mar');
  }
}

function drawContours(g, contours, maxDensity) {
  const colorScale = d3.scaleSequential()
    .domain([0, maxDensity])
    .interpolator(d3.interpolateBlues);

  g.append('g').attr('clip-path', 'url(#plotClip)')
    .selectAll('.density-contour')
    .data(contours).join('path')
    .attr('class', 'density-contour')
    .attr('d', d => d3.geoPath()(d.geometry))
    .attr('stroke', d => {
      const c = d3.color(colorScale(d.value));
      c.opacity = 0.45 + 0.45 * (d.value / maxDensity);
      return c;
    })
    .attr('stroke-dasharray', '4 3');
}

function drawDots(g, data, xScale, yScale, colorScale) {
  const gPoints = g.append('g').attr('clip-path', 'url(#plotClip)');

  const dotGroups = gPoints.selectAll('.volcano-dot')
    .data(data, d => d.name)
    .join('g')
    .attr('class', 'volcano-dot')
    .attr('transform', (d, i) => {
      const jx = seededJitter(i, 'x', 8);
      const jy = seededJitter(i, 'y', 8);
      return `translate(${xScale(d.eruptions) + jx}, ${yScale(d.elevation) + jy})`;
    })
    .attr('cursor', 'pointer');

  // Camada 1: halo branco
  dotGroups.each(function(d) {
    const shapeFn = TYPE_SHAPES[d.type] || TYPE_SHAPES.Other;
    shapeFn(d3.select(this), DOT_R)
      .attr('fill', d.type === 'Other' ? 'none' : 'white')
      .attr('stroke', 'white')
      .attr('stroke-width', d.type === 'Other' ? 5.5 : 3.5)
      .attr('opacity', 0.75)
      .attr('class', 'dot-halo');
  });

  // Camada 2: forma colorida
  dotGroups.each(function(d) {
    const shapeFn = TYPE_SHAPES[d.type] || TYPE_SHAPES.Other;
    shapeFn(d3.select(this), DOT_R)
      .attr('fill', d.type === 'Other' ? 'none' : colorScale(d.type))
      .attr('fill-opacity', 0.80)
      .attr('stroke', colorScale(d.type))
      .attr('stroke-width', d.type === 'Other' ? 3.0 : 1.8)
      .attr('class', 'dot-shape');
  });

  dotGroups
    .attr('opacity', 0)
    .transition().duration(500).delay((d, i) => i * 2)
    .attr('opacity', 1);

  // Rect estrutural do plot (sem capturar eventos)
  g.append('rect')
    .attr('width', xScale.range()[1])
    .attr('height', yScale.range()[0])
    .attr('fill', 'none')
    .attr('pointer-events', 'none');

  return dotGroups;
}

function drawAxes(g, xScale, yScale, chartW, chartH) {
  g.append('g')
    .attr('class', 'axis axis-x')
    .attr('transform', `translate(0, ${chartH})`)
    .call(d3.axisBottom(xScale).ticks(8).tickFormat(d => `${d}×`));

  g.append('text')
    .attr('class', 'axis-title')
    .attr('x', chartW / 2).attr('y', chartH + 48)
    .attr('text-anchor', 'middle')
    .text('Número de Erupções desde 1883');

  g.append('g')
    .attr('class', 'axis axis-y')
    .call(d3.axisLeft(yScale).ticks(8).tickFormat(d => `${d3.format(',d')(d)} m`));

  g.append('text')
    .attr('class', 'axis-title')
    .attr('transform', 'rotate(-90)')
    .attr('x', -(chartH / 2)).attr('y', -60)
    .attr('text-anchor', 'middle')
    .text('Elevação (m)');
}

function drawAnnotations(g, data, xScale, yScale, colorScale) {
  const gAnnotations = g.append('g').attr('class', 'annotations');
  const insightData  = data.filter(d => INSIGHT_NAMES.has(d.name));

  const offsets = {
    Kilauea:  { dx: 30, dy: -30, anchor: 'start' },
    Cotopaxi: { dx: 20, dy: -35, anchor: 'start' },
    Etna:     { dx: 25, dy: -28, anchor: 'start' },
    Loihi:    { dx: 25, dy:  25, anchor: 'start' },
  };

  const labels = {
    Kilauea:  'Mais ativo',
    Cotopaxi: 'Mais alto ativo',
    Etna:     '2º mais ativo',
    Loihi:    'Submarino',
  };

  insightData.forEach(d => {
    const cx    = xScale(d.eruptions);
    const cy    = yScale(d.elevation);
    const color = colorScale(d.type);
    const off   = offsets[d.name] || { dx: 25, dy: -25, anchor: 'start' };
    const tx    = cx + off.dx;
    const ty    = cy + off.dy;
    const pad   = off.anchor === 'start' ? 4 : -4;

    gAnnotations.append('line')
      .attr('class', 'insight-line')
      .attr('x1', cx).attr('y1', cy)
      .attr('x2', tx).attr('y2', ty)
      .attr('stroke', color).attr('opacity', 0.6);

    const textEl = gAnnotations.append('text')
      .attr('class', 'insight-text')
      .attr('x', tx + pad).attr('y', ty)
      .attr('text-anchor', off.anchor)
      .attr('fill', color)
      .attr('font-family', 'var(--font-sans, sans-serif)')
      .attr('font-size', '10px').attr('font-weight', '600')
      .attr('pointer-events', 'none');

    textEl.append('tspan').attr('x', tx + pad).attr('dy', 0).text(d.name);
    textEl.append('tspan')
      .attr('x', tx + pad).attr('dy', '1.2em')
      .attr('font-weight', '400').attr('font-size', '9px')
      .text(labels[d.name] || d.name);
  });
}
