// ========================
// VARIABLES PRINCIPALES
// ========================
let tiempoInicio = 0;
let tiempoTranscurrido = 0;
let intervalo;
let registros = [];
let eventoActual = null;

let jugadores = JSON.parse(localStorage.getItem("jugadores")) || [
  "Eric","Mateo","Marc","Sam","Ziad","Joan","Roger","Gerard","Oleguer","Abel","Pol"
];

let titulares = [];
let suplentes = [];
let noConvocados = [];
let expulsados = [];

let tiempoInicioJugador = {};  // inicio en ms
let minutosJugados = {};       // acumulado en ms

let jugadorSale = null;
let jugadorEntra = null;

let tiempoJugadoTotal = 0; // suma de las partes reales jugadas


// ========================
// NUEVAS VARIABLES PARA ESTADÍSTICAS Y EXPORTACIÓN
// ========================
let inicioPartido = null;
let finPartido = null;

let golesFEAV = 0;
let golesRival = 0;

let amarillasFEAV = 0;
let rojasFEAV = 0;
let amarillasRival = 0;
let rojasRival = 0;

let listaGoles = []; // { tiempo, marcador, jugador, equipo }

let disparos = {
  FEAV: { puerta: 0, fuera: 0, penaltis: 0, tirosLibres: 0 },
  Rival: { puerta: 0, fuera: 0, penaltis: 0, tirosLibres: 0 }
};

let corners = { FEAV: 0, Rival: 0 };
let fuerasJuego = { FEAV: 0, Rival: 0 };

let partesJugadas = {}; // { jugador: nº partes }

// ========================
// REFERENCIAS DOM
// ========================
const cronometro = document.getElementById("cronometro");
const btnInicio = document.getElementById("inicio");
const btnFinParte = document.getElementById("fin-parte");
const btnFin = document.getElementById("fin");
const listaEventos = document.getElementById("lista-eventos");

const pantallaPrincipal = document.getElementById("pantalla-principal");
const pantallaQuien = document.getElementById("pantalla-quien");
const btnFeav = document.getElementById("btn-feav");
const btnRival = document.getElementById("btn-rival");

const pantallaJugadores = document.getElementById("pantalla-jugadores");
const tituloEvento = document.getElementById("titulo-evento");
const tituloQuien = document.getElementById("titulo-quien");
const listaJugadores = document.getElementById("lista-jugadores");

const pantallaCambios = document.getElementById("pantalla-cambios");
const listaSale = document.getElementById("lista-sale");
const listaEntra = document.getElementById("lista-entra");

const pantallaAlineacion = document.getElementById("pantalla-alineacion");
const listaTit = document.getElementById("lista-titulares");
const listaSup = document.getElementById("lista-suplentes");
const listaNoConv = document.getElementById("lista-noconvocados");
const btnGuardarAlineacion = document.getElementById("guardar-alineacion");

const pantallaOpciones = document.getElementById("pantalla-opciones");
const pantallaGestion = document.getElementById("pantalla-gestion");
const listaGestion = document.getElementById("lista-gestion");
const btnAgregarJugador = document.getElementById("agregar-jugador");
const btnGuardarJugadores = document.getElementById("guardar-jugadores");
const btnExportar = document.getElementById("exportar");
const btnLimpiar = document.getElementById("limpiar");

// ========================
// UTILIDADES
// ========================
function actualizarCronometro() {
  const ahora = Date.now();
  const diferencia = ahora - tiempoInicio + tiempoTranscurrido;
  const m = Math.floor(diferencia / 60000);
  const s = Math.floor((diferencia % 60000) / 1000);
  cronometro.textContent = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}
function formatearTiempo(ms) {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}
function registrarEvento(texto) {
  const tiempo = cronometro.textContent;
  registros.push({ tiempo, texto });
  const li = document.createElement("li");
  li.textContent = `${tiempo} - ${texto}`;
  listaEventos.appendChild(li);
}
function mostrarPantalla(id) {
  document.querySelectorAll("main").forEach(p => p.classList.add("oculto"));
  document.getElementById(id).classList.remove("oculto");
}

// ========================
// CRONÓMETRO
// ========================
btnInicio.addEventListener("click", () => {
  tiempoInicio = Date.now();
  intervalo = setInterval(actualizarCronometro, 1000);
  btnInicio.disabled = true;
  if (!inicioPartido) inicioPartido = tiempoInicio; // registrar inicio global del partido (primera vez)
  // empezar a contar para titulares
  titulares.forEach(j => tiempoInicioJugador[j] = Date.now());
});
btnFinParte.addEventListener("click", () => {
  clearInterval(intervalo);
  registrarEvento("Fin de la parte");
  const ahora = Date.now();
  Object.keys(tiempoInicioJugador).forEach(j => {
    minutosJugados[j] = (minutosJugados[j] || 0) + (ahora - tiempoInicioJugador[j]);
    delete tiempoInicioJugador[j];
    // contar una parte jugada para los titulares activos
    partesJugadas[j] = (partesJugadas[j] || 0) + 1;
  });
  // sumar tiempo jugado de la parte
  if (tiempoInicio && Date.now() > tiempoInicio) {
  tiempoJugadoTotal += Date.now() - tiempoInicio;
}

  tiempoInicio = 0; tiempoTranscurrido = 0; cronometro.textContent = "00:00";
  btnInicio.disabled = false;
  
});
btnFin.addEventListener("click", () => {
  clearInterval(intervalo);
  registrarEvento("Fin del partido");
  const ahora = Date.now();
  finPartido = ahora; // registrar fin global
  Object.keys(tiempoInicioJugador).forEach(j => {
    minutosJugados[j] = (minutosJugados[j] || 0) + (ahora - tiempoInicioJugador[j]);
    delete tiempoInicioJugador[j];
    // contar última parte jugada para titulares activos
    partesJugadas[j] = (partesJugadas[j] || 0) + 1;
  });
  // sumar tiempo jugado de la última parte si no se había cerrado
  if (tiempoInicio && ahora > tiempoInicio) {
    tiempoJugadoTotal += ahora - tiempoInicio;
  }

  tiempoInicio = 0;
  tiempoTranscurrido = 0;
  cronometro.textContent = "00:00";
});

// ========================
// EVENTOS BOTONES PRINCIPALES
// ========================
document.querySelectorAll("[data-evento]").forEach(btn => {
  btn.addEventListener("click", () => {
    const ev = btn.dataset.evento;
    if (ev === "Cambios") {
      generarListasCambios();
      mostrarPantalla("pantalla-cambios");
      return;
    }
    // Eventos que requieren FEAV/Rival
    eventoActual = ev;
    tituloQuien.textContent = ev;
    mostrarPantalla("pantalla-quien");
  });
});

btnFeav.addEventListener("click", () => {
  mostrarPantalla("pantalla-jugadores");
  tituloEvento.textContent = eventoActual;
  renderListaJugadores();
});
btnRival.addEventListener("click", () => {
  if (eventoActual === "Gol") {
    golesRival++;
    const marcador = `FEAV ${golesFEAV} - ${golesRival} Rival`;
    registrarEvento(`Gol - Rival`);
    listaGoles.push({
      tiempo: cronometro.textContent,
      marcador,
      jugador: null,
      equipo: "Rival"
    });
  } else if (eventoActual === "Tarjeta amarilla") {
    amarillasRival++;
    registrarEvento("Tarjeta amarilla - Rival");
  } else if (eventoActual === "Tarjeta roja") {
    rojasRival++;
    registrarEvento("Tarjeta roja - Rival");
  } else if (eventoActual === "Remate a puerta") {
    disparos.Rival.puerta++;
    registrarEvento("Remate a puerta - Rival");
  } else if (eventoActual === "Remate fuera") {
  disparos.Rival.fuera++;
  registrarEvento("Remate fuera - Rival");
  } else if (eventoActual === "Penalti") {
  disparos.Rival.penaltis++;
  registrarEvento("Penalti - Rival");
  } else if (eventoActual === "Tiro Libre") {
  disparos.Rival.tirosLibres++;
  registrarEvento("Tiro Libre - Rival");
  } else if (eventoActual === "Corner") {
    corners.Rival++;
    registrarEvento("Corner - Rival");
  } else if (eventoActual === "Fuera de juego") {
    fuerasJuego.Rival++;
    registrarEvento("Fuera de juego - Rival");
  } else {
    registrarEvento(`${eventoActual} - Rival`);
  }
  eventoActual = null;
  mostrarPantalla("pantalla-principal");
});

// ========================
// JUGADORES FEAV
// ========================
function renderListaJugadores() {
  listaJugadores.innerHTML = "";
  titulares.forEach(jugador => {
    const b = document.createElement("button");
    b.textContent = jugador;
    b.addEventListener("click", () => {
      if (eventoActual === "Tarjeta roja") {
        registrarEvento(`${eventoActual} - ${jugador}`);
        rojasFEAV++;
        // cerrar su tiempo
        const ahora = Date.now();
        if (tiempoInicioJugador[jugador]) {
          minutosJugados[jugador] = (minutosJugados[jugador] || 0) + (ahora - tiempoInicioJugador[jugador]);
          delete tiempoInicioJugador[jugador];
        }
        // mover a banquillo y marcar expulsado
        titulares = titulares.filter(j => j !== jugador);
        if (!suplentes.includes(jugador)) suplentes.push(jugador);
        if (!expulsados.includes(jugador)) expulsados.push(jugador);
      } else if (eventoActual === "Tarjeta amarilla") {
        registrarEvento(`${eventoActual} - ${jugador}`);
        amarillasFEAV++;
      } else if (eventoActual === "Gol") {
        golesFEAV++;
        const marcador = `FEAV ${golesFEAV} - ${golesRival} Rival`;
        registrarEvento(`Gol - ${jugador} (FEAV)`);
        listaGoles.push({
          tiempo: cronometro.textContent,
          marcador,
          jugador,
          equipo: "FEAV"
        });
        } else if (eventoActual === "Remate a puerta") {
        disparos.FEAV.puerta++;
        registrarEvento(`Remate a puerta - ${jugador}`);
        } else if (eventoActual === "Remate fuera") {
        disparos.FEAV.fuera++;
         registrarEvento(`Remate fuera - ${jugador}`);
        } else if (eventoActual === "Penalti") {
        disparos.FEAV.penaltis++;
         registrarEvento(`Penalti - ${jugador}`);
        } else if (eventoActual === "Tiro Libre") {
        disparos.FEAV.tirosLibres++;
        registrarEvento(`Tiro Libre - ${jugador}`);
      } else if (eventoActual === "Corner") {
        corners.FEAV++;
        registrarEvento(`Corner - ${jugador}`);
      } else if (eventoActual === "Fuera de juego") {
        fuerasJuego.FEAV++;
        registrarEvento(`Fuera de juego - ${jugador}`);
      } else {
        registrarEvento(`${eventoActual} - ${jugador}`);
      }
      eventoActual = null;
      mostrarPantalla("pantalla-principal");
    });
    listaJugadores.appendChild(b);
  });
}
document.getElementById("volver-jugadores").addEventListener("click", () => {
  mostrarPantalla("pantalla-principal");
});

// ========================
// CAMBIOS + PREVIEW
// ========================
function mostrarPreview() {
  const ul = document.getElementById("preview-titulares");
  ul.innerHTML = "";
  let preview = [...titulares];
  if (jugadorSale && jugadorEntra) {
    preview = preview.filter(j => j !== jugadorSale);
    preview.push(jugadorEntra);
  }
  preview.forEach(j => {
    const li = document.createElement("li");
    li.textContent = j;
    ul.appendChild(li);
  });
}
function generarListasCambios() {
  listaSale.innerHTML = "";
  listaEntra.innerHTML = "";
  jugadorSale = null; jugadorEntra = null;
  mostrarPreview();

  // Sale: solo titulares
  titulares.forEach(j => {
    const b = document.createElement("button");
    b.textContent = j;
    b.addEventListener("click", () => { jugadorSale = j; mostrarPreview(); });
    listaSale.appendChild(b);
  });
  // Entra: solo suplentes (expulsados deshabilitados)
  suplentes.forEach(j => {
    const b = document.createElement("button");
    b.textContent = (expulsados.includes(j) ? `${j} (Expulsado)` : j);
    if (expulsados.includes(j)) { b.disabled = true; b.classList.add("expulsado"); }
    else { b.addEventListener("click", () => { jugadorEntra = j; mostrarPreview(); }); }
    listaEntra.appendChild(b);
  });
}
document.getElementById("validar-cambios").addEventListener("click", () => {
  if (jugadorSale && jugadorEntra) {
    registrarEvento(`Cambio: Sale ${jugadorSale}, Entra ${jugadorEntra}`);
    // actualizar arrays
    titulares = titulares.filter(j => j !== jugadorSale);
    suplentes = suplentes.filter(j => j !== jugadorEntra);
    titulares.push(jugadorEntra);
    suplentes.push(jugadorSale);
    // tiempos
    const ahora = Date.now();
    if (tiempoInicioJugador[jugadorSale]) {
      minutosJugados[jugadorSale] = (minutosJugados[jugadorSale] || 0) + (ahora - tiempoInicioJugador[jugadorSale]);
      delete tiempoInicioJugador[jugadorSale];
    }
    tiempoInicioJugador[jugadorEntra] = Date.now();
    mostrarPantalla("pantalla-principal");
  }
});
document.getElementById("cancelar-cambios").addEventListener("click", () => {
  mostrarPantalla("pantalla-principal");
});

// ========================
// ALINEACIÓN (3 segmentos)
// ========================
function renderAlineacion() {
  listaTit.innerHTML = ""; listaSup.innerHTML = ""; listaNoConv.innerHTML = "";
  jugadores.forEach(j => {
    const li = document.createElement("li");
    const nombre = document.createElement("div");
    nombre.textContent = j;
    const acciones = document.createElement("div");
    acciones.classList.add("acciones");

    const bT = document.createElement("button");
    bT.textContent = "Titular";
    bT.addEventListener("click", () => asignarGrupo(j, "Titular"));

    const bS = document.createElement("button");
    bS.textContent = "Suplente";
    bS.addEventListener("click", () => asignarGrupo(j, "Suplente"));

    const bN = document.createElement("button");
    bN.textContent = "No convocado";
    bN.addEventListener("click", () => asignarGrupo(j, "NoConvocado"));

    acciones.appendChild(bT); acciones.appendChild(bS); acciones.appendChild(bN);
    li.appendChild(nombre); li.appendChild(acciones);

    if (titulares.includes(j)) listaTit.appendChild(li);
    else if (suplentes.includes(j)) listaSup.appendChild(li);
    else if (noConvocados.includes(j)) listaNoConv.appendChild(li);
    else listaNoConv.appendChild(li);
  });
}
function asignarGrupo(j, tipo) {
  titulares = titulares.filter(x => x !== j);
  suplentes = suplentes.filter(x => x !== j);
  noConvocados = noConvocados.filter(x => x !== j);
  if (tipo === "Titular") titulares.push(j);
  if (tipo === "Suplente") suplentes.push(j);
  if (tipo === "NoConvocado") noConvocados.push(j);
  renderAlineacion();
}
btnGuardarAlineacion.addEventListener("click", () => {
  registrarEvento(`Alineación inicial guardada: Titulares [${titulares.join(", ")}], Suplentes [${suplentes.join(", ")}], No convocados [${noConvocados.join(", ")}]`);
  mostrarPantalla("pantalla-principal");
  btnInicio.disabled = false;
});

// ========================
// OPCIONES / GESTIÓN / EXPORTAR / LIMPIAR
// ========================
document.getElementById("opciones").addEventListener("click", () => {
  mostrarPantalla("pantalla-opciones");
});
document.getElementById("volver-principal").addEventListener("click", () => {
  mostrarPantalla("pantalla-principal");
});

document.getElementById("gestionar-jugadores").addEventListener("click", () => {
  renderGestionJugadores();
  mostrarPantalla("pantalla-gestion");
});
document.getElementById("volver-opciones").addEventListener("click", () => {
  mostrarPantalla("pantalla-opciones");
});

function renderGestionJugadores() {
  listaGestion.innerHTML = "";
  jugadores.forEach((j, i) => {
    const li = document.createElement("li");
    li.textContent = j;
    const del = document.createElement("button");
    del.textContent = "❌";
    del.addEventListener("click", () => { jugadores.splice(i,1); renderGestionJugadores(); });
    li.appendChild(del);
    listaGestion.appendChild(li);
  });
}
btnAgregarJugador.addEventListener("click", () => {
  const input = document.getElementById("nuevo-jugador");
  if (input.value.trim()) {
    jugadores.push(input.value.trim());
    input.value = "";
    renderGestionJugadores();
  }
});
btnGuardarJugadores.addEventListener("click", () => {
  localStorage.setItem("jugadores", JSON.stringify(jugadores));
  alert("Lista de jugadores guardada");
});

// ========================
// EXPORTAR (reemplazado con bloque ampliado + resumen en pantalla)
// ========================
btnExportar.addEventListener("click", () => {
  let csv = "Tiempo,Evento\n";
  registros.forEach(r => {
    csv += `${r.tiempo},${r.texto}\n`;
  });

  // =========================
  // CONSOLIDADO FINAL
  // =========================
  csv += "\n--- Resumen partido ---\n";

  // Duraciones
  if (inicioPartido && finPartido) {
    const tiempoTotal = finPartido - inicioPartido;
    csv += `Tiempo total,${formatearTiempo(tiempoTotal)}\n`;
    csv += `Tiempo jugado (sumatorio partes),${formatearTiempo(tiempoJugadoTotal)}\n`;
  }

  // Resultado final
  csv += `Resultado final,FEAV ${golesFEAV} - ${golesRival} Rival\n`;

  // Tarjetas
  csv += "\n--- Tarjetas ---\n";
  csv += `Amarillas FEAV,${amarillasFEAV}\n`;
  csv += `Rojas FEAV,${rojasFEAV}\n`;
  csv += `Amarillas Rival,${amarillasRival}\n`;
  csv += `Rojas Rival,${rojasRival}\n`;

  // Lista de goles
  csv += "\n--- Goles ---\n";
  csv += "Tiempo,Marcador,Jugador,Equipo\n";
  listaGoles.forEach(g => {
    csv += `${g.tiempo},${g.marcador},${g.jugador || ""},${g.equipo}\n`;
  });

  // Disparos
  csv += "\n--- Disparos ---\n";
  csv += `FEAV a puerta,${disparos.FEAV.puerta}\n`;
  csv += `FEAV fuera,${disparos.FEAV.fuera}\n`;
  csv += `FEAV penaltis,${disparos.FEAV.penaltis}\n`;
  csv += `FEAV tiros libres,${disparos.FEAV.tirosLibres}\n`;
  csv += `Rival a puerta,${disparos.Rival.puerta}\n`;
  csv += `Rival fuera,${disparos.Rival.fuera}\n`;
  csv += `Rival penaltis,${disparos.Rival.penaltis}\n`;
  csv += `Rival tiros libres,${disparos.Rival.tirosLibres}\n`;

  // Corners
  csv += "\n--- Corners ---\n";
  csv += `FEAV,${corners.FEAV}\n`;
  csv += `Rival,${corners.Rival}\n`;

  // Fueras de juego
  csv += "\n--- Fueras de juego ---\n";
  csv += `FEAV,${fuerasJuego.FEAV}\n`;
  csv += `Rival,${fuerasJuego.Rival}\n`;

  // Partes jugadas
  csv += "\n--- Partes jugadas ---\n";
  Object.keys(partesJugadas).forEach(j => {
    csv += `${j},${partesJugadas[j]}\n`;
  });

  // Minutos jugados
  csv += "\n--- Minutos jugados ---\n";
  csv += "Jugador,Minutos,Porcentaje\n";
  if (inicioPartido && finPartido) {
    const duracionTotal = finPartido - inicioPartido;
    jugadores.forEach(j => {
      const total = minutosJugados[j] || 0;
      const porcentaje = duracionTotal > 0 ? ((total / duracionTotal) * 100).toFixed(1) + "%" : "0%";
      csv += `${j},${formatearTiempo(total)},${porcentaje}\n`;
    });
  } else {
    jugadores.forEach(j => {
      const total = minutosJugados[j] || 0;
      csv += `${j},${formatearTiempo(total)},\n`;
    });
  }

  // =========================
  // DESCARGA CSV
  // =========================
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; 
  a.download = "registro_partido.csv"; 
  a.click();
  URL.revokeObjectURL(url);

  // =========================
  // MOSTRAR RESUMEN EN PANTALLA (debajo del registro)
  // =========================
  let resumenDiv = document.getElementById("resumen-partido");
  if (!resumenDiv) {
    resumenDiv = document.createElement("div");
    resumenDiv.id = "resumen-partido";
    if (listaEventos && listaEventos.parentNode) {
      listaEventos.parentNode.insertBefore(resumenDiv, listaEventos.nextSibling);
    } else {
      document.body.appendChild(resumenDiv);
    }
  }

  let html = "<h3>Resumen del partido</h3>";

  // Duración
  if (inicioPartido && finPartido) {
  const tiempoTotal = finPartido - inicioPartido;
  html += `<p><strong>Tiempo total:</strong> ${formatearTiempo(tiempoTotal)}</p>`;
  html += `<p><strong>Tiempo jugado:</strong> ${formatearTiempo(tiempoJugadoTotal)}</p>`;
  }

  // Resultado
  html += `<p><strong>Resultado final:</strong> FEAV ${golesFEAV} - ${golesRival} Rival</p>`;

  // Tarjetas
  html += "<h4>Tarjetas</h4><ul>";
  html += `<li>Amarillas FEAV: ${amarillasFEAV}</li>`;
  html += `<li>Rojas FEAV: ${rojasFEAV}</li>`;
  html += `<li>Amarillas Rival: ${amarillasRival}</li>`;
  html += `<li>Rojas Rival: ${rojasRival}</li>`;
  html += "</ul>";

  // Goles
  html += "<h4>Goles</h4><ul>";
  listaGoles.forEach(g => {
    html += `<li>${g.tiempo} - ${g.equipo} ${g.jugador ? "(" + g.jugador + ")" : ""} → ${g.marcador}</li>`;
  });
  html += "</ul>";

  // Disparos
  html += "<h4>Disparos</h4><ul>";
  html += `<li>FEAV: ${disparos.FEAV.puerta} a puerta, ${disparos.FEAV.fuera} fuera, ${disparos.FEAV.penaltis} penaltis, ${disparos.FEAV.tirosLibres} tiros libres</li>`;
  html += `<li>Rival: ${disparos.Rival.puerta} a puerta, ${disparos.Rival.fuera} fuera, ${disparos.Rival.penaltis} penaltis, ${disparos.Rival.tirosLibres} tiros libres</li>`;
  html += "</ul>";

  // Corners y fueras de juego
  html += "<h4>Corners</h4><p>FEAV: " + corners.FEAV + " | Rival: " + corners.Rival + "</p>";
  html += "<h4>Fueras de juego</h4><p>FEAV: " + fuerasJuego.FEAV + " | Rival: " + fuerasJuego.Rival + "</p>";

  // Partes jugadas
  html += "<h4>Partes jugadas</h4><ul>";
  Object.keys(partesJugadas).forEach(j => {
    html += `<li>${j}: ${partesJugadas[j]} parte(s)</li>`;
  });
  html += "</ul>";

  // Minutos jugados
  html += "<h4>Minutos jugados</h4><ul>";
  if (inicioPartido && finPartido) {
    const duracionTotal = finPartido - inicioPartido;
    jugadores.forEach(j => {
      const total = minutosJugados[j] || 0;
      const porcentaje = duracionTotal > 0 ? ((total / duracionTotal) * 100).toFixed(1) + "%" : "0%";
      html += `<li>${j}: ${formatearTiempo(total)} (${porcentaje})</li>`;
    });
  } else {
    jugadores.forEach(j => {
      const total = minutosJugados[j] || 0;
      html += `<li>${j}: ${formatearTiempo(total)}</li>`;
    });
  }
  html += "</ul>";

  resumenDiv.innerHTML = html;
});

// (Bloque LIMPIAR se mantiene como el original)
btnLimpiar.addEventListener("click", () => {
  if (confirm("¿Seguro que quieres limpiar el registro y la alineación?")) {
    registros = [];
    titulares = []; suplentes = []; noConvocados = []; expulsados = [];
    minutosJugados = {}; tiempoInicioJugador = {};
    listaEventos.innerHTML = "";
    btnInicio.disabled = true;
    mostrarPantalla("pantalla-alineacion");
    renderAlineacion();
  }
});

// ========================
// INICIO
// ========================
window.addEventListener("load", () => {
  mostrarPantalla("pantalla-alineacion");
  renderAlineacion();
});


// ========================
// INICIO
// ========================
window.addEventListener("load", () => {
  mostrarPantalla("pantalla-alineacion");
  renderAlineacion();
});

const btnDescargarConsolidado = document.getElementById("descargar-consolidado");

btnDescargarConsolidado.addEventListener("click", () => {
  let csv = "Tiempo,Evento\n";
  registros.forEach(r => {
    csv += `${r.tiempo},${r.texto}\n`;
  });

  // =========================
  // CONSOLIDADO FINAL EN TIEMPO REAL
  // =========================
  csv += "\n--- Resumen partido (tiempo real) ---\n";

  // Duración
  if (inicioPartido) {
    const referencia = finPartido || Date.now();
    const duracion = referencia - inicioPartido;
    csv += `Duración hasta ahora,${formatearTiempo(duracion)}\n`;
  }

  // Resultado
  csv += `Resultado parcial,FEAV ${golesFEAV} - ${golesRival} Rival\n`;

  // Tarjetas
  csv += "\n--- Tarjetas ---\n";
  csv += `Amarillas FEAV,${amarillasFEAV}\n`;
  csv += `Rojas FEAV,${rojasFEAV}\n`;
  csv += `Amarillas Rival,${amarillasRival}\n`;
  csv += `Rojas Rival,${rojasRival}\n`;

  // Goles
  csv += "\n--- Goles ---\n";
  csv += "Tiempo,Marcador,Jugador,Equipo\n";
  listaGoles.forEach(g => {
    csv += `${g.tiempo},${g.marcador},${g.jugador || ""},${g.equipo}\n`;
  });

  // Disparos
  csv += "\n--- Disparos ---\n";
  csv += `FEAV a puerta,${disparos.FEAV.puerta}\n`;
  csv += `FEAV fuera,${disparos.FEAV.fuera}\n`;
  csv += `FEAV penaltis,${disparos.FEAV.penaltis}\n`;
  csv += `FEAV tiros libres,${disparos.FEAV.tirosLibres}\n`;
  csv += `Rival a puerta,${disparos.Rival.puerta}\n`;
  csv += `Rival fuera,${disparos.Rival.fuera}\n`;
  csv += `Rival penaltis,${disparos.Rival.penaltis}\n`;
  csv += `Rival tiros libres,${disparos.Rival.tirosLibres}\n`;

  // Corners y fueras de juego
  csv += "\n--- Corners ---\n";
  csv += `FEAV,${corners.FEAV}\n`;
  csv += `Rival,${corners.Rival}\n`;

  csv += "\n--- Fueras de juego ---\n";
  csv += `FEAV,${fuerasJuego.FEAV}\n`;
  csv += `Rival,${fuerasJuego.Rival}\n`;

  // Partes jugadas
  csv += "\n--- Partes jugadas ---\n";
  Object.keys(partesJugadas).forEach(j => {
    csv += `${j},${partesJugadas[j]}\n`;
  });

  // Minutos jugados
  csv += "\n--- Minutos jugados ---\n";
  csv += "Jugador,Minutos\n";
  jugadores.forEach(j => {
    const total = minutosJugados[j] || 0;
    csv += `${j},${formatearTiempo(total)}\n`;
  });

  // =========================
  // DESCARGA CSV
  // =========================
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "consolidado_tiempo_real.csv";
  a.click();
  URL.revokeObjectURL(url);
});
