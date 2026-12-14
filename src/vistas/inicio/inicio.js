import { cifras, graficas } from '../../componentes/graficas.js';
import { cap, escaparHTML, seleccionar } from '../../componentes/ui.js';
import { frases } from '../../datos/frases.js';
import { reproductor } from '../../servicios/audio.js';
import { pad, fechaLocal } from '../../servicios/modelo.js';

export function bienvenida(datos) {
  const frase = frases[0];
  const nombre = datos.nombre.trim().split(/\s+/)[0];
  return `
    <div class="vidrio bienvenida">
      <div class="saludo">
        <h1 class="${nombre.length > 7 ? 'largo' : ''}">Hola, ${escaparHTML(nombre)}.</h1>
        <div class="reloj">
          <div>
            <b id="hora"></b>
            <span id="periodo"></span>
          </div>
          <time id="fecha"></time>
        </div>
      </div>
      <p>${frase}</p>
    </div>
  `;
}

export function actualizarReloj() {
  if (!seleccionar('#hora')) {
    return;
  }
  const ahora = new Date();
  seleccionar('#hora').textContent =
    pad(ahora.getHours() % 12 || 12) + ':' + pad(ahora.getMinutes());
  seleccionar('#periodo').textContent = ahora.getHours() < 12 ? 'a. m.' : 'p. m.';
  seleccionar('#fecha').textContent = cap(
    ahora.toLocaleDateString('es-CO', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  );
  seleccionar('#fecha').dateTime = fechaLocal(ahora);
}

export const inicio = (datos) => `
  <div class="inicio">
    <div class="portada">${bienvenida(datos)}${reproductor()}</div>
    ${cifras(datos.tareas)}${graficas(datos)}
  </div>
`;
