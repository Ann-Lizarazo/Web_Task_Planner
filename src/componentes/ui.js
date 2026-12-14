export const seleccionar = (selector) => document.querySelector(selector);

export const seleccionarTodos = (selector) => [...document.querySelectorAll(selector)];

// Los títulos y las notas pueden contener caracteres especiales de HTML.
export function escaparHTML(valor) {
  const entidades = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return String(valor ?? '').replace(/[&<>"']/g, (caracter) => entidades[caracter]);
}

export const icono = (id) =>
  `<svg class="icono" aria-hidden="true"><use href="./assets/iconos/iconos.svg#${id}"></use></svg>`;

export const boton = (accion, icon, nombre, extra = '') => `
  <button
    type="button"
    data-accion="${accion}"
    aria-label="${escaparHTML(nombre)}"
    title="${escaparHTML(nombre)}"
    ${extra}
  >
    ${icono(icon)}
  </button>
`;

export const vacio = (msg) => `<p class="vacio">${msg}</p>`;

export const opciones = (lista, valor) =>
  lista
    .map(
      ([codigo, nombre]) =>
        `<option value="${escaparHTML(codigo)}" ${codigo === valor ? 'selected' : ''}>${escaparHTML(nombre)}</option>`
    )
    .join('');

export const opcionesTexto = (valores, actual) =>
  opciones(
    valores.map((valor) => [valor, valor]),
    actual
  );

export const titulos = {
  todas: 'Tareas totales',
  abiertas: 'Abiertas a tiempo',
  pendiente: 'Por hacer',
  hecha: 'Completadas',
  activa: 'En progreso',
  vencida: 'Vencidas',
};

export const singular = {
  hecha: 'Completada',
  pendiente: 'Por hacer',
  activa: 'En progreso',
  vencida: 'Vencida',
};

export const fechaCorta = (fecha) =>
  new Date(fecha + 'T12:00:00').toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export const cap = (s) => s[0].toUpperCase() + s.slice(1);

export const limpio = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export function pagina(nombre, contenido, accion = '') {
  return `
    <div class="pagina vidrio">
      <div class="encabezado">
        <h1>${nombre}</h1>
        ${accion}
      </div>
      ${contenido}
    </div>
  `;
}

export function nuevo(tipo, nombre) {
  return `
    <button class="primario" data-accion="editar" data-tipo="${tipo}">
      ${icono('plus')}${nombre}
    </button>
  `;
}
let espera;

export function avisar(mensaje) {
  const aviso = seleccionar('#aviso');
  clearTimeout(espera);
  aviso.hidden = false;
  aviso.textContent = mensaje;
  espera = setTimeout(() => (aviso.hidden = true), 3800);
}

export function dialogo(
  titulo,
  campos,
  aceptar,
  accion,
  destructivo = false,
  validar = null
) {
  const modal = seleccionar('#modal');
  modal.innerHTML = `
    <form>
      <div class="encabezado">
        <h2 id="titulo-dialogo">${escaparHTML(titulo)}</h2>
        ${boton('cerrar', 'x', 'Cerrar')}
      </div>
      ${campos}
      <div class="acciones">
        <button data-accion="cerrar" type="button">Cancelar</button>
        <button type="submit" class="primario">${aceptar}</button>
      </div>
    </form>
  `;
  modal.showModal();
  const form = modal.querySelector('form');
  const leerCampos = () => Object.fromEntries(new FormData(form));
  let enviado = false;
  if (validar) {
    form.noValidate = true;
    form.oninput = () => {
      if (enviado) {
        validar(form, leerCampos(), false);
      }
    };
  }
  form.onsubmit = (evento) => {
    evento.preventDefault();
    enviado = true;
    const values = leerCampos();
    if (validar && !validar(form, values)) {
      return;
    }
    for (const field of form.querySelectorAll('[required]')) {
      if (!field.value.trim()) {
        field.setCustomValidity('Escribe un valor válido.');
        field.reportValidity();
        field.oninput = () => field.setCustomValidity('');
        return;
      }
    }
    for (const key in values) values[key] = values[key].trim();
    modal.close();
    accion(values);
  };
  const foco = destructivo
    ? form.querySelector('[data-accion=cerrar]')
    : form.querySelector('input,textarea,select');
  foco?.focus();
  return form;
}

// Mantener los nombres usados por versiones anteriores.
export { escaparHTML as esc, seleccionar as q, seleccionarTodos as all };
