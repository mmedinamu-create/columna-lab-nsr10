# Validación y alcance real

## Evidencia ejecutada

`npm.cmd test`: 31 pruebas pasaron en Node 24.19.0 en la última ejecución del 1 de diciembre de 2026. El informe generado por `npm test` es la autoridad del número actual. No se declara verificación independiente por un ingeniero ni comparación con software comercial.

Pruebas: confinamiento DMO del apunte (Ag 360000, Ach 250000, Ash/s 2.933333 y 2.0); DES independiente (4.4 y 3.0); alternativa DMO; β1 y φ; compresión/tracción y límite axial; recorte/centroide; segmento circular; bisección y balance; equilibrio y simetría; distribución asimétrica; convergencia 260→1040 puntos; conflictos geométricos; transiciones de estribos; demanda axial excesiva; datos inválidos; esbeltez; nudo de apuntes 362<434.4; ejemplo de cortante; condiciones DES Vc; convergencia angular biaxial y estados pendientes.

Tolerancias: escalares simples 10⁻⁶; equilibrio hasta 10⁻⁵ N o N·mm según prueba; raíz 10⁻⁴ N en aserción; capacidad uniaxial relativa 0.5%; corte biaxial 60→120 orientaciones relativo 1%. Son tolerancias numéricas de estos ensayos, no factores de seguridad ni garantía de exactitud para cualquier sección.

Navegador: revisión real en Chrome mediante interfaz nativa. Se observaron modelo Three.js, dibujo SVG, curva Plotly y tablas. Entrada temporal CSV `P=1000, Mx=My=100, Vx=Vy=50` produjo utilización biaxial 0.189; se retiró la fila al terminar y se verificó «No hay solicitaciones definidas». Se inspeccionó consola: sólo 404 de favicon, corregido añadiendo icono. No se automatizó aún un recorrido exhaustivo de cada botón, exportación e impresión. El navegador integrado de la herramienta no estaba disponible; se usó Chrome.

## Pendientes explícitos de la especificación

- Consolidación exhaustiva de decretos modificatorios y aplicabilidad a sistema/amenaza/uso, validación independiente externa.
- Análisis de segundo orden y amplificación, rigidez efectiva/global, cortante de nudos, anclajes, traslapos, zonas adicionales por discontinuidades.
- Ganchos, radios de doblado, alternancia, soporte lateral completo y colisiones entre acero transversal. Ejes de ramas representados, no planos de fabricación certificados.
- Ductilidad de baja carga C.10.3.5 y φ sísmico de cortante C.9.3.4.
- Diagramas completos de cortante a lo largo de altura (sin datos de distribución); vigas y nudos 3D; cotas 3D; plano completo con isometría imprimible.
- Verificación visual completa del arrastre gráfico, cotas de conflictos, controles de capas, resaltado de acero en 3D y selección por teclado, implementados después de la primera revisión en Chrome. La lógica de dibujo tiene pruebas, pero esos controles nuevos no tienen aún recorrido de navegador completo.
- Comparación superpuesta de configuraciones; asistente sísmico; unidades alternativas; búsqueda longitudinal que filtre por todas las demandas antes de proponer.
- Método académico simplificado: notas no definen uno completo inequívoco; se documentó por qué no se inventó.
- Prueba visual móvil exhaustiva, exportaciones PDF multipágina y todas las rutas de error del navegador.
- Publicación en GitHub: preparado workflow, sin remoto proporcionado ni despliegue realizado.

Esto es una versión funcional parcial; no se marcan como terminadas las nueve fases solicitadas. La separación entre «pendiente por datos» y «no implementado» se utiliza en el panel y debe seguir afinándose al completar módulos.
