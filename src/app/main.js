import { buscar } from '../componentes/buscador.js';
import { inicio, actualizarReloj } from '../vistas/inicio/inicio.js';
import { tareas, filtrar } from '../vistas/tareas/tareas.js';
import { calendario, moverMes } from '../vistas/calendario/calendario.js';
import { objetivos } from '../vistas/objetivos/objetivos.js';
import { notas, conectarNotas, seleccionarNota } from '../vistas/notas/notas.js';
import { estadisticas } from '../vistas/estadisticas/estadisticas.js';
import { musica } from '../vistas/musica/musica.js';
import { ajustes, configurar, apariencia } from '../vistas/ajustes/ajustes.js';
import {
  seleccionar,
  seleccionarTodos,
  escaparHTML,
  boton,
  icono,
  titulos,
  avisar,
  dialogo,
} from '../componentes/ui.js';
import { editar, eliminar, quitarEjemplos } from '../componentes/formularios.js';
import { ajustarGraficas } from '../componentes/graficas.js';
import { completar, fechaLocal, estado } from '../servicios/modelo.js';
import { leer, guardar, validar, soloSesion } from '../servicios/almacenamiento.js';
import { aplicarTema, cargarTemas, temas } from '../servicios/temas.js';
import { prepararAudio, conectarAudio, accionAudio } from '../servicios/audio.js';
import { crearSincronizadorTareas } from '../servicios/api.js';

const vistas = {
  inicio: ['Inicio', 'house', inicio],
  tareas: ['Tareas', 'square-check-big', tareas],
  calendario: ['Calendario', 'calendar-days', calendario],
  objetivos: ['Objetivos', 'target', objetivos],
  notas: ['Notas', 'notebook-pen', notas],
  estadisticas: ['Métricas', 'chart-no-axes-column-increasing', estadisticas],
  musica: ['Música', 'music', musica],
  ajustes: ['Configuración', 'settings', ajustes],
};
import {
  taskManager,
  conectarTareasGuardadas,
  cargarTareasGuardadas,
  actualizarCampos,
  confirmarEliminacion,
  conectarBotonesDeEstado,
} from '../../js/index.js';

const datos = leer();
const sincronizador = crearSincronizadorTareas({
  alError: () => avisar('No se pudo conectar con la API. Tus tareas siguen guardadas en este navegador.'),
});
taskManager.sincronizarApi = () => sincronizador.programar();
taskManager.eliminarApi = (tarea) => sincronizador.eliminar(tarea);
conectarTareasGuardadas(datos, persistir, dibujar);
cargarTareasGuardadas(datos);
let ruta = 'inicio';
let dia = fechaLocal();
const filtros = {
  estado: 'todas',
  buscar: '',
  orden: 'fecha',
  modo: 'tarjetas',
};

function persistir() {
  // Al eliminar registros, la lista puede haber cambiado de referencia.
  taskManager.tasks = datos.tareas;
  datos.currentId = taskManager.currentId;
  const guardado = guardar(datos);
  if (!guardado) {
    avisar('No se pudo guardar. Exporta tus datos desde Ajustes antes de cerrar.');
  }
  return guardado;
}

function actualizar(mensaje) {
  const guardado = persistir();
  dibujar();
  if (guardado && mensaje) {
    avisar(mensaje);
  }
}

function cabecera() {
  const partes = datos.nombre.trim().split(/\s+/);
  const iniciales = (
    partes[0][0] + (partes.length > 1 ? partes.at(-1)[0] : '')
  ).toUpperCase();
  seleccionar('#cabecera').innerHTML = `
    ${boton(
      'menu',
      'menu',
      'Abrir menú',
      'id="abrir-menu" aria-expanded="false" aria-controls="menu"'
    )}
    <a href="#/inicio" class="marca">
      <img src="./assets/iconos/dragon-aethris.png" alt="" />
      AETHRIS
    </a>
    <div class="cuenta">
      <button
        data-accion="perfil"
        class="perfil"
        aria-expanded="false"
        aria-controls="opciones-perfil"
        aria-label="Perfil de ${escaparHTML(datos.nombre)}"
      >
        <b>${escaparHTML(iniciales)}</b>
        <span>${escaparHTML(datos.nombre)}</span>
        ${icono('chevron-down')}
      </button>
      <div id="opciones-perfil" class="vidrio" hidden>
        <button data-accion="buscar">
          ${icono('search')}Buscar
          <small>Ctrl + K</small>
        </button>
        <a href="#/calendario/agenda">${icono('bell')}Recordatorios</a>
        <a href="#/ajustes">${icono('settings')}Ajustes del perfil</a>
      </div>
    </div>
  `;
  seleccionar('#menu').innerHTML = Object.entries(vistas)
    .map(
      ([claveVista, [texto, iconoVista]]) => `
        <a
          href="#/${claveVista}"
          aria-label="${texto}"
          ${ruta === claveVista ? 'aria-current="page"' : ''}
        >
          ${icono(iconoVista)}
          <span>${texto}</span>
        </a>
      `
    )
    .join('');
}

function conectarObjetivos() {
  const filtro = seleccionar('#mostrar-metas');
  filtro.value = filtros.metas || '';
  filtro.onchange = () => {
    filtros.metas = filtro.value;
    for (const card of seleccionarTodos('.objetivo')) {
      card.hidden = !!filtro.value && card.dataset.fin !== filtro.value;
    }
    if (seleccionar('#sin-metas')) {
      seleccionar('#sin-metas').hidden = !!seleccionar('.objetivo:not([hidden])');
    }
  };
  filtro.onchange();
}

function conectarTareas() {
  const tasksList = document.querySelector('#filas');
  conectarBotonesDeEstado(tasksList, cambiarEstadoTarea);
  filtrar(datos, filtros);
  seleccionar('#busqueda').oninput = (evento) => {
    filtros.buscar = evento.target.value;
    filtrar(datos, filtros);
  };
  seleccionar('#filtro').onchange = (evento) => {
    filtros.estado = evento.target.value;
    history.replaceState(null, '', '#/tareas/' + filtros.estado);
    filtrar(datos, filtros);
  };
  for (const control of seleccionarTodos('[data-modo]')) {
    control.onclick = () => {
      filtros.modo = control.dataset.modo;
      filtrar(datos, filtros);
    };
  }
  seleccionar('#orden').onchange = (evento) => {
    filtros.orden = evento.target.value;
    filtrar(datos, filtros);
  };
}

function conectarAjustes() {
  configurar(datos, persistir);
  seleccionar('#perfil').onsubmit = (evento) => {
    evento.preventDefault();
    const nombre = evento.target.elements.nombre.value.trim();
    if (!nombre) {
      return avisar('Escribe tu nombre.');
    }
    datos.nombre = nombre;
    actualizar('Nombre actualizado');
  };
  seleccionar('#importar').onchange = importar;
}

// Cada vista crea su HTML antes de conectar sus controles.
function dibujar() {
  const [titulo, , render] = vistas[ruta];
  document.title = titulo + ' · AETHRIS';
  cabecera();
  seleccionar('#contenido').innerHTML = render(
    datos,
    ruta === 'calendario' ? dia : filtros
  );
  apariencia(datos);
  if (ruta === 'notas') {
    conectarNotas(datos, persistir, dibujar);
  }
  if (ruta === 'objetivos') {
    conectarObjetivos();
  }
  ajustarGraficas(datos);
  actualizarReloj();
  if (ruta === 'calendario') {
    conectarBotonesDeEstado(seleccionar('#contenido .pagina'), cambiarEstadoTarea);
  }
  if (ruta === 'calendario' && location.hash.endsWith('/agenda')) {
    seleccionar('#recordatorios').open = true;
  }
  conectarAudio();
  if (ruta === 'tareas') {
    conectarTareas();
  }
  if (ruta === 'estadisticas') {
    seleccionar('#sesion').onsubmit = (evento) => {
      evento.preventDefault();
      const { fecha, minutos } = Object.fromEntries(new FormData(evento.target));
      const registrados = datos.sesiones
        .filter((sesion) => sesion.fecha === fecha)
        .reduce((n, sesion) => n + sesion.minutos, 0);
      if (registrados + Number(minutos) > 1440) {
        return avisar('El tiempo diario no puede superar las 24 horas.');
      }
      datos.sesiones.push({
        fecha,
        minutos: Number(minutos),
        id: crypto.randomUUID(),
      });
      actualizar('Sesión registrada');
    };
  }
  if (ruta === 'ajustes') {
    conectarAjustes();
  }
}

function navegar(esInicio = false) {
  if (location.hash === '#contenido') {
    seleccionar('#contenido').focus();
    history.replaceState(null, '', '#/' + ruta);
    return;
  }
  const [, pagina, filtro] = location.hash.split('/');
  ruta = Object.hasOwn(vistas, pagina) ? pagina : 'inicio';
  if (!pagina || ruta !== pagina) {
    history.replaceState(null, '', '#/inicio');
  }
  filtros.estado = Object.hasOwn(titulos, filtro) ? filtro : 'todas';
  filtros.buscar = '';
  if (seleccionar('#modal').open) {
    seleccionar('#modal').close();
  }
  abrirMenu(false);
  if (esInicio) {
    taskManager.render();
  } else {
    dibujar();
  }
  window.scrollTo(0, 0);
  seleccionar('#contenido').focus({
    preventScroll: true,
  });
}

function mostrarPerfil(abrir) {
  seleccionar('#opciones-perfil').hidden = !abrir;
  seleccionar('.perfil').setAttribute('aria-expanded', String(abrir));
}

function abrirMenu(abrir) {
  seleccionar('#menu').classList.toggle('abierto', abrir);
  seleccionar('#abrir-menu')?.setAttribute('aria-expanded', String(abrir));
}

function exportar() {
  const blob = new Blob([JSON.stringify(datos, null, 2)], {
    type: 'application/json',
  });
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(blob);
  enlace.download = 'planifica-' + fechaLocal() + '.json';
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
}

async function importar(evento) {
  const archivo = evento.target.files[0];
  evento.target.value = '';
  if (!archivo) {
    return;
  }
  try {
    if (archivo.size > 8000000) {
      throw new Error();
    }
    const copia = JSON.parse(await archivo.text());
    if (!validar(copia)) {
      throw new Error();
    }
    dialogo(
      'Importar copia',
      `<p>Esta copia contiene ${copia.tareas.length} tareas. Se reemplazarán los datos actuales del navegador. ¿Continuar?</p>`,
      'Importar',
      () => {
        if (guardar(copia)) {
          location.reload();
        } else avisar('No hay espacio para importar. Tus datos siguen intactos.');
      },
      true
    );
  } catch {
    avisar('El archivo no es una copia válida de AETHRIS.');
  }
}

// Los botones indican su acción con el atributo data-accion.
document.addEventListener('click', (evento) => {
  const control = evento.target.closest('[data-accion]');
  if (!control || control.dataset.accion !== 'menu') {
    abrirMenu(false);
  }
  if (control?.dataset.accion !== 'perfil') {
    mostrarPerfil(false);
  }
  if (!control) {
    return;
  }
  const atributos = control.dataset;
  switch (atributos.accion) {
    case 'perfil':
      mostrarPerfil(seleccionar('#opciones-perfil').hidden);
      break;
    case 'buscar':
      buscar(datos);
      break;
    case 'resultado':
      seleccionar('#modal').close();
      editar(datos, atributos, fechaLocal(), actualizar);
      break;
    case 'menu':
      abrirMenu(!seleccionar('#menu').classList.contains('abierto'));
      break;
    case 'cerrar':
      seleccionar('#modal').close();
      break;
    case 'alternar-tarea':
      // La lista ya gestionó este clic.
      return;
    case 'editar':
      editar(datos, atributos, ruta === 'calendario' ? dia : fechaLocal(), (mensaje) => {
        if (atributos.tipo === 'notas') {
          seleccionarNota(atributos.id || datos.notas[0].id);
        }
        if (atributos.tipo === 'objetivos') {
          filtros.metas = '';
        }
        actualizar(mensaje);
      });
      break;
    case 'eliminar':
      if (control.classList.contains('delete-button')) {
        confirmarEliminacion(control);
      } else {
        eliminar(datos, atributos, actualizar);
      }
      break;
    case 'dia':
      dia = atributos.dia;
      dibujar();
      break;
    case 'mes-anterior':
      dia = moverMes(dia, -1);
      dibujar();
      break;
    case 'mes-siguiente':
      dia = moverMes(dia, 1);
      dibujar();
      break;
    case 'hoy':
      dia = fechaLocal();
      dibujar();
      break;
    case 'fijar': {
      const nota = datos.notas.find((n) => n.id === atributos.id);
      nota.fijada = !nota.fijada;
      nota.ejemplo = false;
      actualizar();
      break;
    }
    case 'tema':
      datos.variante = atributos.variante || '';
      delete datos.acento;
      datos.tema = atributos.tema;
      aplicarTema(datos.tema);
      actualizar('Tema aplicado');
      break;
    case 'limpiar':
      quitarEjemplos(datos, actualizar);
      break;
    case 'exportar':
      exportar();
      break;
    default:
      accionAudio(atributos.accion, control);
  }
});

function cambiarEstadoTarea(tarea) {
  const id = tarea.id;

  completar(tarea, !tarea.fin);
  actualizarCampos(tarea);
  tarea.ejemplo = false;
  const guardado = taskManager.save();
  taskManager.render();
  if (guardado) {
    avisar(tarea.fin ? 'Tarea completada' : 'Tarea reabierta');
  }

  // Al cambiar de grupo, la tarea puede quedar dentro de una sección cerrada.
  const control = seleccionar('[data-tarea="' + id + '"]');
  if (!control) {
    seleccionar('#filtro')?.focus();
    return;
  }

  if (ruta === 'tareas') {
    const grupo = control.closest('details');
    if (grupo) {
      grupo.open = true;
    }
    control.focus();
  } else {
    control.focus({ preventScroll: true });
  }
}

// Los pasos de Objetivos conservan sus casillas.
document.addEventListener('change', (evento) => {
  const id = evento.target.dataset.tarea;
  if (id) {
    const tarea = taskManager.getTaskById(id) || taskManager.getTaskById(Number(id));
    if (tarea) {
      cambiarEstadoTarea(tarea);
    }
  }
});

document.addEventListener('keydown', (evento) => {
  if (evento.key === 'Escape') {
    abrirMenu(false);
    mostrarPerfil(false);
  }
  if (
    (evento.ctrlKey || evento.metaKey) &&
    evento.key.toLowerCase() === 'k' &&
    !seleccionar('#modal').open
  ) {
    evento.preventDefault();
    mostrarPerfil(false);
    buscar(datos);
  }
});
window.addEventListener('hashchange', navegar);
await cargarTemas();
if (!temas.some((tema) => tema.id === datos.tema)) {
  datos.tema = temas[0].id;
}
aplicarTema(datos.tema);
prepararAudio(datos, persistir);
navegar(true);
void sincronizador.iniciar(datos, taskManager, persistir, () => {
  if (seleccionar('#modal').open) {
    return;
  }
  if (document.activeElement?.matches('input, textarea, select')) {
    return;
  }
  dibujar();
});
if (soloSesion()) {
  avisar('No se pudo acceder a tus datos. Los cambios solo durarán esta sesión.');
}
let anterior = fechaLocal();
let ultimaCuenta = resumenVencidas();

function resumenVencidas() {
  return datos.tareas.filter((tarea) => estado(tarea) === 'vencida').length;
}

function comprobarHora() {
  actualizarReloj();
  const hoy = fechaLocal();
  const vencidas = resumenVencidas();
  if (!seleccionar('#modal').open) {
    if (
      ruta === 'inicio' &&
      (anterior !== hoy ||
        Number(seleccionar('.cifra.vencida b')?.textContent) !== vencidas)
    ) {
      dibujar();
    }
    if (ultimaCuenta !== vencidas || anterior !== hoy) {
      if (ruta === 'tareas') {
        filtrar(datos, filtros);
      }
      if (
        ['calendario', 'objetivos', 'estadisticas'].includes(ruta) &&
        !document.activeElement.matches('input,select,textarea')
      ) {
        dibujar();
      }
      ultimaCuenta = vencidas;
    }
    anterior = hoy;
  }
}
setInterval(comprobarHora, 15000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    comprobarHora();
  }
});

