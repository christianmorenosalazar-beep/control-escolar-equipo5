// Autor: Christian Moreno Salazar
// Sprint 2 · Servicio de alumnos — consultas GET
//   GET {BASE}/alumnos              -> lista completa de alumnos
//   GET {BASE}/alumnos/{matricula}  -> un solo alumno (404 si no está publicado)
// Por ahora los resultados se muestran en consola: node alumnosGet.js

import { BASE_URL } from "./configServio.js";
import { validarMatricula } from "./busquedaMatricula.js";

// Códigos de resultado. La interfaz debe decidir qué hacer
// con el "codigo", no con el texto del mensaje.
export const CODIGOS_GET = Object.freeze({
    OK: "OK",
    MATRICULA_VACIA: "MATRICULA_VACIA",
    MATRICULA_NO_NUMERICA: "MATRICULA_NO_NUMERICA",
    MATRICULA_LONGITUD: "MATRICULA_LONGITUD",
    NO_PUBLICADA: "NO_PUBLICADA",
    ERROR_HTTP: "ERROR_HTTP",
    SIN_CONEXION: "SIN_CONEXION",
    RESPUESTA_INVALIDA: "RESPUESTA_INVALIDA",
});

function fallo(codigo, mensaje, status = null) {
    return { ok: false, codigo, mensaje, status };
}

// Lee el cuerpo como JSON; si no se puede, regresa null.
async function leerJson(resp) {
    try {
        return await resp.json();
    } catch (_) {
        return null;
    }
}

// GET {BASE}/alumnos
// Regresa: { ok, codigo, mensaje, status, generado, total, datos }
export async function obtenerAlumnos(baseUrl = BASE_URL) {
    let resp;
    try {
        resp = await fetch(`${baseUrl}/alumnos`);
    } catch (err) {
        return { ...fallo(CODIGOS_GET.SIN_CONEXION,
            `No hay conexión con el servicio (${err.message}).`), datos: [] };
    }

    if (!resp.ok) {
        return { ...fallo(CODIGOS_GET.ERROR_HTTP,
            `El servicio respondió con error HTTP ${resp.status}.`, resp.status), datos: [] };
    }

    const cuerpo = await leerJson(resp);
    if (!cuerpo || !Array.isArray(cuerpo.datos)) {
        return { ...fallo(CODIGOS_GET.RESPUESTA_INVALIDA,
            "La respuesta del servicio no trae la lista de alumnos.", resp.status), datos: [] };
    }

    return {
        ok: true,
        codigo: CODIGOS_GET.OK,
        mensaje: `Se obtuvieron ${cuerpo.datos.length} alumno(s) del servicio.`,
        status: resp.status,
        generado: cuerpo.generado ?? null,
        total: cuerpo.total ?? cuerpo.datos.length,
        datos: cuerpo.datos,
    };
}

// GET {BASE}/alumnos/{matricula}
// Regresa: { ok, codigo, mensaje, status, alumno }
export async function obtenerAlumnoPorMatricula(matricula, baseUrl = BASE_URL) {
    // RN-C01: se valida antes de llamar al servicio
    const validacion = validarMatricula(matricula);
    if (!validacion.ok) {
        return { ...fallo(validacion.codigo, validacion.mensaje), alumno: null };
    }
    const m = validacion.matricula;

    let resp;
    try {
        resp = await fetch(`${baseUrl}/alumnos/${encodeURIComponent(m)}`);
    } catch (err) {
        return { ...fallo(CODIGOS_GET.SIN_CONEXION,
            `No hay conexión con el servicio (${err.message}).`), alumno: null };
    }

    if (resp.status === 404) {
        return { ...fallo(CODIGOS_GET.NO_PUBLICADA,
            `La matrícula ${m} no está publicada en el servicio.`, 404), alumno: null };
    }

    if (!resp.ok) {
        return { ...fallo(CODIGOS_GET.ERROR_HTTP,
            `El servicio respondió con error HTTP ${resp.status}.`, resp.status), alumno: null };
    }

    const alumno = await leerJson(resp);
    if (!alumno || typeof alumno !== "object" || !alumno.matricula) {
        return { ...fallo(CODIGOS_GET.RESPUESTA_INVALIDA,
            "La respuesta del servicio no trae los datos del alumno.", resp.status), alumno: null };
    }

    return {
        ok: true,
        codigo: CODIGOS_GET.OK,
        mensaje: `Alumno con matrícula ${m} obtenido del servicio.`,
        status: resp.status,
        alumno,
    };
}

// ------------------------------------------------------------
// Salida en consola
// ------------------------------------------------------------
function imprimirAlumno(a) {
    console.log("=".repeat(45));
    console.log(`  Matrícula           : ${a.matricula}`);
    console.log(`  Nombre              : ${a.nombre}`);
    console.log(`  Fecha de nacimiento : ${a.fecha_nacimiento}`);
    console.log(`  Carrera             : ${a.carrera}`);
    console.log(`  Grupo               : ${a.grupo}`);
    console.log("=".repeat(45));
}

export async function mostrarAlumnosEnConsola(baseUrl = BASE_URL) {
    const res = await obtenerAlumnos(baseUrl);
    if (!res.ok) {
        console.log(`[${res.codigo}] ${res.mensaje}`);
        return res;
    }
    console.log(`GET /alumnos — ${res.total} alumno(s), generado: ${res.generado}`);
    console.table(res.datos);
    return res;
}

export async function mostrarAlumnoEnConsola(matricula, baseUrl = BASE_URL) {
    const res = await obtenerAlumnoPorMatricula(matricula, baseUrl);
    if (!res.ok) {
        console.log(`[${res.codigo}] ${res.mensaje}`);
        return res;
    }
    console.log(`GET /alumnos/${res.alumno.matricula}`);
    imprimirAlumno(res.alumno);
    return res;
}

// Prueba: node alumnosGet.js  (o node alumnosGet.js 2526160001)
const esNode = typeof process !== "undefined" && Array.isArray(process.argv);
if (esNode && process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop())) {
    const matricula = process.argv[2];
    if (matricula) {
        await mostrarAlumnoEnConsola(matricula);
    } else {
        await mostrarAlumnosEnConsola();
        console.log();
        await mostrarAlumnoEnConsola("2526160001");
        await mostrarAlumnoEnConsola("9999999999");
        await mostrarAlumnoEnConsola("12345");
    }
}
