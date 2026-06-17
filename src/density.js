/**
 * density.js - Faz o cálculo da densidade dos pontos e desenha as áreas mais concentradas.
 *
 * Calcula os contornos inteiramente no espaço normalizado (z-scores),
 * depois reprojecta cada ponto de volta via xScale/yScale. Assim os
 * contornos dependem apenas das distâncias estatísticas entre os vulcões,
 * nunca do tamanho do gráfico em pixels.
 *
 * Estamos usando a regra de Scott: h = n^(-1/5)
 * no espaço padronizado (phi = 1).
 */

const GRID_N = 80;

export function buildDensityContours(data, xScale, yScale) {
  // 1. Ajusta os valores para ficarem na mesma escala
  const eruptions = data.map(d => d.eruptions);
  const elevations = data.map(d => d.elevation);
  const meanErup  = d3.mean(eruptions);
  const meanElev  = d3.mean(elevations);
  const sigmaErup = Math.sqrt(d3.mean(eruptions.map(v => (v - meanErup) ** 2))) || 1;
  const sigmaElev = Math.sqrt(d3.mean(elevations.map(v => (v - meanElev) ** 2))) || 1;

  const zData = data.map(d => ({
    zx: (d.eruptions - meanErup) / sigmaErup,
    zy: (d.elevation  - meanElev) / sigmaElev,
  }));

  // 2. Define um valor de suavização para a densidade
  const bw = Math.pow(data.length, -1 / 5);

  // 3. Cria uma grade para calcular a densidade
  const zxVals = zData.map(d => d.zx);
  const zyVals = zData.map(d => d.zy);
  const zxMin  = d3.min(zxVals) - bw * 2;
  const zxMax  = d3.max(zxVals) + bw * 2;
  const zyMin  = d3.min(zyVals) - bw * 2;
  const zyMax  = d3.max(zyVals) + bw * 2;

  // 4. Calcula a densidade usando uma distribuição gaussiana
  const grid = new Float32Array(GRID_N * GRID_N);
  for (let row = 0; row < GRID_N; row++) {
    const gzy = zyMin + (row + 0.5) * (zyMax - zyMin) / GRID_N;
    for (let col = 0; col < GRID_N; col++) {
      const gzx = zxMin + (col + 0.5) * (zxMax - zxMin) / GRID_N;
      let density = 0;
      for (const p of zData) {
        const dx = (gzx - p.zx) / bw;
        const dy = (gzy - p.zy) / bw;
        density += Math.exp(-0.5 * (dx * dx + dy * dy));
      }
      grid[row * GRID_N + col] = density;
    }
  }

  // 5. Gera polígonos de contorno na grade
  const maxDensity = d3.max(grid);
  const thresholds = d3.range(1, 8).map(t => maxDensity * t / 8);
  const rawContours = d3.contours()
    .size([GRID_N, GRID_N])
    .thresholds(thresholds)(grid);

  // 6. Reprojeção: grade -> z-score -> valor real -> pixels
  function gridPtToPixel([col, row]) {
    const zx = zxMin + col * (zxMax - zxMin) / GRID_N;
    const zy = zyMin + row * (zyMax - zyMin) / GRID_N;
    return [xScale(zx * sigmaErup + meanErup), yScale(zy * sigmaElev + meanElev)];
  }

  function reprojectRing(ring) { return ring.map(gridPtToPixel); }

  function reprojectGeometry(geometry) {
    if (geometry.type === 'Polygon') {
      return { ...geometry, coordinates: geometry.coordinates.map(reprojectRing) };
    }
    if (geometry.type === 'MultiPolygon') {
      return { ...geometry, coordinates: geometry.coordinates.map(p => p.map(reprojectRing)) };
    }
    return geometry;
  }

  return {
    contours: rawContours.map(c => ({ ...c, geometry: reprojectGeometry(c) })),
    maxDensity,
  };
}
