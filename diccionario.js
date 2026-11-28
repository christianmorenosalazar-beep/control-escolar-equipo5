// Autor: Antonio Alejandro Balderas Medina

import { validarAlumno } from "./validaciones.js";
import { obtenerAlumnosRemotos, enviarSolicitudAlumno } from "./alumnosServicio.js";

export const alumnos = new Map();

export function ordenarPorMatricula(lista) {
    const copia = [...lista];
    for (let i = 1; i < copia.length; i++) {
        const actual = copia[i];
        let j = i - 1;
        while (j >= 0 && String(copia[j].matricula).localeCompare(String(actual.matricula)) > 0) {
            copia[j + 1] = copia[j];
            j--;
        }
        copia[j + 1] = actual;
    }
    return copia;
}

export async function cargarAlumnosEjemplo(usarServicio = false) {
    const ejemplos = [
        {
            matricula: "2526160001",
            nombre: "Ana Pérez López",
            fecha_nacimiento: "2007-03-14",
            carrera: "Desarrollo de Software",
            grupo: "4DSM3"
        },
        {
            matricula: "2526160002",
            nombre: "Luis Gómez Ruiz",
            fecha_nacimiento: "2006-11-02",
            carrera: "Desarrollo de Software",
            grupo: "4DSM3"
        }
    ];

    if (usarServicio) {
        const remotos = await obtenerAlumnosRemotos();
        if (remotos.ok && remotos.datos.length > 0) {
            remotos.datos.forEach(a => {
                if (a && a.matricula) {
                    alumnos.set(String(a.matricula).trim(), {
                        matricula: String(a.matricula).trim(),
                        nombre: String(a.nombre ?? "").trim(),
                        fecha_nacimiento: String(a.fecha_nacimiento ?? "").trim(),
                        carrera: String(a.carrera ?? "").trim(),
                        grupo: String(a.grupo ?? "").trim()
                    });
                }
            });
            return mostrarAlumnos();
        }
    }

    ejemplos.forEach(a => {
        if (!alumnos.has(a.matricula)) {
            alumnos.set(a.matricula, { ...a });
        }
    });

    return mostrarAlumnos();
}

export function registrarAlumno(matricula, nombre, fecha_nacimiento, carrera, grupo) {
    const error = validarAlumno(matricula, nombre, fecha_nacimiento, carrera, grupo);
    if (error !== null) return error;

    const mat = String(matricula).trim();
    if (alumnos.has(mat)) {
        return "Error: La matrícula ya existe (RN-C01)";
    }

    const nuevoAlumno = {
        matricula: mat,
        nombre: String(nombre).trim(),
        fecha_nacimiento: String(fecha_nacimiento).trim(),
        carrera: String(carrera).trim(),
        grupo: String(grupo).trim()
    };

    alumnos.set(mat, nuevoAlumno);
    // Pasa por el servicio del equipo 2 (bitácora): deja la solicitud "crear" en POST /solicitudes
    enviarSolicitudAlumno("crear", nuevoAlumno);
    return "Alumno registrado correctamente";
}

export function actualizarAlumno(matricula, datosNuevos) {
    const mat = String(matricula || "").trim();
    if (!alumnos.has(mat)) {
        return "Error: Alumno no encontrado";
    }

    const actual = alumnos.get(mat);
    const actualizado = {
        matricula: mat,
        nombre: datosNuevos.nombre !== undefined ? String(datosNuevos.nombre).trim() : actual.nombre,
        fecha_nacimiento: datosNuevos.fecha_nacimiento !== undefined
            ? String(datosNuevos.fecha_nacimiento).trim()
            : actual.fecha_nacimiento,
        carrera: datosNuevos.carrera !== undefined ? String(datosNuevos.carrera).trim() : actual.carrera,
        grupo: datosNuevos.grupo !== undefined ? String(datosNuevos.grupo).trim() : actual.grupo
    };

    const error = validarAlumno(
        actualizado.matricula,
        actualizado.nombre,
        actualizado.fecha_nacimiento,
        actualizado.carrera,
        actualizado.grupo
    );
    if (error !== null) return error;

    alumnos.set(mat, actualizado);
    // Pasa por el servicio del equipo 2 (bitácora): deja la solicitud "actualizar" en POST /solicitudes
    enviarSolicitudAlumno("actualizar", actualizado);
    return "Alumno actualizado correctamente";
}

export function eliminarAlumno(matricula) {
    const mat = String(matricula || "").trim();
    if (!alumnos.has(mat)) {
        return "Error: Alumno no encontrado";
    }

    const previo = alumnos.get(mat);
    alumnos.delete(mat);
    // Pasa por el servicio del equipo 2 (bitácora): deja la solicitud "borrar" en POST /solicitudes
    enviarSolicitudAlumno("borrar", { matricula: mat, nombre: previo.nombre });
    return "Alumno eliminado correctamente";
}

export function buscarAlumno(matricula) {
    return alumnos.get(String(matricula || "").trim()) || "Alumno no encontrado";
}

export function mostrarAlumnos() {
    return ordenarPorMatricula(Array.from(alumnos.values()));
}