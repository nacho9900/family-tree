"""Construir un visor autocontenido y un GEDCOM desde privado/arbol.json."""
import base64
import json
import re
from pathlib import Path
from urllib.parse import urlsplit

if __package__:
    from .cronologia import controlar
    from .gedcom import exportar
    from .geografia import compilar
    from .revision import revisar
else:
    from cronologia import controlar
    from gedcom import exportar
    from geografia import compilar
    from revision import revisar


VISOR = Path(__file__).resolve().parent
ID = re.compile(r"[a-zA-Z0-9_-]{1,96}")
MARCA = re.compile(r"%%([A-Z_]+)%%")


def exigir(condicion, mensaje):
    if not condicion:
        raise ValueError(mensaje)


def texto(valor):
    return isinstance(valor, str) and bool(valor.strip())


def objeto(pares):
    """Evitar que un ID repetido en el JSON borre silenciosamente una ficha."""
    resultado = {}
    for k, valor in pares:
        exigir(k not in resultado, f"Clave repetida {k}")
        exigir(k not in {"__proto__", "constructor", "prototype"}, f"Clave reservada {k}")
        resultado[k] = valor
    return resultado


def enlace(url):
    exigir(texto(url) and not re.search(r'[\s\\<>"\x00-\x1f\x7f]', url), "Enlace inválido")
    partes = urlsplit(url)
    exigir(partes.scheme in {"http", "https"} and partes.hostname and partes.username is None,
           "Usá un enlace completo con http o https, sin credenciales")
    # La propiedad port también detecta posibles errores de formato.
    if partes.port is not None:
        exigir(partes.port > 0, "Puerto inválido")


def lista_de_textos(valores, contexto, longitud=None):
    exigir(isinstance(valores, list) and all(isinstance(v, str) for v in valores)
           and (longitud is None or len(valores) == longitud), f"Revisar {contexto}")


def eventos(ficha, contexto):
    for fila in ficha.get("eventos", []):
        exigir(isinstance(fila, list) and len(fila) == 4, f"Revisar eventos de {contexto}")
        codigo, fecha, lugar, claves = fila
        exigir(texto(codigo) and re.fullmatch(r"[A-Z_][A-Z0-9_]{0,30}", codigo)
               and isinstance(fecha, str) and isinstance(lugar, str), f"Evento incorrecto de {contexto}")
        lista_de_textos(claves, contexto)


def preparar(arbol):
    """Separar los datos del árbol de las colecciones que el visor carga aparte."""
    exigir(isinstance(arbol, dict), "El archivo debe contener un objeto JSON")
    personas = arbol.get("personas")
    exigir(isinstance(personas, dict) and texto(arbol.get("raiz")) and arbol["raiz"] in personas,
           "Indicá una raíz que exista en personas")
    fuentes = arbol.pop("fuentes", {})
    cuaderno = arbol.pop("investigacion", {})
    oficios = arbol.pop("oficios", {})
    exigir(all(isinstance(v, dict) for v in (fuentes, cuaderno, oficios)), "Revisar fuentes, investigación y oficios")
    for campo in ("familias", "lugares", "vinculos_mapa"):
        exigir(isinstance(arbol.setdefault(campo, []), list), f"Se esperaba una lista en {campo}")
    for campo in ("ramas", "banderas", "equivalenciasEnEstudio"):
        exigir(isinstance(arbol.setdefault(campo, {}), dict), f"Se esperaba un objeto en {campo}")
    exigir(texto(arbol.setdefault("titulo", "Archivo familiar")), "Revisar título del árbol")
    for clave, ficha in personas.items():
        exigir(ID.fullmatch(clave) and isinstance(ficha, dict) and texto(ficha.get("nombre")),
               f"Revisar identificador o nombre de persona {clave}")
        for campo, valor in (("rol", "Familiar"), ("fecha", "Sin fecha"), ("nota", "")):
            exigir(isinstance(ficha.setdefault(campo, valor), str), f"Revisar {campo} de {clave}")
        for campo in ("fuentes", "investigacion", "variantes"):
            lista_de_textos(ficha.get(campo, []), clave)
        eventos(ficha, clave)
        for hecho in ficha.get("hechos", []):
            lista_de_textos(hecho, clave)
            exigir(len(hecho) >= 3, f"Falta fecha, título o texto de un hecho de {clave}")
    for familia in arbol["familias"]:
        exigir(isinstance(familia, dict), "Revisar familia")
        for campo in ("progenitores", "hijos", "fuentes", "pistas", "tipos_matrimonio"):
            lista_de_textos(familia.get(campo, []), campo)
        exigir("progenitores" in familia and "hijos" in familia, "Faltan progenitores o hijos")
        eventos(familia, "familia")
    for clave, fuente in fuentes.items():
        exigir(ID.fullmatch(clave) and isinstance(fuente, dict) and texto(fuente.get("titulo")),
               f"Revisar identificador o título de fuente {clave}")
        for campo in ("lugar", "texto"):
            exigir(isinstance(fuente.setdefault(campo, ""), str), f"Revisar {campo} de {clave}")
        lista_de_textos(fuente.get("imagenes", []), clave)
        if not fuente.get("imagenes"):
            fuente.pop("imagenes", None)
        if "enlace" in fuente:
            enlace(fuente["enlace"])
            fuente.setdefault("rotulo", "Abrir fuente")
        for otro in fuente.get("otros", []):
            lista_de_textos(otro, clave, 2)
            enlace(otro[1])
    for campo, n in (("filiaciones", 5), ("preguntas", 6), ("busquedas", 7), ("ramas", 6)):
        exigir(isinstance(cuaderno.setdefault(campo, []), list), f"Se esperaba una lista en {campo}")
        for fila in cuaderno[campo]:
            lista_de_textos(fila, campo, n)
    for campo in ("prensa", "notas"):
        exigir(isinstance(cuaderno.setdefault(campo, []), list), f"Se esperaba una lista en {campo}")
        for fila in cuaderno[campo]:
            lista_de_textos(fila, campo, 3)
            exigir(set(fila[2].split()) <= fuentes.keys(), f"Revisar las fuentes de {fila[0]}")
    revisar(arbol, fuentes, cuaderno)
    padres = {h: f["progenitores"] for f in arbol["familias"] for h in f["hijos"]}
    for inicio, nombre, objetivo, documento, motivo, refs in cuaderno["ramas"]:
        miembros, pendientes = set(), [inicio]
        while pendientes:
            clave = pendientes.pop()
            if clave not in miembros:
                miembros.add(clave)
                pendientes.extend(padres.get(clave, []))
        exigir(inicio in personas and objetivo in miembros and all((nombre, documento, motivo))
               and set(refs.split()) <= fuentes.keys(), f"Revisar rama {nombre}")
    cuaderno["fechas"] = controlar(arbol, fuentes)
    sitios = compilar(arbol, fuentes, arbol["lugares"], arbol["vinculos_mapa"], oficios)
    return fuentes, cuaderno, oficios, sitios


def fotos(carpeta, fuentes):
    base = carpeta / "archivo"
    identificadores = {k for ficha in fuentes.values() for k in ficha.get("imagenes", [])}
    bloques = []
    for clave in sorted(identificadores):
        exigir(len(clave) <= 240 and all(ID.fullmatch(p) for p in clave.split("/")),
               f"Identificador de foto inválido {clave}")
        ruta = (base / (clave + ".jpg")).resolve()
        exigir(not base.is_symlink() and ruta.is_relative_to(base) and ruta.is_file(),
               f"Falta una foto válida en archivo para {clave}")
        contenido = ruta.read_bytes()
        exigir(contenido.startswith(b"\xff\xd8\xff"), f"Se esperaba una imagen JPEG en {clave}")
        imagen = base64.b64encode(contenido).decode("ascii")
        bloques.append(f'<script type="application/octet-stream" id="photo-{clave}">data:image/jpeg;base64,{imagen}</script>')
    return "\n".join(bloques)


def pagina(arbol, fuentes, cuaderno, oficios, sitios, ged, imagenes):
    def leer(nombre):
        return (VISOR / nombre).read_text(encoding="utf-8")

    recursos = {}
    for nombre in ("abanico", "mapa", "revision"):
        recursos[nombre.upper()] = leer(nombre + ".js")
        recursos[nombre.upper() + "_CSS"] = leer(nombre + ".css")
    plantilla = MARCA.sub(lambda m: recursos.get(m[1], m[0]), leer("plantilla.html"))
    objetos = dict(FAMILIA=arbol, FUENTES=fuentes, CUADERNO=cuaderno, OFICIOS=oficios, LUGARES=sitios, GED=ged)
    # Sustituir los datos en una sola pasada. Los textos familiares pueden contener
    # caracteres HTML o incluso una cadena igual a una marca de la plantilla.
    datos = {k: json.dumps(v, ensure_ascii=False, allow_nan=False).replace("<", r"\u003c")
             for k, v in objetos.items()}
    datos["FOTOS"] = imagenes
    return MARCA.sub(lambda m: datos[m[1]], plantilla)


def desde(carpeta):
    """Leer arbol.json y generar los dos archivos al lado del original."""
    carpeta = Path(carpeta).resolve()
    entrada = carpeta / "arbol.json"
    salidas = (carpeta / "index.html", carpeta / "familia.ged")
    exigir(not any(p.is_symlink() for p in (entrada, *salidas)), "Se requieren archivos locales sin enlaces simbólicos")
    arbol = json.loads(entrada.read_text(encoding="utf-8-sig"), object_pairs_hook=objeto)
    fuentes, cuaderno, oficios, sitios = preparar(arbol)
    ged = exportar(arbol, fuentes, cuaderno["filiaciones"], oficios)
    html = pagina(arbol, fuentes, cuaderno, oficios, sitios, ged, fotos(carpeta, fuentes))
    salidas[0].write_text(html, encoding="utf-8")
    salidas[1].write_bytes(ged.encode("utf-8"))
    return salidas[0]


if __name__ == "__main__":
    try:
        print(desde(VISOR.parent / "privado"))
    except (OSError, ValueError, TypeError, KeyError) as error:
        raise SystemExit(f"No se pudo generar el árbol. {error}") from None
