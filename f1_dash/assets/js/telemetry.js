const speed = {
  labels: ['Старт', '300 м', '600 м', '900 м', '1,2 км', '1,5 км', '1,8 км', '2,1 км', '2,4 км', 'Финиш'],
  values: [
    [110, 188, 276, 302, 248, 172, 290, 315, 231, 118],
    [105, 180, 269, 296, 240, 168, 284, 309, 225, 115]
  ],
  ticks: [0, 100, 200, 300],
  maximum: 350,
  unit: 'км/ч'
};

const sectors = {
  labels: ['Сектор 1', 'Сектор 2', 'Сектор 3'],
  values: [
    [28.41, 34.12, 30.88],
    [28.56, 34.01, 30.93]
  ],
  ticks: [0, 10, 20, 30, 40],
  maximum: 40,
  unit: 'с'
};

const drivers = [
  { name: 'Ферстаппен', color: '#ff4540' },
  { name: 'Норрис', color: '#ffac44' }
];

function renderChart(id, { labels, values, ticks, maximum, unit }, bars = false) {
  const left = 40;
  const right = 456;
  const top = 12;
  const baseline = 205;
  const width = right - left;
  const y = value => baseline - value / maximum * (baseline - top);
  const x = index => bars
    ? left + (index + 0.5) * width / labels.length
    : left + index * width / (labels.length - 1);

  const grid = ticks.map(value => `
    <line x1="${left}" x2="${right}" y1="${y(value)}" y2="${y(value)}" />
    <text x="${left - 8}" y="${y(value) + 4}" text-anchor="end">${value}</text>`).join('');
  const labelsMarkup = labels.map((label, index) => (
    bars || index % 2 === 0 || index === labels.length - 1
      ? `<text x="${x(index)}" y="230" text-anchor="middle">${label}</text>` : ''
  )).join('');
  const plot = drivers.map(({ name, color }, series) => {
    const points = values[series];
    const line = bars ? '' : `<polyline fill="none" stroke="${color}" stroke-width="3"
      points="${points.map((value, index) => `${x(index)},${y(value)}`).join(' ')}" />`;
    const markers = points.map((value, index) => {
      const title = `<title>${name} · ${labels[index]} · ${value.toLocaleString('ru')} ${unit}</title>`;
      return bars
        ? `<rect x="${x(index) - 27 + series * 28}" y="${y(value)}" width="26"
                 height="${baseline - y(value)}" rx="3">${title}</rect>`
        : `<circle cx="${x(index)}" cy="${y(value)}" r="4">${title}</circle>`;
    }).join('');
    return `<g fill="${color}">${line}${markers}</g>`;
  }).join('');

  document.querySelector(id).innerHTML = `${grid}${labelsMarkup}${plot}`;
}

renderChart('#speedChart', speed);
renderChart('#sectorChart', sectors, true);
