// Autor: Angel Emiliano Ojeda Garcia
import Carrera from "./Carrera.js";
import Alumno from "./Alumno.js";

export default class ArbolUTTEC {
    constructor() {
        // Nodo raíz del árbol. Sus hijos son las carreras.
        this.raiz = {
            nombre: "UTTEC",
            carreras: [],
            get hijos() {
                return this.carreras;
            }
        };
    }

    // Recorrido en preorden (recursivo): visita el nodo y luego a cada uno de sus hijos.
    // Niveles: 0 raíz -> 1 carreras -> 2 grupos -> 3 alumnos (hojas, sin hijos).
    recorrer(visitar, nodo = this.raiz, nivel = 0) {
        visitar(nodo, nivel);
        const hijos = Array.isArray(nodo.hijos) ? nodo.hijos : [];
        hijos.forEach(hijo => this.recorrer(visitar, hijo, nivel + 1));
    }

    agregarCarrera(nombreCarrera) {
        if (this.buscarCarrera(nombreCarrera)) return;
        this.raiz.carreras.push(new Carrera(nombreCarrera));
    }

    buscarCarrera(nombreCarrera) {
        return this.raiz.carreras.find(carrera => carrera.nombre === nombreCarrera);
    }

    agregarGrupo(nombreCarrera, nombreGrupo) {
        const carrera = this.buscarCarrera(nombreCarrera);
        if (!carrera) return false;
        carrera.agregarGrupo(nombreGrupo);
        return true;
    }

    registrarAlumno(nombre, matricula, carreraNombre, grupoNombre) {
        const carrera = this.buscarCarrera(carreraNombre);
        if (!carrera) return false;
        const grupo = carrera.buscarGrupo(grupoNombre);
        if (!grupo) return false;

        if (typeof grupo.agregarAlumno === "function") {
            grupo.agregarAlumno(nombre, matricula);
            return true;
        }
        if (typeof grupo.insertarAlumno === "function") {
            grupo.insertarAlumno(nombre, matricula);
            return true;
        }

        if (!Array.isArray(grupo.alumnos)) {
            grupo.alumnos = [];
        }

        let nuevoAlumno;
        try {
            // Corrección: el constructor de Alumno es
            // (nombreCompleto, matricula, fechaNacimiento, carrera, grupo)
            nuevoAlumno = new Alumno(nombre, matricula, "", carreraNombre, grupoNombre);
        } catch (_) {
            nuevoAlumno = { nombre, matricula, carrera: carreraNombre, grupo: grupoNombre };
        }

        grupo.alumnos.push(nuevoAlumno);
        return true;
    }

    listarGrupo(carreraNombre, grupoNombre) {
        const carrera = this.buscarCarrera(carreraNombre);
        if (!carrera) return [];
        const grupo = carrera.buscarGrupo(grupoNombre);
        if (!grupo || !Array.isArray(grupo.alumnos)) return [];
        return [...grupo.alumnos];
    }

    contarAlumnosPorCarrera() {
        const conteo = {};
        this.raiz.carreras.forEach(carrera => {
            let totalCarrera = 0;
            const grupos = Array.isArray(carrera.grupos) ? carrera.grupos : [];
            grupos.forEach(grupo => {
                const lista = Array.isArray(grupo.alumnos) ? grupo.alumnos : [];
                totalCarrera += lista.length;
            });
            conteo[carrera.nombre] = totalCarrera;
        });
        return conteo;
    }
}