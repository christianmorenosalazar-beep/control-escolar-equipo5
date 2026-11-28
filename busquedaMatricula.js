// Autor: Christian Moreno Salazar
import { ordenarPorMatricula } from "./diccionario.js";

const CODIGOS = Object.freeze({
  ENCONTRADO: "ENCONTRADO",
  DICCIONARIO_INVALIDO: "DICCIONARIO_INVALIDO",
  MATRICULA_VACIA: "MATRICULA_VACIA",
  MATRICULA_NO_NUMERICA: "MATRICULA_NO_NUMERICA",
  MATRICULA_LONGITUD: "MATRICULA_LONGITUD",
  MATRICULA_NO_EXISTE: "MATRICULA_NO_EXISTE",
});

const CAMPOS = [
  ["matricula", "Matrícula"],
  ["nombre", "Nombre"],
  ["fecha_nacimiento", "Fecha de nacimiento"],
  ["carrera", "Carrera"],
  ["grupo", "Grupo"],
];

function error(codigo, mensaje) {
  return { ok: false, codigo, mensaje, alumno: null };
}

function validarMatricula(matricula) {
  const m = matricula === undefined || matricula === null
    ? ""
    : String(matricula).trim();

  if (m === "") {
    return error(CODIGOS.MATRICULA_VACIA, "No escribiste ninguna matrícula.");
  }
  if (!/^\d+$/.test(m)) {
    return error(CODIGOS.MATRICULA_NO_NUMERICA, `La matrícula '${m}' solo debe tener números.`);
  }
  if (m.length !== 10) {
    return error(CODIGOS.MATRICULA_LONGITUD, `La matrícula '${m}' tiene ${m.length} dígitos; debe tener 10.`);
  }
  return { ok: true, codigo: null, mensaje: null, matricula: m };
}

// Búsqueda binaria sobre arreglo ordenado por matrícula (HU-C02)
function busquedaBinariaPorMatricula(arregloOrdenado, matriculaObjetivo) {
  let inicio = 0;
  let fin = arregloOrdenado.length - 1;

  while (inicio <= fin) {
    const medio = Math.floor((inicio + fin) / 2);
    const actualMat = String(arregloOrdenado[medio].matricula);

    if (actualMat === matriculaObjetivo) {
      return arregloOrdenado[medio];
    }
    if (actualMat < matriculaObjetivo) {
      inicio = medio + 1;
    } else {
      fin = medio - 1;
    }
  }
  return null;
}

function buscarPorMatricula(alumnos, matricula) {
  const esMap = alumnos instanceof Map;
  const esObjeto = alumnos !== null && typeof alumnos === "object" && !esMap;
  const esArreglo = Array.isArray(alumnos);

  if (!esMap && !esObjeto && !esArreglo) {
    return error(CODIGOS.DICCIONARIO_INVALIDO, "No se recibió el diccionario o arreglo de alumnos.");
  }

  const validacion = validarMatricula(matricula);
  if (!validacion.ok) return validacion;
  const m = validacion.matricula;

  const listaBase = esMap
    ? Array.from(alumnos.values())
    : (esArreglo ? alumnos : Object.values(alumnos));

  const ordenada = ordenarPorMatricula(listaBase);
  const alumno = busquedaBinariaPorMatricula(ordenada, m);

  if (!alumno) {
    return error(CODIGOS.MATRICULA_NO_EXISTE, `No existe ningún alumno con la matrícula ${m}.`);
  }

  return {
    ok: true,
    codigo: CODIGOS.ENCONTRADO,
    mensaje: `Alumno con matrícula ${m} encontrado (búsqueda binaria).`,
    alumno,
  };
}

function formatearAlumno(alumno) {
  if (!alumno || typeof alumno !== "object") return [];
  const conocidos = CAMPOS.map(([campo]) => campo);
  const filas = [];

  for (const [campo, etiqueta] of CAMPOS) {
    if (campo in alumno) filas.push({ campo, etiqueta, valor: alumno[campo] });
  }
  for (const campo of Object.keys(alumno)) {
    if (!conocidos.includes(campo)) {
      const etiqueta = campo.charAt(0).toUpperCase() + campo.slice(1).replace(/_/g, " ");
      filas.push({ campo, etiqueta, valor: alumno[campo] });
    }
  }
  return filas;
}

const ModuloBusqueda = {
  CODIGOS,
  validarMatricula,
  busquedaBinariaPorMatricula,
  buscarPorMatricula,
  formatearAlumno,
};

if (typeof window !== "undefined") {
  window.ModuloBusqueda = ModuloBusqueda;
}

export { CODIGOS, validarMatricula, busquedaBinariaPorMatricula, buscarPorMatricula, formatearAlumno, ModuloBusqueda };
export default ModuloBusqueda;