import { proyectos } from '../../componentes/avance.js';
import { graficas } from '../../componentes/graficas.js';
import { pagina, boton, fechaCorta, vacio, opciones } from '../../componentes/ui.js';
import { semana } from '../../servicios/modelo.js';

export function estadisticas(datos) {
  const dias = semana(datos);
  const opcionesFecha = dias.map((dia) => [dia.fecha, fechaCorta(dia.fecha)]);
  const total = dias.reduce((suma, dia) => suma + dia.minutos, 0);
  const sesiones = datos.sesiones.filter(
    (sesion) => sesion.fecha >= dias[0].fecha && sesion.fecha <= dias.at(-1).fecha
  );
  return pagina(
    'Métricas',
    `
      <p>Últimos 7 días · ${Math.floor(total / 60)} h ${total % 60} min de enfoque</p>
      ${graficas(datos, true)}
      <p class="secundario">
        La productividad muestra qué porcentaje de las tareas creadas hasta cada día estaba
        completo. Al reabrir una tarea se recalcula la serie.
      </p>
      <div class="dos-columnas">
        ${proyectos(datos)}
        <section class="bloque">
          <h2>Tiempo de enfoque</h2>
          <form id="sesion" class="filtros">
            <label>
              Día
              <select name="fecha">
                ${opciones(opcionesFecha, dias.at(-1).fecha)}
              </select>
            </label>
            <label>
              Minutos
              <input name="minutos" type="number" min="1" max="1440" required value="25" />
            </label>
            <button class="primario">Registrar sesión</button>
          </form>
          <details>
            <summary>Sesiones esta semana (${sesiones.length})</summary>
            ${sesiones
              .slice()
              .reverse()
              .map(
                (sesion) => `
                  <div class="registro">
                    ${fechaCorta(sesion.fecha)} · ${sesion.minutos} min
                    ${sesion.ejemplo ? '· Ejemplo' : ''}${boton(
                      'eliminar',
                      'trash-2',
                      'Eliminar sesión',
                      `data-tipo="sesiones" data-id="${sesion.id}"`
                    )}
                  </div>
                `
              )
              .join('') || vacio('Todavía no hay sesiones.')}
          </details>
        </section>
      </div>
    `
  );
}
