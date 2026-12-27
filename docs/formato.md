# Cargar una familia

Editá `privado/arbol.json`. Los nombres de campo y las claves deben conservarse al generar de nuevo. Este ejemplo ficticio se puede copiar en un proyecto vacío para ver dos generaciones, dos lugares y una tarea de investigación.

```json
{
  "titulo": "Familia del ejemplo",
  "raiz": "yo",
  "personas": {
    "yo": {
      "nombre": "Luz Nube",
      "rol": "Persona central",
      "fecha": "n. 1980",
      "eventos": [["BIRT", "1980", "Rosario, Santa Fe, Argentina", ["entrevista"]]]
    },
    "madre": {
      "nombre": "Eva Nube",
      "rol": "Madre",
      "fecha": "n. 1950",
      "fuentes": ["entrevista"],
      "eventos": [
        ["BIRT", "ABT 1950", "Montevideo, Uruguay", ["entrevista"]],
        ["RESI", "1980", "Rosario, Santa Fe, Argentina", ["entrevista"]]
      ],
      "hechos": [["1980", "Trabajo en el puerto", "La familia recuerda que trabajaba en el puerto.", "entrevista"]]
    }
  },
  "familias": [
    {"progenitores": ["madre"], "madre_unica": true, "hijos": ["yo"], "fuentes": ["entrevista"]}
  ],
  "fuentes": {
    "entrevista": {"titulo": "Entrevista familiar", "lugar": "Rosario", "texto": "Luz identificó a su madre y recordó su oficio."}
  },
  "investigacion": {
    "filiaciones": [["yo", "madre", "testimonio", "entrevista", "Testimonio de la hija."]],
    "preguntas": [["madre", "¿Cuándo nació Eva?", "Montevideo", "Obtener la partida de nacimiento", "Comparar padres y domicilio", "entrevista"]],
    "ramas": [["madre", "Nube", "madre", "Partida de nacimiento", "Buscar en los años próximos a 1950", "entrevista"]]
  },
  "oficios": {"madre": ["Trabajadora portuaria", ["entrevista"]]},
  "lugares": [
    ["Rosario", -32.95, -60.65, "1980", "Lugar de residencia.", "", "entrevista", "Santa Fe, Argentina"],
    ["Montevideo", -34.9, -56.16, "1950", "Lugar de origen probable.", "", "entrevista", "Uruguay"]
  ],
  "banderas": {"Uruguay": "🇺🇾"}
}
```

## Convenciones

- Cada persona y fuente tiene una clave breve estable, por ejemplo `p01` o `acta12`. No reutilices una clave para dos homónimos. Una ficha puede tener `nota`, `apellido` compuesto, `breve`, `variantes` y una lista de `fuentes`.
- En cada familia usá un progenitor conocido o dos, en orden padre y madre para los campos HUSB y WIFE de GEDCOM. Para una sola madre indicá `madre_unica`. Cada hijo figura en una familia de origen. Agregá nuevos grupos para otras uniones.
- Cada evento lleva tipo GEDCOM, fecha GEDCOM, localidad y lista de fuentes. Usá BIRT para nacimiento, BAPM para bautismo, DEAT para defunción, RESI para residencia y MARR para una boda dentro de la familia. Ejemplos de fechas válidas son `12 MAY 1910`, `1910`, `ABT 1910` y `BEF 1920`. Dejá el campo vacío si lo desconocés. El texto corto `fecha` se muestra en el abanico.
- En una fuente podés agregar `enlace` y `rotulo`, `nota`, `otros` con pares de etiqueta y URL y `imagenes` con identificadores como `["libro/folio1"]` si tenés `privado/archivo/libro/folio1.jpg`. Sólo agregá material que puedas conservar.
- En `filiaciones` indicá hijo, progenitores separados por espacios, valoración, claves de fuentes separadas por espacios y motivo. Las opciones son `acta`, `testimonio`, `indice`, `bibliografia`, `probable` y `familiar`. Se puede documentar cada progenitor por separado. Las relaciones sin valoración quedan como familiares pendientes.
- Cada fila de `busquedas` lleva lugar, período, consulta, resultado, lectura, control y claves de fuentes. Usá `hallazgo`, `parcial`, `acceso` o `sin_coincidencia`. Este último requiere indicar el control del tramo leído. En `prensa` y `notas` usá filas de título, texto y claves de fuentes.
- Una localidad lleva nombre, latitud y longitud decimales, período, historia, claves de personas mencionadas, fuentes y región. El nombre debe coincidir con un componente del lugar del evento. El último componente indica el país. Las menciones sueltas no se cuentan como nacimientos.
- En `ramas` dentro de `investigacion` agrupá preguntas como en el ejemplo. Para personalizar colores podés agregar al nivel principal `"ramas": {"madre": {"nombre": "Nube", "color": "#285c51"}}`.
