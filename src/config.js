
export const TYPE_COLORS = {
  Stratovolcano: '#0072b2',
  Shield: '#009e73',
  Caldera: '#cc79a7',
  Other: '#A6611A',
};

export const TYPE_LABELS = {
  Stratovolcano: 'Estratovulcão',
  Shield: 'Escudo',
  Caldera: 'Caldeira',
  Other: 'Outro',
};

export const MARGIN = { top: 20, right: 80, bottom: 60, left: 76 };
export const HIST_H = 50;
export const HIST_W = 50;
export const HIST_PAD = 6;
export const SVG_HEIGHT_BASE = 440;

export const TYPE_SHAPES = {
  Stratovolcano: (sel, r) => sel.append('circle').attr('r', r * 0.90),
  Shield: (sel, r) => sel.append('rect')
    .attr('x', -r * 0.82).attr('y', -r * 0.82)
    .attr('width', r * 1.64).attr('height', r * 1.64)
    .attr('transform', 'rotate(45)'),
  Caldera: (sel, r) => {
    const s = r * 1.30;
    const h = s * 1.5;
    return sel.append('path').attr('d', `M0,${-h/2} L${s},${h/2} L${-s},${h/2} Z`);
  },
  Other: (sel, r) => sel.append('path')
    .attr('d', `M${-r*1.25},0 L${r*1.25},0 M0,${-r*1.25} L0,${r*1.25}`)
    .attr('fill', 'none')
    .attr('stroke-width', 3.0),
};

export const INSIGHT_NAMES = new Set(['Kilauea', 'Cotopaxi', 'Etna', 'Loihi']);
