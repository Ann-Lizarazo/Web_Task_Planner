import {
  boton,
  escaparHTML,
  nuevo,
  pagina,
  vacio,
  fechaCorta,
} from '../../componentes/ui.js';
import { avance } from '../../componentes/avance.js';

function casillaPaso(tarea) {
  const marcado = tarea.fin ? 'checked' : '';
  return `
    <label class="check">
      <input type="checkbox" data-tarea="${tarea.id}" ${marcado}>
      ${escaparHTML(tarea.titulo)}
    </label>
  `;
}

function mostrarSiguiente(siguiente, porcentaje) {
  if (siguiente) {
    return `
      <small>Siguiente paso · ${fechaCorta(siguiente.fecha)}</small>
      ${casillaPaso(siguiente)}
    `;
  }
  if (porcentaje === 100) {
    return 'Objetivo completado';
  }
  return 'Sin pasos todavía';
}

function tarjetaObjetivo(datos, objetivo, indice) {
  const { pasos, hechos, porcentaje, siguiente } = avance(datos, objetivo);
  const atributos = `data-tipo="objetivos" data-id="${objetivo.id}"`;
  const otrosPasos = pasos.filter((paso) => paso !== siguiente);
  let lista = otrosPasos.map(casillaPaso).join('');
  if (pasos.length === 0) {
    lista = vacio('Asocia una tarea desde su formulario.');
  }
  return `
    <article class="bloque objetivo" data-fin="${porcentaje === 100}">
      <div class="paisaje arte${indice % 4}"></div>
      <div class="encabezado">
        <h2>${escaparHTML(objetivo.titulo)}</h2>
        <div class="acciones">
          ${boton('editar', 'pencil', 'Editar objetivo', atributos)}
          ${boton('eliminar', 'trash-2', 'Eliminar objetivo', atributos)}
        </div>
      </div>
      <p>${escaparHTML(objetivo.descripcion)}</p>
      <div class="encabezado">
        <span>${hechos} de ${pasos.length} completadas</span>
        <b>${porcentaje}%</b>
      </div>
      <progress max="100" value="${porcentaje}" aria-label="Progreso"></progress>
      ${mostrarSiguiente(siguiente, porcentaje)}
      <details>
        <summary>Otros pasos (${otrosPasos.length})</summary>
        ${lista}
        <button class="secundario-btn" data-accion="editar"
                data-tipo="tareas" data-objetivo="${objetivo.id}">
          Añadir tarea
        </button>
      </details>
    </article>
  `;
}

export function objetivos(datos) {
  const acciones = `
    <div class="acciones">
      <select id="mostrar-metas" aria-label="Estado de objetivos">
        <option value="">Todos</option>
        <option value="false">En curso</option>
        <option value="true">Completados</option>
      </select>
      ${nuevo('objetivos', 'Nuevo objetivo')}
    </div>
  `;
  let contenido = vacio(
    'Define tu primer objetivo y vincula las tareas que lo harán posible.'
  );
  if (datos.objetivos.length > 0) {
    const tarjetas = datos.objetivos.map((objetivo, indice) =>
      tarjetaObjetivo(datos, objetivo, indice)
    );
    contenido = `
      <div class="metas">${tarjetas.join('')}</div>
      <p id="sin-metas" hidden>Sin objetivos en este estado.</p>
    `;
  }
  return pagina('Objetivos', contenido, acciones);
}
