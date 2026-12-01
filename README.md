# Columna Lab — NSR-10

Aplicación académica estática para explorar columnas rectangulares de concreto reforzado. Motor JavaScript modular, Three.js, Plotly, SVG y KaTeX. Los cálculos se ejecutan en el navegador; no requiere base de datos, API, claves ni servicios de pago.

**Estado: versión funcional de alcance parcial. No es todavía la plataforma integral descrita en la especificación.** Permite análisis seccional uniaxial/biaxial, confinamiento DMO/DES, geometría, detallado ilustrativo, revisión parcial de cortante/nudos/esbeltez y memoria imprimible. El panel no emite aprobación global con verificaciones pendientes.

## Las tres herramientas

| Página | Para qué |
|---|---|
| [`diseno-columna.html`](https://mmedinamu-create.github.io/columna-lab-nsr10/diseno-columna.html) | Diseño completo: diagrama P–M, esbeltez, estribos y ganchos en planta, distribución en altura, vista 3D, despiece y requisitos NSR-10 DES/DMO/DMI. |
| [`interaccion.html`](https://mmedinamu-create.github.io/columna-lab-nsr10/interaccion.html) | Sólo el diagrama de interacción, con barras por capas o libres y paso a paso por capa. |
| [`index.html`](https://mmedinamu-create.github.io/columna-lab-nsr10/) | Columna Lab, la primera versión modular (biaxial por superficie, cortante, nudos, memoria). |

`diseno-columna.html` es un solo archivo; la vista 3D carga Three.js r128 desde cdnjs, así que necesita internet (el cálculo funciona sin ella). `tests/diseno-columna.test.js` comprueba que su diagrama coincide con el de `interaccion.html` en secciones rectangulares y circulares, con estribos y espiral.

## Diagrama P–M rápido (`interaccion.html`)

Herramienta independiente de un solo archivo: se abre con doble clic (no requiere servidor ni `npm`). Se definen las barras por perímetro, **por capas** (n barras, diámetro y d desde la cara superior, como en el cálculo manual) o en modo **libre** (clic en la planta o tabla x, y). Calcula el diagrama nominal y de diseño en X e Y (ambos signos si la sección es asimétrica), revisa combinaciones Pu–Mux–Muy (relación D/C radial, φMn a Pu constante, Bresler para biaxial) y muestra el **paso a paso** de cualquier c: εs, fs, F y momento por capa, con el esquema de deformaciones y fuerzas. Las combinaciones se pueden pegar desde Excel y los puntos del diagrama se copian para Excel. El motor se valida en `tests/interaccion.test.js` contra el cálculo manual del apunte (400×400, 2 capas 4#9) y contra `analyze()` de Columna Lab.

## Ejecutar en VS Code

Requisito de desarrollo: Node.js 24 o compatible. Desde la carpeta del proyecto:

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run dev
```

Abrir http://127.0.0.1:5173. En Windows se usa `npm.cmd` para evitar restricciones de ejecución de `npm.ps1`. En macOS/Linux basta `npm`. El servidor es únicamente un servidor estático local de desarrollo, no un backend. También puede usarse Live Server de VS Code después de instalar las dependencias. No abrir con `file://`, pues los módulos ES requieren HTTP.

## Uso

Modificar parámetros del panel izquierdo, navegar entre módulos, seleccionar puntos del diagrama y consultar deformaciones/fuerzas por barra. La configuración se guarda en localStorage. Guardar/abrir JSON permite trasladar un modelo. En Combinaciones, introducir CSV `name,P,Mx,My,Vx,Vy` con kN y kN·m. La configuración inicial no incluye demandas ficticias.

«Memoria / PDF» abre la memoria e invoca la impresión del navegador; elegir Guardar como PDF. Diagramas: SVG/PNG; dibujos: SVG; tablas y trazabilidad: CSV. Los originales de los apuntes y documentos normativos no se publican.

## GitHub Pages

Aplicación: https://mmedinamu-create.github.io/columna-lab-nsr10/

Repositorio: https://github.com/mmedinamu-create/columna-lab-nsr10

GitHub Pages está configurado con GitHub Actions. El repositorio contiene commits por grupos de módulos. Para reproducir la publicación en otra cuenta:

1. Crear un repositorio propio y subir este proyecto, conservando `.gitignore`.
2. En Settings → Pages, seleccionar GitHub Actions.
3. El flujo `.github/workflows/pages.yml` instala dependencias, ejecuta pruebas y genera `dist/`. Publica el artefacto estático en cada push a `main` o `master`.
4. Tras tener un remoto, clonar con `git clone URL_DEL_REPOSITORIO`, entrar a la carpeta y ejecutar los comandos anteriores.
5. Para nuevas versiones, modificar código, ejecutar `npm test` y `npm run build`, revisar y hacer commit/push.

```powershell
npm.cmd run build
```

Las rutas son relativas. `dist/` incluye las dependencias del navegador localmente: no requiere CDN ni internet en tiempo de uso. Conservar licencias de las dependencias incluidas. No eliminar `node_modules` del artefacto construido: ahí están las bibliotecas de ejecución.

## Documentación

- [Guía de uso](docs/user-guide.md)
- [Análisis de once fotografías](docs/notes-analysis.md)
- [Fuentes y alcance normativo](docs/normative-references.md)
- [Método matemático](docs/methodology.md)
- [Validación y pendientes](docs/validation.md)

## Limitaciones que impiden un diseño integral

No están implementados el análisis de segundo orden, dimensionamiento resistente de nudos, desarrollo/traslapos, doblado/anclaje real de ganchos ni la auditoría completa de modificaciones normativas. La revisión de cortante es parcial. Los cortes biaxiales son discretizados y requieren validación adicional para distribuciones extremas. La selección directa DMI/DMO/DES presupone que el usuario verificará el alcance del sistema y del título A. Consultar el registro completo de pendientes antes de interpretar un «Cumple» local.
