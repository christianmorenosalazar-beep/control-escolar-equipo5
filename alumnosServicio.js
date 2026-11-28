// Autor: Carlos Luna Sánchez

import { BASE_URL } from "./configServio.js";

export const enviosPendientes = [];

export async function obtenerAlumnosRemotos(baseUrl = BASE_URL) {
    try {
        const resp = await fetch(`${baseUrl}/alumnos`);
        if (!resp.ok) {
            return { ok: false, error: `HTTP ${resp.status}`, datos: [] };
        }
        const payload = await resp.json();
        const lista = Array.isArray(payload)
            ? payload
            : (Array.isArray(payload.datos) ? payload.datos : []);
        return { ok: true, datos: lista, error: null };
    } catch (err) {
        return { ok: false, error: err.message || "Sin conexión al servicio", datos: [] };
    }
}

export async function enviarSolicitudAlumno(accion, datos, baseUrl = BASE_URL) {
    const solicitud = {
        modulo: "alumnos",
        accion, // "crear" | "actualizar" | "borrar"
        datos
    };

    try {
        const resp = await fetch(`${baseUrl}/solicitudes`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(solicitud)
        });
        const cuerpo = await resp.json().catch(() => ({}));
        if (!resp.ok) {
            return { ok: false, status: resp.status, respuesta: cuerpo, encolado: false };
        }
        return { ok: true, status: resp.status, respuesta: cuerpo, encolado: false };
    } catch (err) {
        enviosPendientes.push({ ...solicitud, fechaIntento: new Date().toISOString() });
        return {
            ok: false,
            status: null,
            error: err.message || "Servicio no disponible; guardado en pendientes",
            encolado: true
        };
    }
}

export async function reintentarPendientes(baseUrl = BASE_URL) {
    const restantes = [];
    let enviados = 0;

    while (enviosPendientes.length > 0) {
        const item = enviosPendientes.shift();
        const res = await enviarSolicitudAlumno(item.accion, item.datos, baseUrl);
        if (res.ok) {
            enviados++;
        } else if (!res.encolado) {
            restantes.push(item);
        }
    }

    enviosPendientes.push(...restantes);
    return { enviados, pendientes: enviosPendientes.length };
}