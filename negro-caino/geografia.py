"""Cruzar localidades con eventos y fuentes sin convertir a un pariente citado en residente."""
import re

TITULOS = {'BIRT':'Nacimiento','BAPM':'Bautismo','MARR':'Matrimonio','DEAT':'Defunción',
           'BURI':'Sepultura','RESI':'Residencia','EMIG':'Partida','IMMI':'Llegada','CENS':'Censo'}

def localidad(lugar, sitios):
    # Comparar componentes completos. Vergne es más preciso que el municipio de Narzole.
    partes = [parte.strip() for parte in lugar.split(',')]
    for parte in partes:
        if re.fullmatch(r'Vergne \d+',parte):
            return 'Vergne'
        if parte == 'La Paz' and 'Entre Ríos' in partes:
            return 'La Paz · Entre Ríos'
        if parte == 'Villa Carlota':
            return 'La Carlota'
        if parte == 'San Gerónimo' and 'Santa Fe' in partes:
            return 'San Jerónimo Norte'
        if parte in sitios:
            return parte

def compilar(datos, documentos, lugares, enlaces, oficios):
    personas = datos['personas']
    sitios = {}
    for i,(nombre,lat,lon,fecha,resumen,claves,refs,region) in enumerate(lugares):
        assert nombre not in sitios and fecha and region and resumen, nombre
        assert -90<=lat<=90 and -180<=lon<=180, nombre
        assert set(claves.split())<=personas.keys() and set(refs.split())<=documentos.keys(),nombre
        sitios[nombre]=dict(id=i,name=nombre,lat=lat,lon=lon,date=fecha,note=resumen,
            people=claves.split(),refs=refs.split(),region=region,zone='ar' if region.endswith('Argentina') else 'eu',
            present=[],born=[],facts={})
    def registrar(nombre,k,titulo,year,refs,cuenta=True,nace=False):
        p=sitios[nombre]
        assert k in personas and set(refs)<=documentos.keys(),(nombre,k,refs)
        p['people'].append(k)
        p['refs'].extend(refs)
        if cuenta:p['present'].append(k)
        if nace:p['born'].append(k)
        p['facts'].setdefault(k,[]).append([year,titulo])
    def evento(k,e,ceremonia=None):
        tipo,fecha,lugar,refs=e
        assert set(refs)<=documentos.keys(),(k,e)
        nombre=localidad(lugar,sitios)
        if not nombre:return
        anios=re.findall(r'\d{4}',fecha)
        texto='–'.join(anios)
        if fecha.startswith('ABT '):texto='c. '+texto
        if fecha.startswith('BEF '):texto='antes de '+texto
        probable=tipo=='BIRT' and k in ('juana','pedroM','carolinaH','estH','johannZ','rosePacot')
        titulo=TITULOS.get(tipo,tipo)
        if ceremonia:titulo+=' '+ceremonia.lower()
        if tipo=='CENS' and 'San Gerónimo' in lugar:titulo='Censo · zona aproximada'
        if tipo=='EMIG' and nombre=='Visperterminen':titulo='Comuna de origen'
        if tipo=='DEAT' and k=='carolinaH':titulo='Defunción según la familia'
        label=titulo+(' probable' if probable else '')+(' · '+texto if texto else '')
        registrar(nombre,k,label,int(anios[0]) if anios else 9999,refs,nace=tipo=='BIRT')
    for k,p in personas.items():
        for e in p.get('eventos',[]):evento(k,e)
    for fam in datos['familias']:
        bodas=iter(fam.get('tipos_matrimonio',[]))
        for e in fam.get('eventos',[]):
            ceremonia=next(bodas,None) if e[0]=='MARR' else None
            for k in fam['progenitores']:evento(k,e,ceremonia)
    for nombre,claves,year,texto,refs,clase in enlaces:
        assert clase in ('hecho','pista','nacimiento'),clase
        for k in claves.split():
            registrar(nombre,k,texto,year,refs.split(),clase!='pista',clase=='nacimiento')
    for k,(oficio,refs) in oficios.items():
        assert k in personas and oficio and refs and set(refs)<=documentos.keys(),k
    nacidos=set()
    for p in sitios.values():
        for field in ['refs','people','present','born']:
            p[field]=list(dict.fromkeys(p[field]))
        assert not nacidos.intersection(p['born']),p['name']
        nacidos.update(p['born'])
        for facts in p['facts'].values():facts.sort(key=lambda it:it[0])
        p['born'].sort(key=lambda k:p['facts'][k][0][0])
    return list(sitios.values())
