"""Controles del cuaderno. La clasificación de cada vínculo es manual."""
import re

VALORACIONES = {
    "acta": "Con acta",
    "testimonio": "Confirmado de palabra",
    "bibliografia": "Estudio publicado",
    "indice": "Índice sin cotejo del original",
    "probable": "Identidad probable",
    "familiar": "Árbol familiar",
}


def revisar(data, fuentes, cuaderno):
    def exigir(condicion, detalle):
        if not condicion:
            raise ValueError(detalle)

    def validar_fuentes(claves):
        exigir(claves.strip() and set(claves.split()) <= fuentes.keys(), f"Revisar fuentes {claves}")

    padres = {}
    for familia in data["familias"]:
        for hijo in familia["hijos"]:
            exigir(hijo not in padres, f"Filiación duplicada de {hijo}")
            padres[hijo] = familia["progenitores"]
    equivalencias = data.get("equivalenciasEnEstudio", {})

    def recorrer(raiz, estudio=False):
        visitados, camino, vinculos = set(), set(), set()
        def visitar(hijo):
            exigir(hijo not in camino, f"Ciclo familiar en {hijo}")
            if hijo in visitados:
                return
            camino.add(hijo)
            clave = equivalencias.get(hijo, hijo) if estudio else hijo
            for padre in padres.get(clave, []):
                vinculos.add((hijo, padre))
                visitar(padre)
            camino.remove(hijo)
            visitados.add(hijo)
        visitar(raiz)
        return vinculos

    esperados = recorrer("ignacio")
    recorrer("sara", True)
    clasificados = set()
    for hijo, grupo, estado, claves, nota in cuaderno["filiaciones"]:
        exigir(estado in VALORACIONES and nota.strip(), hijo)
        validar_fuentes(claves)
        if estado == "acta":
            # La lectura del original en un archivo digital puede constar sin copia local.
            citadas = (fuentes[k] for k in claves.split())
            exigir(any(f.get("imagenes") or f.get("lectura_original") is True for f in citadas),
                   f"Falta imagen o constancia de lectura del original para {hijo}")
        for padre in grupo.split():
            par = (hijo, padre)
            exigir(par not in clasificados, f"Vínculo repetido {par}")
            clasificados.add(par)
    exigir(clasificados == esperados, f"Revisar filiaciones {clasificados ^ esperados}")
    for clave, pregunta, lugar, objetivo, pista, refs in cuaderno["preguntas"]:
        exigir(clave in data["personas"] and all((pregunta,lugar,objetivo,pista)), clave)
        validar_fuentes(refs)
    anteriores = set()
    for lugar, periodo, consulta, resultado, lectura, control, refs in cuaderno["busquedas"]:
        clave = (lugar, periodo, consulta, refs)
        exigir(clave not in anteriores, f"Consulta repetida {clave}")
        anteriores.add(clave)
        exigir(resultado in {"parcial","hallazgo","acceso","sin_coincidencia"} and lectura.strip(), consulta)
        exigir(resultado != "sin_coincidencia" or control.strip(), f"Falta control para {consulta}")
        validar_fuentes(refs)

    # Omitir estimaciones, intervalos y fechas incompletas sin año cierto.
    def anio(k, tipo):
        for evento, fecha, *_ in data["personas"][k].get("eventos", []):
            if evento == tipo and re.fullmatch(r"(?:\d{1,2} [A-Z]{3} )?\d{4}", fecha):
                return int(fecha[-4:])
    for k in data["personas"]:
        nacimiento, muerte = anio(k,"BIRT"), anio(k,"DEAT")
        if nacimiento and muerte:
            exigir(nacimiento <= muerte, f"Defunción anterior al nacimiento de {k}")
        for padre in padres.get(k, []):
            origen, fin = anio(padre,"BIRT"), anio(padre,"DEAT")
            if nacimiento and origen:
                exigir(nacimiento > origen, f"Revisar nacimientos de {k} y {padre}")
            if nacimiento and fin:
                exigir(nacimiento <= fin+1, f"Revisar defunción de {padre} y nacimiento de {k}")
