"""Cruzar localidades con eventos y fuentes sin convertir a un pariente citado en residente."""
import re
import unicodedata

TITULOS = {'BIRT':'Nacimiento','BAPM':'Bautismo','CONF':'Confirmación','MARR':'Matrimonio','DEAT':'Defunción',
           'BURI':'Sepultura','RESI':'Residencia','EMIG':'Partida','IMMI':'Llegada','CENS':'Censo'}

def normalizar(texto):
    texto = texto.casefold().replace('’', "'")
    return ' '.join(''.join(c for c in unicodedata.normalize('NFD', texto)
                            if not unicodedata.combining(c)).split())

VARIANTES = {
    'villa carlota':'La Carlota', 'villa federal':'Federal',
    'villa reduccion':'Reducción', 'la reduccion':'Reducción', 'laborde':'Las Liebres',
    'wenceslao escalante':'Médano de las Cañas', 'rosario tala':'Rosario del Tala',
    'ciudad de cordoba':'Córdoba · Capital', 'ciudad de buenos aires':'Buenos Aires',
    'ciudad autonoma de buenos aires':'Buenos Aires', 'caba':'Buenos Aires',
    'bordeaux':'Burdeos', 'albaretto torre':'Albaretto della Torre',
    'borgata vergne':'Vergne', 'lauria inferiore':'Lauria', 'guamanga':'Huamanga'
}

def localidad(lugar, sitios):
    # Buscar la localidad, nunca un componente administrativo que la siga.
    partes = [normalizar(parte) for parte in lugar.split(',') if parte.strip()]
    if not partes:
        return
    if partes[0].startswith(('iglesia ', 'catedral ', 'santuario ', 'parroquia ', 'capilla ',
                             'nuestra senora ', 'via ', 'borgata fontanazza ')) or partes[0] in (
            'san antonio de padua', 'san giacomo', 'santos justo y pastor',
            'santa rosa de lima', 'santo domingo', 'san francisco'):
        partes = partes[1:]
    if not partes:
        return
    parte = partes[0]
    restantes = set(partes[1:])
    if parte == 'rio salado' and 'santa fe' in restantes and restantes & {'san geronimo','san jeronimo'}:
        parte = 'san jeronimo norte'
    if re.fullmatch(r'vergne \d+', parte):
        parte = 'vergne'
    if parte in ('la paz','villa de la paz','villa la paz'):
        if 'entre rios' in restantes:
            parte = 'la paz · entre rios'
        elif 'cordoba' in restantes:
            parte = 'la paz'
        else:
            return
    if parte in ('cordoba', 'cuneo', 'salta', 'mercedes', 'tala', 'buenos aires'):
        return
    # Si se indica otra provincia, evitar p. ej. San Javier (Córdoba) → San Javier (Santa Fe).
    clave = VARIANTES.get(parte) or next((k for k in sitios if normalizar(k)==parte), None)
    if clave not in sitios:
        return
    if isinstance(sitios, dict) and isinstance(sitios[clave], dict) and 'region' in sitios[clave]:
        region = normalizar(sitios[clave]['region']).split(' · ')
        if len(partes)>1 and partes[-1] in PAISES and partes[-1]!=region[-1]:
            return
        if region[-1]=='argentina' and restantes & PROVINCIAS and region[0] not in restantes:
            return
    return clave

PAISES = {'argentina', 'chile', 'paraguay', 'peru', 'bolivia', 'brasil', 'uruguay',
          'francia', 'italia', 'espana', 'suiza', 'irlanda'}
PROVINCIAS = {'buenos aires', 'catamarca', 'chaco', 'chubut', 'cordoba', 'corrientes',
              'entre rios', 'formosa', 'jujuy', 'la pampa', 'la rioja', 'mendoza',
              'misiones', 'neuquen', 'rio negro', 'salta', 'san juan', 'san luis',
              'santa cruz', 'santa fe', 'santiago del estero', 'tierra del fuego', 'tucuman'}

def compilar(datos, documentos, lugares, enlaces, oficios):
    personas = datos['personas']
    sitios = {}
    for i,(nombre,lat,lon,fecha,resumen,claves,refs,region) in enumerate(lugares):
        assert nombre not in sitios and fecha and region and resumen, nombre
        assert -90<=lat<=90 and -180<=lon<=180, nombre
        assert set(claves.split())<=personas.keys() and set(refs.split())<=documentos.keys(),nombre
        pais=region.split(' · ')[-1]
        zona='ar' if pais=='Argentina' else 'sa' if pais in ('Bolivia','Brasil','Chile','Paraguay','Perú','Uruguay') else 'eu'
        sitios[nombre]=dict(id=i,name=nombre,lat=lat,lon=lon,date=fecha,note=resumen,
            people=claves.split(),refs=refs.split(),region=region,zone=zona,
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
        # El monasterio ubica esta defunción en la capital. Las demás fichas solo indican Córdoba.
        if k=='leonorHer' and tipo=='DEAT' and lugar=='Córdoba, Argentina':
            nombre='Córdoba · Capital'
        # Allende sitúa esta boda en la ciudad. Una referencia moderna puede ser la provincia.
        if tipo=='MARR' and lugar=='Buenos Aires, Argentina' and 'antiguosO' in refs:
            nombre='Buenos Aires'
        if nombre not in sitios:return
        anios=re.findall(r'\d{4}',fecha)
        texto='–'.join(anios)
        if fecha.startswith('ABT '):texto='c. '+texto
        if fecha.startswith('BEF '):texto='antes de '+texto
        probable=tipo=='BIRT' and k in ('juana','pedroM','carolinaH','estH','johannZ')
        titulo=TITULOS.get(tipo,tipo)
        if ceremonia:titulo+=' '+ceremonia.lower()
        if tipo=='CENS' and nombre=='San Jerónimo Norte':titulo='Censo · zona aproximada'
        if nombre in ('Pampayasta','Cerro Famatina','Algarrobitos'):titulo+=' · zona aproximada'
        if tipo=='EMIG' and nombre=='Visperterminen':titulo='Comuna de origen'
        if tipo=='DEAT' and k in ('carolinaH','carolinaG'):titulo='Defunción según la familia'
        label=titulo+(' probable' if probable else '')+(' · '+texto if texto else '')
        orden=int(anios[0]) if anios else (0 if tipo=='BIRT' else 9999)
        registrar(nombre,k,label,orden,refs,nace=tipo=='BIRT')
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
