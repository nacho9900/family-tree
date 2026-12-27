# Mi árbol familiar

Abrí `privado/index.html` con doble clic. La ficha inicial se llama «Yo». Editá `privado/arbol.json` con un editor de texto o con ayuda de un agente y ejecutá este comando desde la carpeta del proyecto con Python 3.10 o posterior.

```sh
python3 visor/generar.py
```

Volvé a cargar el HTML. El generador también escribe `privado/familia.ged`. Los cambios se hacen en el JSON. El visor HTML es de consulta y se vuelve a generar.

- [Ejemplos de personas, fuentes y familias](docs/formato.md)
- [Cómo buscar y evaluar documentos](docs/investigar.md)

**Para agentes de IA.** Empezá con la información de la persona que te pidió el árbol. Conservá los identificadores de las fichas durante las correcciones. Buscá de una generación por vez, contrastá posibles homónimos, guardá los enlaces a documentos y registrá las dudas. Evitá mezclar otras genealogías. Las imágenes son referencias locales, no se incluyen en el GEDCOM. Hacé una copia de seguridad privada antes de unificar personas o cambiar muchas relaciones.

La carpeta `privado/` queda fuera de Git por defecto. No la agregues a un repositorio público. Antes de compartir una copia del HTML revisá todos los datos incrustados, incluidas personas vivas, notas e imágenes. El árbol no requiere Internet. El mapa usa bibliotecas y servicios cartográficos externos al abrirlo con localidades cargadas.
