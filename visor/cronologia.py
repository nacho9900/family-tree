"""Detectar discrepancias de fechas para revisar en las fuentes familiares."""
from calendar import monthrange
from datetime import date
from itertools import combinations


_MESES = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split()
_NOMBRES = 'ene feb mar abr may jun jul ago sep oct nov dic'.split()


def _intervalo(texto):
    """Límites posibles de una fecha GEDCOM cierta. Omitir ABT, BEF, BET, etc."""
    partes = texto.split()
    if not 1 <= len(partes) <= 3 or len(partes[-1]) != 4:
        return None
    try:
        anio = int(partes[-1])
        if len(partes) == 1:
            return date(anio, 1, 1), date(anio, 12, 31)
        mes = _MESES.index(partes[-2]) + 1
        if len(partes) == 2:
            return date(anio, mes, 1), date(anio, mes, monthrange(anio, mes)[1])
        dia = date(anio, mes, int(partes[0]))
        return dia, dia
    except ValueError:
        return None


def _fechas(ficha, tipo):
    for evento, fecha, _, refs in ficha.get('eventos', []):
        if evento == tipo and fecha:
            limites = _intervalo(fecha)
            if limites:
                yield (*limites, refs)


def _edad(inicio, fin):
    return fin.year - inicio.year - ((fin.month, fin.day) < (inicio.month, inicio.day))


def _fecha(evento):
    inicio, fin, _ = evento
    if inicio.month != fin.month:
        return str(inicio.year)
    dia = f'{inicio.day} ' if inicio == fin else ''
    return f'{dia}{_NOMBRES[inicio.month - 1]} {inicio.year}'


def controlar(data, fuentes):
    """Devolver avisos para cotejo sin modificar personas, familias ni fuentes."""
    personas = data['personas']
    nac = {k: next(_fechas(p, 'BIRT'), None) for k, p in personas.items()}
    avisos = []
    vistos = set()

    def agregar(clave, persona, titulo, texto, *grupos):
        if clave in vistos:
            return
        refs = dict.fromkeys(r for grupo in grupos for r in grupo if r in fuentes)
        vistos.add(clave)
        avisos.append([persona, titulo, texto, ' '.join(refs)])

    for k, p in personas.items():
        n = nac[k]
        if not n:
            continue
        for b in _fechas(p, 'BAPM'):
            if b[1] < n[0]:
                agregar(('bautismo', k), k, 'Bautismo anterior al nacimiento atribuido',
                        f'El bautismo figura el {_fecha(b)} y el nacimiento el {_fecha(n)}. Revisar ambas partidas.', b[2], n[2])
        for muerte in _fechas(p, 'DEAT'):
            if _edad(n[1], muerte[0]) > 105:
                agregar(('vida', k), k, 'Más de 105 años de vida',
                        f'Las fechas de nacimiento ({_fecha(n)}) y defunción ({_fecha(muerte)}) requieren confirmar la identidad.', n[2], muerte[2])

    hermanos = {}
    for familia in data.get('familias', []):
        padres = familia['progenitores']
        if len(padres) == 2 or (padres and familia.get('madre_unica')):
            hermanos.setdefault(padres[-1], set()).update(familia['hijos'])
        bodas = list(_fechas(familia, 'MARR'))
        boda = min(bodas, default=None, key=lambda e: e[0])
        for h in familia['hijos']:
            hijo = nac[h]
            if not hijo:
                continue
            if boda and hijo[1] < boda[0]:
                texto = f'El nacimiento ({_fecha(hijo)}) precede a la boda registrada ({_fecha(boda)}). Revisar las anotaciones marginales.'
                agregar(('boda', h), h, 'Nacimiento anterior a la boda', texto, hijo[2], boda[2])
            for k in padres:
                progenitor = nac[k]
                if progenitor and _edad(progenitor[0], hijo[1]) < 14:
                    agregar(('edad', k, h), h, 'Edad al nacer el hijo',
                            f'Con las fechas atribuidas, {personas[k]["nombre"]} aún no habría cumplido 14 años. Cotejar nacimientos y filiación.',
                            progenitor[2], hijo[2], familia.get('fuentes', []))

    # Comparar también a hijos de la misma madre de distintas uniones.
    for hijos in hermanos.values():
        for a, b in combinations(sorted(k for k in hijos if nac[k]), 2):
            x, y = nac[a], nac[b]
            # Umbral de revisión, sin inferir fechas de gestación ni partos múltiples.
            if x[0] == x[1] and y[0] == y[1] and 0 < abs((x[0] - y[0]).days) < 240:
                agregar(('cercanos', a, b), a, 'Nacimientos cercanos',
                        f'{personas[a]["nombre"]} ({_fecha(x)}) y {personas[b]["nombre"]} ({_fecha(y)}) figuran con menos de 240 días de diferencia. Cotejar las partidas.',
                        x[2], y[2])
    return avisos
