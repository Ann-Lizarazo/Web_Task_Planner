import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
const base = new URL(
  existsSync(new URL('../dist/index.html', import.meta.url)) ? '../dist/' : '../',
  import.meta.url
);
const modulo = (ruta) => import(new URL('src/' + ruta + '.js', base));
const { inicial } = await modulo('datos/ejemplos');
const { estado, resumen, completar, moverDia, quitarObjetivo, semana } =
  await modulo('servicios/modelo');
const { validar, leer, guardar } = await modulo('servicios/almacenamiento');
const { moverMes } = await modulo('vistas/calendario/calendario');
const { esc } = await modulo('componentes/ui');
const { inicio } = await modulo('vistas/inicio/inicio');
const hoy = '2026-12-13';
const medio = new Date(hoy + 'T12:00:00');
test('Los totales se reparten sin doble conteo', () => {
  const d = inicial(hoy);
  assert.deepEqual(resumen(d.tareas, medio), {
    todas: 12,
    hecha: 7,
    activa: 4,
    vencida: 1,
  });
  assert.equal(semana(d, hoy).at(-1).porcentaje, 58);
  assert.equal(validar(d), true);
});
test('Terminar y reabrir actualiza estado y semana', () => {
  const d = inicial(hoy);
  completar(d.tareas[0], true, hoy);
  assert.equal(semana(d, hoy).at(-1).porcentaje, 67);
  assert.equal(estado(d.tareas[0], medio), 'hecha');
  completar(d.tareas[0], false, hoy);
  assert.equal(estado(d.tareas[0], medio), 'vencida');
  assert.equal(d.tareas[0].fin, '');
});
test('La hora límite y los días locales se respetan', () => {
  assert.equal(estado({ fecha: hoy, hora: '10:00' }, medio), 'vencida');
  assert.equal(estado({ fecha: hoy, hora: '' }, medio), 'activa');
  assert.equal(estado({ fecha: hoy, hora: '13:30' }, medio), 'activa');
  assert.equal(moverDia('2027-01-01', -1), '2026-12-31');
  assert.equal(moverMes('2028-01-31', 1), '2028-02-29');
  assert.equal(moverMes('2026-03-31', -1), '2026-02-28');
});
test('Borrar un objetivo mantiene las tareas y elimina referencias', () => {
  const d = inicial(hoy);
  quitarObjetivo(d, 'java');
  assert.equal(d.tareas.length, 12);
  assert(!d.tareas.some((t) => t.objetivo === 'java'));
  assert(validar(d));
});
test('Las copias con fechas falsas, estados inconsistentes o ID repetido se rechazan', () => {
  const d = inicial(hoy);
  d.tareas[0].fecha = '2026-02-30';
  assert(!validar(d));
  d.tareas[0].fecha = hoy;
  d.tareas[0].objetivo = 'inexistente';
  assert(!validar(d));
  d.tareas[0].objetivo = '';
  d.tareas.push(d.tareas[0]);
  assert(!validar(d));
});
test('El estado vacío persiste al volver a abrir', () => {
  const map = new Map();
  globalThis.localStorage = {
    setItem: (k, v) => map.set(k, v),
    getItem: (k) => map.get(k) ?? null,
  };
  const d = leer();
  d.tareas = [];
  d.tema = 'bushido';
  assert(guardar(d));
  assert.equal(leer().tareas.length, 0);
  assert.equal(leer().tema, 'bushido');
  assert(semana(leer(), hoy).every((x) => x.porcentaje === 0));
});
test('El orden de Inicio es bienvenida, música, cifras y gráficas', () => {
  const html = inicio(inicial(hoy));
  const posiciones = [
    'class="vidrio bienvenida"',
    'class="vidrio musica"',
    'class="cifras"',
    'class="graficas"',
  ].map((s) => html.indexOf(s));
  assert(posiciones.every((v, i) => v >= 0 && (!i || v > posiciones[i - 1])));
  assert.equal((html.match(/class="vidrio cifra /g) || []).length, 4);
  assert.equal((html.match(/class="grafica vidrio"/g) || []).length, 3);
  assert(!esc('<img src=x>').includes('<'));
});
test('El catálogo solo referencia archivos existentes y hay dos pistas', () => {
  for (const t of JSON.parse(readFileSync(new URL('temas/catalogo.json', base))).temas) {
    for (const path of [
      'tema.css',
      ...Object.values(t.imagenes).map((v) => 'imagenes/' + v),
    ])
      assert(existsSync(new URL('temas/' + t.id + '/' + path, base)));
  }
  for (const n of ['enfoque', 'nieve'])
    assert(existsSync(new URL('assets/audio/' + n + '.mp3', base)));
});

const { avance, proyectos } = await modulo('componentes/avance');
const { notas } = await modulo('vistas/notas/notas');
test('Los pasos se ordenan por fecha y hora y el progreso se recalcula', () => {
  const d = inicial(hoy),
    o = d.objetivos[0];
  d.tareas = ['', '14:00', '09:00'].map((hora, i) => ({
    objetivo: o.id,
    fecha: hoy,
    hora,
    id: String(i),
  }));
  assert.equal(avance(d, o).siguiente.hora, '09:00');
  completar(d.tareas[2], true, hoy);
  assert.equal(avance(d, o).siguiente.hora, '14:00');
  assert.match(proyectos(d), /33%/);
  d.tareas = [];
  assert.equal(avance(d, o).porcentaje, 0);
  assert.equal(avance(d, o).siguiente, undefined);
});
test('La agenda admite copias anteriores y listas personalizadas válidas', () => {
  const d = inicial(hoy);
  assert.ok(validar(d));
  d.listas = [{ nombre: 'Estudio', ids: ['nieve'] }];
  assert.ok(validar(d));
  d.listas[0].ids = [null];
  assert.equal(validar(d), false);
});
test('El editor muestra el proyecto y escapa el contenido de la nota', () => {
  const d = inicial(hoy);
  d.notas[0].proyecto = d.objetivos[0].id;
  d.notas[0].texto = '</textarea><img src=x>';
  assert.match(notas(d), /Publicar mi portafolio/);
  assert.ok(!notas(d).includes('<img src=x>'));
});

const { tarjetaTarea } = await modulo('componentes/tarjetaTarea');
test('La tarjeta muestra proyecto y acciones y escapa los textos', () => {
  const d = inicial(hoy);
  const t = {
    ...d.tareas[0],
    objetivo: d.objetivos[0].id,
    titulo: '<img src=x>',
    descripcion: '<b>Prueba</b>',
  };
  const html = tarjetaTarea(t, d);
  assert.ok(html.includes(d.objetivos[0].titulo));
  assert.ok(!html.includes('<img src=x>'));
  assert.ok(html.includes('&lt;b&gt;Prueba&lt;/b&gt;'));
  for (const accion of ['editar', 'eliminar'])
    assert.ok(html.includes('data-accion="' + accion + '"'));
  assert.ok(html.includes('data-tarea="' + t.id + '"'));
});
test('Una tarjeta completada permite reabrir la tarea', () => {
  const d = inicial(hoy);
  const html = tarjetaTarea({ ...d.tareas[0], fin: hoy }, d);
  assert.match(html, /Reabrir/);
  assert.match(html, /aria-pressed="true"/);
  assert.match(html, /data-accion="alternar-tarea"/);
  assert.match(html, /Completada/);
});
test('Bootstrap se carga antes de la hoja de entrada y sus módulos existen', () => {
  const html = readFileSync(new URL('index.html', base), 'utf8');
  assert.match(html, /cdn\.jsdelivr\.net\/npm\/bootstrap@5\.[\s\S]+css\/styles\.css/);
  const css = new URL('css/styles.css', base);
  const imports = [...readFileSync(css, 'utf8').matchAll(/@import "([^"]+)"/g)];
  assert.ok(imports.length >= 4);
  for (const [, path] of imports) assert.ok(existsSync(new URL(path, css)));
});

test('Cinco tarjetas abiertas y doce descripciones distintas', () => {
  const d = inicial(hoy);
  assert.equal(d.tareas.filter((t) => !t.fin).length, 5);
  assert.equal(new Set(d.tareas.map((t) => t.descripcion)).size, 12);
  for (const t of d.tareas) {
    assert.ok(t.descripcion.trim());
    assert.ok(tarjetaTarea(t, d).includes(t.descripcion));
  }
});
test('La actualización conserva las tareas personales y los ejemplos editados', () => {
  const d = inicial(hoy);
  for (const t of d.tareas) t.descripcion = '';
  Object.assign(d.tareas[11], { fin: hoy, fecha: hoy });
  d.tareas[0].ejemplo = false;
  d.tareas[1].descripcion = 'Mi texto';
  d.tareas.push({ ...d.tareas[0], id: 'personal' });
  const anteriores = globalThis.localStorage;
  const almacenamiento = new Map([['planifica.datos.v1', JSON.stringify(d)]]);
  globalThis.localStorage = {
    getItem: (clave) => almacenamiento.get(clave) ?? null,
    setItem: (clave, valor) => almacenamiento.set(clave, valor),
  };
  const actualizado = leer();
  assert.equal(actualizado.tareas[11].fin, '');
  assert.equal(actualizado.tareas[11].fecha, moverDia(hoy, 3));
  assert.equal(actualizado.tareas[0].descripcion, '');
  assert.equal(actualizado.tareas[1].descripcion, 'Mi texto');
  assert.deepEqual(actualizado.tareas.at(-1), d.tareas.at(-1));
  assert.deepEqual(leer(), actualizado);
  assert.ok(validar(actualizado));
  globalThis.localStorage = anteriores;
});

const { validFormFieldInput } = await modulo('servicios/validacionTarea');
const valida = {
  titulo: 'Entregar informe',
  descripcion: 'Adjuntar el resumen mensual.',
  fecha: '2028-02-29',
  estado: 'activa',
};
test('Formulario vacío identifica los cuatro campos obligatorios', () => {
  assert.deepEqual(Object.keys(validFormFieldInput({})), [
    'titulo',
    'descripcion',
    'fecha',
    'estado',
  ]);
});
test('Formulario incompleto rechaza espacios y señala solo lo pendiente', () => {
  assert.deepEqual(
    Object.keys(validFormFieldInput({ ...valida, descripcion: '   ', estado: '' })),
    ['descripcion', 'estado']
  );
  assert.ok(validFormFieldInput({ ...valida, titulo: '  ' }).titulo);
});
test('Formulario válido acepta ambos estados y la hora opcional', () => {
  assert.deepEqual(validFormFieldInput(valida), {});
  assert.deepEqual(validFormFieldInput({ ...valida, estado: 'hecha', hora: '23:59' }), {});
});
test('Se rechazan fecha imposible, hora incorrecta y estado desconocido', () => {
  assert.deepEqual(
    Object.keys(
      validFormFieldInput({ ...valida, fecha: '2027-02-29', hora: '25:61', estado: 'otra' })
    ),
    ['fecha', 'estado', 'hora']
  );
});
test('Se respetan los límites de nombre y descripción', () => {
  assert.deepEqual(
    Object.keys(
      validFormFieldInput({
        ...valida,
        titulo: 'a'.repeat(101),
        descripcion: 'a'.repeat(2001),
      })
    ),
    ['titulo', 'descripcion']
  );
});

const { TaskManager } = await import(new URL('js/taskManager.js', base));

test('Cada TaskManager inicia con su propio arreglo vacío', () => {
  const taskManager = new TaskManager();
  const otro = new TaskManager();
  assert.ok(taskManager instanceof TaskManager);
  assert.deepEqual(taskManager.tasks, []);
  assert.notEqual(taskManager.tasks, otro.tasks);
});

test('La página carga TaskManager antes de la entrada del Sprint 2', () => {
  const html = readFileSync(new URL('index.html', base), 'utf8');
  const clase = html.indexOf('src="js/taskManager.js"');
  const entrada = html.indexOf('src="js/index.js"');
  assert.ok(clase >= 0 && entrada > clase);
});

test('El botón de la tarjeta cambia de estado al completar y reabrir', () => {
  const datos = inicial(hoy);
  const tarea = datos.tareas[0];
  const original = tarjetaTarea(tarea, datos);
  assert.match(original, /aria-pressed="false"/);
  completar(tarea, true, hoy);
  const terminada = tarjetaTarea(tarea, datos);
  assert.match(terminada, /aria-pressed="true"/);
  assert.match(terminada, /✓/);
  completar(tarea, false, hoy);
  assert.equal(tarjetaTarea(tarea, datos), original);
});

const { taskManager, conectarTareasGuardadas, actualizarCampos } = await import(
  new URL('js/index.js', base)
);

test('addTask registra objetos independientes con IDs consecutivos y estado PORHACER', () => {
  const gestor = new TaskManager();
  assert.equal(gestor.currentId, 0);
  const primera = gestor.addTask('Leer', 'Leer la guía', hoy, 'PORHACER');
  const segunda = gestor.addTask('Escribir', 'Preparar notas', hoy, 'COMPLETADA');
  assert.deepEqual(primera, {
    id: 1, name: 'Leer', description: 'Leer la guía', dueDate: hoy, status: 'PORHACER'
  });
  assert.equal(segunda.id, 2);
  assert.equal(segunda.status, 'PORHACER');
  assert.equal(gestor.tasks.length, 2);
  assert.equal(gestor.currentId, 2);
  assert.equal(new TaskManager(9).addTask('A', 'B', hoy).id, 10);
});

test('La colección comparte los datos anteriores y recupera el último ID tras borrar', () => {
  const datos = inicial(hoy);
  datos.tareas[0].id = '15';
  conectarTareasGuardadas(datos);
  assert.equal(taskManager.tasks, datos.tareas);
  const tarea = taskManager.addTask('Leer', 'Leer la guía', hoy, 'PORHACER');
  assert.equal(tarea.id, 16);
  Object.assign(tarea, {
    titulo: tarea.name, descripcion: tarea.description, fecha: hoy,
    prioridad: 'Media', creada: hoy, hora: '', objetivo: '', fin: '', porHacer: true
  });
  datos.currentId = taskManager.currentId;
  assert.equal(validar(datos), true);
  assert.equal(estado(tarea, medio), 'pendiente');
  completar(tarea, true, hoy);
  actualizarCampos(tarea);
  assert.equal(tarea.status, 'DONE');
  completar(tarea, false, hoy);
  actualizarCampos(tarea);
  assert.equal(tarea.status, 'PORHACER');
  datos.tareas.pop();
  conectarTareasGuardadas(JSON.parse(JSON.stringify(datos)));
  assert.equal(taskManager.addTask('Otra', 'Prueba', hoy).id, 17);
});

test('La importación rechaza IDs equivalentes y contadores no válidos', () => {
  const datos = inicial(hoy);
  datos.tareas[0].id = 1;
  datos.tareas[1].id = '1';
  assert.equal(validar(datos), false);
  datos.tareas[1].id = 't1';
  datos.currentId = -1;
  assert.equal(validar(datos), false);
});

test('Por hacer es una opción válida del formulario', () => {
  assert.deepEqual(validFormFieldInput({ ...valida, estado: 'PORHACER' }), {});
});

const { buscarTareaPorId } = await import(new URL('js/index.js', base));
const { fila } = await modulo('vistas/tareas/tareas');

test('Eliminar distingue tareas con el mismo nombre sin reutilizar el ID', () => {
  const gestor = new TaskManager();
  const primera = gestor.addTask('Leer', 'Capítulo 1', hoy);
  const segunda = gestor.addTask('Leer', 'Capítulo 2', hoy);
  const tercera = gestor.addTask('Leer', 'Capítulo 3', hoy);

  gestor.deleteTask(segunda.id);
  assert.deepEqual(gestor.tasks, [primera, tercera]);
  gestor.deleteTask(tercera.id);
  assert.equal(gestor.addTask('Leer', 'Capítulo 4', hoy).id, 4);
});

test('El ID del botón respeta los identificadores de texto y los numéricos', () => {
  const tareas = [{ id: 't4' }, { id: 4 }, { id: '04' }, { id: '15' }];
  for (const tarea of tareas) {
    assert.equal(buscarTareaPorId(tareas, String(tarea.id)), tarea);
  }
  assert.equal(buscarTareaPorId(tareas, '99'), null);
});

test('Tarjetas y filas incluyen el ID de la tarea y la acción Eliminar', () => {
  const datos = inicial(hoy);
  const tarea = datos.tareas[0];
  for (const mostrar of [tarjetaTarea, fila]) {
    const html = mostrar(tarea, datos);
    assert.ok(html.includes('data-task-id="' + tarea.id + '"'));
    assert.match(html, /class="delete-button"/);
    assert.match(html, /<span>Eliminar<\/span>/);
  }
});

test('Guardar y dibujar después de eliminar conserva los demás datos al recargar', () => {
  const datos = inicial(hoy);
  let copia;
  let cantidadVisible;
  conectarTareasGuardadas(
    datos,
    () => {
      copia = JSON.stringify(datos);
      return true;
    },
    () => {
      cantidadVisible = datos.tareas.length;
    }
  );

  for (const id of ['t2', 't4']) {
    taskManager.deleteTask(id);
    assert.ok(taskManager.save());
    taskManager.render();
  }

  const recuperados = JSON.parse(copia);
  assert.equal(cantidadVisible, 10);
  assert.equal(validar(recuperados), true);
  assert.equal(recuperados.tareas.some(t => t.id === 't2' || t.id === 't4'), false);
  assert.deepEqual(recuperados.notas, inicial(hoy).notas);
  assert.equal(taskManager.tasks, datos.tareas);
});

test('Tarea 7: getTaskById devuelve el objeto original o undefined', () => {
  const gestor = new TaskManager();
  const tarea = gestor.addTask('Leer', 'Capítulo 1', hoy);
  assert.equal(gestor.getTaskById(tarea.id), tarea);
  assert.equal(gestor.getTaskById(999), undefined);
  gestor.tasks.push({ id: 't1' });
  assert.equal(gestor.getTaskById('t1'), gestor.tasks[1]);
});

test('Tarea 7: el botón y el ID se mantienen en tarjetas y filas', () => {
  const datos = inicial(hoy);
  conectarTareasGuardadas(datos);
  const tarea = datos.tareas[0];
  for (const html of [taskManager.render([tarea], datos), fila(tarea, datos)]) {
    assert.ok(html.includes('data-task-id="' + tarea.id + '"'));
    assert.equal(html.match(/done-button/g).length, 1);
    assert.ok(html.includes('aria-pressed="false"'));
  }
});

test('Tarea 7: solo la segunda tarea cambia a DONE y puede reabrirse', () => {
  const datos = inicial(hoy);
  datos.tareas = datos.tareas.slice(0, 3);
  datos.tareas.forEach((tarea, indice) => {
    tarea.id = indice + 1;
    tarea.titulo = 'Lectura';
    tarea.porHacer = true;
  });
  conectarTareasGuardadas(datos);
  const seleccionada = taskManager.getTaskById(2);
  completar(seleccionada, true, hoy);
  actualizarCampos(seleccionada);
  assert.deepEqual(datos.tareas.map(t => t.status), ['PORHACER', 'DONE', 'PORHACER']);
  const html = taskManager.render(datos.tareas, datos);
  assert.equal(html.match(/aria-pressed="true"/g).length, 1);
  assert.match(html, /Reabrir Lectura/);
  completar(seleccionada, false, hoy);
  actualizarCampos(seleccionada);
  assert.equal(seleccionada.status, 'PORHACER');
});

const { cargarTareasGuardadas } = await import(new URL('js/index.js', base));

test('Tarea 8: save guarda tasks en JSON y currentId como texto', () => {
  const anteriores = globalThis.localStorage;
  const almacenamiento = new Map();
  globalThis.localStorage = {
    getItem: (clave) => almacenamiento.get(clave) ?? null,
    setItem: (clave, valor) => almacenamiento.set(clave, valor),
  };

  try {
    const gestor = new TaskManager(8);
    gestor.addTask('Leer', 'Terminar el capítulo', hoy);

    assert.equal(gestor.save(), true);
    assert.deepEqual(JSON.parse(almacenamiento.get('tasks')), gestor.tasks);
    assert.equal(almacenamiento.get('currentId'), '9');
  } finally {
    globalThis.localStorage = anteriores;
  }
});

test('Tarea 8: load recupera tareas y el contador para la siguiente tarea', () => {
  const anteriores = globalThis.localStorage;
  const almacenamiento = new Map();
  globalThis.localStorage = {
    getItem: (clave) => almacenamiento.get(clave) ?? null,
    setItem: (clave, valor) => almacenamiento.set(clave, valor),
  };

  try {
    const gestorAnterior = new TaskManager(24);
    gestorAnterior.addTask('Primera', 'Prueba', hoy);
    gestorAnterior.addTask('Segunda', 'Prueba', hoy);
    gestorAnterior.tasks[0].status = 'DONE';
    gestorAnterior.save();

    const gestorNuevo = new TaskManager();
    assert.equal(gestorNuevo.load(), true);
    assert.equal(gestorNuevo.tasks.length, 2);
    assert.equal(gestorNuevo.tasks[0].status, 'DONE');
    assert.equal(gestorNuevo.currentId, 26);
    assert.equal(gestorNuevo.addTask('Tercera', 'Prueba', hoy).id, 27);
  } finally {
    globalThis.localStorage = anteriores;
  }
});

test('Tarea 8: la aplicación conecta las tareas cargadas con el render', () => {
  const anteriores = globalThis.localStorage;
  const almacenamiento = new Map();
  const datos = inicial(hoy);
  datos.currentId = 30;
  completar(datos.tareas[0], true, hoy);
  actualizarCampos(datos.tareas[0]);
  almacenamiento.set('tasks', JSON.stringify(datos.tareas));
  almacenamiento.set('currentId', '30');
  globalThis.localStorage = {
    getItem: (clave) => almacenamiento.get(clave) ?? null,
    setItem: (clave, valor) => almacenamiento.set(clave, valor),
  };

  try {
    let dibujada = false;
    conectarTareasGuardadas(datos, () => true, () => {
      dibujada = true;
    });

    assert.equal(cargarTareasGuardadas(datos), true);
    assert.equal(taskManager.tasks, datos.tareas);
    assert.equal(taskManager.currentId, 30);
    assert.equal(taskManager.tasks[0].status, 'DONE');
    taskManager.render();
    assert.equal(dibujada, true);
  } finally {
    globalThis.localStorage = anteriores;
  }
});
