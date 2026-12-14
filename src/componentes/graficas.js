import { icono, cap, fechaCorta } from './ui.js';
import { pad, semana, resumen } from '../servicios/modelo.js';

const porcentaje = (totales, total) => (total ? Math.round((totales * 100) / total) : 0);

export function cifras(tareas) {
  const totales = resumen(tareas);
  return (
    '<div class="cifras">' +
    [
      ['todas', 'clipboard-list', 'Tareas totales'],
      ['hecha', 'circle-check', 'Completadas'],
      ['activa', 'circle-dashed', 'Abiertas'],
      ['vencida', 'triangle-alert', totales.vencida === 1 ? 'Vencida' : 'Vencidas'],
    ]
      .map(
        ([id, iconoVista, nombre]) => `
          <a href="#/tareas/${id === 'activa' ? 'abiertas' : id}" class="vidrio cifra ${id}">
            ${icono(iconoVista)}
            <span>
              <b>${pad(totales[id])}</b>
              ${nombre}
            </span>
          </a>
        `
      )
      .join('') +
    '</div>'
  );
}

function anillo(tareas) {
  const { todas, hecha, activa, vencida } = resumen(tareas);
  const a = (100 * hecha) / (todas || 1);
  const b = (100 * (hecha + activa)) / (todas || 1);
  const etiquetas = ['Completadas', 'Abiertas', 'Vencidas'];
  return `
    <div class="estado-grafica">
      <div class="aro ${todas ? '' : 'sin-datos'}" style="--a:${a}%;--b:${b}%">
        <span>
          <b>${todas}</b>
          Tareas
        </span>
      </div>
      <div class="leyenda">
        ${[hecha, activa, vencida]
          .map(
            (v, i) =>
              `<div><i></i><span>${etiquetas[i]} (${porcentaje(v, todas)}%)</span></div>`
          )
          .join('')}
      </div>
    </div>
  `;
}

export function graficas(datos, detalle = false) {
  const apertura = detalle
    ? '<section class="grafica vidrio">'
    : '<a class="grafica vidrio" href="#/estadisticas">';
  const cierre = detalle ? '</section>' : '</a>';
  const titulo = (iconoVista, nombre) =>
    apertura + '<h2>' + icono(iconoVista) + nombre + '</h2>';
  return `
    <div class="graficas">
      ${titulo('trending-up', 'Productividad semanal')}
      <div class="lienzo" data-grafica="linea"></div>
      ${cierre} ${titulo('chart-pie', 'Estado de tareas')}${anillo(datos.tareas)}${cierre}
      ${titulo('chart-column', 'Tiempo de enfoque')}
      <div class="lienzo" data-grafica="barras"></div>
      ${cierre}
    </div>
  `;
}

// El SVG se dibuja en píxeles de la tarjeta para que no se reduzca el tamaño del texto.
function trazar(contenedor, dias) {
  const anchoTotal = contenedor.clientWidth;
  const altoTotal = contenedor.clientHeight;
  if (!anchoTotal || !altoTotal) {
    return;
  }
  const esGraficaDeBarras = contenedor.dataset.grafica === 'barras';
  const valores = dias.map((dia) =>
    esGraficaDeBarras ? dia.minutos / 60 : dia.porcentaje
  );
  const max = esGraficaDeBarras ? Math.max(5, Math.ceil(Math.max(...valores))) : 100;
  const inicio = esGraficaDeBarras ? 35 : 43;
  const alto = altoTotal - 34;
  const ancho = anchoTotal - inicio - 16;
  const x = (i) =>
    inicio + ((i + (esGraficaDeBarras ? 0.5 : 0)) * ancho) / (esGraficaDeBarras ? 7 : 6);
  const y = (v) => 10 + alto * (1 - v / max);
  const texto = (x, y, t, alinear = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${alinear}" fill="currentColor">${t}</text>`;
  const descripcion = dias.map(
    (dia, i) =>
      fechaCorta(dia.fecha) +
      ' · ' +
      (esGraficaDeBarras ? dia.minutos + ' min' : valores[i] + '%')
  );
  let svg = `
    <svg width="${anchoTotal}" height="${altoTotal}" role="img" aria-label="${descripcion.join(', ')}">
   <defs>
    <linearGradient id="relleno-${contenedor.dataset.grafica}" x2="0" y2="1">
      <stop offset="0%" stop-color="${esGraficaDeBarras ? 'var(--barra)' : 'var(--linea-grafica)'}"
            stop-opacity="${esGraficaDeBarras ? 1 : 0.48}"/>
 <stop offset="100%" stop-color="var(--aro)"
            stop-opacity="${esGraficaDeBarras ? 0.68 : 0.035}"/>
    </linearGradient>
  </defs>`;
  const divisiones = esGraficaDeBarras ? Math.min(5, max) : 5;
  for (let k = 0; k <= divisiones; k++) {
    const v = (max * k) / divisiones;
    svg += texto(
      inicio - 8,
      y(v) + 4,
      Number(v.toFixed(1)) + (esGraficaDeBarras ? ' h' : '%'),
      'end'
    );
    svg += `<path d="M${inicio - 4} ${y(v)}h4" stroke="currentColor" opacity=".5"/>`;
  }
  svg += `<path d="M${inicio} 10 V${y(0)}H${anchoTotal - 6}" stroke="currentColor" stroke-opacity=".45" fill="none"/>`;
  if (!esGraficaDeBarras) {
    const linea = valores.map((v, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(v)).join(' ');
    svg += `<path d="${linea} V${y(0)} H${x(0)} Z" fill="url(#relleno-linea)"/>
        <path d="${linea}" fill="none" stroke="var(--linea-grafica)" stroke-width="2"/>`;
  }
  valores.forEach((v, i) => {
    const b = (ancho / 7) * 0.7;
    const marca = esGraficaDeBarras
      ? `<rect x="${x(i) - b / 2}" y="${y(v)}" width="${b}" height="${y(0) - y(v)}"
           rx="2" fill="url(#relleno-barras)" stroke="var(--contorno-barra)"/>`
      : `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="var(--aro)" stroke="white" stroke-width="1.6"/>`;
    svg +=
      '<g><title>' +
      descripcion[i] +
      '</title>' +
      marca +
      '</g>' +
      texto(x(i), altoTotal - 4, cap(dias[i].dia).slice(0, anchoTotal < 245 ? 1 : 3));
  });
  contenedor.innerHTML = svg + '</svg>';
}
let observador;

export function ajustarGraficas(datos) {
  observador?.disconnect();
  const dias = semana(datos);
  observador = new ResizeObserver((entradas) =>
    entradas.forEach((e) => trazar(e.target, dias))
  );
  document.querySelectorAll('.lienzo').forEach((contenedor) => {
    trazar(contenedor, dias);
    observador.observe(contenedor);
  });
}
