const texto = (valor) => (typeof valor === 'string' ? valor.trim() : '');

function fechaValida(valor) {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(valor)) {
    return false;
  }
  const fecha = new Date(valor + 'T00:00:00Z');
  return Number.isFinite(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

// Un mensaje por campo permite corregir varios errores en un solo intento.
export function validFormFieldInput(data) {
  const errores = {};
  if (!texto(data.titulo)) {
    errores.titulo = 'Escribe el nombre de la tarea.';
  } else if (data.titulo.length > 100) {
    errores.titulo = 'El nombre admite hasta 100 caracteres.';
  }
  if (!texto(data.descripcion)) {
    errores.descripcion = 'Escribe una descripción.';
  } else if (data.descripcion.length > 2000) {
    errores.descripcion = 'La descripción admite hasta 2000 caracteres.';
  }
  if (!fechaValida(data.fecha)) {
    errores.fecha = 'Selecciona una fecha de entrega válida.';
  }
  if (!['PORHACER', 'activa', 'hecha'].includes(data.estado)) {
    errores.estado = 'Selecciona el estado de la tarea.';
  }
  if (data.hora && !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.hora)) {
    errores.hora = 'Revisa la hora de entrega.';
  }
  return errores;
}

export function validarTarea(form, datos, enviar = true) {
  if (enviar && new URLSearchParams(location.search).has('depurar')) {
    // Comprobar la captura sin imprimir el contenido personal.
    console.log(
      'Campos recibidos',
      Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, !!texto(v)]))
    );
  }
  const errores = validFormFieldInput(datos);
  if (form.elements.hora.validity.badInput) {
    errores.hora = 'Completa la hora o déjala vacía.';
  }
  const alerta = form.querySelector('#erroresTarea');
  const lista = alerta.querySelector('ul');
  lista.replaceChildren();
  let primero;
  for (const campo of form.querySelectorAll('[name]')) {
    const mensaje = errores[campo.name];
    if (!mensaje) {
      campo.removeAttribute('aria-invalid');
      campo.removeAttribute('aria-describedby');
      continue;
    }
    primero ??= campo;
    const item = document.createElement('li');
    item.id = campo.id + 'Error';
    item.textContent = mensaje;
    lista.append(item);
    campo.setAttribute('aria-invalid', 'true');
    campo.setAttribute('aria-describedby', item.id);
  }
  alerta.hidden = !primero;
  if (enviar && primero) {
    primero.focus({
      preventScroll: true,
    });
    form.closest('dialog').scrollTop = 0;
  }
  return !primero;
}
