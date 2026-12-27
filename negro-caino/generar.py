"""Ejecutar con python3 generar.py después de editar los JSON."""
from pathlib import Path
import json, re
from gedcom import exportar
from revision import revisar
from geografia import compilar
from cronologia import controlar
root = Path(__file__).resolve().parent
def read(file):
    return (root / file).read_text(encoding="utf8")
data = json.loads(read("familia.json"))
sources = json.loads(read("fuentes.json"))
# Los detalles orales reservados se incluyen en la copia familiar.
for source in sources.values():
    if extra := source.pop("nota_local", None):
        source["nota"] = (source.get("nota", "") + " " + extra).strip()
people = data["personas"]
cuaderno = json.loads(read("investigacion.json"))
revisar(data, sources, cuaderno)
cuaderno["ramas"] = json.loads(read("ramas.json"))
cuaderno["fechas"] = controlar(data,sources)
padres = {k:f["progenitores"] for f in data["familias"] for k in f["hijos"]}
def ascendencia(clave):
    yield clave
    for padre in padres.get(clave, []):
        yield from ascendencia(padre)
principal = set(ascendencia("ignacio"))
personajes = json.loads(read("personajes.json"))
assert len({p['slug'] for p in personajes}) == len({p['id'] for p in personajes}) == len(personajes)
for perfil in personajes:
    clave = perfil["id"]
    assert clave in people and re.fullmatch('[a-z0-9-]+',perfil['slug']), clave
    assert perfil["fuentes"] and set(perfil["fuentes"]) <= sources.keys(), clave
    # Las fichas colaterales se unen al recorrido a través de un hermano del abanico.
    if "hermano" in perfil:
        enlace = perfil["hermano"]
        assert clave not in principal and enlace in principal, clave
        assert padres[clave] == padres[enlace] and padres[clave], clave
        assert perfil['parentesco'] and set(perfil['parentesco']) <= sources.keys(), clave
    else:
        assert clave in principal, clave
    if "motivo" in perfil:
        assert re.fullmatch('[a-z]+',perfil['motivo'])
        perfil["dibujo"] = read("motivos/"+perfil["motivo"]+".svg")
    else:
        assert perfil['retrato']['url'].startswith('https://upload.wikimedia.org/')
for inicio, nombre, objetivo, archivo, motivo, refs in cuaderno["ramas"]:
    assert inicio in principal and objetivo in set(ascendencia(inicio)), nombre
    assert all((nombre,archivo,motivo,refs)) and set(refs.split()) <= sources.keys(), nombre
template = read("plantilla.html")
for attr, records in [("refs", sources), ("doc", sources), ("center", people), ("person", people), ("route", people)]:
    for keys in re.findall(r'data-'+attr+r'="([\w -]+)"', template):
        assert set(keys.split()) <= records.keys(), (attr, keys)
trades = json.loads(read("oficios.json"))
places = compilar(data, sources, json.loads(read("lugares.json")), json.loads(read("vinculos-mapa.json")), trades)
for key, p in people.items():
    assert all(s in sources for s in p.get("fuentes", [])), key
    assert set(p.get("investigacion", [])) <= sources.keys(), key
    for date, title, text, *refs in p.get("hechos", []):
        assert refs and all(s in sources for s in refs), key
rows = sum(data["filas"], [])
assert len(rows) == len(set(rows)) and set(rows) <= people.keys()
seen = set(rows)
for f in data["familias"]:
    assert set(f["progenitores"]) <= people.keys() and set(f["fuentes"]) <= sources.keys()
    assert len({people[k].get("estudio",False) for k in f["progenitores"] + f["hijos"]}) == 1
    for _,_,_,refs in f.get("eventos",[]):
        assert set(refs) <= sources.keys()
    if not f.get("lateral"):
        assert set(f["progenitores"] + f["hijos"][:1]) <= set(rows)
    seen.update(f["progenitores"])
    seen.update(f["hijos"] + f.get("pistas", []))
assert seen == people.keys()
for key, candidate in data.get("equivalenciasEnEstudio",{}).items():
    assert key in people and people[candidate].get("estudio"), key
    assert not any(key in f["hijos"] for f in data["familias"]), key
    assert any(candidate in f["hijos"] for f in data["familias"]), candidate
ged = exportar(data,sources,cuaderno["filiaciones"],trades)
(root / "familia-negro.ged").write_bytes(ged.encode("utf8"))
page = template.replace("%%GED%%",json.dumps(ged,ensure_ascii=False).replace("<",r"\u003c"))
page = page.replace("%%MAPA%%",read("mapa.js")).replace("%%MAPA_CSS%%",read("mapa.css"))
page = page.replace("%%REVISION%%",read("revision.js")).replace("%%REVISION_CSS%%",read("revision.css"))
page = page.replace("%%ABANICO%%",read("abanico.js")).replace("%%ABANICO_CSS%%",read("abanico.css"))
page = page.replace("%%PERSONAJES_JS%%",read("personajes.js")).replace("%%PERSONAJES_CSS%%",read("personajes.css"))
page = page.replace("%%PERSONAJES%%",json.dumps(personajes,ensure_ascii=False).replace("<",r"\u003c"))
for tag, obj in [("CUADERNO",cuaderno),("LUGARES",places),("OFICIOS",trades),("FAMILIA",data),("FUENTES",sources)]:
    page = page.replace("%%"+tag+"%%",json.dumps(obj, ensure_ascii=False).replace("<",r"\u003c"))
(root / "index.html").write_text(page,encoding="utf8")
print(len(people), "fichas,", len(sources), "fuentes")
