import { taskManager, actualizarCampos } from '../../js/index.js';
import { validarTarea } from '../servicios/validacionTarea.js';
import { escaparHTML, dialogo, opciones, opcionesTexto, avisar } from './ui.js';
import { fechaLocal, quitarObjetivo } from '../servicios/modelo.js';

const nombres = {
  tareas: 'tarea',
  objetivos: 'objetivo',
  notas: 'nota',
  sesiones: 'sesión',
};

export function editar(datos, atributos, dia, guardar) {
  const { tipo, id, objetivo } = atributos;
  const previo = datos[tipo].find((x) => String(x.id) === id);
  const item = previo || {};
  const accion = previo ? 'Editar ' : tipo === 'objetivos' ? 'Nuevo ' : 'Nueva ';
  const estados = [['PORHACER', 'Por hacer']];
  let estadoSeleccionado = 'PORHACER';
  if (previo) {
    estados.push(['activa', 'En progreso'], ['hecha', 'Completada']);
    if (item.fin) {
      estadoSeleccionado = 'hecha';
    } else if (!item.porHacer) {
      estadoSeleccionado = 'activa';
    }
  }
  const tarea = tipo === 'tareas';
  let html = tarea
    ? `
        <div id="erroresTarea" class="alert alert-danger" role="alert" hidden>
          <strong>Revisa los campos indicados</strong>
          <ul></ul>
        </div>
      `
    : '';
  html += `
    <label>
      ${tarea ? 'Nombre' : 'Título'}
      <input
        id="tituloRegistro"
        name="titulo"
        value="${escaparHTML(item.titulo)}"
        required
        maxlength="100"
      />
    </label>
  `;
  if (tipo === 'notas') {
    html += `
      <label>
        Proyecto
        <select name="proyecto">
          ${opciones(
            [
              ['', 'Sin proyecto'],
              ...datos.objetivos.map((registro) => [registro.id, registro.titulo]),
            ],
            item.proyecto
          )}
        </select>
      </label>
      <label>
        Contenido
        <textarea name="texto" rows="7" maxlength="5000">
${escaparHTML(item.texto)}</textarea
        >
      </label>
      <label class="check">
        <input type="checkbox" name="fijada" ${item.fijada ? 'checked' : ''} />
        Fijar arriba
      </label>
    `;
  } else {
    html += `
      <label>
        Descripción
        <textarea
          id="descripcionRegistro"
          name="descripcion"
          ${tarea ? 'required' : ''}
          rows="3"
          maxlength="2000"
        >
${escaparHTML(item.descripcion)}</textarea
        >
      </label>
    `;
  }
  if (tipo === 'tareas') {
    html += `
      <div class="par">
        <label>
          Fecha límite
          <input
            id="fechaTarea"
            type="date"
            name="fecha"
            value="${item.fecha || dia}"
            required
            min="1000-01-01"
            max="9999-12-31"
          />
        </label>
        <label>
          Hora opcional
          <input id="horaTarea" type="time" name="hora" value="${item.hora || ''}" />
        </label>
      </div>
      <div class="par">
        <label>
          Prioridad
          <select id="prioridadTarea" name="prioridad">
            ${opcionesTexto(['Alta', 'Media', 'Baja'], item.prioridad || 'Media')}
          </select>
        </label>
        <label>
          Estado
          <select id="estadoTarea" name="estado" required>
            ${opciones(estados, estadoSeleccionado)}
          </select>
        </label>
      </div>
      <label>
        Objetivo
        <select id="objetivoTarea" name="objetivo">
          ${opciones(
            [
              ['', 'Sin objetivo'],
              ...datos.objetivos.map((registro) => [registro.id, registro.titulo]),
            ],
            item.objetivo || objetivo
          )}
        </select>
      </label>
      <small>
        Una tarea abierta se marca como vencida al pasar su hora límite o al terminar el día
        si no tiene hora.
      </small>
    `;
  }
  const formulario = dialogo(
    accion + nombres[tipo],
    html,
    previo ? 'Guardar cambios' : 'Guardar',
    (valores) => {
      const cambio = {
        ...item,
        ...valores,
        ejemplo: false,
      };
      if (!previo && !tarea) {
        cambio.id = crypto.randomUUID();
      }
      if (tipo === 'tareas') {
        cambio.creada = item.creada || fechaLocal();
        cambio.fin = valores.estado === 'hecha' ? item.fin || fechaLocal() : '';
        cambio.porHacer = valores.estado === 'PORHACER' ||
          (valores.estado === 'hecha' && Boolean(item.porHacer));
        delete cambio.estado;
      }
      if (tipo === 'notas') {
        cambio.fijada = Boolean(valores.fijada);
        cambio.fecha = fechaLocal();
      }
      if (previo) {
        Object.assign(previo, cambio);
        if (tarea) {
          actualizarCampos(previo);
        }
      } else if (tarea) {
        const nueva = taskManager.addTask(
          valores.titulo,
          valores.descripcion,
          valores.fecha,
          valores.estado
        );
        // addTask ya insertó el objeto. Solo faltan los campos propios de PLANIFICA.
        Object.assign(nueva, cambio);
        formulario.reset();
        if (new URLSearchParams(location.search).has('depurar')) {
          console.log(taskManager.tasks);
        }
      } else {
        datos[tipo].unshift(cambio);
      }
      if (tarea) {
        const guardado = taskManager.save();
        taskManager.render();
        if (guardado) {
          avisar('Cambios guardados');
        }
      } else {
        guardar('Cambios guardados');
      }
    },
    false,
    tarea ? validarTarea : null
  );
  if (tarea && !previo) {
    formulario.id = 'newTaskForm';
  }
}

export function eliminar(datos, { tipo, id }, guardar) {
  const objeto = datos[tipo].find((registro) => String(registro.id) === id);
  if (!objeto) {
    return;
  }
  const info = tipo === 'objetivos' ? ' Las tareas vinculadas se conservarán.' : '';
  dialogo(
    'Eliminar ' + nombres[tipo],
    `<p>¿Quieres eliminar «${escaparHTML(objeto.titulo || objeto.minutos + ' min')}»?${info}</p>`,
    'Eliminar',
    () => {
      if (tipo === 'objetivos') {
        quitarObjetivo(datos, id);
        for (const n of datos.notas) {
          if (n.proyecto === id) {
            n.proyecto = '';
          }
        }
      } else datos[tipo] = datos[tipo].filter((registro) => String(registro.id) !== id);
      guardar('Se eliminó el registro');
    },
    true
  );
}

export function quitarEjemplos(datos, guardar) {
  dialogo(
    'Quitar datos de ejemplo',
    '<p>Se borrarán las tareas, notas, objetivos y sesiones de demostración. Los registros que hayas creado o editado se conservarán.</p>',
    'Quitar ejemplos',
    () => {
      for (const tipo of ['tareas', 'notas', 'objetivos', 'sesiones']) {
        datos[tipo] = datos[tipo].filter((x) => !x.ejemplo);
      }
      datos.tareas.forEach((t) => {
        if (!datos.objetivos.some((registro) => registro.id === t.objetivo)) {
          t.objetivo = '';
        }
      });
      guardar('Se quitaron los ejemplos');
    },
    true
  );
}
