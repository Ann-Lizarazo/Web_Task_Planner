import { inicial, actualizarEjemplos } from '../datos/ejemplos.js';
import { fechaLocal, aFecha } from './modelo.js';

const clave = 'planifica.datos.v1';
const dia = (valor) =>
  typeof valor === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(valor) &&
  fechaLocal(aFecha(valor)) === valor;
const id = (valor) => typeof valor === 'string' && /^[\w-]{1,80}$/.test(valor);
const texto = (valor) => typeof valor === 'string' && valor.length <= 5000;
// Antes de importar una copia, se comprueban sus grupos de registros.
function grupoValido(lista, tipo) {
  if (!Array.isArray(lista)) {
    return false;
  }
  const identificadores = new Set();
  for (const registro of lista) {
    const numeroTarea = tipo === 'tareas' && Number.isSafeInteger(registro?.id) && registro.id > 0;
    if (!registro || (!numeroTarea && !id(registro.id))) {
      return false;
    }
    if (identificadores.has(String(registro.id))) {
      return false;
    }
    identificadores.add(String(registro.id));
    if (tipo !== 'sesiones') {
      if (!texto(registro.titulo) || !registro.titulo.trim()) {
        return false;
      }
    }
  }
  return true;
}

function tareaValida(tarea, objetivos) {
  if (!dia(tarea.fecha) || !dia(tarea.creada)) {
    return false;
  }
  if (tarea.fin !== '' && !dia(tarea.fin)) {
    return false;
  }
  if (!texto(tarea.descripcion)) {
    return false;
  }
  if (!['Alta', 'Media', 'Baja'].includes(tarea.prioridad)) {
    return false;
  }
  const formatoHora = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (tarea.hora !== '' && !formatoHora.test(tarea.hora)) {
    return false;
  }
  if (tarea.objetivo === '') {
    return true;
  }
  return objetivos.some((objetivo) => objetivo.id === tarea.objetivo);
}

function listaMusicalValida(lista) {
  return lista && texto(lista.nombre) && Array.isArray(lista.ids) && lista.ids.every(texto);
}

function sesionValida(sesion) {
  const minutos = sesion.minutos;
  return dia(sesion.fecha) && Number.isFinite(minutos) && minutos >= 0 && minutos <= 1440;
}

export function validar(datos) {
  if (!datos || datos.version !== 1) {
    return false;
  }
  if (datos.currentId !== undefined &&
      (!Number.isSafeInteger(datos.currentId) || datos.currentId < 0)) {
    return false;
  }
  if (!texto(datos.nombre) || !datos.nombre.trim()) {
    return false;
  }
  if (!id(datos.tema) || !dia(datos.inicio)) {
    return false;
  }
  if (!Array.isArray(datos.favoritas) || !datos.favoritas.every(texto)) {
    return false;
  }
  if (!Number.isFinite(datos.volumen) || datos.volumen < 0 || datos.volumen > 1) {
    return false;
  }
  for (const tipo of ['tareas', 'notas', 'objetivos', 'sesiones']) {
    if (!grupoValido(datos[tipo], tipo)) {
      return false;
    }
  }

  // Las primeras versiones de la aplicación no incluían listas musicales.
  if (datos.listas !== undefined) {
    if (!Array.isArray(datos.listas) || !datos.listas.every(listaMusicalValida)) {
      return false;
    }
  }
  if (!datos.tareas.every((tarea) => tareaValida(tarea, datos.objetivos))) {
    return false;
  }
  if (!datos.objetivos.every((objetivo) => texto(objetivo.descripcion))) {
    return false;
  }
  if (!datos.notas.every((nota) => texto(nota.texto) && dia(nota.fecha))) {
    return false;
  }
  return datos.sesiones.every(sesionValida);
}
let lecturaFallida = false;

export function guardar(datos) {
  if (lecturaFallida) {
    return false;
  }
  try {
    localStorage.setItem(clave, JSON.stringify(datos));
    localStorage.setItem('tasks', JSON.stringify(datos.tareas));
    localStorage.setItem('currentId', String(datos.currentId ?? 0));
    return true;
  } catch {
    return false;
  }
}

export function leer() {
  try {
    const raw = localStorage.getItem(clave);
    if (raw === null) {
      const d = inicial();
      if (!guardar(d)) {
        lecturaFallida = true;
      }
      return d;
    }
    const datos = JSON.parse(raw);
    if (validar(datos)) {
      if (actualizarEjemplos(datos)) {
        guardar(datos);
      }
      return datos;
    }
  } catch {}
  lecturaFallida = true;
  const datosIniciales = inicial();
  for (const grupo of ['tareas', 'objetivos', 'notas', 'sesiones']) {
    datosIniciales[grupo] = [];
  }
  return datosIniciales;
}

export const soloSesion = () => lecturaFallida;
