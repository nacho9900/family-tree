"""Crear una copia limpia e independiente sin borrar ni copiar el caso real."""
import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

BASE = Path(__file__).resolve().parent
MODULOS = [
    'generar.py', 'revision.py', 'cronologia.py', 'geografia.py', 'gedcom.py',
    'plantilla.html', 'abanico.js', 'abanico.css', 'revision.js', 'revision.css',
    'mapa.js', 'mapa.css',
]


def crear(destino):
    destino = destino.expanduser().resolve()
    if destino.exists():
        raise SystemExit(f"Ya existe {destino}. Elegí un directorio nuevo. No se reemplazó nada.")
    if BASE in destino.parents and destino.parent != BASE:
        raise SystemExit("Elegí un directorio hermano del repositorio o una carpeta nueva en su raíz.")
    destino.mkdir(parents=True)
    (destino / 'visor').mkdir()
    (destino / 'docs').mkdir()
    privado = destino / 'privado'
    (privado / 'archivo').mkdir(parents=True)
    for file in MODULOS:
        shutil.copyfile(BASE / 'visor' / file, destino / 'visor' / file)
    for file in ('docs/investigar.md', 'docs/formato.md', 'LICENSE'):
        shutil.copyfile(BASE / file, destino / file)
    shutil.copyfile(BASE / 'docs' / 'inicio.md', destino / 'README.md')
    (destino / '.gitignore').write_text(
        'privado/\n**/archivo/\n__pycache__/\n.DS_Store\n.env*\n*.ged\n*.gedcom\n*.jpg\n*.png\n*.pdf\nindex.html\n', encoding='utf-8')
    vacio = {
        'titulo': 'Mi familia', 'raiz': 'yo',
        'personas': {'yo': {'nombre': 'Yo', 'rol': 'Persona central', 'fecha': ''}},
        'familias': [], 'fuentes': {}, 'investigacion': {}, 'lugares': [], 'oficios': {}
    }
    (privado / 'arbol.json').write_text(json.dumps(vacio, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    subprocess.run([sys.executable, '-B', str(destino / 'visor' / 'generar.py')], cwd=destino, check=True)
    print('Abrí', privado / 'index.html')
    print('Editá', privado / 'arbol.json')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('destino', type=Path, nargs='?', default=BASE.parent / 'mi-arbol')
    crear(parser.parse_args().destino)
