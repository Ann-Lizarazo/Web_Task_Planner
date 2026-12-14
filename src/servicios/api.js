const baseApi = (window.TASK_PLANNER_API_URL || 'http://localhost:8080').replace(/\/+$/, '');
const claveEliminaciones = 'task_planner.api.eliminaciones.v1';
const claveEspacio = 'task_planner.api.espacio.v1';
const idEspacio = crearIdEspacio();

function crearIdEspacio() {
  const formato = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  try {
    const guardado = localStorage.getItem(claveEspacio);
    if (guardado && formato.test(guardado)) {
      return guardado;
    }
    const nuevo = crypto.randomUUID();
    localStorage.setItem(claveEspacio, nuevo);
    return nuevo;
  } catch {
    return crypto.randomUUID();
  }
}

function errorHttp(mensaje, estado) {
  const error = new Error(mensaje);
  error.status = estado;
  return error;
}

async function pedir(ruta, opciones = {}) {
  const controlador = new AbortController();
  const limite = setTimeout(() => controlador.abort(), 120000);
  const headers = {
    Accept: 'application/json',
    'X-Workspace-Id': idEspacio,
  };
  if (opciones.body) {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const respuesta = await fetch(baseApi + ruta, {
      ...opciones,
      headers,
      signal: controlador.signal,
    });
    if (!respuesta.ok) {
      throw errorHttp('La API respondió con un error.', respuesta.status);
    }
    if (respuesta.status === 204) {
      return null;
    }
    return respuesta.json();
  } finally {
    clearTimeout(limite);
  }
}

function leerEliminaciones() {
  try {
    const valores = JSON.parse(localStorage.getItem(claveEliminaciones) || '[]');
    return Array.isArray(valores) ? valores.map(String) : [];
  } catch {
    return [];
  }
}

function guardarEliminaciones(valores) {
  try {
    localStorage.setItem(claveEliminaciones, JSON.stringify(valores));
  } catch {}
}

function crearHuella(tarea) {
  return [
    tarea.titulo || tarea.name || '',
    tarea.descripcion || tarea.description || '',
    tarea.fecha || tarea.dueDate || '',
  ].map((valor) => String(valor).trim().toLocaleLowerCase()).join('|');
}

function desdeApi(registro, idLocal) {
  const estado = registro.status || 'PENDING';
  return {
    id: idLocal,
    apiId: String(registro.id),
    titulo: registro.name,
    descripcion: registro.description || '',
    fecha: registro.dueDate,
    prioridad: registro.priority || 'Media',
    creada: registro.createdAt || registro.dueDate,
    hora: registro.time || '',
    fin: estado === 'DONE' ? registro.completedAt || registro.dueDate : '',
    porHacer: estado === 'PENDING',
    objetivo: registro.objectiveId || '',
    ejemplo: false,
    name: registro.name,
    description: registro.description || '',
    dueDate: registro.dueDate,
    status: estado === 'DONE' ? 'DONE' : estado === 'PENDING' ? 'PORHACER' : 'ENPROGRESO',
  };
}

function haciaApi(tarea) {
  let status = 'IN_PROGRESS';
  if (tarea.fin || tarea.status === 'DONE') {
    status = 'DONE';
  } else if (tarea.porHacer || tarea.status === 'PORHACER' || tarea.status === 'PENDING') {
    status = 'PENDING';
  }

  return {
    name: tarea.titulo || tarea.name,
    description: tarea.descripcion || tarea.description || '',
    dueDate: tarea.fecha || tarea.dueDate,
    status,
    priority: tarea.prioridad || 'Media',
    createdAt: tarea.creada || tarea.createdAt || tarea.fecha || tarea.dueDate,
    time: tarea.hora || '',
    completedAt: status === 'DONE' ? tarea.fin || tarea.fecha || tarea.dueDate : null,
    objectiveId: tarea.objetivo || '',
  };
}

export function crearSincronizadorTareas({ alError }) {
  let contexto;
  let disponible = false;
  let cargaInicial;
  let trabajos = Promise.resolve();
  let temporizador;
  let avisoEnviado = false;

  function avisarError() {
    if (avisoEnviado) {
      return;
    }
    avisoEnviado = true;
    alError?.();
  }

  function agendar(trabajo) {
    trabajos = trabajos
      .then(trabajo)
      .catch(() => {
        avisoEnviado = false;
        avisarError();
      });
    return trabajos;
  }

  function guardarLocal() {
    if (!contexto) {
      return;
    }
    contexto.taskManager.tasks = contexto.datos.tareas;
    contexto.datos.currentId = contexto.taskManager.currentId;
    contexto.persistir();
  }

  async function cargarInicial() {
    try {
      const remotas = await pedir('/api/tasks');
      const eliminaciones = leerEliminaciones();
      disponible = true;
      avisoEnviado = false;

      const tareasLocales = contexto.datos.tareas;
      const ejemplos = tareasLocales.filter((tarea) => tarea.ejemplo === true);
      const creadas = tareasLocales.filter((tarea) => tarea.ejemplo !== true);
      const ocupados = new Set(creadas.map((tarea) => String(tarea.id)));
      const emparejadas = new Set();
      let siguienteId = Math.max(
        Number(contexto.taskManager.currentId) || 0,
        ...creadas.map((tarea) => Number.isSafeInteger(Number(tarea.id)) ? Number(tarea.id) : 0)
      );
      const nuevas = [...ejemplos, ...creadas];

      for (const remota of remotas) {
        if (eliminaciones.includes(String(remota.id))) {
          continue;
        }

        const local = creadas.find((tarea) =>
          !emparejadas.has(tarea) && String(tarea.apiId || '') === String(remota.id)
        ) || creadas.find((tarea) =>
          !emparejadas.has(tarea) && !tarea.apiId && crearHuella(tarea) === crearHuella({
            titulo: remota.name,
            descripcion: remota.description,
            fecha: remota.dueDate,
          })
        );

        if (local) {
          emparejadas.add(local);
          Object.assign(local, desdeApi(remota, local.id));
          continue;
        }

        let idLocal = Number(remota.id);
        if (!Number.isSafeInteger(idLocal) || ocupados.has(String(idLocal))) {
          idLocal = ++siguienteId;
        }
        ocupados.add(String(idLocal));
        siguienteId = Math.max(siguienteId, idLocal);
        nuevas.push(desdeApi(remota, idLocal));
      }

      contexto.datos.tareas = nuevas;
      contexto.taskManager.tasks = nuevas;
      contexto.taskManager.currentId = siguienteId;
      contexto.datos.currentId = siguienteId;
      guardarLocal();

      await enviarEliminaciones();
      await subirCambios();
      return true;
    } catch {
      disponible = false;
      avisarError();
      return false;
    }
  }

  function asegurarCarga() {
    if (disponible) {
      return Promise.resolve(true);
    }
    if (!cargaInicial) {
      cargaInicial = cargarInicial().finally(() => {
        cargaInicial = null;
      });
    }
    return cargaInicial;
  }

  async function enviarEliminaciones() {
    const pendientes = leerEliminaciones();
    const restantes = [];
    for (const id of pendientes) {
      try {
        await pedir('/api/tasks/' + encodeURIComponent(id), { method: 'DELETE' });
      } catch (error) {
        if (error.status !== 404) {
          restantes.push(id);
          throw error;
        }
      }
    }
    guardarEliminaciones(restantes);
  }

  async function subirCambios() {
    const tareas = contexto.datos.tareas;
    for (const tarea of tareas) {
      if (tarea.ejemplo === true) {
        continue;
      }

      const contenido = JSON.stringify(haciaApi(tarea));
      if (tarea.apiId) {
        try {
          await pedir('/api/tasks/' + encodeURIComponent(tarea.apiId), {
            method: 'PUT',
            body: contenido,
          });
        } catch (error) {
          if (error.status !== 404) {
            throw error;
          }
          const creada = await pedir('/api/tasks', { method: 'POST', body: contenido });
          tarea.apiId = String(creada.id);
        }
      } else {
        const creada = await pedir('/api/tasks', { method: 'POST', body: contenido });
        tarea.apiId = String(creada.id);
      }
    }
    guardarLocal();
  }

  function iniciar(datos, taskManager, persistir, refrescar) {
    contexto = { datos, taskManager, persistir, refrescar };
    return asegurarCarga().then((conectado) => {
      if (conectado) {
        contexto.refrescar?.();
      }
      return conectado;
    });
  }

  function programar() {
    if (!contexto) {
      return;
    }
    clearTimeout(temporizador);
    temporizador = setTimeout(() => {
      agendar(async () => {
        if (!await asegurarCarga()) {
          return;
        }
        await enviarEliminaciones();
        await subirCambios();
        avisoEnviado = false;
      });
    }, 500);
  }

  function eliminar(tarea) {
    if (!tarea.apiId) {
      return;
    }
    const pendientes = leerEliminaciones();
    const id = String(tarea.apiId);
    if (!pendientes.includes(id)) {
      pendientes.push(id);
      guardarEliminaciones(pendientes);
    }
    programar();
  }

  return { iniciar, programar, eliminar };
}


