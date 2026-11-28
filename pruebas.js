// Autor: Carlos Luna Sánchez
// Pruebas automáticas Equipo 5 (HU-C02 y HU-C03). Ejecutar: node pruebas.js
// Las pruebas usan el servicio real ({BASE}/solicitudes) con un alumno inventado.
import {
    alumnos,
    cargarAlumnosEjemplo,
    registrarAlumno,
    actualizarAlumno,
    eliminarAlumno,
    mostrarAlumnos
} from "./diccionario.js";
import { buscarPorMatricula, CODIGOS } from "./busquedaMatricula.js";
import ArbolUTTEC from "./ArbolUTTEC.js";

// Se usa el servicio real. Solo se registra cada llamada para poder comprobarla
// y se le pone un tiempo límite para que las pruebas no se queden esperando.
const fetchReal = globalThis.fetch;
const solicitudesEnviadas = [];
globalThis.fetch = (url, opciones = {}) => {
    solicitudesEnviadas.push({
        url: String(url),
        metodo: opciones.method || "GET",
        cuerpo: opciones.body ? JSON.parse(opciones.body) : null
    });
    return fetchReal(url, { ...opciones, signal: AbortSignal.timeout(8000) });
};

let pasaron = 0;
let fallaron = 0;

function probar(nombre, condicion) {
    if (condicion === true) {
        pasaron++;
        console.log("✔", nombre);
    } else {
        fallaron++;
        console.log("✘ FALLÓ:", nombre);
    }
}

alumnos.clear();

await cargarAlumnosEjemplo(false);
probar("Carga ejemplos iniciales en diccionario", alumnos.size === 2);

const altaOk = registrarAlumno("2526169901", "Mariana Ríos Torres", "2005-08-20", "Desarrollo de Software", "4DSM3");
probar("HU-C01 / RN-C01: Alta con matrícula de 10 dígitos y solo los datos del alumno", altaOk === "Alumno registrado correctamente");

const dup = registrarAlumno("2526169901", "Duplicado", "2005-08-20", "Desarrollo de Software", "4DSM3");
probar("RN-C01: Rechaza matrícula duplicada", dup.startsWith("Error"));

const busqOk = buscarPorMatricula(alumnos, "2526160002");
const busqNo = buscarPorMatricula(alumnos, "9999999999");
probar(
    "HU-C02: Búsqueda binaria encuentra existente y avisa si no existe",
    busqOk.ok === true && busqOk.codigo === CODIGOS.ENCONTRADO &&
    busqNo.ok === false && busqNo.codigo === CODIGOS.MATRICULA_NO_EXISTE
);

const arbol = new ArbolUTTEC();
arbol.agregarCarrera("Desarrollo de Software");
arbol.agregarGrupo("Desarrollo de Software", "4DSM3");
mostrarAlumnos().forEach(a => arbol.registrarAlumno(a.nombre, a.matricula, a.carrera, a.grupo));

const grupoLista = arbol.listarGrupo("Desarrollo de Software", "4DSM3");
const conteo = arbol.contarAlumnosPorCarrera();
probar(
    "HU-C03: Lista grupo y cuenta alumnos por carrera mediante recorrido",
    grupoLista.length === 3 && conteo["Desarrollo de Software"] === 3
);

actualizarAlumno("2526169901", { grupo: "3DSM3" });
eliminarAlumno("2526169901");
probar("Cambio y baja actualizan el diccionario correctamente", mostrarAlumnos().length === 2);

await Promise.resolve();
const acciones = solicitudesEnviadas
    .filter(x => x.metodo === "POST" && x.url.endsWith("/solicitudes"))
    .map(x => x.cuerpo.modulo + ":" + x.cuerpo.accion);
probar(
    "Alta, cambio y baja pasan por el servicio del equipo 2 (POST /solicitudes)",
    acciones.join(",") === "alumnos:crear,alumnos:actualizar,alumnos:borrar"
);

console.log(`\n${pasaron} pasaron, ${fallaron} fallaron.`);
if (fallaron > 0) process.exit(1);