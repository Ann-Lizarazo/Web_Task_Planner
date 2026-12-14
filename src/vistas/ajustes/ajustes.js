import { temas, imagen } from '../../servicios/temas.js';
import {
  escaparHTML,
  icono,
  pagina,
  seleccionar,
  seleccionarTodos,
} from '../../componentes/ui.js';

export function ajustes(datos) {
  const ejemplos = ['tareas', 'objetivos', 'notas', 'sesiones'].some((clave) =>
    datos[clave].some((x) => x.ejemplo)
  );
  const opciones = temas.flatMap((tema) =>
    tema.id === 'obsidiana'
      ? [
          tema,
          {
            ...tema,
            nombre: 'Zafiro',
            variante: 'zafiro',
          },
          {
            ...tema,
            nombre: 'Diamante',
            variante: 'diamante',
          },
        ]
      : [tema]
  );
  return pagina(
    'Configuración',
    `
      <div class="dividido">
        <aside class="bloque">
          ${['Apariencia', 'Perfil', 'Mis datos']
            .map((x, i) => `<button data-panel="${i}">${x}</button>`)
            .join('')}
          <a href="#/calendario/agenda">Recordatorios →</a>
        </aside>
        <div>
          <form data-seccion="1" id="perfil" class="bloque filtros">
            <label>
              Nombre del perfil
              <input
                name="nombre"
                maxlength="60"
                value="${escaparHTML(datos.nombre)}"
                required
              />
            </label>
            <button class="primario">Guardar nombre</button>
          </form>
          <section class="bloque" data-seccion="0">
            <h2>Tema visual</h2>
            <div class="temas">
              ${opciones
                .map(
                  (tema) => `
                    <button
                      data-accion="tema"
                      data-variante="${tema.variante || ''}"
                      data-tema="${tema.id}"
                      aria-pressed="${activo(tema, datos)}"
                    >
                      <img src="${imagen(tema, 'fondo')}" alt="" />
                      <span>
                        ${escaparHTML(tema.nombre)}${activo(tema, datos)
                          ? icono('circle-check')
                          : ''}
                      </span>
                    </button>
                  `
                )
                .join('')}
            </div>
            <div class="encabezado">
              <strong>Color de acento</strong>
              <div class="acciones">
                ${colores
                  .map(
                    (c) => `
                      <button
                        class="color"
                        aria-label="${c[0]}"
                        data-color="${c[1]}"
                        style="background:${c[1]}"
                      ></button>
                    `
                  )
                  .join('')}
              </div>
            </div>
            <label>
              Transparencia de los paneles
              <output></output>
              <input type="range" min="0" max="65" id="transparencia" />
            </label>
            <label class="check">
              <input type="checkbox" id="reloj" />
              Mostrar reloj en Inicio
            </label>
            <label class="check">
              <input type="checkbox" id="frase" />
              Frase del día
            </label>
          </section>
          <section data-seccion="2" class="bloque">
            <h2>Mis datos</h2>
            <p>
              Se guardan en este navegador y dispositivo. Exporta una copia antes de cambiar
              de navegador o de abrir el proyecto en otro sitio.
            </p>
            <div class="acciones">
              <button class="secundario-btn" data-accion="exportar">
                ${icono('download')}Exportar datos
              </button>
              <label class="archivo">
                ${icono('upload')}Importar copia
                <input type="file" id="importar" accept=".json,application/json" />
              </label>
              ${ejemplos
                ? '<button class="secundario-btn" data-accion="limpiar">Quitar datos de ejemplo</button>'
                : ''}
            </div>
          </section>
        </div>
      </div>
    `
  );
}
const colores = [
  ['Rubí', '#bc0028'],
  ['Amatista', '#7736ba'],
  ['Azul', '#225ac5'],
  ['Turquesa', '#007578'],
  ['Jade', '#157243'],
  ['Rosa', '#ba2762'],
];
const activo = (tema, datos) =>
  tema.id === datos.tema && (tema.variante || '') === (datos.variante || '');
let panel = '0';

export function apariencia(datos) {
  const raiz = document.documentElement;
  raiz.dataset.variante = ['zafiro', 'diamante'].includes(datos.variante)
    ? datos.variante
    : '';
  const color =
    colores.find((c) => c[1] === datos.acento)?.[1] ||
    (raiz.dataset.variante ? '#225ac5' : '');
  for (const clave of [
    'acento',
    'aro',
    'barra',
    'brillo',
    'contorno-barra',
    'acento-hover',
  ]) {
    if (color) {
      raiz.style.setProperty('--' + clave, color);
    } else raiz.style.removeProperty('--' + clave);
  }
  raiz.style.setProperty(
    '--opacidad',
    100 -
      (Number.isFinite(datos.transparencia)
        ? Math.min(65, Math.max(0, datos.transparencia))
        : 65) +
      '%'
  );
  for (const [clave, s] of [
    ['reloj', '.reloj'],
    ['frase', '.bienvenida p'],
  ]) {
    if (seleccionar(s)) {
      seleccionar(s).hidden = datos[clave] === false;
    }
  }
}

export function configurar(datos, guardar) {
  function mostrar(id) {
    panel = id;
    for (const control of seleccionarTodos('[data-panel]')) {
      control.setAttribute('aria-pressed', control.dataset.panel === id);
    }
    for (const s of seleccionarTodos('[data-seccion]')) {
      s.hidden = s.dataset.seccion !== id;
    }
  }
  for (const control of seleccionarTodos('[data-panel]')) {
    control.onclick = () => mostrar(control.dataset.panel);
  }
  mostrar(panel);
  const rango = seleccionar('#transparencia');
  rango.value = datos.transparencia ?? 65;
  function refrescar() {
    apariencia(datos);
    seleccionar('output').value = rango.value + ' %';
    for (const control of seleccionarTodos('[data-color]')) {
      control.setAttribute(
        'aria-pressed',
        control.dataset.color === (datos.acento || (datos.variante ? '#225ac5' : '#bc0028'))
      );
    }
  }
  rango.oninput = () => {
    datos.transparencia = Number(rango.value);
    refrescar();
    guardar();
  };
  for (const control of seleccionarTodos('[data-color]')) {
    control.onclick = () => {
      datos.acento = control.dataset.color;
      refrescar();
      guardar();
    };
  }
  for (const clave of ['reloj', 'frase']) {
    const control = seleccionar('#' + clave);
    control.checked = datos[clave] !== false;
    control.onchange = () => {
      datos[clave] = control.checked;
      guardar();
    };
  }
  refrescar();
}
