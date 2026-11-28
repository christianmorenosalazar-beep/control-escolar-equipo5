// Autor: Christian Moreno Salazar
// Entrada del proyecto (Equipo 5 · Alumnos).
//   En el navegador (index.html): carga la interfaz de Carlos (interfaz.js).
//   En consola (node app.js): corre HU-C01, HU-C02 y HU-C03 conectado al servicio real
//   {BASE} = https://servicios-proyecto-ed.vercel.app/api/v1

import {
    alumnos,
    cargarAlumnosEjemplo,
    registrarAlumno,
    actualizarAlumno,
    eliminarAlumno,
    mostrarAlumnos
} from "./diccionario.js";
import { buscarPorMatricula } from "./busquedaMatricula.js";
import { obtenerAlumnoPorMatricula } from "./alumnosGet.js";
import ArbolUTTEC from "./ArbolUTTEC.js";

const linea = "=".repeat(50);
const llamadasPendientes = [];
let lecturaDelServicioOk = false;

function titulo(texto) {
    console.log(`\n${linea}\n  ${texto}\n${linea}`);
}

// Todas las llamadas van al servicio real. Este envoltorio solo muestra en consola
// cada petición con su respuesta y le pone un tiempo límite para no quedarse esperando.
function mostrarLlamadasAlServicio() {
    const fetchReal = globalThis.fetch;
    globalThis.fetch = (url, opciones = {}) => {
        const metodo = opciones.method || "GET";
        const ruta = String(url).replace(/^https?:\/\/[^/]+\/api\/v1/, "");
        const llamada = fetchReal(url, { ...opciones, signal: AbortSignal.timeout(8000) })
            .then(resp => {
                console.log(`  <- ${metodo} ${ruta}: HTTP ${resp.status}`);
                if (metodo === "GET" && ruta === "/alumnos" && resp.ok) lecturaDelServicioOk = true;
                return resp;
            })
            .catch(err => {
                console.log(`  <- ${metodo} ${ruta}: sin respuesta del servicio (${err.message})`);
                throw err;
            });
        llamadasPendientes.push(llamada.catch(() => null));
        return llamada;
    };
}

async function esperarServicio() {
    await Promise.all(llamadasPendientes.splice(0));
}

function mostrarBusqueda(matricula) {
    const r = buscarPorMatricula(alumnos, matricula);
    if (r.ok) {
        console.log(`  ${matricula} -> ${r.alumno.nombre} (${r.alumno.carrera}, ${r.alumno.grupo})`);
    } else {
        console.log(`  ${matricula} -> [${r.codigo}] ${r.mensaje}`);
    }
}

// Imprime el árbol completo con el recorrido del árbol: raíz -> carreras -> grupos -> alumnos
function imprimirArbol(arbol) {
    const niveles = ["raíz", "carrera", "grupo", "alumno"];
    arbol.recorrer((nodo, nivel) => {
        const sangria = "  ".repeat(nivel + 1);
        const texto = nivel === 3 ? `${nodo.nombreCompleto} — ${nodo.matricula}` : nodo.nombre;
        console.log(`${sangria}${texto} (${niveles[nivel]})`);
    });
}

async function demostracionConsola() {
    mostrarLlamadasAlServicio();

    // HU-C01: el diccionario se llena con GET {BASE}/alumnos
    titulo("HU-C01 · Diccionario de alumnos (GET /alumnos)");
    alumnos.clear();
    await cargarAlumnosEjemplo(true);
    await esperarServicio();
    if (lecturaDelServicioOk) {
        console.log(`  Se cargaron ${alumnos.size} alumno(s) del servicio en el diccionario.`);
    } else {
        console.log(`  No respondió el servicio: se usan ${alumnos.size} alumno(s) de ejemplo locales.`);
    }

    // Alta, cambio y baja: cada una deja su solicitud en POST {BASE}/solicitudes (equipo 2)
    titulo("Alta, cambio y baja (POST /solicitudes)");
    console.log("  Alta:", registrarAlumno("2526169901", "Mariana Ríos Torres", "2006-05-17", "DSM", "4DSM3"));
    await esperarServicio();
    console.log("  Alta repetida:", registrarAlumno("2526169901", "Duplicado", "2006-05-17", "DSM", "4DSM3"));
    console.log("  Alta con matrícula corta:", registrarAlumno("12345", "Error", "2006-05-17", "DSM", "4DSM3"));
    console.log("  Cambio:", actualizarAlumno("2526169901", { grupo: "3DSM3" }));
    await esperarServicio();
    console.table(mostrarAlumnos().slice(0, 10));
    console.log(`  (primeros 10 de ${alumnos.size}, ordenados por matrícula)`);

    // HU-C02: búsqueda binaria en el diccionario y consulta GET {BASE}/alumnos/{matricula}
    titulo("HU-C02 · Búsqueda por matrícula");
    const primera = mostrarAlumnos()[0];
    mostrarBusqueda(primera.matricula);
    mostrarBusqueda("9999999999");
    mostrarBusqueda("abc");
    const remoto = await obtenerAlumnoPorMatricula(primera.matricula);
    await esperarServicio();
    console.log(`  GET /alumnos/${primera.matricula}:`,
        remoto.ok ? `${remoto.alumno.nombre} (${remoto.alumno.carrera}, ${remoto.alumno.grupo})` : `[${remoto.codigo}] ${remoto.mensaje}`);

    // HU-C03: árbol raíz -> carrera -> grupo -> alumno con los datos del diccionario
    titulo("HU-C03 · Árbol UTTEC");
    const arbol = new ArbolUTTEC();
    mostrarAlumnos().forEach(a => {
        arbol.agregarCarrera(a.carrera);
        if (!arbol.buscarCarrera(a.carrera).buscarGrupo(a.grupo)) arbol.agregarGrupo(a.carrera, a.grupo);
        arbol.registrarAlumno(a.nombre, a.matricula, a.carrera, a.grupo);
    });
    imprimirArbol(arbol);
    console.log(`  Grupo ${primera.grupo}: ${arbol.listarGrupo(primera.carrera, primera.grupo).length} alumno(s)`);
    console.log("  Alumnos por carrera:", arbol.contarAlumnosPorCarrera());

    // Baja
    titulo("Baja (POST /solicitudes)");
    console.log("  Baja:", eliminarAlumno("2526169901"));
    await esperarServicio();
    console.log(`  Quedan ${alumnos.size} alumno(s).`);
}

if (typeof document !== "undefined") {
    await import("./interfaz.js");
} else {
    await demostracionConsola();
}
