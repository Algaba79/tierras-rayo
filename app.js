// ============================================================================
// app.js — Controlador de interfaz (DOM) y eventos de usuario
// ============================================================================

/**
 * Lee los valores del formulario de puesta a tierra y rayo, ejecuta los cálculos
 * y actualiza los resultados y el gráfico SVG en pantalla.
 */
function actualizarCalculosTierras() {
  const distancia = parseFloat(document.getElementById("distancia").value) || 0;
  const terreno = document.getElementById("terreno").value;
  const nivelFreatico = parseFloat(document.getElementById("freatico").value) || 0;
  const acometida = document.getElementById("acometida").value;
  const corrienteKA = parseFloat(document.getElementById("corriente").value) || 0;
  const resistenciaOhm = parseFloat(document.getElementById("resistencia").value) || 0;

  const resTierras = calcularRedTierras(distancia, terreno, nivelFreatico);
  const resRayo = calcularSobretensionRayo(corrienteKA, resistenciaOhm);
  const resProt = seleccionarProtectores(acometida);

  document.getElementById("out-anillos").textContent = resTierras.descAnillos;
  document.getElementById("out-picas").textContent = resTierras.detallePicas;
  document.getElementById("out-tension").textContent =
    `${resRayo.tensionKV.toLocaleString("es-ES")} kV (${resRayo.tensionV.toLocaleString("es-ES")} V) — ${resRayo.estado}`;
  document.getElementById("out-protectores").textContent = resProt;
  document.getElementById("contenedor-svg").innerHTML = generarPlanoSVG(resTierras.numAnillos, distancia);
}

/**
 * Lee las cargas y alturas de hasta 3 antenas y actualiza el cálculo del mástil (Nivel 2).
 */
function actualizarCalculosMastil() {
  const antenas = [
    { f: parseFloat(document.getElementById("f1").value) || 0, h: parseFloat(document.getElementById("h1").value) || 0 },
    { f: parseFloat(document.getElementById("f2").value) || 0, h: parseFloat(document.getElementById("h2").value) || 0 },
    { f: parseFloat(document.getElementById("f3").value) || 0, h: parseFloat(document.getElementById("h3").value) || 0 }
  ];
  const mAdm = parseFloat(document.getElementById("m-adm").value) || 1;
  const resMastil = calcularMomentoFlector(antenas, mAdm);

  const badge = resMastil.esValido ? "✅ MÁSTIL VÁLIDO" : "❌ MÁSTIL SOBRECARGADO";
  document.getElementById("out-mastil").textContent =
    `${badge} · Momento total: ${resMastil.momentoTotal} N·m (Admisible: ${mAdm} N·m) · Coef. seguridad: ${resMastil.coefSeguridad}`;
}

// Ejecutar cálculo inicial al cargar la página
document.addEventListener("DOMContentLoaded", () => {
  actualizarCalculosTierras();
  actualizarCalculosMastil();
});
