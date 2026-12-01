# Revisión de los once apuntes

Se inspeccionaron visualmente las once imágenes WhatsApp del 30-11-2026, horas 4.47.27 a 4.47.31, encontradas en Descargas. Las fotografías originales no se copian al repositorio.

| Foto (hora y sufijo) | Contenido legible | Contraste / decisión |
|---|---|---|
|27|600×600, recubrimiento 50, fc 28, fy 420, DMO. Ag=360000, Ach=250000. Coeficientes 0.20/0.06 y 0.30/0.09. Ash/s=2.93 mm²/mm.|Coincide con C.21.3.5.7; el segundo requisito da 2.00. Predimensionamiento Ag≥Pu/[0.45(fc+ρfy)] es heurístico, no aprobación normativa.|
|27 (1)|ρmin=1%, As=3600, división entre 16 barras; selección #6. Separación libre y fórmula Vs=Av·fy·d/s.|No corresponde a una definición inequívoca del acero final. La anotación «90 cm» parece inconsistente con cálculo de 357/4 mm. Se usan mm y geometría real.|
|28|Ejercicio Vu=985 kN, Pu=2250 kN, d≈531 mm, Vc≈432 kN, Vs requerido≈881 kN, 5 ramas #3 a 100 mm insuficientes.|Es un ejercicio específico; no se mezcla con las cargas de la columna inicial. C.11-4 es ecuación, no capítulo C.11.4.|
|29|Ejemplo 400×400, fc=35, dos capas 4#9, d'=63.5, c≈199, β1=0.80. Corrección fs−0.85fc en compresión.|Es y esfuerzos alternan 205000/200000. El valor manuscrito de Pn es ambiguo; no se usa como referencia validada. Motor permite reproducir con parámetros explícitos.|
|29 (1)|Tabla φ para estribos 0.65–0.90; ejemplo edificio de dos pisos y cargas gravitacionales.|La pendiente abreviada presupone umbrales particulares; motor interpola desde fy/Es hasta 0.005. No reconstruir todo el edificio a partir de datos parciales.|
|29 (2)|Diagramas de acciones laterales/gravitacionales; combinaciones en cubierta y piso 1; R=7.|Momentos solicitantes, no resistencias de nudo. Algunos signos/correcciones manuscritas son ambiguos. No se cargan como demandas del ejemplo 600×600.|
|30|R y factores de irregularidad; viga 350×500; As superior/inferior, Mn≈226 y 136 kN·m.|Ejemplo independiente de viga. No inferir clasificación a partir de ciudad.|
|30 (1)|Mpr con 1.25fy, V por capacidad, regiones de estribos en viga.|No trasladar límites de vigas a columnas. Vc=0 depende de condiciones normativas.|
|30 (2)|Columna 350×350, 8#7, cota 65 al centro longitudinal, exterior de estribo a 41.2; Ach≈71610; 3 ramas #4 a 80.|Distinguir recubrimiento al acero longitudinal del recubrimiento libre al estribo. Uso del coeficiente 0.30 corresponde a DES.|
|31|Cortante de columna, formulación con momentos de extremos/nudo, balance con εy=0.0021, c≈167.65.|Cargas axiales y sentidos deben evaluarse para cada extremo; no intercambiar resistencias de viga con columna sin equilibrio del nudo.|
|31 (1)|Compatibilidad para tres capas; c≈108, Mn≈181; suma columnas=362, vigas=362; 1.2×362=434.4 y no cumple. Esquema de cortante de nudo.|Coincide conceptualmente con C.21-4. No se garantiza igualdad entre columna superior e inferior sin datos.|

## Método académico

Se identifica cálculo por capas y puntos característicos, pero no una definición completa de una curva simplificada independiente. Se ofrece recetario por barra y comparación numérica de confinamiento; no se inventa un modo simplificado. El método completo barre c, integra el bloque comprimido, limita cada esfuerzo a ±fy y descuenta el concreto desplazado. El redondeo en las notas no se usa como tolerancia de aceptación.

Configuración inicial del programa: 20 #8 en perímetro, seis barras por cara contando esquinas, modificable. Es propuesta del programa, no acero atribuido al profesor. Las seis ramas se materializan como estribo exterior y cuatro ganchos suplementarios por dirección. Los radios y anclajes de los ganchos requieren revisión de detalle y no se certifican por el mero cumplimiento de Ash/s.
