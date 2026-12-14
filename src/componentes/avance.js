import { compararVencimiento } from '../servicios/modelo.js';
import { escaparHTML, vacio } from './ui.js';

export function avance(datos, objetivo) {
  const pasos = datos.tareas.filter((tarea) => tarea.objetivo === objetivo.id);
  const pendientes = pasos.filter((tarea) => !tarea.fin).sort(compararVencimiento);
  const hechos = pasos.length - pendientes.length;
  return {
    pasos,
    hechos,
    siguiente: pendientes[0],
    porcentaje: Math.round((100 * hechos) / (pasos.length || 1)),
  };
}

export function proyectos(datos) {
  let lista = '';
  for (const objetivo of datos.objetivos) {
    const { porcentaje, hechos, pasos } = avance(datos, objetivo);
    const titulo = escaparHTML(objetivo.titulo);
    lista += `
      <div>
        <div class="encabezado">
          <strong>${titulo}</strong>
          <small>${hechos} de ${pasos.length} · ${porcentaje}%</small>
        </div>
        <progress aria-label="${titulo}" max="100" value="${porcentaje}"></progress>
      </div>
    `;
  }

  if (!lista) lista = vacio('Crea un objetivo para seguir tu avance.');
  return `
    <section class="bloque">
      <div class="encabezado">
        <h2>Avance por proyecto</h2>
        <a href="#/objetivos">Objetivos →</a>
      </div>
      ${lista}
    </section>
  `;
}
