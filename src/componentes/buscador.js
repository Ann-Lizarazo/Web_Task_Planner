import { seleccionar, escaparHTML, boton, limpio, vacio } from './ui.js';

export function buscar(datos) {
  const modal = seleccionar('#modal');
  modal.innerHTML = `
    <div class="encabezado">
      <h2 id="titulo-dialogo">Buscar</h2>
      ${boton('cerrar', 'x', 'Cerrar')}
    </div>
    <label class="bloque">
      Tareas, notas y objetivos
      <input
        type="search"
        id="consulta"
        autocomplete="off"
        placeholder="Escribe una palabra"
      />
    </label>
    <div id="resultados" class="galeria-resultados"></div>
  `;
  modal.showModal();
  const input = seleccionar('#consulta');
  function pintar() {
    const consulta = limpio(input.value);
    let html = '';
    for (const [tipo, titulo] of [
      ['tareas', 'Tarea'],
      ['notas', 'Nota'],
      ['objetivos', 'Objetivo'],
    ]) {
      const lista = datos[tipo].filter((registro) =>
        limpio(
          registro.titulo + ' ' + (registro.texto || registro.descripcion || '')
        ).includes(consulta)
      );
      html += lista
        .map(
          (registro) => `
            <button
              type="button"
              data-accion="resultado"
              data-tipo="${tipo}"
              data-id="${registro.id}"
            >
              <small>${titulo}</small>
              ${escaparHTML(registro.titulo)}
            </button>
          `
        )
        .join('');
    }
    seleccionar('#resultados').innerHTML =
      html || vacio('No se encontraron coincidencias.');
  }
  input.oninput = pintar;
  input.onkeydown = (evento) => {
    if (evento.key === 'Enter') {
      evento.preventDefault();
      seleccionar('#resultados button')?.click();
    }
  };
  pintar();
  input.focus();
}
