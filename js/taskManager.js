import { tarjetaTarea } from '../src/componentes/tarjetaTarea.js';

export class TaskManager {
  constructor(currentId = 0) {
    this.currentId = currentId;
    this.tasks = [];
  }

  addTask(name, description, dueDate, status = 'PORHACER') {
    // Todas las tareas comienzan por hacer. El estado se cambia al editar.
    if (status !== 'PORHACER') {
      status = 'PORHACER';
    }
    this.currentId++;
    const task = {
      id: this.currentId,
      name,
      description,
      dueDate,
      status,
    };
    this.tasks.push(task);
    return task;
  }

  getTaskById(taskId) {
    let foundTask;

    for (const task of this.tasks) {
      if (task.id === taskId) {
        foundTask = task;
        break;
      }
    }

    return foundTask;
  }

  deleteTask(taskId) {
    const eliminada = this.getTaskById(taskId);
    if (eliminada) {
      this.eliminarApi?.(eliminada);
    }
    const newTasks = [];

    for (const task of this.tasks) {
      if (task.id !== taskId) {
        newTasks.push(task);
      }
    }

    this.tasks = newTasks;
  }

  save() {
    let guardado = true;

    try {
      const tasksJson = JSON.stringify(this.tasks);
      localStorage.setItem('tasks', tasksJson);

      const currentId = String(this.currentId);
      localStorage.setItem('currentId', currentId);
    } catch {
      guardado = false;
    }

    if (this.guardarColeccion) {
      const guardadoCompleto = this.guardarColeccion(this.tasks);
      guardado = guardado && guardadoCompleto;
    }

    this.sincronizarApi?.(this.tasks);
    return guardado;
  }

  load() {
    try {
      const tasksJson = localStorage.getItem('tasks');
      if (tasksJson !== null) {
        const tareasGuardadas = JSON.parse(tasksJson);
        if (Array.isArray(tareasGuardadas)) {
          this.tasks = tareasGuardadas;
        }
      }

      const currentId = localStorage.getItem('currentId');
      const numeroId = Number(currentId);
      if (
        currentId !== null &&
        currentId.trim() !== '' &&
        Number.isSafeInteger(numeroId) &&
        numeroId >= 0
      ) {
        this.currentId = numeroId;
      }

      return true;
    } catch {
      return false;
    }
  }

  createTaskHtml(id, name, description, dueDate, status, task = {}, datos = { objetivos: [] }) {
    const tarea = {
      ...task,
      id,
      titulo: name,
      descripcion: description,
      fecha: dueDate,
      hora: task.hora || '',
      prioridad: task.prioridad || 'Media',
      fin: status === 'DONE' ? task.fin || dueDate : '',
      porHacer: status === 'PORHACER',
    };
    return tarjetaTarea(tarea, datos);
  }

  render(lista, datos) {
    // Sin argumentos se actualiza la vista completa, incluidos los contadores.
    if (!lista) {
      this.dibujarVista?.();
      return;
    }

    let html = '';
    for (const task of lista) {
      html += this.createTaskHtml(
        task.id, task.name, task.description, task.dueDate, task.status, task, datos
      );
    }
    return html;
  }
}

