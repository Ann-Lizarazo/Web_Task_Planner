import { fechaLocal, moverDia } from '../servicios/modelo.js';

export function inicial(hoy = fechaLocal()) {
  const dia = (n) => moverDia(hoy, n);
  // Cada fecha indica cuántos días se suman o restan a la fecha inicial.
  const tareas = [
    {
      id: 't0',
      titulo: 'Terminar el informe mensual',
      descripcion:
        'Comparar los resultados del mes con las metas y redactar las conclusiones.',
      prioridad: 'Alta',
      creada: dia(-7),
      fecha: dia(-1),
      hora: '',
      fin: '',
      objetivo: '',
      ejemplo: true,
    },
    {
      id: 't1',
      titulo: 'Responder correos',
      descripcion: 'Responder los mensajes del equipo y confirmar la reunión del viernes.',
      prioridad: 'Baja',
      creada: dia(-2),
      fecha: dia(0),
      hora: '',
      fin: '',
      objetivo: '',
      ejemplo: true,
    },
    {
      id: 't2',
      titulo: 'Planificar la próxima semana',
      descripcion: 'Elegir tres prioridades y reservar tiempo para cada una en la agenda.',
      prioridad: 'Media',
      creada: dia(0),
      fecha: dia(2),
      hora: '',
      fin: '',
      objetivo: 'portfolio',
      ejemplo: true,
    },
    {
      id: 't3',
      titulo: 'Sesión de enfoque',
      descripcion: 'Dedicar 25 minutos a implementar el servicio de tareas en Spring Boot.',
      prioridad: 'Alta',
      creada: dia(-4),
      fecha: dia(1),
      hora: '09:00',
      fin: '',
      objetivo: 'java',
      ejemplo: true,
    },
    {
      id: 't4',
      titulo: 'Organizar el calendario',
      descripcion: 'Pasar las fechas de entrega al calendario y activar los recordatorios.',
      prioridad: 'Media',
      creada: dia(-7),
      fecha: dia(-6),
      hora: '',
      fin: dia(-6),
      objetivo: '',
      ejemplo: true,
    },
    {
      id: 't5',
      titulo: 'Diseñar la portada',
      descripcion: 'Elegir la imagen principal y ajustar el título para la versión móvil.',
      prioridad: 'Media',
      creada: dia(-7),
      fecha: dia(-6),
      hora: '',
      fin: dia(-6),
      objetivo: 'portfolio',
      ejemplo: true,
    },
    {
      id: 't6',
      titulo: 'Revisar la navegación',
      descripcion: 'Probar los enlaces del menú y comprobar que se pueda volver al inicio.',
      prioridad: 'Media',
      creada: dia(-5),
      fecha: dia(-5),
      hora: '',
      fin: dia(-5),
      objetivo: 'portfolio',
      ejemplo: true,
    },
    {
      id: 't7',
      titulo: 'Practicar inglés',
      descripcion: 'Escuchar una entrevista corta y anotar cinco expresiones nuevas.',
      prioridad: 'Media',
      creada: dia(-4),
      fecha: dia(-3),
      hora: '',
      fin: dia(-3),
      objetivo: '',
      ejemplo: true,
    },
    {
      id: 't8',
      titulo: 'Preparar las imágenes',
      descripcion:
        'Optimizar las capturas de los proyectos y redactar sus textos alternativos.',
      prioridad: 'Media',
      creada: dia(-3),
      fecha: dia(-3),
      hora: '',
      fin: dia(-3),
      objetivo: 'portfolio',
      ejemplo: true,
    },
    {
      id: 't9',
      titulo: 'Crear las pruebas de la API',
      descripcion: 'Probar la creación de tareas con datos válidos y con el título vacío.',
      prioridad: 'Alta',
      creada: dia(-2),
      fecha: dia(-2),
      hora: '',
      fin: dia(-2),
      objetivo: 'java',
      ejemplo: true,
    },
    {
      id: 't10',
      titulo: 'Actualizar el portafolio',
      descripcion: 'Añadir PLANIFICA con una captura y un enlace al repositorio.',
      prioridad: 'Media',
      creada: dia(-1),
      fecha: dia(-1),
      hora: '',
      fin: dia(-1),
      objetivo: 'portfolio',
      ejemplo: true,
    },
    {
      id: 't11',
      titulo: 'Repasar Java',
      descripcion:
        'Practicar listas en Java con un ejercicio que filtre tareas pendientes.',
      prioridad: 'Media',
      creada: dia(0),
      fecha: dia(3),
      hora: '',
      fin: '',
      objetivo: 'java',
      ejemplo: true,
    },
  ];
  return {
    version: 1,
    nombre: 'Ana C. Lizarazo',
    tema: 'obsidiana',
    transparencia: 65,
    favoritas: [],
    volumen: 0.6,
    inicio: hoy,
    tareas,
    objetivos: [
      {
        id: 'portfolio',
        titulo: 'Publicar mi portafolio',
        descripcion: 'Diseño, navegación y contenido.',
        ejemplo: true,
      },
      {
        id: 'java',
        titulo: 'Consolidar Java y Spring Boot',
        descripcion: 'Práctica y pruebas de la API.',
        ejemplo: true,
      },
    ],
    notas: [
      {
        id: 'n1',
        titulo: 'Ideas para el portafolio',
        texto: 'Probar el tema de cristal con fondo claro. Revisar la navegación en móvil.',
        fijada: true,
        fecha: hoy,
        ejemplo: true,
      },
      {
        id: 'n2',
        titulo: 'Enfoque de la semana',
        texto: 'Reservar un bloque para escribir pruebas de integración.',
        fijada: false,
        fecha: dia(-1),
        ejemplo: true,
      },
    ],
    sesiones: [120, 150, 185, 245, 210, 260, 180].map((minutos, i) => ({
      id: 's' + i,
      fecha: dia(i - 6),
      minutos,
      ejemplo: true,
    })),
  };
}

// Actualiza solo ejemplos originales que todavía no se han editado.
export function actualizarEjemplos(datos) {
  const modelos = inicial(datos.inicio).tareas;
  let cambio = false;
  for (const tarea of datos.tareas) {
    if (tarea.ejemplo !== true || tarea.descripcion !== '') {
      continue;
    }
    const modelo = modelos.find(
      (modeloInicial) =>
        modeloInicial.id === tarea.id && modeloInicial.titulo === tarea.titulo
    );
    if (!modelo) {
      continue;
    }
    tarea.descripcion = modelo.descripcion;
    if (
      tarea.id === 't11' &&
      tarea.fin === datos.inicio &&
      tarea.fecha === datos.inicio &&
      tarea.creada === datos.inicio
    ) {
      tarea.fin = '';
      tarea.fecha = modelo.fecha;
    }
    cambio = true;
  }
  return cambio;
}
