// Autor: Carlos Luna Sánchez
import ArbolUTTEC from "./ArbolUTTEC.js";
import {
    alumnos,
    cargarAlumnosEjemplo,
    registrarAlumno,
    actualizarAlumno,
    eliminarAlumno,
    mostrarAlumnos
} from "./diccionario.js";
import { buscarPorMatricula, formatearAlumno } from "./busquedaMatricula.js";
import { enviosPendientes, reintentarPendientes } from "./alumnosServicio.js";

const arbol = new ArbolUTTEC();
const estructuraInicial = {
    "Desarrollo de Software": ["2DSM3", "3DSM3", "4DSM3"],
    "Mecatrónica": ["1MEC1", "2MEC2"],
    "Administración": ["2ADM1", "3ADM2"]
};

for (const [carrera, grupos] of Object.entries(estructuraInicial)) {
    arbol.agregarCarrera(carrera);
    grupos.forEach(grupo => arbol.agregarGrupo(carrera, grupo));
}

const selectCarrera = document.getElementById("carrera");
const selectGrupo = document.getElementById("grupo");
const formRegistro = document.getElementById("formRegistro");
const formBusqueda = document.getElementById("formBusqueda");
const chkEnviarServicio = document.getElementById("chkEnviarServicio");
const btnCargarRemoto = document.getElementById("btnCargarRemoto");
const btnCargarEjemplos = document.getElementById("btnCargarEjemplos");
const btnReintentarPendientes = document.getElementById("btnReintentarPendientes");
const contadorPendientes = document.getElementById("contadorPendientes");
const btnCancelarEdicion = document.getElementById("btnCancelarEdicion");
const btnGuardar = document.getElementById("btnGuardar");
const inputMatricula = document.getElementById("matricula");
const alertaRegistro = document.getElementById("alertaRegistro");
const resultadoBusqueda = document.getElementById("resultadoBusqueda");
const tablaAlumnos = document.getElementById("tablaAlumnos");
const contenedorArbol = document.getElementById("contenedorArbol");
const resumenCarreras = document.getElementById("resumenCarreras");

let modoEdicion = false;

function cargarSelectCarreras() {
    selectCarrera.innerHTML = '<option value="">Selecciona una carrera...</option>';
    arbol.raiz.carreras.forEach(c => {
        const option = document.createElement("option");
        option.value = c.nombre;
        option.textContent = c.nombre;
        selectCarrera.appendChild(option);
    });
}

function actualizarSelectGrupos(nombreCarrera, grupoSeleccionado = "") {
    const carreraObj = arbol.buscarCarrera(nombreCarrera);
    selectGrupo.innerHTML = '<option value="">Selecciona un grupo...</option>';
    if (carreraObj) {
        carreraObj.grupos.forEach(g => {
            const option = document.createElement("option");
            option.value = g.nombre;
            option.textContent = g.nombre;
            if (g.nombre === grupoSeleccionado) option.selected = true;
            selectGrupo.appendChild(option);
        });
    }
}

selectCarrera.addEventListener("change", () => {
    actualizarSelectGrupos(selectCarrera.value);
});

formRegistro.addEventListener("submit", (e) => {
    e.preventDefault();

    const matricula = inputMatricula.value.trim();
    const nombre = document.getElementById("nombre").value.trim();
    const fechaNacimiento = document.getElementById("fechaNacimiento").value;
    const carrera = selectCarrera.value;
    const grupo = selectGrupo.value;
    const enviarSolicitud = Boolean(chkEnviarServicio?.checked);

    const mensaje = modoEdicion
        ? actualizarAlumno(matricula, {
            nombre,
            fecha_nacimiento: fechaNacimiento,
            carrera,
            grupo
        }, { enviarSolicitud })
        : registrarAlumno(matricula, nombre, fechaNacimiento, carrera, grupo, { enviarSolicitud });

    if (mensaje.startsWith("Error")) {
        mostrarAlerta(mensaje, "danger");
        return;
    }

    sincronizarArbol();
    const extra = enviarSolicitud ? " (solicitud enviada / encolada si hubo fallo de red)" : "";
    mostrarAlerta(`${mensaje}${extra}`, "success");
    resetearFormulario();
    renderizarTodo();
});

btnCargarRemoto.addEventListener("click", async () => {
    const antes = alumnos.size;
    await cargarAlumnosEjemplo(true);
    sincronizarArbol();
    const agregados = alumnos.size - antes;
    mostrarAlerta(
        agregados > 0
            ? `Se cargaron ${agregados} alumno(s) desde el servicio`
            : "No hubo nuevos registros remotos; se mantuvieron los locales",
        "info"
    );
    renderizarTodo();
});

btnCargarEjemplos.addEventListener("click", async () => {
    await cargarAlumnosEjemplo(false);
    sincronizarArbol();
    mostrarAlerta("Alumnos de ejemplo locales cargados", "info");
    renderizarTodo();
});

btnReintentarPendientes.addEventListener("click", async () => {
    const res = await reintentarPendientes();
    mostrarAlerta(`Pendientes enviados: ${res.enviados}. Restantes: ${res.pendientes}`, "info");
    actualizarIndicadorPendientes();
});

btnCancelarEdicion.addEventListener("click", resetearFormulario);

function resetearFormulario() {
    formRegistro.reset();
    modoEdicion = false;
    inputMatricula.readOnly = false;
    btnGuardar.textContent = "Guardar alumno";
    btnGuardar.className = "btn btn-primary";
    btnCancelarEdicion.classList.add("d-none");
    selectGrupo.innerHTML = '<option value="">Selecciona una carrera...</option>';
}

formBusqueda.addEventListener("submit", (e) => {
    e.preventDefault();
    const matriculaBuscar = document.getElementById("inputBuscarMatricula").value;
    const res = buscarPorMatricula(alumnos, matriculaBuscar);

    if (!res.ok) {
        resultadoBusqueda.innerHTML = `
            <div class="alert alert-warning mb-0">
                <strong>[${res.codigo}]</strong> ${res.mensaje}
            </div>`;
        return;
    }

    const filas = formatearAlumno(res.alumno);
    const itemsHtml = filas.map(f => `
        <li class="list-group-item d-flex justify-content-between">
            <span class="fw-bold text-secondary">${f.etiqueta}:</span>
            <span>${f.valor || "N/A"}</span>
        </li>
    `).join("");

    resultadoBusqueda.innerHTML = `
        <div class="card border-success">
            <div class="card-header bg-success text-white">${res.mensaje}</div>
            <ul class="list-group list-group-flush">${itemsHtml}</ul>
        </div>`;
});

tablaAlumnos.addEventListener("click", (e) => {
    const btnEditar = e.target.closest("[data-editar]");
    const btnBaja = e.target.closest("[data-baja]");

    if (btnEditar) {
        const al = alumnos.get(btnEditar.dataset.editar);
        if (!al) return;
        modoEdicion = true;
        inputMatricula.value = al.matricula;
        inputMatricula.readOnly = true;
        document.getElementById("nombre").value = al.nombre;
        document.getElementById("fechaNacimiento").value = al.fecha_nacimiento;
        // Corrección: recargar las carreras por si llegaron nuevas del servicio
        // (por ejemplo "DSM"); si no, el select queda vacío y el cambio falla.
        cargarSelectCarreras();
        selectCarrera.value = al.carrera;
        actualizarSelectGrupos(al.carrera, al.grupo);
        btnGuardar.textContent = "Actualizar alumno";
        btnGuardar.className = "btn btn-warning";
        btnCancelarEdicion.classList.remove("d-none");
    }

if (btnBaja) {
        const matriculaBaja = btnBaja.dataset.baja;
        if (!matriculaBaja) return;

        Swal.fire({
            title: "¿Estás seguro?",
            text: "Se eliminará este registro",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#35d630",
            cancelButtonColor: "rgb(197, 10, 10)",
            confirmButtonText: "Sí",
            cancelButtonText: "Cancelar"
        }).then((result) => {
            if (result.isConfirmed) {
                const enviarSolicitud = Boolean(chkEnviarServicio?.checked);
                const msg = eliminarAlumno(matriculaBaja, { enviarSolicitud });
                sincronizarArbol();
                renderizarTodo();

                if (msg.startsWith("Error")) {
                    mostrarAlerta(msg, "danger");
                    Swal.fire({
                        title: "Error",
                        text: msg,
                        icon: "error"
                    });
                } else {
                    mostrarAlerta(msg, "secondary");
                    Swal.fire({
                        title: "Eliminado",
                        icon: "success"
                    });
                }
            }
        });
    }
});

function sincronizarArbol() {
    if (!arbol || !arbol.raiz || !Array.isArray(arbol.raiz.carreras)) return;

    arbol.raiz.carreras.forEach(c => {
        if (!arbol.buscarCarrera(c.nombre)) {
            arbol.agregarCarrera(c.nombre);
        }
        const grupos = Array.isArray(c.grupos) ? c.grupos : [];
        grupos.forEach(g => {
            if (Array.isArray(g.alumnos)) {
                g.alumnos = [];
            }
        });
    });

    mostrarAlumnos().forEach(a => {
        if (a.carrera && !arbol.buscarCarrera(a.carrera)) {
            arbol.agregarCarrera(a.carrera);
        }
        const carreraObj = arbol.buscarCarrera(a.carrera);
        if (carreraObj && a.grupo && !carreraObj.buscarGrupo(a.grupo)) {
            carreraObj.agregarGrupo(a.grupo);
        }
        arbol.registrarAlumno(a.nombre, a.matricula, a.carrera, a.grupo);
    });
}

function renderizarResumenCarreras() {
    if (!resumenCarreras || typeof arbol.contarAlumnosPorCarrera !== "function") return;
    const conteo = arbol.contarAlumnosPorCarrera();
    const entradas = Object.entries(conteo);

    if (entradas.length === 0) {
        resumenCarreras.innerHTML = '<li class="list-group-item text-muted">Sin carreras</li>';
        return;
    }

    resumenCarreras.innerHTML = entradas.map(([nombreCarrera, total]) => `
        <li class="list-group-item d-flex justify-content-between align-items-center">
            <span>${nombreCarrera}</span>
            <span class="badge bg-secondary rounded-pill">${total}</span>
        </li>
    `).join("");
}

function renderizarTabla() {
    const lista = mostrarAlumnos();
    if (lista.length === 0) {
        tablaAlumnos.innerHTML = '<tr><td colspan="6" class="text-center text-muted">Sin alumnos registrados</td></tr>';
        return;
    }
    tablaAlumnos.innerHTML = lista.map(a => `
        <tr>
            <td><code>${a.matricula}</code></td>
            <td>${a.nombre}</td>
            <td>${a.fecha_nacimiento}</td>
            <td>${a.carrera}</td>
            <td><span class="badge bg-primary">${a.grupo}</span></td>
            <td class="text-end">
                <button type="button" class="btn btn-sm btn-outline-warning" data-editar="${a.matricula}">Cambio</button>
                <button type="button" class="btn btn-sm btn-outline-danger" data-baja="${a.matricula}">Baja</button>
            </td>
        </tr>
    `).join("");
}

function renderizarArbol() {
    if (!contenedorArbol) return;
    let html = `<ul class="list-unstyled mb-0"><li><strong>${arbol.raiz.nombre}</strong><ul>`;
    arbol.raiz.carreras.forEach(c => {
        html += `<li class="mt-2"><strong>${c.nombre}</strong><ul>`;
        c.grupos.forEach(g => {
            const listaAlumnos = Array.isArray(g.alumnos) ? g.alumnos : [];
            html += `<li>Grupo <strong>${g.nombre}</strong> (${listaAlumnos.length})<ul>`;
            listaAlumnos.forEach(al => {
                // Corrección: la clase Alumno guarda el nombre en "nombreCompleto"
                const nombreAlumno = al.nombreCompleto ?? al.nombre;
                html += `<li class="text-muted">${nombreAlumno} — <small>${al.matricula}</small></li>`;
            });
            html += `</ul></li>`;
        });
        html += `</ul></li>`;
    });
    html += `</ul></li></ul>`;
    contenedorArbol.innerHTML = html;
}

function actualizarIndicadorPendientes() {
    if (!btnReintentarPendientes || !contadorPendientes) return;
    const total = enviosPendientes.length;
    contadorPendientes.textContent = String(total);
    btnReintentarPendientes.classList.toggle("d-none", total === 0);
}

function renderizarTodo() {
    renderizarTabla();
    renderizarArbol();
    renderizarResumenCarreras();
    actualizarIndicadorPendientes();
}

function mostrarAlerta(texto, tipo) {
    alertaRegistro.innerHTML = `<div class="alert alert-${tipo} py-2">${texto}</div>`;
    setTimeout(() => {
        alertaRegistro.innerHTML = "";
        actualizarIndicadorPendientes();
    }, 4000);
}

cargarSelectCarreras();
renderizarTodo();