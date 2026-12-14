import {
  escaparHTML,
  boton,
  pagina,
  nuevo,
  vacio,
  fechaCorta,
  limpio,
  seleccionar,
  seleccionarTodos,
  opciones,
} from '../../componentes/ui.js';
import { fechaLocal } from '../../servicios/modelo.js';

let seleccion = '';
let consulta = '';

function botonNota(nota, seleccionada, datos) {
  const proyecto = datos.objetivos.find((objetivo) => objetivo.id === nota.proyecto);
  const detalles = [];
  if (nota.fijada) {
    detalles.push('Fijada');
  }
  if (proyecto) {
    detalles.push(proyecto.titulo);
  }
  detalles.push(fechaCorta(nota.fecha));
  return `
    <button data-nota="${nota.id}" aria-pressed="${nota === seleccionada}">
      <strong>${escaparHTML(nota.titulo)}</strong>
      <small>${escaparHTML(detalles.join(' · '))}</small>
    </button>
  `;
}

export function notas(datos) {
  const lista = [...datos.notas].sort(
    (primera, segunda) => Number(segunda.fijada) - Number(primera.fijada)
  );
  const notaActual = lista.find((registro) => registro.id === seleccion) || lista[0];
  const acciones = `
    <div class="acciones">
      <input
        type="search"
        id="buscar-notas"
        placeholder="Buscar notas"
        aria-label="Buscar notas"
        value="${escaparHTML(consulta)}"
      />
      ${nuevo('notas', 'Nueva nota')}
    </div>
  `;
  if (!notaActual) {
    return pagina('Notas', vacio('Guarda aquí tus ideas y reflexiones.'), acciones);
  }
  const atributos = `data-tipo="notas" data-id="${notaActual.id}"`;
  return pagina(
    'Notas',
    `
      <div class="dividido">
        <aside class="bloque">
          <h2>Mis notas</h2>
          ${lista.map((registro) => botonNota(registro, notaActual, datos)).join('')}
          <small id="sin-notas" hidden>Sin resultados</small>
        </aside>
        <section class="bloque editor">
          <div class="encabezado">
            <div class="acciones">
              <button data-marca="**" title="Negrita"><b>B</b></button>
              <button data-marca="_" title="Cursiva"><i>I</i></button>
              <button data-marca="☐ " title="Casilla">☐</button>
              <button id="vista-nota">Vista previa</button>
            </div>
            <div class="acciones">
              ${boton(
                'fijar',
                notaActual.fijada ? 'pin-off' : 'pin',
                notaActual.fijada ? 'Desfijar' : 'Fijar',
                atributos
              )}${boton('editar', 'pencil', 'Editar nota', atributos)}${boton(
                'eliminar',
                'trash-2',
                'Eliminar nota',
                atributos
              )}
            </div>
          </div>
          <div class="paisaje arte0"></div>
          <h2>${escaparHTML(notaActual.titulo)}</h2>
          <select id="grupo-nota" aria-label="Proyecto de la nota">
            ${opciones(
              [['', 'Sin proyecto'], ...datos.objetivos.map((o) => [o.id, o.titulo])],
              notaActual.proyecto
            )}
          </select>
          <textarea id="cuerpo-nota" aria-label="Contenido" maxlength="5000" rows="8">
${escaparHTML(notaActual.texto)}</textarea
          >
          <div hidden id="lectura"></div>
          <small id="guardado">Guardado automático</small>
        </section>
      </div>
    `,
    acciones
  );
}

export function seleccionarNota(id) {
  seleccion = id;
  consulta = '';
}

export function conectarNotas(datos, guardar, dibujar) {
  const area = seleccionar('#cuerpo-nota');
  if (!area) {
    return;
  }
  const buscar = seleccionar('#buscar-notas');
  const nota = (id) => datos.notas.find((registro) => registro.id === id);
  const notaActual = nota(seleccionar('[data-nota][aria-pressed=true]').dataset.nota);
  seleccion = notaActual.id;
  buscar.oninput = () => {
    consulta = buscar.value;
    for (const control of seleccionarTodos('[data-nota]')) {
      const registro = nota(control.dataset.nota);
      const proyecto = datos.objetivos.find((o) => o.id === registro.proyecto);
      control.hidden = !limpio(
        [registro.titulo, registro.texto, proyecto?.titulo].join(' ')
      ).includes(limpio(consulta));
    }
    seleccionar('#sin-notas').hidden = !!seleccionar('[data-nota]:not([hidden])');
  };
  buscar.oninput();
  for (const control of seleccionarTodos('[data-nota]')) {
    control.onclick = () => {
      seleccion = control.dataset.nota;
      dibujar();
    };
  }
  area.oninput = seleccionar('#grupo-nota').onchange = () => {
    Object.assign(notaActual, {
      texto: area.value,
      proyecto: seleccionar('#grupo-nota').value,
      ejemplo: false,
      fecha: fechaLocal(),
    });
    seleccionar('#guardado').textContent = guardar() ? 'Cambios guardados' : 'Sin guardar';
    seleccionar('[data-nota][aria-pressed=true] small').textContent = [
      notaActual.fijada ? 'Fijada' : '',
      datos.objetivos.find((o) => o.id === notaActual.proyecto)?.titulo,
      fechaCorta(notaActual.fecha),
    ]
      .filter(Boolean)
      .join(' · ');
  };
  const lectura = seleccionar('#lectura');
  for (const control of seleccionarTodos('[data-marca]')) {
    control.onclick = () => {
      const marca = control.dataset.marca;
      const inicio = area.selectionStart;
      const z = area.selectionEnd;
      const fin = marca === '☐ ' ? '' : marca;
      if (area.value.length + marca.length + fin.length > 5000) {
        return;
      }
      area.setRangeText(marca + area.value.slice(inicio, z) + fin, inicio, z);
      area.focus();
      area.setSelectionRange(inicio + marca.length, z + marca.length);
      area.oninput();
    };
  }
  seleccionar('#vista-nota').onclick = (evento) => {
    area.hidden = !area.hidden;
    lectura.hidden = !area.hidden;
    for (const control of seleccionarTodos('[data-marca]')) {
      control.disabled = area.hidden;
    }
    evento.currentTarget.textContent = area.hidden ? 'Escribir' : 'Vista previa';
    lectura.innerHTML = escaparHTML(area.value)
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/_([^_]+)_/g, '<i>$1</i>')
      .replace(
        /[☐☑]/g,
        (marca) =>
          '<input type="checkbox" aria-label="Paso de nota" ' +
          (marca === '☑' ? 'checked' : '') +
          '>'
      );
  };
  lectura.onchange = (evento) => {
    let i = 0;
    const index = seleccionarTodos('#lectura input').indexOf(evento.target);
    area.value = area.value.replace(/[☐☑]/g, (marca) =>
      i++ === index ? (evento.target.checked ? '☑' : '☐') : marca
    );
    area.oninput();
  };
}
