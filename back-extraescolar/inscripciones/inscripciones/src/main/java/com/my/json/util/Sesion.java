package com.my.json.util;

import com.my.json.constantes.Constantes;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

public final class Sesion {

    private Sesion() {
    }

    public static HttpSession obtener(HttpServletRequest req) {
        return req.getSession(false);
    }

    public static Integer idUsuario(HttpServletRequest req) {
        HttpSession sesion = obtener(req);
        if (sesion == null) return null;
        Object valor = sesion.getAttribute(Constantes.ATRIBUTO_ID_USUARIO);
        return valor instanceof Integer ? (Integer) valor : null;
    }

    public static String rol(HttpServletRequest req) {
        HttpSession sesion = obtener(req);
        if (sesion == null) return null;
        Object valor = sesion.getAttribute(Constantes.ATRIBUTO_ROL);
        return valor instanceof String ? (String) valor : null;
    }

    public static boolean tieneRol(HttpServletRequest req, String... roles) {
        String rol = rol(req);
        if (rol == null) return false;
        for (String permitido : roles) {
            if (permitido.equals(rol)) return true;
        }
        return false;
    }

    public static boolean puedeGestionarGrupos(HttpServletRequest req) {
        return tieneRol(req, Constantes.ROL_ENCARGADO, Constantes.ROL_ADMINISTRADOR);
    }

    public static boolean puedeInscribirse(HttpServletRequest req) {
        return tieneRol(req, Constantes.ROL_ESTUDIANTE);
    }
}
