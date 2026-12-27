"""Validar personas, familias y fuentes. Completar valoraciones pendientes."""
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
    """Conservar las valoraciones manuales y completar sólo los vínculos omitidos."""
    def exigir(condicion, detalle):
        if not condicion:
            raise ValueError(detalle)

    def validar_fuentes(claves):
        referencias = claves.split() if isinstance(claves, str) else claves
        faltan = set(referencias).difference(fuentes)
        exigir(not faltan, f"Revisar fuentes {sorted(faltan)}")

    personas = data["personas"]
    exigir(data.get("raiz") in personas, "Falta la persona raíz")
    familias = data.setdefault("familias", [])
    padres = {}
    for clave, persona in personas.items():
        exigir(clave and len(clave.split()) == 1 and persona.get("nombre"), f"Revisar persona {clave}")
        validar_fuentes(persona.get("fuentes", []))
        validar_fuentes(persona.get("investigacion", []))
        for _, _, _, refs in persona.get("eventos", []):
            validar_fuentes(refs)
        for _, _, _, *refs in persona.get("hechos", []):
            validar_fuentes(refs)

    for familia in familias:
        grupo = familia["progenitores"]
        exigir(1 <= len(grupo) <= 2 and len(set(grupo)) == len(grupo), f"Revisar progenitores {grupo}")
        for clave in grupo + familia["hijos"] + familia.get("pistas", []):
            exigir(clave in personas, f"Persona desconocida {clave}")
        validar_fuentes(familia.setdefault("fuentes", []))
        for _, _, _, refs in familia.get("eventos", []):
            validar_fuentes(refs)
        for hijo in familia["hijos"]:
            exigir(hijo not in padres, f"Filiación duplicada de {hijo}")
            padres[hijo] = grupo

    equivalencias = data.setdefault("equivalenciasEnEstudio", {})
    for persona, alternativa in equivalencias.items():
        exigir(persona in personas and alternativa in personas, f"Equivalencia desconocida {persona}")

    def comprobar_ciclos(alternativas):
        visitados, camino = set(), set()

        def visitar(hijo):
            exigir(hijo not in camino, f"Ciclo familiar en {hijo}")
            if hijo in visitados:
                return
            camino.add(hijo)
            for padre in padres.get(alternativas.get(hijo, hijo), []):
                visitar(padre)
            camino.remove(hijo)
            visitados.add(hijo)

        for clave in personas:
            visitar(clave)

    comprobar_ciclos({})
    if equivalencias:
        comprobar_ciclos(equivalencias)

    filas = cuaderno.setdefault("filiaciones", [])
    clasificados = set()
    for hijo, grupo, estado, claves, nota in filas:
        exigir(estado in VALORACIONES and nota.strip() and grupo.split(), f"Revisar filiación de {hijo}")
        validar_fuentes(claves)
        exigir(estado == "familiar" or claves.strip(), f"Faltan fuentes para {hijo}")
        for padre in grupo.split():
            par = (hijo, padre)
            exigir(padre in padres.get(hijo, []), f"Filiación desconocida {par}")
            exigir(par not in clasificados, f"Vínculo repetido {par}")
            clasificados.add(par)

    for familia in familias:
        for hijo in familia["hijos"]:
            faltantes = [p for p in padres[hijo] if (hijo, p) not in clasificados]
            if faltantes:
                filas.append([hijo, " ".join(faltantes), "familiar", " ".join(familia["fuentes"]),
                              "Filiación del árbol familiar pendiente de revisión."])

    for clave, pregunta, lugar, objetivo, pista, refs in cuaderno.setdefault("preguntas", []):
        exigir(clave in personas and all((pregunta, lugar, objetivo, pista)), f"Revisar pregunta de {clave}")
        validar_fuentes(refs)
    anteriores = set()
    for lugar, periodo, consulta, resultado, lectura, control, refs in cuaderno.setdefault("busquedas", []):
        clave = (lugar, periodo, consulta, refs)
        exigir(clave not in anteriores, f"Consulta repetida {clave}")
        anteriores.add(clave)
        exigir(resultado in {"parcial", "hallazgo", "acceso", "sin_coincidencia"} and lectura.strip(), consulta)
        exigir(resultado != "sin_coincidencia" or control.strip(), f"Falta control para {consulta}")
        validar_fuentes(refs)

    def anio(clave, tipo):
        for evento, fecha, *_ in personas[clave].get("eventos", []):
            if evento == tipo and re.fullmatch(r"(?:(?:\d{1,2} )?[A-Z]{3} )?\d{4}", fecha):
                return int(fecha[-4:])

    for clave in personas:
        nacimiento, muerte = anio(clave, "BIRT"), anio(clave, "DEAT")
        if nacimiento and muerte:
            exigir(nacimiento <= muerte, f"Defunción anterior al nacimiento de {clave}")
        for padre in padres.get(clave, []):
            origen, fin = anio(padre, "BIRT"), anio(padre, "DEAT")
            if nacimiento and origen:
                exigir(nacimiento > origen, f"Revisar nacimientos de {clave} y {padre}")
            if nacimiento and fin:
                exigir(nacimiento <= fin + 1, f"Revisar defunción de {padre} y nacimiento de {clave}")
