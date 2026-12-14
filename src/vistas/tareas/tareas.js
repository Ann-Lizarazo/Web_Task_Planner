import { taskManager } from '../../../js/index.js';
import { botonEstado, botonEliminarTarea } from '../../componentes/tarjetaTarea.js';
import {
  seleccionar,
  seleccionarTodos,
  escaparHTML,
  boton,
  icono,
  titulos,
  singular,
  vacio,
  opciones,
  nuevo,
  pagina,
  fechaCorta,
  limpio,
} from '../../componentes/ui.js';
import { cifras } from '../../componentes/graficas.js';
import { estado, compararVencimiento } from '../../servicios/modelo.js';

export function fila(tarea, datos) {
  const estadoActual = estado(tarea);
  const objetivo = datos.objetivos.find((o) => o.id === tarea.objetivo);
  return `
    <article class="registro tarea ${estadoActual}" data-task-id="${escaparHTML(tarea.id)}">
      ${botonEstado(tarea)}
      <button class="detalle" data-accion="editar" data-tipo="tareas" data-id="${tarea.id}">
        <strong>${escaparHTML(tarea.titulo)}</strong>
        <small>
          ${fechaCorta(tarea.fecha)}
          ${tarea.hora}${objetivo ? ' · ' + escaparHTML(objetivo.titulo) : ''}
        </small>
      </button>
      <span class="proyecto">${escaparHTML(objetivo?.titulo || '—')}</span>
      <span class="vence">${fechaCorta(tarea.fecha)} ${tarea.hora}</span>
      <span class="prioridad">${tarea.prioridad}</span>
      <span class="estado">${singular[estadoActual]}</span>
      ${boton(
        'editar',
        'pencil',
        'Editar tarea',
        `data-tipo="tareas" data-id="${tarea.id}"`
      )}
      ${botonEliminarTarea()}
    </article>
  `;
}

export function tareas(datos, filtros) {
  const selector =
    '<div class="btn-group modo-tareas" role="group" aria-label="Vista de tareas">' +
    '<button type="button" class="btn" data-modo="tarjetas">Tarjetas</button>' +
    '<button type="button" class="btn" data-modo="lista">Lista</button></div>';
  return pagina(
    'Tareas',
    `
      <div class="filtros">
        <label class="buscar">
          ${icono('search')}
          <input
            type="search"
            aria-label="Buscar tareas"
            id="busqueda"
            placeholder="Buscar tareas"
            value="${escaparHTML(filtros.buscar)}"
          />
        </label>
        <select id="filtro" aria-label="Estado de tareas">
          ${opciones(
            Object.entries({
              ...titulos,
              todas: 'Todos los estados',
            }),
            filtros.estado
          )}
        </select>
        <select id="orden" aria-label="Ordenar por">
          ${opciones(
            [
              ['fecha', 'Por fecha'],
              ['prioridad', 'Por prioridad'],
              ['nueva', 'Más recientes'],
            ],
            filtros.orden
          )}
        </select>
      </div>
      <div id="resumen"></div>
      <div class="bloque" id="filas"></div>
    `,
    selector + nuevo('tareas', 'Nueva tarea')
  );
}

function ordenarTareas(lista, orden) {
  if (orden === 'fecha') {
    lista.sort(compararVencimiento);
  } else if (orden === 'prioridad') {
    const prioridad = {
      Alta: 1,
      Media: 2,
      Baja: 3,
    };
    lista.sort((a, b) => prioridad[a.prioridad] - prioridad[b.prioridad]);
  } else if (orden === 'nueva') {
    lista.sort((a, b) => b.creada.localeCompare(a.creada));
  }
}

function mostrarGrupo(lista, datos, tarjetas) {
  if (!lista.length) {
    return '';
  }
  if (tarjetas) {
    const contenido = taskManager.render(lista, datos);
    return `<div class="rejilla-tareas">${contenido}</div>`;
  }
  return lista.map((tarea) => fila(tarea, datos)).join('');
}

export function filtrar(datos, filtros) {
  const busqueda = limpio(filtros.buscar);
  const mostrarTodas = filtros.estado === 'todas';
  const tarjetas = filtros.modo !== 'lista';
  const lista = datos.tareas.filter((tarea) => {
    const estadoActual = estado(tarea);
    const abierta = estadoActual === 'pendiente' || estadoActual === 'activa';
    const coincideEstado = mostrarTodas || estadoActual === filtros.estado ||
      (filtros.estado === 'abiertas' && abierta);
    const texto = limpio(tarea.titulo + ' ' + tarea.descripcion);
    return coincideEstado && texto.includes(busqueda);
  });
  ordenarTareas(lista, filtros.orden);

  // Los contadores muestran el total incluso cuando hay una búsqueda activa.
  seleccionar('#resumen').innerHTML = cifras(datos.tareas);
  const grupo = filtros.estado === 'abiertas' ? 'activa' : filtros.estado;
  seleccionar('#resumen .' + grupo)?.setAttribute('aria-current', 'true');
  for (const control of seleccionarTodos('[data-modo]')) {
    control.setAttribute('aria-pressed', control.dataset.modo === filtros.modo);
  }
  const contenedor = seleccionar('#filas');
  contenedor.classList.toggle('en-tarjetas', tarjetas);
  if (lista.length === 0) {
    const mensaje = datos.tareas.length
      ? 'No hay tareas con esos filtros.'
      : 'Crea tu primera tarea para empezar.';
    contenedor.innerHTML = vacio(mensaje);
    return;
  }

  // Al elegir un estado concreto, todas las coincidencias se ven directamente.
  const visibles = lista.filter((tarea) => !mostrarTodas || !tarea.fin);
  const completadas = lista.filter((tarea) => mostrarTodas && tarea.fin);
  let contenido = '';
  if (!tarjetas && visibles.length > 0) {
    contenido = `
      <div class="columnas">
        <span>Tarea</span>
        <span>Proyecto</span>
        <span>Vencimiento</span>
        <span>Prioridad</span>
        <span>Estado</span>
      </div>
    `;
  }
  contenido += mostrarGrupo(visibles, datos, tarjetas);
  if (completadas.length > 0) {
    contenido += `
      <details>
        <summary>Completadas (${completadas.length})</summary>
        ${mostrarGrupo(completadas, datos, tarjetas)}
      </details>
    `;
  }
  contenedor.innerHTML = contenido;
}
