// Autor: Angel Emiliano Ojeda García

import Grupo from "./Grupo.js";

export default class Carrera {
    constructor(nombre) {
        this.nombre = nombre;
        this.grupos = [];
    }

    agregarGrupo(nombreGrupo) {

        const existe = this.grupos.some(
            grupo => grupo.nombre === nombreGrupo
        );

        if (existe) {
            console.log("El grupo ya existe");
            return;
        }

        const grupo = new Grupo(nombreGrupo);

        this.grupos.push(grupo);

        console.log("Grupo agregado a " + this.nombre);
    }

    // Hijos de este nodo en el árbol: sus grupos
    get hijos() {
        return this.grupos;
    }

    buscarGrupo(nombreGrupo) {
        return this.grupos.find(
            grupo => grupo.nombre === nombreGrupo
        );
    }
}
