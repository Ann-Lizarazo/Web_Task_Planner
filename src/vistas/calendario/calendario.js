import { proyectos } from '../../componentes/avance.js';
import { boton, icono, cap, nuevo, pagina, vacio } from '../../componentes/ui.js';
import { fechaLocal, aFecha, compararVencimiento } from '../../servicios/modelo.js';
import { fila } from '../tareas/tareas.js';

export function moverMes(dia, salto) {
  const fecha = aFecha(dia);
  const fin = new Date(fecha.getFullYear(), fecha.getMonth() + salto + 1, 0).getDate();
  return fechaLocal(
    new Date(fecha.getFullYear(), fecha.getMonth() + salto, Math.min(fecha.getDate(), fin))
  );
}

export function calendario(datos, seleccion) {
  const fechaSeleccionada = aFecha(seleccion);
  const anio = fechaSeleccionada.getFullYear();
  const mes = fechaSeleccionada.getMonth();
  const huecos = (new Date(anio, mes, 1).getDay() + 6) % 7;
  const fin = new Date(anio, mes + 1, 0).getDate();
  let casillas =
    ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do']
      .map((nombreDia) => '<b>' + nombreDia + '</b>')
      .join('') + '<span></span>'.repeat(huecos);
  for (let numeroDia = 1; numeroDia <= fin; numeroDia++) {
    const dia = fechaLocal(new Date(anio, mes, numeroDia));
    const cuenta = datos.tareas.filter((tarea) => tarea.fecha === dia).length;
    casillas += `
      <button
        data-accion="dia"
        data-dia="${dia}"
        class="${dia === fechaLocal() ? 'hoy' : ''}"
        aria-label="${dia} · ${cuenta} tareas"
        aria-pressed="${dia === seleccion}"
      >
        ${numeroDia}${cuenta ? '<i></i>' : ''}
      </button>
    `;
  }
  const lista = datos.tareas
    .filter((tarea) => tarea.fecha === seleccion)
    .sort((a, b) => a.hora.localeCompare(b.hora));
  const abiertas = datos.tareas.filter((tarea) => !tarea.fin).sort(compararVencimiento);
  return pagina(
    'Calendario',
    `
      <details class="bloque" id="recordatorios">
        <summary>
          ${icono('bell')}Recordatorios y próximas actividades
          (${abiertas.length})${icono('chevron-down')}
        </summary>
        ${abiertas.map((tarea) => fila(tarea, datos)).join('') ||
        vacio('No hay tareas pendientes.')}
      </details>
      <div class="dos-columnas calendario">
        <div class="bloque">
          <div class="encabezado">
            ${boton('mes-anterior', 'chevron-left', 'Mes anterior')}
            <h2>
              ${cap(
                fechaSeleccionada.toLocaleDateString('es-CO', {
                  month: 'long',
                  year: 'numeric',
                })
              )}
            </h2>
            ${boton('mes-siguiente', 'chevron-right', 'Mes siguiente')}
          </div>
          <div class="dias">${casillas}</div>
        </div>
        <section class="bloque agenda">
          <div class="encabezado">
            <h2>
              ${cap(
                fechaSeleccionada.toLocaleDateString('es-CO', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })
              )}
            </h2>
            ${nuevo('tareas', 'Nueva tarea')}
          </div>
          ${lista.map((tarea) => fila(tarea, datos)).join('') ||
          vacio('Este día está libre.')}
        </section>
      </div>
      ${proyectos(datos)}
    `,
    '<button class="secundario-btn" data-accion="hoy">Hoy</button>'
  );
}
