import { seleccionar } from '../componentes/ui.js';

const url = new URL('../../temas/catalogo.json', import.meta.url);
export let temas = [];

export async function cargarTemas() {
  try {
    temas = (await (await fetch(url)).json()).temas;
  } catch {
    temas = [
      {
        id: 'obsidiana',
        nombre: 'Obsidiana',
        imagenes: {
          fondo: 'fondo.webp',
          bienvenida: 'bienvenida.webp',
        },
      },
    ];
  }
}

export function imagen(tema, clave) {
  const archivo = tema.imagenes[clave];
  return archivo ? new URL(tema.id + '/imagenes/' + archivo, url).href : '';
}

export function aplicarTema(id) {
  const tema = temas.find((temaCatalogo) => temaCatalogo.id === id) || temas[0];
  const css = new URL(tema.id + '/tema.css', url);
  const raiz = document.documentElement;
  raiz.dataset.tema = tema.id;
  if (seleccionar('#tema').href !== css.href) {
    seleccionar('#tema').href = css.href;
  }
  for (const clave of ['fondo', 'bienvenida', 'fondoMovil']) {
    const img = imagen(tema, clave);
    raiz.style.setProperty('--img-' + clave, img ? 'url("' + img + '")' : 'none');
  }
}
