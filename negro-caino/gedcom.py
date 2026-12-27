"""Exportar la rama a GEDCOM 5.5.1 sin convertir pistas en parentescos."""
from revision import VALORACIONES


def exportar(data, fuentes, filiaciones=(), oficios=None):
    out = []
    def line(level, tag, text=""):
        prefix = f"{level} {tag}"
        if not text:
            out.append(prefix)
            return
        for pos, part in enumerate(text.splitlines()):
            if pos:
                prefix = f"{level+1} CONT"
            s = prefix + " "
            for ch in (part if part.startswith("@") and part.endswith("@") else part.replace("@","@@")):
                if len((s+ch).encode()) > 230:
                    out.append(s)
                    s = f"{level+1} CONC "
                s += ch
            out.append(s.rstrip())

    people = data["personas"]
    families = data["familias"]
    ids = {p:f"@I{i}@" for i,p in enumerate(people,1)}
    refs = {k:f"@S{i}@" for i,k in enumerate(fuentes,1)}
    def event(level, tag, date, place, citations, kind=None):
        line(level,tag)
        if kind:
            line(level+1,"TYPE",kind)
        if date:
            line(level+1,"DATE",date)
        if place:
            line(level+1,"PLAC",place)
        for k in citations:
            line(level+1,"SOUR",refs[k])
    line(0,"HEAD")
    line(1,"SOUR","ArchivoNegro")
    line(1,"SUBM","@U1@")
    line(1,"GEDC")
    line(2,"VERS","5.5.1")
    line(2,"FORM","LINEAGE-LINKED")
    line(1,"CHAR","UTF-8")
    line(1,"LANG","Spanish")
    line(0,"@U1@ SUBM")
    line(1,"NAME","Archivo familiar Negro Caino")
    for key, p in people.items():
        line(0,ids[key]+" INDI")
        name, surname = p["nombre"].rsplit(" ",1) if " " in p["nombre"] else (p["nombre"], "")
        if "apellido" in p:
            surname=p["apellido"]
            name=p["nombre"].removesuffix(surname).strip()
        line(1,"NAME",name+" /"+surname+"/" if surname else name)
        if p.get("apellido_inferido"):
            line(2,"NOTE","Apellido inferido del hijo. El acta da el nombre de pila.")
        if p.get("estudio") == "ulapes":
            line(1,"NOTE","Familia de Ulapes de 1888. Identificación con los padres de Elías Zarate sin confirmar.")
        elif p.get("estudio") == "mayo12":
            line(1,"NOTE","Boda del 11 de mayo de 1912. Vínculo con los novios de febrero sin confirmar.")
        elif p.get("estudio") == "carlota":
            line(1,"NOTE","Familia de La Carlota de 1912. El vínculo con Sara Zarate sigue sin confirmar.")
        elif p.get("estudio") == "lauria":
            line(1,"NOTE","Familia de Lauria. Está pendiente identificar a Angiola Veneranda Caino con Angela de La Paz.")
        elif p.get("estudio") == "lamorra":
            line(1,"NOTE","Familia de La Morra de 1888 a 1893. Sus vínculos con Juana Garabello y con la pareja de Montelupo siguen en estudio.")
        elif p.get("estudio"):
            line(1,"NOTE","Familia de Montelupo. Su vínculo con Juana Garabello está pendiente de prueba.")
        if p.get("grafia_dudosa"):
            line(2,"NOTE","Apellido de lectura provisional. Verificar en otro documento.")
        if "alias" in p:
            line(1,"NAME",p["alias"])
        for variant in p.get("variantes",[]):
            line(1,"NAME",variant)
        if p.get("pista"):
            line(1,"NOTE","HIPÓTESIS. Se conserva esta ficha sin filiación hasta confirmar el vínculo.")
        if oficios and key in oficios:
            oficio, pruebas = oficios[key]
            line(1,"OCCU",oficio)
            for ref in pruebas:
                line(2,"SOUR",refs[ref])
        for ev in p.get("eventos",[]):
            event(1,*ev)
            if p.get("identidad"):
                line(2,"NOTE",p["identidad"])
        for j,f in enumerate(families,1):
            if key in f["progenitores"]:
                line(1,"FAMS",f"@F{j}@")
            if key in f["hijos"]:
                line(1,"FAMC",f"@F{j}@")
        line(1,"NOTE",p["rol"]+". "+p.get("nota",""))
        for hijo, padres, estado, fuentes_vinculo, nota in filiaciones:
            if hijo == key:
                nombres = " y ".join(people[k]["nombre"] for k in padres.split())
                estado_txt = VALORACIONES[estado]
                line(1,"NOTE",f"{estado_txt} · Filiación con {nombres}. {nota}")
                for k in fuentes_vinculo.split():
                    line(2,"SOUR",refs[k])
        citations = set(p.get("fuentes",[]))
        for date,title,text,*sources in p.get("hechos",[]):
            line(1,"NOTE",date+" · "+title+". "+text)
            citations.update(sources)
        for k in sorted(citations):
            line(1,"SOUR",refs[k])
    for j,f in enumerate(families,1):
        line(0,f"@F{j}@ FAM")
        if f.get("nota"):
            line(1,"NOTE",f["nota"])
        if f.get("por_verificar"):
            line(1,"NOTE","Filiación según el árbol familiar. Pendiente de confirmación documental.")
        for tag,key in zip(["WIFE"] if f.get("madre_unica") else ["HUSB","WIFE"],f["progenitores"]):
            line(1,tag,ids[key])
        kinds=iter(f.get("tipos_matrimonio",[]))
        for ev in f.get("eventos",[]):
            event(1,*ev,kind=next(kinds,None) if ev[0]=="MARR" else None)
        for child in f["hijos"]:
            line(1,"CHIL",ids[child])
        for k in f["fuentes"]:
            line(1,"SOUR",refs[k])
    for k,src in fuentes.items():
        line(0,refs[k]+" SOUR")
        line(1,"TITL",src["titulo"]+" · "+src["lugar"])
        line(1,"NOTE",src["texto"])
        for file in src.get("ficheros",[]):
            line(1,"NOTE","giuseppe / "+file)
        if "enlace" in src:
            line(1,"NOTE",src["enlace"])
        for label,url in src.get("otros",[]):
            line(1,"NOTE",label+" · "+url)
        if "nota" in src:
            line(1,"NOTE",src["nota"])
    line(0,"TRLR")
    return "\r\n".join(out)+"\r\n"
