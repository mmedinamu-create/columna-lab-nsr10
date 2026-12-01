# Guía de uso

1. Ejecutar `npm.cmd ci` y `npm.cmd run dev`; abrir la dirección local indicada.
2. Definir geometría, materiales y clasificación sísmica. El ejemplo 600×600 usa 20 #8 como propuesta modificable, seis por cara incluyendo esquinas. Las demandas comienzan vacías.
3. Revisar Confinamiento: dos ecuaciones, dimensiones de núcleo, límites de separación y alternativa DMO independiente. Buscar alternativas y pulsar Aplicar sólo sobre la deseada.
4. En Refuerzo longitudinal, seleccionar o arrastrar una barra, o editar CSV con x,y,d,A. Las posiciones manuales activan revisión pendiente de soporte transversal. Los conflictos geométricos aparecen en rojo y las separaciones insuficientes llevan su cota real y mínima. Las capas de sección se pueden ocultar individualmente.
5. En Modelo 3D, arrastrar para rotar, rueda para zoom, botón derecho para desplazar. Usar cámaras, transparencia, corte vertical y visibilidad. El plano de corte muestra estribos en la sección sólo si atraviesa su espesor.
6. En Detallado, consultar y exportar las posiciones reales de cada estribo. Las longitudes de corte y ganchos no se fabrican a partir de estas vistas ilustrativas.
7. En Interacción uniaxial, elegir eje, seleccionar un punto o mover c. Ver bloque, deformaciones, esfuerzos y tabla. Los estados característicos tienen selección independiente; al imprimir, se usa el estado seleccionado.
8. En Interacción biaxial, rotar la superficie y calcular un corte Pu constante. No equiparar orientación de eje neutro a ángulo del momento.
9. Ingresar CSV en Combinaciones. Cabecera exacta: `name,P,Mx,My,Vx,Vy`; decimal con punto, separador coma. P,V en kN y M en kN·m. Toda fila debe tener las cinco magnitudes; nombres con comas se admiten entre comillas al importar. Cargas cero son datos explícitos, no celdas pendientes.
10. Definir datos complementarios de nudo, cortante y esbeltez. Las explicaciones de cada pestaña indican unidades, sentidos y datos faltantes.
11. Revisar Verificaciones y exportar trazabilidad. «Cumple» significa únicamente el criterio local indicado; hay requisitos sin implementar que impiden la aprobación global.
12. Guardar JSON para conservar una copia portable. El guardado automático es sólo en este navegador. Memoria/PDF permite imprimir con el diálogo del navegador.

Las búsquedas de alternativas son acotadas, no optimización global. No modifican el diseño hasta pulsar Aplicar. Revisar cargas y todas las verificaciones después de cualquier cambio.
