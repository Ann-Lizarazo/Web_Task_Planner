import {
  seleccionar,
  seleccionarTodos,
  escaparHTML,
  boton,
  icono,
  avisar,
  dialogo,
  limpio,
} from '../componentes/ui.js';
import { pad } from './modelo.js';

const pistas = [
  {
    id: 'enfoque',
    titulo: 'Enfoque profundo',
    estilo: 'Piano japonés',
    url: './assets/audio/enfoque.mp3',
    portada: './assets/audio/enfoque.webp',
    tiempo: 236,
  },
  {
    id: 'nieve',
    titulo: 'Niebla de invierno',
    estilo: 'Piano y campanas',
    url: './assets/audio/nieve.mp3',
    portada: './assets/audio/piano.webp',
    tiempo: 142,
  },
];
let indiceActual = 0;
let azar = false;
let repetir = false;
let datos;
let guardar;
let audio;
const formato = (n) => pad(Math.floor(n / 60)) + ':' + pad(Math.floor(n % 60));

export function prepararAudio(datosIniciales, persistir) {
  datos = datosIniciales;
  guardar = persistir;
  audio = seleccionar('#audio');
  audio.volume = datosIniciales.volumen;
  audio.src = pistas[0].url;
  for (const evento of [
    'playing',
    'pause',
    'loadedmetadata',
    'timeupdate',
    'volumechange',
  ]) {
    audio.addEventListener(evento, actualizarAudio);
  }
  audio.onended = () => (repetir ? sonar() : cambiar(1));
  audio.onerror = () => avisar('No pudimos reproducir este archivo. Prueba otra pista.');
}

function cargar(index) {
  indiceActual = index;
  audio.src = pistas[indiceActual].url;
  actualizarAudio();
}

function sonar() {
  audio.play().catch((evento) => {
    if (evento.name !== 'AbortError') {
      avisar('Pulsa Reproducir o elige un archivo de audio compatible.');
    }
  });
}

function cambiar(direccion) {
  const cola = indices();
  if (!cola.length) {
    return audio.pause();
  }
  if (azar && direccion === 1 && cola.length > 1) {
    direccion = 1 + Math.floor(Math.random() * (cola.length - 1));
  }
  const actual = cola.indexOf(indiceActual);
  cargar(cola[actual < 0 ? 0 : (actual + direccion + cola.length) % cola.length]);
  sonar();
}

export function reproductor() {
  return `
    <section class="vidrio musica" aria-label="Reproductor">
      <div class="pista">
        <img class="caratula" alt="" />
        <div class="info">
          <div class="titulo-musica">
            <a href="#/musica" id="nombre-pista"></a>
            ${boton('favorita', 'heart', 'Marcar como favorita')}
          </div>
          <span id="estilo-pista"></span>
          <input
            type="range"
            step=".1"
            min="0"
            id="progreso"
            aria-label="Posición de la pista"
          />
          <div class="tiempos">
            <span id="actual"></span>
            <span id="duracion"></span>
          </div>
        </div>
      </div>
      <div class="controles">
        ${boton('azar', 'shuffle', 'Reproducción aleatoria')}${boton(
          'anterior',
          'skip-back',
          'Anterior'
        )}
        ${boton('reproducir', 'play', 'Reproducir', 'class="play"')}${boton(
          'siguiente',
          'skip-forward',
          'Siguiente'
        )}${boton('repetir', 'repeat', 'Repetir pista')}
      </div>
    </section>
  `;
}

export function listaPistas() {
  return pistas
    .map(
      (pista, index) => `
        <button class="fila-pista" data-accion="elegir" data-indice="${index}">
          <img src="${pista.portada}" alt="" />
          <span>
            ${escaparHTML(pista.titulo)}
            <small>${pista.estilo}</small>
          </span>
          <span class="favorita">
            ${datos.favoritas.includes(pista.id) ? icono('heart') : ''}
          </span>
          ${icono('circle-play')}
        </button>
      `
    )
    .join('');
}

export function actualizarAudio() {
  if (!seleccionar('#progreso')) {
    return;
  }
  const pista = pistas[indiceActual];
  const duracion = audio.duration || pista.tiempo || 0;
  const posicion = audio.currentTime || 0;
  if (seleccionar('.caratula').getAttribute('src') !== pista.portada) {
    seleccionar('.caratula').src = pista.portada;
  }
  seleccionar('#nombre-pista').textContent = pista.titulo;
  seleccionar('#estilo-pista').textContent = pista.estilo;
  seleccionar('#actual').textContent = formato(posicion);
  seleccionar('#duracion').textContent = formato(duracion);
  const barra = seleccionar('#progreso');
  barra.max = duracion;
  barra.value = posicion;
  barra.style.setProperty('--p', (100 * posicion) / (duracion || 1) + '%');
  const control = seleccionar('[data-accion="reproducir"]');
  const txt = audio.paused ? 'Reproducir' : 'Pausar';
  if (control.dataset.estado !== txt) {
    control.dataset.estado = txt;
    control.innerHTML = icono(audio.paused ? 'play' : 'pause');
    control.title = txt;
    control.setAttribute('aria-label', txt);
  }
  for (const [accion, valor] of [
    ['azar', azar],
    ['repetir', repetir],
    ['favorita', datos.favoritas.includes(pista.id)],
  ]) {
    seleccionar('[data-accion="' + accion + '"]').setAttribute(
      'aria-pressed',
      String(valor)
    );
  }
  seleccionarTodos('.fila-pista').forEach((boton, n) =>
    boton.classList.toggle('seleccionada', n === indiceActual)
  );
}

export function accionAudio(accion, control) {
  const pista = pistas[indiceActual];
  switch (accion) {
    case 'reproducir':
      audio.paused ? sonar() : audio.pause();
      break;
    case 'anterior':
      cambiar(-1);
      break;
    case 'siguiente':
      cambiar(1);
      break;
    case 'repetir':
      repetir = !repetir;
      break;
    case 'azar':
      azar = !azar;
      break;
    case 'elegir':
      cargar(Number(control.dataset.indice));
      sonar();
      break;
    case 'favorita':
      if (datos.favoritas.includes(pista.id)) {
        datos.favoritas = datos.favoritas.filter((x) => x !== pista.id);
      } else datos.favoritas.push(pista.id);
      guardar();
      if (seleccionar('#lista-pistas')) {
        refrescarListas();
      }
      break;
  }
  actualizarAudio();
}

export function conectarAudio() {
  if (!seleccionar('#progreso')) {
    return;
  }
  actualizarAudio();
  seleccionar('#progreso').oninput = (evento) => {
    if (audio.duration) {
      audio.currentTime = Number(evento.target.value);
    }
  };
  if (!seleccionar('#volumen')) {
    return;
  }
  seleccionar('#buscar-musica').oninput = filtrarPistas;
  seleccionar('#nueva-lista').onclick = () => editarLista();
  refrescarListas();
  seleccionar('#volumen').value = audio.volume;
  seleccionar('#volumen').oninput = (evento) => {
    datos.volumen = audio.volume = Number(evento.target.value);
    guardar();
  };
  seleccionar('#locales').onchange = (evento) => {
    const seleccion = Array.from(evento.target.files);
    if (!seleccion.length) {
      return;
    }
    const inicio = pistas.length;
    for (const archivo of seleccion) {
      pistas.push({
        id: 'local-' + archivo.name + '-' + archivo.size,
        titulo: archivo.name,
        estilo: 'Archivo local',
        portada: pistas[0].portada,
        url: URL.createObjectURL(archivo),
      });
    }
    activa = -1;
    refrescarListas();
    cargar(inicio);
    sonar();
    evento.target.value = '';
  };
}
let activa = -1;

function indices() {
  const ids = activa === -2 ? datos.favoritas : datos.listas?.[activa]?.ids;
  return pistas.flatMap((pista, n) => (!ids || ids.includes(pista.id) ? [n] : []));
}

function filtrarPistas() {
  const texto = limpio(seleccionar('#buscar-musica').value);
  const cola = indices();
  const filas = seleccionarTodos('.fila-pista');
  filas.forEach(
    (control, n) =>
      (control.hidden = !cola.includes(n) || !limpio(control.textContent).includes(texto))
  );
  seleccionar('#sin-pistas').hidden = filas.some((control) => !control.hidden);
}

function refrescarListas() {
  datos.listas ??= [];
  seleccionar('#lista-pistas').innerHTML =
    listaPistas() +
    '<small id="sin-pistas">No hay pistas disponibles con esta selección.</small>';
  seleccionar('#listas').innerHTML = [
    'Todas',
    'Favoritas',
    ...datos.listas.map((l) => l.nombre),
  ]
    .map((nombre, n) => {
      const id = n === 0 ? -1 : n === 1 ? -2 : n - 2;
      return `
        <div>
          <button
            class="paisaje arte${n % 4}"
            data-lista="${id}"
            aria-pressed="${id === activa}"
          >
            <strong>${escaparHTML(nombre)}</strong>
          </button>
          ${id >= 0
            ? `
                <button data-editar-lista="${id}">Editar</button>
                <button data-borrar-lista="${id}">Eliminar</button>
              `
            : ''}
        </div>
      `;
    })
    .join('');
  for (const control of seleccionarTodos('[data-lista]')) {
    control.onclick = () => {
      activa = Number(control.dataset.lista);
      seleccionar('#buscar-musica').value = '';
      refrescarListas();
      const cola = indices();
      if (cola.length) {
        cargar(cola[0]);
        sonar();
      } else audio.pause();
    };
  }
  for (const control of seleccionarTodos('[data-editar-lista]')) {
    control.onclick = () => editarLista(Number(control.dataset.editarLista));
  }
  for (const control of seleccionarTodos('[data-borrar-lista]')) {
    control.onclick = () =>
      dialogo(
        'Eliminar lista',
        '<p>Se conservarán las pistas.</p>',
        'Eliminar',
        () => {
          datos.listas.splice(Number(control.dataset.borrarLista), 1);
          activa = -1;
          guardar();
          refrescarListas();
        },
        true
      );
  }
  filtrarPistas();
  actualizarAudio();
}

function editarLista(index) {
  const lista = datos.listas[index];
  const disponibles = [...new Map(pistas.map((pista) => [pista.id, pista.titulo]))];
  const ausentes = (lista?.ids || []).filter(
    (id) => !pistas.some((pista) => pista.id === id)
  );
  const form = dialogo(
    lista ? 'Editar lista' : 'Nueva lista',
    `
      <label>
        Nombre
        <input
          name="nombre"
          required
          maxlength="60"
          value="${escaparHTML(lista?.nombre)}"
        />
      </label>
      ${disponibles
        .map(
          ([id, t]) => `
            <label class="check">
              <input
                type="checkbox"
                value="${escaparHTML(id)}"
                ${lista?.ids.includes(id) ? 'checked' : ''}
              />
              ${escaparHTML(t)}
            </label>
          `
        )
        .join('')}
      ${ausentes.length
        ? '<small>Vuelve a añadir los archivos locales para escucharlos.</small>'
        : ''}
    `,
    'Guardar',
    ({ nombre }) => {
      const ids = [
        ...ausentes,
        ...Array.from(form.querySelectorAll('input:checked'), (control) => control.value),
      ];
      if (lista) {
        Object.assign(lista, {
          nombre,
          ids,
        });
      } else
        datos.listas.push({
          nombre,
          ids,
        });
      guardar();
      refrescarListas();
    }
  );
}
