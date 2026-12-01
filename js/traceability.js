export function testReference(name) {
  if (
    /Dimensión mínima|Relación de dimensiones|Cuantía|Número de barras|Recubrimiento interior|Diámetro transversal/.test(
      name,
    )
  )
    return "tests/modules.test.js: límites normativos de geometría y refuerzo";
  if (
    /Ash\/s|Separación confinada|Separación central|Longitud confinada|Distancia hx/.test(
      name,
    )
  )
    return "tests/engine.test.js: C.21.3.5; C.21.6; alternativa DMO";
  if (/Primer estribo/.test(name))
    return "tests/engine.test.js: estribos: transiciones y separaciones efectivas";
  if (/Posición de barras|Separación libre|Asignación de ramas/.test(name))
    return "tests/engine.test.js: geometría no acepta barras superpuestas ni ramas ficticias";
  if (/Esbeltez/.test(name))
    return "tests/modules.test.js: C.10.10: radio, límite y parámetros pendientes";
  if (/Columna fuerte/.test(name))
    return "tests/modules.test.js: C.21-4: nudo de apuntes falla 362 < 434.4";
  if (/uniaxial/.test(name))
    return "tests/engine.test.js: compresión, flexión pura, equilibrio, convergencia y demanda";
  if (/biaxial/.test(name))
    return "tests/modules.test.js: biaxial: corte axial constante, simetría y convergencia";
  if (/Cortante/.test(name))
    return "tests/modules.test.js: C.11; DES Vc (verificación parcial)";
  return "Sin prueba de cumplimiento: pendiente/no implementado";
}
