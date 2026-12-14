import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const carpeta = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(carpeta, '..');
const destino = path.join(raiz, 'dist');
const apiUrl = process.env.TASK_PLANNER_API_URL;

if (!apiUrl || !/^https:\/\//.test(apiUrl)) {
  throw new Error('Define TASK_PLANNER_API_URL con la dirección HTTPS del backend.');
}

fs.rmSync(destino, { recursive: true, force: true });
fs.mkdirSync(destino, { recursive: true });

const excluidos = new Set([
  '.git', '.vscode', 'node_modules', 'dist', 'docs', 'tests',
  '.gitignore', 'README.md', 'scripts',
]);

for (const elemento of fs.readdirSync(raiz, { withFileTypes: true })) {
  if (excluidos.has(elemento.name) || elemento.name.startsWith('.env')) {
    continue;
  }

  const origen = path.join(raiz, elemento.name);
  const salida = path.join(destino, elemento.name);
  fs.cpSync(origen, salida, { recursive: true });
}

const archivoConfig = `window.TASK_PLANNER_API_URL = ${JSON.stringify(apiUrl.replace(/\/+$/, ''))};\n`;
fs.writeFileSync(path.join(destino, 'config.js'), archivoConfig, 'utf8');
console.log('Sitio estático listo para Render.');

