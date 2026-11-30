package com.my.json.util;

import com.my.json.constantes.Constantes;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

public final class Sesion {

    private static final boolean SEGURIDAD_ESTRICTA = Boolean.parseBoolean(
            System.getenv().getOrDefault("SEGURIDAD_ESTRICTA", "false").trim());

    private Sesion() {
    }

    public static boolean seguridadEstricta() {
        return SEGURIDAD_ESTRICTA;
    }

    public static Integer idUsuarioEfectivo(HttpServletRequest req, String parametro, Object cuerpo) {
        if (seguridadEstricta()) return idUsuario(req);
        Integer delCuerpo = entero(cuerpo);
        if (delCuerpo != null) return delCuerpo;
        if (parametro != null) return entero(req.getParameter(parametro));
        return null;
    }

    private static Integer entero(Object valor) {
        if (valor instanceof Number) return ((Number) valor).intValue();
        if (valor == null) return null;
        try {
            return Integer.valueOf(valor.toString().trim());
        } catch (NumberFormatException e) {
            return null;
        }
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
        return tieneRol(req, Constantes.ROL_ALUMNO);
    }
}
