import { escaparHTML, boton, icono, fechaCorta, singular } from './ui.js';
import { estado } from '../servicios/modelo.js';

export function botonEliminarTarea() {
  return `
    <button type="button" class="delete-button" data-accion="eliminar">
      ${icono('trash-2')}
      <span>Eliminar</span>
    </button>
  `;
}

export function botonEstado(tarea) {
  const accion = tarea.fin ? 'Reabrir' : 'Completar';
  return `
    <button
      type="button"
      class="done-button alternar-tarea"
      data-accion="alternar-tarea"
      data-tarea="${escaparHTML(tarea.id)}"
      aria-label="${accion} ${escaparHTML(tarea.titulo)}"
      aria-pressed="${Boolean(tarea.fin)}"
      title="${accion} tarea"
    >
      <span class="marca-estado" aria-hidden="true">${tarea.fin ? '✓' : ''}</span>
      <span class="texto-estado">${accion}</span>
    </button>
  `;
}

export function tarjetaTarea(tarea, datos) {
  const estadoActual = estado(tarea);
  const proyecto = datos.objetivos.find((objetivo) => objetivo.id === tarea.objetivo);
  const titulo = escaparHTML(tarea.titulo);
  const atributos = `data-tipo="tareas" data-id="${escaparHTML(tarea.id)}"`;
  return `
    <article class="card tarjeta-tarea ${estadoActual}"
             data-task-id="${escaparHTML(tarea.id)}" aria-label="${titulo}">
      <div class="card-body">
        <div class="encabezado">
          <span class="badge rounded-pill">${singular[estadoActual]}</span>
          <span class="prioridad">Prioridad ${escaparHTML(tarea.prioridad)}</span>
        </div>
        <h2 class="card-title">
          <button type="button" data-accion="editar" ${atributos}>${titulo}</button>
        </h2>
        ${proyecto ? `<small>${escaparHTML(proyecto.titulo)}</small>` : ''}
        ${tarea.descripcion
          ? `<p class="card-text">${escaparHTML(tarea.descripcion)}</p>`
          : ''}
        ${botonEstado(tarea)}
      </div>
      <footer class="card-footer">
        <time datetime="${tarea.fecha}${tarea.hora ? 'T' + tarea.hora : ''}">
          ${fechaCorta(tarea.fecha)}${tarea.hora ? ' · ' + tarea.hora : ''}
        </time>
        ${boton('editar', 'pencil', 'Editar tarea', atributos)}
        ${botonEliminarTarea()}
      </footer>
    </article>
  `;
}
