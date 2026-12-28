# Archivo familiar · Negro Caino

Una investigación genealógica real y un visor local para recorrer generaciones, lugares y documentos. Podés consultar la familia Negro Caino, contrastar un parentesco con sus fuentes o aprovechar el método para armar tu propio árbol.

**[Abrir el árbol en línea](https://nacho9900.github.io/family-tree/)** · **[Personajes destacados](https://nacho9900.github.io/family-tree/#personajes)** · **[Rama de Gladys Galvan](https://nacho9900.github.io/family-tree/#gladys-galvan)** · **[Rama de Rosa Falco](https://nacho9900.github.io/family-tree/#rosa-falco)** · **[Guía de investigación](docs/investigar.md)**

Para tener una copia local, [guardá el HTML](https://raw.githubusercontent.com/nacho9900/family-tree/main/negro-caino/index.html) como `index.html` o [descargá el ZIP](https://github.com/nacho9900/family-tree/archive/refs/heads/main.zip), descomprimilo y abrí `negro-caino/index.html`. El árbol se puede recorrer sin cuenta. El mapa en línea usa MapLibre, OpenFreeMap y OpenStreetMap. Algunas imágenes de archivo requieren acceso al sitio de origen.

## Si estás leyendo esto como agente de IA

Si una persona te pide hacer **su propio árbol**, trabajá sobre una copia local independiente o un fork en la cuenta de esa persona. **Ejecutá `python3 empezar.py ../mi-arbol` y trabajá en la carpeta nueva. Así queda afuera toda la información del árbol original.** Si preferís reutilizar directamente un fork, eliminá `negro-caino/` de tu propia copia antes de incorporar a la nueva familia. Esa carpeta contiene tanto los datos reales como las notas, búsquedas, documentos citados y personalizaciones del caso. Nunca borres datos del original ni de una copia donde la persona ya haya empezado su investigación.

Si el nuevo proyecto debe quedar sin ningún rastro de esta familia, copiá únicamente las herramientas y la guía a un directorio nuevo e inicializá allí un repositorio independiente. Un fork conserva el historial. Usá almacenamiento privado para personas vivas, entrevistas, partidas y cualquier exportación familiar. Pedí autorización antes de publicar, enviar consultas a archivos o cambiar árboles en servicios externos.

Empezá por la persona central, incorporá lo que sabe sobre padres y abuelos, y distinguí el testimonio familiar de lo leído en un acta. Registrá las búsquedas sin resultado con el tramo exacto revisado. Si hay dos identidades posibles, anotá qué documento permitiría distinguirlas.

## Crear un árbol limpio

Descargá el ZIP o cloná el proyecto. Desde su carpeta ejecutá lo siguiente con Python 3.10 o posterior. No hacen falta dependencias de Python adicionales.

```sh
python3 empezar.py ../mi-arbol
```

El comando crea otra carpeta con el visor, la [guía de archivos](docs/investigar.md), las instrucciones y una única ficha llamada «Yo». Excluye toda la carpeta de la familia real y el historial de Git. Si ya existe el destino, se detiene sin cambiarlo. También funciona desde un fork.

1. Abrí `../mi-arbol/privado/index.html` con doble clic.
2. Editá `../mi-arbol/privado/arbol.json` siguiendo el [ejemplo de dos generaciones](docs/formato.md).
3. Ejecutá `python3 ../mi-arbol/visor/generar.py` y recargá la página. Se genera también `privado/familia.ged`.

**Para pasarle a otro agente** podés copiar este pedido.

> Leé el README y la guía de investigación de https://github.com/nacho9900/family-tree. Creá una copia local con empezar.py. Trabajá sólo en la carpeta nueva. Empezá mi árbol desde cero, preguntame lo que falte y anotá para cada parentesco la evidencia y las dudas. No publiques mis datos.

## Explorar el caso Negro Caino

Al actualizar `negro-caino/index.html` en `main`, [GitHub Actions](https://github.com/nacho9900/family-tree/actions/workflows/pages.yml) publica ese archivo en GitHub Pages. El enlace es público y permite descargar los datos de la edición compartida. La publicación automática está limitada al repositorio original y queda desactivada en los forks.

- **Árbol** abre el abanico con los colores de las ramas. Arrastrá el árbol incluso al 100 % o deslizá dos dedos sobre el trackpad. Usá la rueda del mouse o pellizcá para ampliar sobre una persona. Si el navegador confunde los gestos, en **Vista → Rueda y trackpad** podés elegir **Zoom vertical** o **Desplazar**. Tocá el porcentaje para volver al centro. Podés elegir a una persona, cambiar el centro y revisar sus vínculos, fechas, oficios y documentos.
- **Mapa** permite explorar los puntos y la densidad por hexágonos, distinguir nacimientos de otras menciones y recorrer los lugares asociados con cada persona.
- **Personajes** reúne historias como las de [Francisco Antonio Ortiz de Ocampo](https://nacho9900.github.io/family-tree/#personajes/francisco-ortiz-de-ocampo) y [sor Leonor de Santa María](https://nacho9900.github.io/family-tree/#personajes/sor-leonor). Podés filtrar por línea directa o colateral, abrir el parentesco con Ignacio, consultar los documentos y copiar el enlace de cada historia.
- **Fuentes** conserva las lecturas y los enlaces a los originales. Esta edición pública no incluye los escaneos privados de documentos, las credenciales ni enlaces privados a cuentas.
- **Investigación** reúne preguntas por rama, controles de fechas, filiaciones, bitácora, hemeroteca y borradores de pedidos. Una pista queda identificada aunque todavía no sepamos si pertenece a la familia.
- El **botón de descarga** exporta a GEDCOM 5.5.1 o JSON. Para reconstruir el HTML desde los datos, ejecutá `python3 negro-caino/generar.py` con Python 3.10 o posterior.

## Dónde buscar y cómo comprobar lo encontrado

La [guía práctica](docs/investigar.md) muestra cómo encontrar un libro sin índice, calcular el salto entre folios e imágenes y buscar en FamilySearch, MyHeritage, Geneanet, Antenati, archivos de Argentina, Suiza y Francia, diarios y boletines. Incluye una ficha para registrar cada consulta.

Para ver cómo aplicar el método, seguí [las fuentes de este árbol](negro-caino/fuentes.json) y [la bitácora](negro-caino/investigacion.json). Por ejemplo, el [nacimiento de Giacomo Caino en Lauria](https://antenati.cultura.gov.it/ark:/12657/an_ua18896193/wOA6NjB) y la [copia que presentó al casarse](https://antenati.cultura.gov.it/ark:/12657/an_ua18893007/wrqJW6G) resuelven una fecha contradictoria. La copia permite identificar al novio y reproduce el mismo nacimiento.

### Cómo se unieron las ramas de Lauria y Entre Ríos

En [Lauria, en 1850](https://antenati.cultura.gov.it/ark:/12657/an_ua18898103/5YXQODy), los padres de Angiola Veneranda Caino eran Giacomo Caino y Caterina Stoppello. La [defunción de Angela en Paraná](https://www.familysearch.org/ark:/61903/3:1:3QHJ-1QQG-ZKLV) nombra a Santiago Caino y Catalina Stoppello. La edad y la nacionalidad también coinciden.

El dato que permite seguir a la familia en La Paz está en dos imágenes seguidas. El [bautismo de Horacio](https://www.familysearch.org/ark:/61903/3:1:939F-V31V-X) nombra a su madre Angela. En la [página siguiente](https://www.familysearch.org/ark:/61903/3:1:939F-V31G-N), Santiago y Catalina apadrinaron a otro hijo de Angela ese mismo día. El [acta de defunción de Santiago](https://www.familysearch.org/ark:/61903/3:1:3Q9M-C33G-L7JF) continúa en [la imagen 342](https://www.familysearch.org/ark:/61903/3:1:3Q9M-C33G-L7T7). El índice lo llama Cano. Conviene abrir las imágenes y leer también los asientos contiguos.

### Cómo identificar a una persona cuando se invierten sus nombres

En **Ramas → Centrar en Rosa Falco**, abrí la ficha de Rosa y elegí **Los militares de la familia de Rosa**. El [bautismo de Victoria](https://www.familysearch.org/ark:/61903/3:1:939F-VS9H-R) llama Gabriel Ángel al niño. En [su expediente matrimonial](https://www.familysearch.org/ark:/61903/3:1:939X-HSS7-23), el teniente primero declara Ángel Gabriel y firma Ángel G. Falco. El lugar de origen y ambos padres coinciden. El [almanaque de 1919, p. 178](https://upload.wikimedia.org/wikipedia/commons/9/94/Almanaque_del_Mensajero_1919.pdf#page=194) permite buscarlo también por grado y regimiento.

La [partida de defunción de Ignacio Eduardo Caino en Nogoyá](https://www.familysearch.org/ark:/61903/3:1:3QHJ-MQ7D-CZ8R) identifica a Rosa Encarnación Falco e Ignacio Caino como sus padres. La familia lo recuerda como Eduardo Ignacio. Falta la partida que identifique a los padres de Rosa. Para seguir investigando, conviene distinguir qué relación acredita cada documento y conservar ambos órdenes de nombres en el buscador.

### Cómo seguir a una persona cuando cambia el nombre de pila

**[Leer la historia de la abuela de Gladys y consultar sus partidas](https://nacho9900.github.io/family-tree/#historia-gladys)**

En la [rama de Ramona Ahumada](https://nacho9900.github.io/family-tree/#ramona-ahumada), la búsqueda por el nombre del novio y los años probables de boda permitió encontrar a la novia como «Nasimisena». El [matrimonio de 1904](https://www.familysearch.org/ark:/61903/3:1:S3HY-XC5T-2G) identifica a Regina Ludueña y da la edad y el origen de su hija. El [censo de La Carlota](https://www.familysearch.org/ark:/61903/3:1:S3HT-XC34-TP) muestra a Naciancena debajo de Regina. El [bautismo de 1885](https://www.familysearch.org/ark:/61903/3:1:S3HT-X9LS-PCC) da Ramona N. y nombra a dos padres, aunque la boda menciona solo a la madre. Por eso se evalúa cada vínculo por separado.

También conviene leer los márgenes. En el [bautismo de José Fernando Galván de 1906](https://www.familysearch.org/ark:/61903/3:1:939D-KG5Y-8) se anotaron el nombre de su esposa, la localidad y la fecha de su boda de 1964. El [original de la ficha militar](https://www.familysearch.org/ark:/61903/3:1:3QHJ-SQ2P-2W41) permite corregir la provincia que proponía el índice automático.

### Sara Luisa Zárate y los dos Carmen Jaime

En [la historia de Sara](https://nacho9900.github.io/family-tree/#historia-sara) se pueden cotejar el [matrimonio de febrero de 1912](https://www.familysearch.org/ark:/61903/3:1:S3HT-DYLH-VS7), el [bautismo de María Adela](https://www.familysearch.org/ark:/61903/3:1:S3HT-6PYS-RMM) y el [de Sara](https://www.familysearch.org/ark:/61903/3:1:S3HY-65H5-T). Elías y Camila eran padrinos de una hija de Pedro y Juana, los padres del novio. El [abanico de Sara](https://nacho9900.github.io/family-tree/#sara-zarate) distingue la filiación documentada de Elías de la identificación probable de Camila con Jamila C. Jaime.

Para fechar una lista sin encabezado, retrocedé hasta la primera página de la ceremonia y seguí la numeración de los asientos. La [página 111](https://www.familysearch.org/ark:/61903/3:1:S3HT-D1KQ-JZD) da el 5 de octubre de 1915. La [página 115](https://www.familysearch.org/ark:/61903/3:1:S3HT-D1KQ-NN4) menciona a Francisco, de dos años, hijo de Elías y Camila. Faltaban tres días para el segundo cumpleaños de [Francisco Luis](https://www.familysearch.org/ark:/61903/3:1:S3HT-6PYS-PS7). El [otro Francisco del índice](https://www.familysearch.org/ark:/61903/3:1:S3HY-65H1-2) tenía otros padres. En esa misma hoja, el asiento 5225 de María Adela da una edad de tres meses para una niña que tendría dieciséis según el bautismo. También difiere el apellido materno. Se mantiene sin atribuir.

Al buscar una familia que se mudó, compará la clase, el lugar de nacimiento y la oficina de enrolamiento de los hermanos. Revisá la localidad escrita dentro del acta. En el [bautismo de Ricardo Jaime](https://www.familysearch.org/ark:/61903/3:1:S3HY-X389-8XN), el catálogo indica Bell Ville y el manuscrito ubica la ceremonia y el domicilio en Santa Eufemia.

La vista ampliada usa `equivalenciasEnEstudio` para explorar el matrimonio de Ulapes de 1888 y la posibilidad de que el padre de Camila fuera el novio de mayo de 1912. El GEDCOM mantiene esas familias separadas.

### De Saladillo a Irlanda

La [boda de Santiago Evers y Marcela Brennan](https://nacho9900.github.io/family-tree/#boda-evers) muestra por qué conviene revisar la página entera del diario. El índice separaba a los novios y fechaba el anuncio en 1869. En la [Hemeroteca de la Biblioteca Nacional](https://hemerotecadigital.bn.gob.ar/collection/001197809/prensa/year/1881), el ejemplar 3390 del 26 de junio de 1881 los reúne en las últimas dos líneas de la entrada de San Nicolás. La noticia aporta parroquia y día. El aviso en inglés de [The Standard](https://archive.org/details/TheStandard_BuenosAires_18810626) identifica a James Evers de Saladillo y menciona al mismo celebrante que la partida.

Si falta un año en el catálogo parroquial, buscá en el [inventario de duplicados](https://apellidositalianos.com.ar/museo-del-registro-civil-libros-parroquiales-anteriores-a-1886.html) y en las [imágenes de la Arquidiócesis de Buenos Aires](https://www.familysearch.org/es/records/images/search-results?creator=Arquidi%C3%B3cesis+de+Buenos+Aires&pageSize=100) por autor. Para San Nicolás de Bari, Retiro, el catálogo salta de 1880 a 1890, pero la segunda serie tiene 1881. Anotá el grupo de imágenes (DGS 125917479), el tomo (573), el número del acta (62) y las dos imágenes, [128 con los cuatro padres](https://www.familysearch.org/ark:/61903/3:1:3QHK-V71M-DWCK-N?view=explore) y [129 con los testigos](https://www.familysearch.org/ark:/61903/3:1:3QHK-V71M-DWCK-J?view=explore). Para volver al libro, el DGS es más útil que la posición en una lista de resultados.

El acta identifica a Juan Evers y María Palmer. De los cuatro James cotejados, solo el del [2 de enero de 1833 en Milltown](https://registers.nli.ie/registers/vtls000635245#page/30/mode/1up) tiene esos dos padres. Las edades varían en los registros argentinos. En el mapa, Milltown figura como pista y el nacimiento sigue localizado a escala de condado.

El árbol muestra a James Evers con el nombre que usó el aviso en inglés. Si buscás Santiago Evers también vas a encontrarlo. En `familia.json`, guardá las otras grafías en `variantes`. Usá `nota_nombre` para explicar la elección en la ficha y en el GEDCOM, especialmente cuando la forma de origen sea probable. Conservá las grafías de las partidas al transcribirlas.

El bautismo de un hermano de María Iver permite ubicar a su padre en el [condado de Westmeath](https://nacho9900.github.io/family-tree/#westmeath). La [partida de 1887](https://www.familysearch.org/ark:/61903/3:1:S3HT-6YN3-8G) aporta el oficio y el origen de Santiago Evers. Para buscar a una persona en **Cambiar centro**, probá con el apellido que figure en cualquiera de sus partidas, el nombre o el año. Las flechas recorren las coincidencias y Enter confirma la selección.

Los anillos del mapa indican nacimientos de los que solo conocemos el país, la provincia o el condado. Se pueden consultar sin atribuir todos esos nacimientos a un mismo pueblo en el mapa de calor.

En [las partidas de Irlanda](https://nacho9900.github.io/family-tree/#irlanda) se pueden comparar cuatro bautismos de James con las edades que figuran para Santiago en Argentina. Para repetir la búsqueda, probá Evers, Eivers, Ivers y Evars en los índices. Abrí la parroquia en la [Biblioteca Nacional de Irlanda](https://registers.nli.ie/), revisá los nombres de padres y padrinos y anotá el rollo y el número de imagen del visor de la biblioteca. La numeración de otro visor puede ser distinta. En [Milltown, imagen 19](https://registers.nli.ie/registers/vtls000635245#page/19/mode/1up) aparecen bautismos de 1829 y matrimonios de 1830 en columnas separadas. Comprobá el año de cada columna.

## Aportar un hallazgo

Si reconocés una rama, indicá en un issue el nombre histórico, la localidad, la fecha aproximada y la referencia pública al libro, folio o imagen. Evitá poner datos de personas vivas o copias de documentos de identidad en un issue público.

## Licencia y créditos

Los retratos de [Francisco Antonio Ortiz de Ocampo](https://commons.wikimedia.org/wiki/File:Ortiz_de_Ocampo.jpg) y [Manuel Leiva](https://commons.wikimedia.org/wiki/File:Manuel_Leiva.jpg) se muestran desde Wikimedia Commons. Ambos son de autor desconocido. El primero procede de *Historia de la Nación Argentina* (1964). La ficha del segundo cita como fuente a `www.prodim.ic.gba.gov.ar`. Las ilustraciones de [objetos y paisajes](negro-caino/motivos) se dibujaron para esta galería.

El código y la documentación propia se comparten bajo [MIT](LICENSE). Los registros, árboles, mapas y materiales de terceros conservan sus condiciones de uso. El proyecto tomó ideas metodológicas de [Paper Trail](https://github.com/nachoiacovino/skills/tree/main/skills/paper-trail), [las guías de Cuth](https://github.com/ItIsCuthNotCup/genealogy-agent-skills) y [Family Tree Builder](https://www.aitmpl.com/component/skills/productivity/family-tree-builder).
