# Salaryman '95: un martes en Tokio
Documento de diseño del juego

## 1. Concepto
Simulación narrativa de un solo día. Eres Kenji Watanabe, 28 años, vendedor de la aseguradora ficticia Seguros Hinode, en Nihonbashi, Tokio. Es el martes 5 de septiembre de 1995 (año Heisei 7). Faltan 25 días para el cierre del primer semestre fiscal (30 de septiembre) y la sección va al 84 % de su meta. Vives el día de 06:00 a 23:00, dentro y fuera de la oficina, y aprendes la cultura laboral japonesa jugándola, no leyéndola.

Promesa al jugador: cada bloque del día tiene una mecánica distinta y corta, y cada costumbre japonesa es una regla de juego (a quién sirves primero, cómo inclinas el sello, con qué mano entregas la tarjeta).

Duración objetivo: 30 a 40 minutos por partida. Rejugable por sus 4 finales y la libreta cultural.

## 2. Pilares
1. El tiempo manda: el reloj es la estructura del juego, como en un día real.
2. La cortesía es mecánica: jerarquía, reverencias y keigo tienen consecuencias medibles.
3. Táctil y concreto: papel térmico, sellos, calculadora, teléfono público. Todo se toca.
4. Nostalgia sin burla: humor suave, respeto por las personas, ningún estereotipo cruel.
5. Corto y variado: ninguna tarea se repite tanto que se vuelva trabajo de verdad.

## 3. Medidores
- Ventas de la sección (%): empieza en 84. Lo mueven los minijuegos de trabajo.
- Confianza del kachō (0 a 100, empieza en 50): puntualidad, cortesía, jerarquía.
- Lazos (0 a 100, empieza en 40): relación con Ishida, Suzuki y Ono.
- Energía (0 a 100, empieza en 80): baja con el calor, las horas extra y el alcohol; sube con el almuerzo y la siesta *inemuri*.

## 4. Personajes
- Kenji Watanabe (28): protagonista. Soltero, vive en el dormitorio de la empresa en Funabashi. Responsable, algo tímido.
- Kachō Morita (52): jefe de sección. Severo, fuma, nostálgico de la burbuja de 1989. En el fondo, justo.
- Ishida (35): *senpai* de Kenji. Bromista, protector, conoce todos los atajos.
- Srta. Suzuki (24): *OL* de la sección. Eficiente, irónica, la que de verdad sabe dónde está cada papel.
- Ono (23): *kōhai* recién llegado. Nervioso, entusiasta.
- Sr. Hirano (45): gerente de un concesionario de autos en Kōtō. Cliente exigente.
- Señora Kaneko: encargada del comedor del dormitorio.
- Mama-san Yoko: dueña del snack bar en Kanda.

## 5. Estructura del día (11 bloques)
| Hora | Lugar | Mecánica | Tarjetas culturales |
|---|---|---|---|
| 06:00 | Dormitorio, Funabashi | Tutorial de comandos; elegir desayuno y ver noticias (colapso de la cooperativa Kizu, el yen caro, un pitcher japonés triunfando en Estados Unidos) | *dokushin-ryō*, desayuno japonés |
| 06:45 | Tren de la línea Sōbu | «Equilibrio en el vagón»: mantener el equilibrio y el periódico doblado en cuatro sin molestar; carteles policiales y andenes sin papeleras tras el ataque de marzo (tono sobrio) | empujadores de andén, periódico doblado |
| 07:50 | Llegada a la oficina | Llegar antes que el kachō; saludar en orden | *ohayō gozaimasu*, islas de escritorios |
| 08:30 | *Chōrei* | «La reverencia correcta»: elegir 15°, 30° o 45° según la situación | *chōrei*, *eshaku*, *keirei*, *saikeirei* |
| 09:00 | Escritorio | «Los faxes de la mañana» (núcleo, ver 6.1) | *hanko*, fax térmico, Heisei 7 |
| 10:30 | Escritorio | «Keigo al teléfono»: elegir el registro y la frase correcta con agencias; Kenji se inclina aunque nadie lo vea | *keigo*, *mōshiwake gozaimasen* |
| 12:00 | Local de *teishoku* | Almuerzo con Ishida: elegir conversación; opción de siesta *inemuri* (recupera energía, riesgo leve) | *teishoku*, *inemuri*, máquinas expendedoras |
| 13:30 | Calles de Kōtō y concesionario | Mapa corto con medidor de calor; «Intercambio de *meishi*»: dos manos, tarjeta más baja, dejarla sobre la mesa; el localizador suena y hay que encontrar un teléfono público con tarjeta telefónica | *meishi*, *omiyage*, *pokeberu*, *terehon kādo*, *zansho* |
| 17:30 | Oficina | Decidir qué hacer mientras nadie se va; las OL se despiden; el kachō invita | *sābisu zangyō*, *osaki ni shitsurei shimasu* |
| 19:30 | *Izakaya* bajo las vías en Kanda | «Nunca te sirvas tú»: vigilar vasos, servir a los superiores con dos manos, brindar con el vaso más bajo | *nomikai*, *kanpai*, *bureikō* |
| 21:15 | Snack bar | «*Nijikai*»: elegir canción de una lista ficticia, aplaudir a tiempo al kachō | *nijikai*, *mama-san*, karaoke |
| 22:30 a 23:00 | Último tren a Funabashi | Cierre reflexivo, diario de Kenji, final según medidores | *shūden* |

## 6. Minijuegos
### 6.1 Los faxes de la mañana (09:00 a 10:30)
- Inspiración: escritorio de inspección de documentos con reglas que crecen.
- Cada fax: nombre de la agencia, fecha en formato japonés (平成7年9月4日, con traducción al lado), filas por producto (Auto, Incendio, Terremoto) con número de pólizas y prima en yenes, total, sello del agente.
- Errores posibles: total mal sumado; falta sello del agente; fecha distinta de ayer; terremoto sin incendio.
- Acciones: calcular (calculadora clicable o teclado), aprobar con sello o devolver eligiendo el motivo.
- Puntuación: aprobado correcto suma a Ventas; aprobar un fax con error resta Ventas y Confianza; devolver uno correcto resta Confianza; motivo correcto al devolver suma Confianza.
- Tiempo: 1 minuto de juego cada 2 segundos reales; lo pendiente a las 10:30 resta.
- Easter egg: sello inclinado hacia el kachō.
- Cierre: el gráfico de barras de la pared sube o baja, y si la sección supera su meta diaria aparece una flor de papel junto al nombre de Kenji.

### 6.2 Resto (fase 3)
Equilibrio en el vagón, reverencia correcta, keigo al teléfono, intercambio de meishi, teléfono público, nunca te sirvas tú, karaoke ficticio. Cada uno dura entre 1 y 3 minutos y se explica en una línea antes de empezar.

## 7. Finales
1. «La flor de papel»: Ventas 90 o más y Confianza 60 o más.
2. «Buen compañero»: Lazos 70 o más.
3. «Pasaste tu estación»: Energía 15 o menos (Kenji se duerme en el último tren y despierta en la estación final; tono amable, no trágico).
4. «Mañana será igual»: por defecto.
Cada final cierra con el diario de Kenji y la libreta cultural.

## 8. Libreta cultural
24 tarjetas desbloqueables con nombre en japonés (rōmaji y kanji), explicación de 2 o 3 líneas y en qué momento del día aparece. Es la capa educativa del juego.

## 9. Ficción y respeto
- Empresas, cervezas, cafés en lata, bandas y canciones: inventados. Sin letras de canciones reales ni melodías de estaciones reales.
- El ataque con gas sarín de marzo de 1995 solo se alude con carteles policiales y andenes sin papeleras. Nunca como chiste ni como escena.
- La Srta. Suzuki y las demás mujeres son colegas adultas retratadas con respeto; el juego muestra las costumbres de la época (servir té, salir antes) sin celebrarlas.

## 10. Tono de los textos
Español claro, frases cortas, humor seco. Términos japoneses en cursiva con glosa la primera vez. Nunca usar el guion largo (raya).
