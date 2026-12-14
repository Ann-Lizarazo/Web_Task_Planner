export const pad = (valor) => String(valor).padStart(2, '0');

export const fechaLocal = (fechaBase = new Date()) =>
  [fechaBase.getFullYear(), pad(fechaBase.getMonth() + 1), pad(fechaBase.getDate())].join(
    '-'
  );

export const aFecha = (dia) => new Date(dia + 'T12:00:00');

export function moverDia(dia, diferencia) {
  const fechaBase = aFecha(dia);
  fechaBase.setDate(fechaBase.getDate() + diferencia);
  return fechaLocal(fechaBase);
}

// Si no se indicó una hora, la tarea vence al final del día.
export function compararVencimiento(primera, segunda) {
  const limiteA = primera.fecha + (primera.hora || '23:59');
  const limiteB = segunda.fecha + (segunda.hora || '23:59');
  return limiteA.localeCompare(limiteB);
}

export function estado(tarea, ahora = new Date()) {
  if (tarea.fin) {
    return 'hecha';
  }
  if (tarea.fecha < fechaLocal(ahora)) {
    return 'vencida';
  }
  if (tarea.hora && new Date(tarea.fecha + 'T' + tarea.hora) < ahora) {
    return 'vencida';
  }
  return tarea.porHacer ? 'pendiente' : 'activa';
}

export function completar(tarea, hecha, dia = fechaLocal()) {
  tarea.fin = hecha ? dia : '';
}

export function resumen(tareas, ahora = new Date()) {
  const totales = {
    todas: tareas.length,
    hecha: 0,
    activa: 0,
    vencida: 0,
  };
  for (const tarea of tareas) {
    const estadoActual = estado(tarea, ahora);
    // El resumen agrupa las tareas abiertas que no han vencido.
    const grupo = estadoActual === 'pendiente' ? 'activa' : estadoActual;
    totales[grupo]++;
  }
  return totales;
}

export function semana(datos, hoy = fechaLocal()) {
  const dias = [];

  // Recorremos los últimos siete días, desde el más antiguo hasta hoy.
  for (let diferencia = -6; diferencia <= 0; diferencia++) {
    const fecha = moverDia(hoy, diferencia);
    const nombreDia = aFecha(fecha).toLocaleDateString('es-CO', { weekday: 'short' });
    const registradas = datos.tareas.filter((tarea) => tarea.creada <= fecha);
    const hechas = registradas.filter((tarea) => tarea.fin && tarea.fin <= fecha);
    const total = registradas.length;
    let minutos = 0;

    for (const sesion of datos.sesiones) {
      if (sesion.fecha === fecha) {
        minutos += sesion.minutos;
      }
    }

    dias.push({
      fecha,
      dia: nombreDia.slice(0, 3),
      hechas: hechas.length,
      total,
      porcentaje: total > 0 ? Math.round((100 * hechas.length) / total) : 0,
      minutos,
    });
  }

  return dias;
}

export function quitarObjetivo(datos, id) {
  datos.objetivos = datos.objetivos.filter((objetivo) => objetivo.id !== id);
  datos.tareas.forEach((tarea) => {
    if (tarea.objetivo === id) {
      tarea.objetivo = '';
    }
  });
}
