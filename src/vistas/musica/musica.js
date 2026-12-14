import { listaPistas, reproductor } from '../../servicios/audio.js';
import { pagina, icono } from '../../componentes/ui.js';

export function musica() {
  return pagina(
    'Música',
    `
      <div class="dos-columnas">
        <div>
          ${reproductor()}
          <label class="volumen">
            ${icono('volume-2')} Volumen
            <input type="range" id="volumen" min="0" max="1" step=".01" />
          </label>
        </div>
        <div class="bloque">
          <h2>A continuación</h2>
          <div id="lista-pistas">${listaPistas()}</div>
          <label class="archivo">
            ${icono('file-audio')}Añadir audio local
            <input type="file" multiple accept="audio/*" id="locales" />
          </label>
          <p class="secundario">
            Los archivos locales se reproducen durante esta sesión y permanecen en tu
            dispositivo.
          </p>
        </div>
      </div>
      <div class="encabezado">
        <h2>Mis listas</h2>
        <button class="secundario-btn" id="nueva-lista">+ Nueva lista</button>
      </div>
      <div class="listas" id="listas"></div>
    `,
    '<input type="search" aria-label="Buscar música" placeholder="Buscar música" id="buscar-musica">'
  );
}
