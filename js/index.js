import { dialogo, escaparHTML, avisar } from '../src/componentes/ui.js';
import { TaskManager } from './taskManager.js';
import { validar } from '../src/servicios/almacenamiento.js';

export const taskManager = new TaskManager();

// Las vistas y TaskManager trabajan con la misma colección.
export function conectarTareasGuardadas(datos, persistir, dibujar) {
  taskManager.guardarColeccion = (tareas) => {
    datos.tareas = tareas;
    return persistir();
  };
  taskManager.dibujarVista = dibujar;
  taskManager.tasks = datos.tareas;
  taskManager.currentId = datos.currentId ?? 0;

  for (const tarea of datos.tareas) {
    const numero = Number(tarea.id);
    if (Number.isSafeInteger(numero) && numero > taskManager.currentId) {
      taskManager.currentId = numero;
    }
    actualizarCampos(tarea);
  }
}

// Al cargar, se conserva la copia completa si la colección separada no es válida.
export function cargarTareasGuardadas(datos) {
  const tareasAnteriores = taskManager.tasks;
  const idAnterior = taskManager.currentId;
  const pudoCargar = taskManager.load();

  const mayorId = taskManager.tasks.reduce((mayor, tarea) => {
    const numero = Number(tarea.id);
    return Number.isSafeInteger(numero) && numero > mayor ? numero : mayor;
  }, 0);
  const currentId = Math.max(datos.currentId || 0, taskManager.currentId, mayorId);
  const copiaCompleta = {
    ...datos,
    tareas: taskManager.tasks,
    currentId,
  };

  if (!pudoCargar || !validar(copiaCompleta)) {
    taskManager.tasks = tareasAnteriores;
    taskManager.currentId = idAnterior;
    return false;
  }

  datos.tareas = taskManager.tasks;
  datos.currentId = currentId;
  for (const tarea of datos.tareas) {
    actualizarCampos(tarea);
  }
  return true;
}

// Mantener los nombres de la guía y los del proyecto anterior.
export function actualizarCampos(tarea) {
  tarea.name = tarea.titulo;
  tarea.description = tarea.descripcion;
  tarea.dueDate = tarea.fecha;
  tarea.status = tarea.porHacer ? 'PORHACER' : 'ENPROGRESO';
  if (tarea.fin) {
    tarea.status = 'DONE';
  }
}

// Los identificadores de las primeras versiones son cadenas, incluso en algunas copias numéricas.
export function buscarTareaPorId(tareas, valor) {
  const numero = Number(valor);
  for (const tarea of tareas) {
    if (tarea.id === valor) {
      return tarea;
    }
    if (String(numero) === valor && tarea.id === numero) {
      return tarea;
    }
  }
  return null;
}

// Un solo listener por contenedor, incluso cuando cambian sus tarjetas.
export function conectarBotonesDeEstado(lista, cambiarEstado) {
  lista.addEventListener('click', (event) => {
    const boton = event.target.closest('button');
    if (!boton || !boton.classList.contains('done-button')) {
      return;
    }

    const parentTask = boton.closest('[data-task-id]');
    if (!parentTask) {
      return;
    }

    const valor = parentTask.dataset.taskId;
    const numero = Number(valor);
    let task = taskManager.getTaskById(valor);
    if (!task && String(numero) === valor) {
      task = taskManager.getTaskById(numero);
    }

    if (task) {
      if (new URLSearchParams(location.search).has('depurar')) {
        console.log(parentTask);
      }
      cambiarEstado(task);
    }
  });
}

export function confirmarEliminacion(control) {
  const parentTask = control.closest('[data-task-id]');
  if (!parentTask) {
    return;
  }

  const tarea = buscarTareaPorId(taskManager.tasks, parentTask.dataset.taskId);
  if (!tarea) {
    return;
  }

  const taskId = tarea.id;
  dialogo(
    'Eliminar tarea',
    `<p>¿Quieres eliminar «${escaparHTML(tarea.titulo)}»?</p>`,
    'Eliminar',
    () => {
      taskManager.deleteTask(taskId);
      const guardado = taskManager.save();
      taskManager.render();
      if (guardado) {
        avisar('Tarea eliminada');
      }
    },
    true
  );
}

// La consola de desarrollo se habilita con ?depurar para no exponer datos por defecto.
if (typeof window !== 'undefined' && new URLSearchParams(location.search).has('depurar')) {
  window.taskManager = taskManager;
}
