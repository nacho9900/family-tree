"""Cruzar localidades con eventos sin confundir una pista con una residencia."""
import re

TITULOS = {
    "BIRT": "Nacimiento", "BAPM": "Bautismo", "MARR": "Matrimonio",
    "DEAT": "Defunción", "BURI": "Sepultura", "RESI": "Residencia",
    "EMIG": "Partida", "IMMI": "Llegada", "CENS": "Censo",
}
EUROPA = set("""
albania|alemania|andorra|armenia|austria|azerbaiyán|bélgica|bielorrusia|bosnia y herzegovina|
bulgaria|chequia|chipre|croacia|dinamarca|eslovaquia|eslovenia|españa|estonia|finlandia|francia|
georgia|grecia|hungría|irlanda|islandia|italia|kosovo|letonia|liechtenstein|lituania|luxemburgo|
macedonia del norte|malta|moldavia|mónaco|montenegro|noruega|países bajos|polonia|portugal|
reino unido|república checa|rumania|rumanía|rusia|san marino|serbia|suecia|suiza|ucrania|
ciudad del vaticano|vaticano|europa
""".strip().replace("\n", "").split("|"))


def localidad(lugar, sitios):
    """Admitir tanto el nombre simple como «localidad · región» para homónimos."""
    partes = [parte.strip() for parte in lugar.split(",")]
    for i, nombre in enumerate(partes):
        for region in partes[i + 1:]:
            compuesto = f"{nombre} · {region}"
            if compuesto in sitios:
                return compuesto
        if nombre in sitios:
            return nombre


def zona(region):
    pais = re.split(r"[·,]", region)[-1].strip().casefold()
    if pais == "argentina":
        return "ar"
    return "eu" if pais in EUROPA else "otra"


def compilar(data, fuentes, lugares, enlaces, oficios):
    personas = data["personas"]
    sitios = {}
    for i, fila in enumerate(lugares):
        nombre, lat, lon, fecha, resumen, claves, refs, region, *opciones = fila
        if nombre in sitios or not nombre or not (-90 <= lat <= 90 and -180 <= lon <= 180):
            raise ValueError(f"Revisar localidad {nombre}")
        if not set(claves.split()) <= personas.keys() or not set(refs.split()) <= fuentes.keys():
            raise ValueError(f"Revisar referencias de {nombre}")
        sitios[nombre] = dict(id=i, name=nombre, lat=lat, lon=lon, date=fecha, note=resumen,
                              people=claves.split(), refs=refs.split(), region=region,
                              zone=opciones[0] if opciones else zona(region),
                              present=[], born=[], facts={})

    def registrar(nombre, clave, titulo, anio, refs, cuenta=True, nace=False):
        if nombre not in sitios or clave not in personas or not set(refs) <= fuentes.keys():
            raise ValueError(f"Revisar vínculo geográfico de {clave} en {nombre}")
        sitio = sitios[nombre]
        sitio["people"].append(clave)
        sitio["refs"].extend(refs)
        if cuenta:
            sitio["present"].append(clave)
        if nace:
            sitio["born"].append(clave)
        sitio["facts"].setdefault(clave, []).append([anio, titulo])

    def evento(clave, datos, ceremonia=None):
        tipo, fecha, lugar, refs = datos
        nombre = localidad(lugar, sitios)
        if not nombre:
            return
        anios = re.findall(r"\d{4}", fecha)
        texto = "–".join(anios)
        for prefijo, etiqueta in (("ABT ", "c. "), ("BEF ", "antes de "), ("AFT ", "después de ")):
            if texto and fecha.startswith(prefijo):
                texto = etiqueta + texto
        titulo = TITULOS.get(tipo, tipo)
        if ceremonia:
            titulo += " " + ceremonia.lower()
        if tipo == "BIRT" and personas[clave].get("nacimiento_probable"):
            titulo += " probable"
        if texto:
            titulo += " · " + texto
        registrar(nombre, clave, titulo, int(anios[0]) if anios else 9999, refs, nace=tipo == "BIRT")

    for clave, persona in personas.items():
        for dato in persona.get("eventos", []):
            evento(clave, dato)
    for familia in data.get("familias", []):
        bodas = iter(familia.get("tipos_matrimonio", []))
        for dato in familia.get("eventos", []):
            ceremonia = next(bodas, None) if dato[0] == "MARR" else None
            for clave in familia["progenitores"]:
                evento(clave, dato, ceremonia)
    for nombre, claves, anio, texto, refs, clase in enlaces:
        if clase not in {"hecho", "pista", "nacimiento"}:
            raise ValueError(f"Clase de vínculo desconocida {clase}")
        for clave in claves.split():
            registrar(nombre, clave, texto, anio, refs.split(), clase != "pista", clase == "nacimiento")
    for clave, (oficio, refs) in (oficios or {}).items():
        if clave not in personas or not oficio or not set(refs) <= fuentes.keys():
            raise ValueError(f"Revisar oficio de {clave}")
    nacidos = set()
    for sitio in sitios.values():
        for campo in ["refs", "people", "present", "born"]:
            sitio[campo] = list(dict.fromkeys(sitio[campo]))
        if nacidos.intersection(sitio["born"]):
            raise ValueError(f"Localidad de nacimiento duplicada en {sitio['name']}")
        nacidos.update(sitio["born"])
        for hechos in sitio["facts"].values():
            hechos.sort(key=lambda hecho: hecho[0])
        sitio["born"].sort(key=lambda k: sitio["facts"][k][0][0])
    return list(sitios.values())
