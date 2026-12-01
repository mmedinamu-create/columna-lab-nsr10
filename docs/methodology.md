# Método y convenciones

## Unidades y signos

Motor en N, mm, MPa. P>0 compresión. Origen en centro geométrico; x hacia la derecha y y hacia arriba. Mx=ΣF·y, My=ΣF·x, convención explícita seccional. Conversiones: P/1000=kN; M/10⁶=kN·m. Las demandas del modelo global deben convertirse a estos signos.

## Geometría compartida

`reinforcement()` genera coordenadas únicas de barras comerciales. Para nx,ny barras por cara, n=2nx+2ny−4. Radio gráfico d/2; área nominal comercial A. Centro de barra a recubrimiento+diámetro de estribo+radio longitudinal del borde. Núcleo: (b−2r)(h−2r), medido al exterior del estribo. X de confinamiento significa ramas paralelas a x; dimensión bc perpendicular = h−2r. La sección y el modelo 3D consumen las mismas coordenadas y trayectorias. Las ramas suplementarias son ejes sin ganchos resueltos: no son detalles finales de fabricación.

`tiePositions()` incorpora el primer y último estribo, fronteras de confinamiento y pasos diferentes en regiones; se acorta el último paso de cada región para no exceder su límite. Si ambas regiones se superponen, toda la altura se considera confinada. Nunca distribuye uniformemente un número arbitrario de estribos.

## Sección resistente

Normal del plano de deformaciones n=(sinθ,cosθ). Fibra comprimida qmax=|nx|b/2+|ny|h/2. di=qmax−n·ri. εsi=0.003(1−di/c); fsi limitado a ±fy. a=β1c. Se recorta el rectángulo mediante el semiplano n·r≥qmax−a (Sutherland–Hodgman); área y centroide por fórmula poligonal de productos cruzados.

Cc=0.85fc Ac. Cada barra aporta fsiAi. Se resta el concreto desplazado por la intersección circular de la barra y el bloque, incluyendo área y primer momento del segmento. El área del segmento geométrico se escala por Acomercial/(πd²/4). Así se evita la discontinuidad artificial de incluir/excluir toda una barra en el límite del bloque. Es una representación de área nominal, no una modelación de corrugas.

El modelo de acero es concentrado en el centro de cada barra. No modela pandeo de barras, degradación cíclica, confinamiento constitutivo no lineal ni fractura. Es resistencia nominal por bloque rectangular NSR-10, no análisis no lineal dinámico.

## φ y puntos

εt=max(0,−min εsi). Se usa εy=fy/Es; para estribos φ=.65 hasta εy y lineal hasta .90 a εt=.005. No se aplica la alternativa εy=.002 permitida para grado 420. Compresión uniforme Po=.85fc(Ag−Ast)+fyAst, y tracción uniforme −fyAst. El límite axial de diseño NSR-10 es .75·.65Po. En distribuciones asimétricas estos estados uniformes pueden tener momento respecto al centro geométrico, por lo que no se les atribuye M=0 artificialmente.

Curva uniaxial: 260 profundidades logarítmicas por sentido, estados característicos insertados y extremos uniformes. Bisección encuentra Pn=0 y φPn=Pmax con tolerancia objetivo 10⁻⁵ N, hasta 120 iteraciones. No son sólo segmentos entre nueve puntos académicos. En el gráfico se limita φPn, conservando φM; la meseta axial representa el recorte normativo.

## Biaxial e índice de demanda

Superficie visual: 48 orientaciones ×70 profundidades, con cierre angular. Corte de verificación: 120 orientaciones; en cada una se resuelve φPn(c,θ)=Pu por bisección. Polígono de momentos de diseño ordenado por orientación. Intersección con el rayo t(Mux,Muy); U=1/t. U≤1 indica que la demanda está dentro del polígono seccional calculado. Si el origen no pertenece al corte asimétrico, el índice radial se marca pendiente, no se inventa un cociente. La resolución angular es aproximación numérica explícita; las pruebas de convergencia cubren casos particulares, no todo posible modelo.

No se consideran efectos de segundo orden ni se verifica aún la condición εt≥.004 para elementos aplicables de C.10.3.5. Una curva resistente no exime esos requisitos. Las ramas uniaxiales a θ fijo no garantizan momento transversal nulo con acero asimétrico; consultar el corte biaxial para ese caso.

## Cortante, nudo, estabilidad

Cortante de peso normal: C.11-4 para compresión, Vc=0 en tracción; Vs=Avfyt d/s; Vs máximo C.11.4.7.9. Se usa φ=.75, quedando pendiente revisión C.9.3.4 para sismo. DMO usa menor alternativa de capacidad nominal+gravedad y combinaciones 2E, nunca menor a demanda analítica; DES usa momentos probables en extremos y evalúa condiciones de Vc=0. El d empleado es conservador respecto al diámetro longitudinal máximo del patrón; no calcula distribución real de tracciones en sección asimétrica. No emitir aprobación integral por esta salida.

Nudo: recibe resistencias nominales y Pu asociados, evalúa ΣMnc≥1.2ΣMnb en x± e y±. No calcula automáticamente resistencias de vigas, ni supone igualdad de columnas superior e inferior. Las consecuencias del incumplimiento se documentan por DMO/DES.

Esbeltez: Ig=Ag d²/12, r=√(Ig/Ag), λ=kLu/r. Límite 22 no arriostrado; min(40,34−12M1/M2) arriostrado. El usuario debe justificar k y arriostramiento; si falta información el resultado queda pendiente.
