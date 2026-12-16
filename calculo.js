// ============================================================================
// calculos.js — Lógica pura de ingeniería (sin manipulación directa del DOM)
// Módulo 0556: Sistemas de Radiocomunicaciones · Actividad A20
// ============================================================================

/**
 * Calcula la configuración óptima de anillos y picas de puesta a tierra.
 * @param {number} distancia - Distancia entre torre y caseta en metros.
 * @param {string} terreno - Tipo de suelo ('arcilloso', 'vegetal', 'arenoso', 'rocoso').
 * @param {number} nivelFreatico - Profundidad del nivel freático en metros.
 * @returns {object} Objeto con el número de anillos, detalle de picas y recomendaciones.
 */
function calcularRedTierras(distancia, terreno, nivelFreatico) {
  // Criterio epígrafe 7.7.1: > 5 m requiere 2 anillos independientes unidos
  const numAnillos = distancia > 5 ? 2 : 1;
  const descAnillos = numAnillos === 2
    ? "2 anillos independientes (caseta y torre) unidos por doble puente equipotencial de Cu 50 mm² (prof. 0,80 m)."
    : "1 anillo perimetral común englobando caseta y torre (Cu desnudo 50 mm², prof. 0,80 m).";

  // Evaluación de picas según resistividad del terreno y profundidad freática
  const sueloDificil = (terreno === "arenoso" || terreno === "rocoso");
  let numPicas = numAnillos === 2 ? 8 : 4;
  if (sueloDificil) numPicas += 2; // Refuerzo en vértices e interconexiones

  let longitudPica = "2,0 m";
  let notaFreatico = "";
  if (nivelFreatico <= 4) {
    longitudPica = nivelFreatico <= 3 ? "3,0 m (acoplable)" : "4,5 m (acoplable)";
    notaFreatico = `Nivel freático accesible a ${nivelFreatico} m: hincar picas hasta alcanzar capa húmeda.`;
  } else {
    notaFreatico = `Nivel freático profundo (${nivelFreatico} m, inaccesible): usar picas estándar de 2 m separadas ≥ 4 m` +
      (sueloDificil ? " y aplicar bentonita/tierra vegetal para reducir la resistividad de contacto." : ".");
  }

  return {
    numAnillos,
    descAnillos,
    detallePicas: `${numPicas} picas de acero cobreado (250 µm Cu), L = ${longitudPica}, Ø 14,6 mm. ${notaFreatico}`
  };
}

/**
 * Calcula la sobretensión impulsional por impacto de rayo (E = I * R).
 * @param {number} corrienteKA - Corriente pico del rayo en kiloamperios (kA).
 * @param {number} resistenciaOhm - Resistencia de puesta a tierra en ohmios (Ω).
 * @returns {object} Tensión en voltios, kilovoltios y valoración de estado.
 */
function calcularSobretensionRayo(corrienteKA, resistenciaOhm) {
  const tensionV = corrienteKA * 1000 * resistenciaOhm;
  const tensionKV = tensionV / 1000;

  let estado = "";
  if (resistenciaOhm <= 2) {
    estado = "Óptima (R ≤ 2 Ω): elevación de potencial acotada y segura.";
  } else if (resistenciaOhm <= 5) {
    estado = "Aceptable (2 Ω < R ≤ 5 Ω): cumple valores habituales, vigilar en estiaje.";
  } else {
    estado = "Crítica (R > 5 Ω): sobretensión muy elevada. Se recomienda ampliar malla/picas o tratar el terreno.";
  }

  return { tensionV, tensionKV, estado };
}

/**
 * Selecciona los protectores contra sobretensiones según ITC-BT-23 e IEC 61643-11.
 * @param {string} acometida - Tipo de acometida eléctrica ('aerea' o 'subterranea').
 * @returns {string} Descripción técnica de la cascada de protección recomendada.
 */
function seleccionarProtectores(acometida) {
  if (acometida === "aerea") {
    return "Acometida AÉREA + Torre 30 m (riesgo alto): Instalar protector Tipo 1 (onda 10/350 µs, Iimp ≥ 25 kA) en CGBT junto a MGB + Tipo 2 (8/20 µs) en subcuadros + Tipo 3 en equipos sensibles + Descargadores coaxiales (IEC 61643-21) en pasamuros sobre MGB.";
  }
  return "Acometida SUBTERRÁNEA: Instalar protector combinado Tipo 1+2 o Tipo 2 (8/20 µs, Imax ≥ 40 kA) en CGBT + Tipo 3 en equipos electrónicos sensibles + Descargadores coaxiales (IEC 61643-21) en entrada de líneas RF sobre MGB.";
}

/**
 * Calcula el momento flector total del mástil y su coeficiente de seguridad (Nivel 2).
 * @param {Array<{f: number, h: number}>} antenas - Lista de antenas con fuerza (N) y altura (m).
 * @param {number} momentoAdmisible - Momento flector máximo admisible del mástil (N·m).
 * @returns {object} Momento total, coeficiente de seguridad y validez estructural.
 */
function calcularMomentoFlector(antenas, momentoAdmisible) {
  let momentoTotal = 0;
  antenas.forEach(ant => {
    if (ant.f > 0 && ant.h > 0) {
      momentoTotal += ant.f * ant.h;
    }
  });

  const coefSeguridad = momentoTotal > 0 ? (momentoAdmisible / momentoTotal) : Infinity;
  const esValido = momentoTotal <= momentoAdmisible;

  return {
    momentoTotal: Number(momentoTotal.toFixed(2)),
    coefSeguridad: momentoTotal > 0 ? Number(coefSeguridad.toFixed(2)) : "∞",
    esValido
  };
}

/**
 * Genera el código SVG dinámico del plano de puesta a tierra (1 o 2 anillos).
 * @param {number} numAnillos - Número de anillos (1 o 2).
 * @param {number} distancia - Distancia entre torre y caseta en metros.
 * @returns {string} Cadena HTML/SVG lista para insertar en la vista.
 */
function generarPlanoSVG(numAnillos, distancia) {
  if (numAnillos === 1) {
    return `
      <svg viewBox="0 0 360 170" width="100%" style="background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;">
        <rect x="25" y="20" width="310" height="130" rx="6" fill="none" stroke="#B45309" stroke-width="3" stroke-dasharray="8,4"/>
        <rect x="45" y="45" width="95" height="80" fill="#E2E8F0" stroke="#13294B" stroke-width="2"/>
        <rect x="53" y="53" width="79" height="64" fill="none" stroke="#16A34A" stroke-width="1.5"/>
        <text x="92" y="88" font-size="10" font-weight="bold" text-anchor="middle" fill="#13294B">CASETA 3×4m</text>
        <polygon points="245,45 305,85 245,125" fill="#CBD5E1" stroke="#13294B" stroke-width="2"/>
        <text x="268" y="142" font-size="9" font-weight="bold" text-anchor="middle" fill="#13294B">TORRE</text>
        <circle cx="25" cy="20" r="5" fill="#DC2626"/><circle cx="335" cy="20" r="5" fill="#DC2626"/>
        <circle cx="25" cy="150" r="5" fill="#DC2626"/><circle cx="335" cy="150" r="5" fill="#DC2626"/>
        <text x="180" y="14" font-size="10" font-weight="bold" text-anchor="middle" fill="#B45309">1 ANILLO COMÚN (d = ${distancia} m ≤ 5 m)</text>
      </svg>`;
  }
  return `
    <svg viewBox="0 0 360 170" width="100%" style="background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;">
      <rect x="20" y="25" width="120" height="120" rx="4" fill="none" stroke="#B45309" stroke-width="3" stroke-dasharray="7,4"/>
      <rect x="35" y="42" width="90" height="86" fill="#E2E8F0" stroke="#13294B" stroke-width="2"/>
      <rect x="42" y="49" width="76" height="72" fill="none" stroke="#16A34A" stroke-width="1.5"/>
      <text x="80" y="88" font-size="9.5" font-weight="bold" text-anchor="middle" fill="#13294B">CASETA 3×4m</text>
      <line x1="140" y1="65" x2="230" y2="65" stroke="#B45309" stroke-width="2.5"/>
      <line x1="140" y1="105" x2="230" y2="105" stroke="#B45309" stroke-width="2.5"/>
      <text x="185" y="58" font-size="8.5" font-weight="bold" text-anchor="middle" fill="#92400E">d = ${distancia} m (&gt; 5 m)</text>
      <rect x="230" y="30" width="110" height="110" rx="4" fill="none" stroke="#B45309" stroke-width="3" stroke-dasharray="7,4"/>
      <polygon points="250,48 315,85 250,122" fill="#CBD5E1" stroke="#13294B" stroke-width="2"/>
      <text x="285" y="153" font-size="9" font-weight="bold" text-anchor="middle" fill="#13294B">TORRE 30m</text>
      <circle cx="20" cy="25" r="4.5" fill="#DC2626"/><circle cx="140" cy="25" r="4.5" fill="#DC2626"/>
      <circle cx="20" cy="145" r="4.5" fill="#DC2626"/><circle cx="140" cy="145" r="4.5" fill="#DC2626"/>
      <circle cx="230" cy="30" r="4.5" fill="#DC2626"/><circle cx="340" cy="30" r="4.5" fill="#DC2626"/>
      <circle cx="230" cy="140" r="4.5" fill="#DC2626"/><circle cx="340" cy="140" r="4.5" fill="#DC2626"/>
      <text x="180" y="15" font-size="10" font-weight="bold" text-anchor="middle" fill="#B45309">2 ANILLOS + DOBLE PUENTE EQUIPOTENCIAL</text>
    </svg>`;
}
