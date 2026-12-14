# PLANIFICA

Agenda personal en español con ocho vistas, dos temas y dos variantes de color y almacenamiento local. El proyecto usa HTML5, CSS3, Bootstrap 5.3.3 desde jsDelivr y JavaScript con módulos ES. No requiere instalar dependencias ni compilar el código.

## Abrir en VS Code

1. Descomprime el ZIP y abre la carpeta Task_Planner.
2. En VS Code abre el archivo index.html con Live Server.
3. Otra opción es ejecutar `python -m http.server 5500` desde la carpeta que contiene index.html y visitar http://localhost:5500/.
4. Usa un servidor HTTP para cargar módulos, imágenes y el catálogo de temas. La apertura directa del archivo con doble clic puede bloquearlos.

## Primer uso

La primera apertura muestra datos ficticios. En Configuración puedes quitarlos sin descartar las tareas que ya creaste. El nombre y el tema también se editan allí. El menú del perfil reúne la búsqueda global, los recordatorios y los ajustes. Ctrl + K abre la búsqueda.

Los datos de trabajo permanecen en el navegador y el origen web actual. Cambiar de dominio, puerto, perfil o dispositivo abre un almacenamiento distinto. Para pasar los datos del sitio a tu copia local, usa Configuración → Exportar datos y luego Configuración → Importar copia. La importación requiere confirmación y sustituye los datos guardados. Los archivos de audio personales duran una sesión.

## Sprint 1

La vista Tareas permite crear, editar, completar y eliminar tareas. Alterna entre tarjetas y lista sin perder la búsqueda ni los filtros. La primera apertura incluye cinco tareas abiertas y siete completadas.

El archivo js/index.js inicia la aplicación. La hoja css/styles.css reúne los estilos personalizados. Bootstrap se carga por CDN y requiere conexión a Internet.

### Validación de tareas

La función validFormFieldInput(data) de src/servicios/validacionTarea.js revisa nombre, descripción, fecha y estado. La fecha se propone según el día seleccionado. La hora es opcional. Si editas una tarea antigua sin descripción, completa ese campo antes de guardar.

1. Abre Nueva tarea, borra la fecha sugerida y pulsa Guardar. Deben aparecer tres mensajes y el formulario debe permanecer abierto.
2. Introduce un nombre y una fecha. La alerta debe conservar solo el mensaje de descripción.
3. Completa la descripción. El estado inicial es Por hacer. La alerta debe desaparecer. Al guardar, comprueba la tarjeta en Tareas.

Para comprobar la captura de campos en desarrollo, abre /?depurar#/tareas y consulta la consola al enviar. Este modo muestra los campos recibidos como indicadores y, después de guardar, la colección de tareas. Úsalo solo con datos de prueba.

### Enlaces de entrega

- Trello — enlace pendiente.
- Figma — enlace pendiente.
- Demo en GitHub Pages — enlace pendiente.

## Sprint 2 · Tarea 4

El navegador carga `js/taskManager.js` antes de `js/index.js`. La clase TaskManager inicia su colección vacía. Desde la Tarea 5, al iniciar se conecta esa colección a las tareas guardadas en el navegador.

En Tareas, pulsa el botón junto al nombre para completar la tarjeta. El título se tacha y aparece una marca de verificación. En la vista de todos los estados se abre el grupo Completadas. Pulsa el mismo botón para reabrir la tarea. Si la fecha de entrega ya pasó, volverá a aparecer como vencida.

## Sprint 2 · Tarea 5

La instancia de TaskManager se crea en js/index.js. La aplicación conecta los registros anteriores y conserva sus identificadores. El formulario newTaskForm valida los datos antes de llamar a addTask(). El método incrementa currentId y registra una sola tarea mediante push(). Cada nueva tarea empieza en PORHACER y el formulario se restablece.

- Para pasar una tarea a En progreso o Completada, edita su estado.
- El resumen Abiertas agrupa Por hacer y En progreso que siguen dentro del plazo. Las tareas vencidas se cuentan aparte.
- Para comprobar el registro, abre /?depurar#/tareas, crea dos tareas y consulta taskManager.tasks y taskManager.currentId en la consola. Los ejemplos anteriores tienen identificadores de texto. Los registros nuevos usan números consecutivos.
- Recarga y registra una tercera tarea. El contador debe continuar desde el último valor guardado.

## Sprint 2 · Tarea 6

El botón Eliminar está disponible en las tarjetas, la lista y la agenda del calendario. Se puede cancelar la acción antes de borrar. Al confirmar, deleteTask(taskId) conserva las demás tareas y mantiene el contador de identificadores. Luego save() actualiza la copia local del planificador y render() vuelve a dibujar la vista.

Para probar la eliminación, crea tres tareas de prueba. Elimina la segunda, recarga y comprueba que queden la primera y la tercera. Elimina otra y verifica al recargar que solo quede la última de las tres. Usa un perfil de prueba para mantener tus datos separados.

## Organización

| Carpeta | Contenido |
| --- | --- |
| src/app | Inicio, rutas y coordinación de las vistas |
| src/vistas | Inicio, Tareas, Calendario, Objetivos, Notas, Métricas, Música y Configuración |
| src/componentes | Formularios, buscador, gráficas y controles comunes |
| src/datos | Ejemplos de primera ejecución y frases originales |
| src/servicios | Fechas y cálculos, almacenamiento, audio y temas |
| src/estilos | Reglas compartidas y diseño adaptable |
| temas | Catálogo, colores e imágenes por apariencia |
| assets | Iconos, marca, fuentes, portadas y dos composiciones de piano |
| docs | Referencia visual y guía de recursos |
| tests | Pruebas nativas de Node.js |

## Comportamiento

Las cifras cuentan todas las tareas. Una tarea sin finalizar pasa a vencida al superar su fecha y hora o al terminar el día de vencimiento si carece de hora. La productividad de cada fecha divide las tareas completadas hasta ese día entre las creadas hasta ese día, según el estado actual. Si reabres o eliminas una tarea se recalcula su historial. El enfoque refleja los minutos que registras en Métricas. Las alarmas son recordatorios dentro de la aplicación. No se envían notificaciones al sistema.

## Verificación

Con Node.js 22.12 o superior, ejecuta `node --test tests/planifica.test.mjs` desde la carpeta principal. El sitio funciona sin Node.js en un servidor estático. Las licencias de Inter y Lucide están junto a sus recursos.

## Sprint 3 · Tarea 7

En Tareas, usa **Completar** (Mark As Done) para marcar una tarjeta. En la lista y en el calendario puedes pulsar el cuadro junto al nombre. La tarea se tacha y muestra el estado Completada. **Reabrir** recupera el estado anterior, teniendo en cuenta la fecha de entrega.

El contenedor de la lista escucha los clics de los botones `done-button`. El atributo `data-task-id` permite localizar el registro con `getTaskById(taskId)`. Los registros nuevos usan números y los antiguos pueden tener identificadores de texto. El estado interno de una tarea completada es `DONE`.

Para probarlo, crea tres tareas y completa la segunda. Comprueba que las demás conserven su estado. En modo de prueba (`/?depurar#/tareas`), la consola muestra el contenedor seleccionado. Consulta `taskManager.getTaskById(2)` si el identificador es 2. Recarga para verificar que el cambio se conserva.

## Sprint 3 · Tarea 8

TaskManager guarda las tareas como JSON en Local Storage con la clave `tasks` y guarda `currentId` como texto. Al iniciar, `load()` recupera ambos valores y la aplicación valida la colección antes de mostrarla. El contador continúa desde el último identificador, incluso después de recargar.

La copia completa del planificador también conserva tareas, notas, objetivos, sesiones y ajustes. Ambas formas de guardado se actualizan juntas. Crear, editar, completar y eliminar tareas conserva los cambios al volver a abrir la página.

Para comprobarlo, crea dos tareas, completa una y recarga. Verifica las claves `tasks` y `currentId` en las herramientas del navegador y crea otra tarea para confirmar que continúa la numeración.
