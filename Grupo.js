// Autor: Angel Emiliano Ojeda García

import Alumno from "./Alumno.js";

export default class Grupo {
    constructor(nombre) {
        this.nombre = nombre;
        this.alumnos = [];
    }

    // Hijos de este nodo en el árbol: sus alumnos (las hojas)
    get hijos() {
        return this.alumnos;
    }
}
