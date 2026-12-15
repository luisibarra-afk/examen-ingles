// Configuración de cada examen.
// El formulario envía el campo oculto "examen"; si no viene, se asume el Primer Parcial
// (index.html), que sigue escribiendo en la primera hoja como antes.
var EXAMENES = {
  primer: {
    hoja: null, // null = primera hoja del archivo (comportamiento original)
    valorPorcentaje: null,
    respuestas: {
      q1: "c", q2: "d", q3: "b", q4: "a", q5: "c", q6: "d",
      q7: "b", q8: "a", q9: "d", q10: "c", q11: "a", q12: "b",
      q13: "d", q14: "c", q15: "a", q16: "b", q17: "d", q18: "a",
      q19: "c", q20: "b", q21: "d", q22: "a", q23: "b", q24: "c",
      q25: "d", q26: "a", q27: "b", q28: "c", q29: "d", q30: "b"
    }
  },
  tercer: {
    hoja: "Tercer Parcial", // se crea automáticamente si no existe
    valorPorcentaje: 30,    // el examen vale 30%: cada acierto = 1%
    respuestas: {
      q1: "a", q2: "a", q3: "b", q4: "c", q5: "d", q6: "a",
      q7: "d", q8: "b", q9: "a", q10: "c", q11: "d", q12: "c",
      q13: "d", q14: "c", q15: "b", q16: "a", q17: "b", q18: "a",
      q19: "a", q20: "c", q21: "b", q22: "c", q23: "d", q24: "c",
      q25: "b", q26: "b", q27: "a", q28: "b", q29: "d", q30: "d"
    }
  }
};
var TOTAL_PREGUNTAS = 30;

function obtenerHoja(examen) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!examen.hoja) return ss.getSheets()[0];
  return ss.getSheetByName(examen.hoja) || ss.insertSheet(examen.hoja);
}

function doPost(e) {
  var data = e.parameter;
  var clave = EXAMENES[data.examen] ? data.examen : "primer";
  var examen = EXAMENES[clave];
  var ANSWER_KEY = examen.respuestas;

  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var sheet = obtenerHoja(examen);

    if (sheet.getLastRow() === 0) {
      var headers = ["Fecha de envío", "Hora de envío", "Apellido Paterno", "Apellido Materno", "Nombre(s)"];
      for (var i = 1; i <= TOTAL_PREGUNTAS; i++) headers.push("P" + i);
      headers.push("Aciertos");
      headers.push("Calificación (0-10)");
      if (examen.valorPorcentaje) headers.push("Puntos (de " + examen.valorPorcentaje + "%)");
      sheet.appendRow(headers);
    }

    var ahora = new Date();
    var zonaHoraria = Session.getScriptTimeZone();

    var row = [
      Utilities.formatDate(ahora, zonaHoraria, "dd/MM/yyyy"),
      Utilities.formatDate(ahora, zonaHoraria, "HH:mm:ss"),
      data.apellido_paterno || "",
      data.apellido_materno || "",
      data.nombres || ""
    ];

    var aciertos = 0;
    var incorrectas = [];
    for (var i = 1; i <= TOTAL_PREGUNTAS; i++) {
      var respuesta = data["q" + i] || "";
      var esCorrecta = respuesta && respuesta === ANSWER_KEY["q" + i];
      row.push(respuesta ? respuesta : "✗");
      if (esCorrecta) {
        aciertos++;
      } else {
        incorrectas.push(i);
      }
    }

    var calificacion = Math.round((aciertos / TOTAL_PREGUNTAS) * 10 * 10) / 10;
    row.push(aciertos);
    row.push(calificacion);
    if (examen.valorPorcentaje) {
      row.push(Math.round((aciertos / TOTAL_PREGUNTAS) * examen.valorPorcentaje * 10) / 10);
    }

    sheet.appendRow(row);

    // Marca en rojo las respuestas incorrectas de esta fila
    var fila = sheet.getLastRow();
    var COLUMNA_INICIO_PREGUNTAS = 6; // A=Fecha, B=Hora, C=Ap.Paterno, D=Ap.Materno, E=Nombre(s), F=P1...
    incorrectas.forEach(function (numPregunta) {
      var columna = COLUMNA_INICIO_PREGUNTAS + (numPregunta - 1);
      sheet.getRange(fila, columna)
        .setBackground("#f8d7da")
        .setFontColor("#c0392b")
        .setFontWeight("bold");
    });

    return ContentService.createTextOutput(JSON.stringify({ result: "success", aciertos: aciertos, calificacion: calificacion }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
