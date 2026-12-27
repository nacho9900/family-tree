"""Comparar fechas documentadas y recuperar discrepancias conservadas en notas."""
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


# Fechas alternativas que no se exportan como certezas. Las marcas de la nota
# permiten retirar el aviso al resolver el caso sin cambiar el registro original.
_BAUTISMOS = {
    'victorianaS': (('1883', '1884'), 'mhLei',
        'El árbol sitúa el bautismo en Nogoyá el 16 dic 1883 y el nacimiento en 1884. Revisar el libro de Nuestra Señora del Carmen.'),
    'carolinaG': (('7 de enero', '24 de diciembre', '1900'), 'mhGal',
        'El bautismo figura el 7 ene 1900 y el nacimiento el 24 dic del mismo año. Cotejar ambos asientos en Nogoyá.'),
    'mauricioG': (('10 de mayo', '19 de septiembre', '1870'), 'mhGal mhHijosG',
        'La cristianización del 10 may 1870 precede al nacimiento del 19 sep. El bautismo del 5 oct sí concuerda con ese nacimiento.'),
}

_GRUPOS = [
    ({'frPierreM': '1761', 'frFrancoise': '1761', 'frPeronne': 'ABT 1761'}, 'sabMorel',
     'El árbol ubica a Pierre y Françoise Morel en 1761 y a Péronne hacia ese año. Buscar los tres bautismos antes de suponer un parto múltiple.'),
    ({'margaC': '1885', 'santiagoC': '1885'}, 'bautHnos86 mhAC fsAC',
     'Los bautismos 142 y 143 nombran a Angela Caino y sitúan los nacimientos en octubre y diciembre de 1885. Cotejar el año en los registros civiles.'),
    ({'suErnestina': '1867', 'suErnesto': 'ABT 1867'}, 'suMH visp14 suCenso',
     'El árbol distingue a María Ernestina y Ernesto hacia 1867. El registro suizo menciona a una niña de 1868 y el censo argentino a un varón de dos años. Cotejar los bautismos.'),
]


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
        if not refs:
            return
        vistos.add(clave)
        avisos.append([persona, titulo, texto, ' '.join(refs)])

    if '20 de mayo' in personas.get('joseFG', {}).get('nota','') and any(
        _fecha(b) == '30 may 1906' for b in _fechas(personas['joseFG'], 'BIRT')
    ):
        agregar(('dia', 'joseFG'), 'joseFG', 'Dos fechas para José Fernando Galvan',
                'En el bautismo de Saladillo se lee 30 de mayo de 1906. La familia registró el 20 en MyHeritage. Falta cotejar el acta civil.',
                ['bapGalvan06', 'mhJoseFG'])

    for k, (marcas, refs, texto) in _BAUTISMOS.items():
        if k in personas and all(m in personas[k].get('nota', '') for m in marcas):
            agregar(('bautismo', k), k, 'Ceremonia anterior al nacimiento atribuido', texto, refs.split())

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
    for familia in data['familias']:
        padres = familia['progenitores']
        if len(padres) == 2 or familia.get('madre_unica'):
            hermanos.setdefault(padres[-1], set()).update(familia['hijos'])
        bodas = list(_fechas(familia, 'MARR'))
        boda = min(bodas, default=None, key=lambda e: e[0])
        for h in familia['hijos']:
            hijo = nac[h]
            if not hijo:
                continue
            if boda and hijo[1] < boda[0]:
                texto = f'El nacimiento ({_fecha(hijo)}) precede a la boda registrada ({_fecha(boda)}). Revisar las anotaciones marginales.'
                if h == 'gotardo' and padres == ['abrahamR', 'claraS']:
                    texto += ' El bautismo citado identifica a Clara Spinetti. La paternidad de Abraham sigue pendiente.'
                agregar(('boda', h), h, 'Nacimiento anterior a la boda', texto, hijo[2], boda[2])
            for k in padres:
                progenitor = nac[k]
                if progenitor and _edad(progenitor[0], hijo[1]) < 14:
                    agregar(('edad', k, h), h, 'Edad al nacer el hijo',
                            f'Con las fechas atribuidas, {personas[k]["nombre"]} aún no habría cumplido 14 años. Cotejar nacimientos y filiación.',
                            progenitor[2], hijo[2], familia.get('fuentes', []))

    # Comparar también a hijos de la misma madre de distintas uniones.
    for hijos in hermanos.values():
        for grupo, refs, texto in _GRUPOS:
            if grupo.keys() <= hijos and all(
                any(e[0] == 'BIRT' and e[1] == fecha for e in personas[k]['eventos'])
                for k, fecha in grupo.items()
            ):
                agregar(('grupo', tuple(grupo)), next(iter(grupo)), 'Nacimientos cercanos', texto, refs.split())
        for a, b in combinations(sorted(k for k in hijos if nac[k]), 2):
            x, y = nac[a], nac[b]
            # Umbral de revisión, sin inferir fechas de gestación ni partos múltiples.
            if x[0] == x[1] and y[0] == y[1] and 0 < abs((x[0] - y[0]).days) < 240:
                agregar(('cercanos', a, b), a, 'Nacimientos cercanos',
                        f'{personas[a]["nombre"]} ({_fecha(x)}) y {personas[b]["nombre"]} ({_fecha(y)}) figuran con menos de 240 días de diferencia. Cotejar las partidas.',
                        x[2], y[2])
    return avisos
