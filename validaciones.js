// Autor: Antonio Alejandro Balderas Medina

const REGEX_MATRICULA = /^\d{10}$/;
const REGEX_FECHA = /^\d{4}-\d{2}-\d{2}$/;

export function validarAlumno(matricula, nombre, fecha_nacimiento, carrera, grupo) {
    const mat = String(matricula ?? "").trim();
    const nom = String(nombre ?? "").trim();
    const fec = String(fecha_nacimiento ?? "").trim();
    const car = String(carrera ?? "").trim();
    const grp = String(grupo ?? "").trim();

    if (!mat || !nom || !fec || !car || !grp) {
        return "Error: Matrícula, nombre, fecha de nacimiento, carrera y grupo son obligatorios";
    }

    if (!REGEX_MATRICULA.test(mat)) {
        return "Error: La matrícula debe tener exactamente 10 dígitos (RN-C01)";
    }

    if (!REGEX_FECHA.test(fec)) {
        return "Error: La fecha de nacimiento debe tener formato AAAA-MM-DD (RN-C08)";
    }

    return null;
}