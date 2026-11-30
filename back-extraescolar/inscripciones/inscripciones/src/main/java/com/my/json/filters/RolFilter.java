package com.my.json.filters;

import com.my.json.constantes.Constantes;
import com.my.json.util.Http;
import com.my.json.util.Sesion;
import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.FilterConfig;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;

@WebFilter(urlPatterns = {
    "/api/grupos", "/api/grupos/*",
    "/api/inscripciones", "/api/inscripciones/*",
    "/api/usuarios", "/api/usuarios/*"
})
public class RolFilter implements Filter {

    @Override
    public void init(FilterConfig config) throws ServletException {
    }

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest req = (HttpServletRequest) request;
        HttpServletResponse resp = (HttpServletResponse) response;

        String ruta = req.getServletPath() + (req.getPathInfo() == null ? "" : req.getPathInfo());
        if (ruta == null || ruta.isBlank()) ruta = req.getRequestURI().substring(req.getContextPath().length());

        if (!Sesion.seguridadEstricta()) {
            chain.doFilter(request, response);
            return;
        }

        if ("OPTIONS".equalsIgnoreCase(req.getMethod()) || ruta.startsWith("/api/auth")) {
            chain.doFilter(request, response);
            return;
        }

        if (Sesion.obtener(req) == null || Sesion.rol(req) == null) {
            Http.error(resp, 401, "Inicia sesión para continuar");
            return;
        }

        if (!autorizado(req, ruta)) {
            Http.error(resp, 403, "No tienes permiso para realizar esta acción");
            return;
        }

        chain.doFilter(request, response);
    }

    private boolean autorizado(HttpServletRequest req, String ruta) {
        String metodo = req.getMethod();
        boolean lectura = "GET".equalsIgnoreCase(metodo) || "HEAD".equalsIgnoreCase(metodo);
        boolean escritura = !lectura;

        if (ruta.startsWith("/api/grupos")) {
            return !escritura || Sesion.puedeGestionarGrupos(req);
        }
        if (ruta.startsWith("/api/inscripciones")) {
            return !escritura || Sesion.puedeInscribirse(req);
        }
        if (ruta.startsWith("/api/usuarios")) {
            if (esPropio(req, ruta)
                    && (lectura || "PATCH".equalsIgnoreCase(metodo) || "PUT".equalsIgnoreCase(metodo))) {
                return true;
            }
            if (lectura) {
                if (ruta.equals("/api/usuarios") || ruta.equals("/api/usuarios/")) return true;
                return Sesion.tieneRol(req, Constantes.ROL_ADMINISTRADOR, Constantes.ROL_ENCARGADO);
            }
            return Sesion.tieneRol(req, Constantes.ROL_ADMINISTRADOR);
        }
        return true;
    }

    private boolean esPropio(HttpServletRequest req, String ruta) {
        Integer idRuta = idUsuarios(ruta);
        Integer idSesion = Sesion.idUsuario(req);
        return idRuta != null && idSesion != null && idRuta.equals(idSesion);
    }

    private Integer idUsuarios(String ruta) {
        String prefijo = "/api/usuarios/";
        if (!ruta.startsWith(prefijo)) return null;
        String segmento = ruta.substring(prefijo.length());
        int fin = segmento.indexOf('/');
        if (fin >= 0) segmento = segmento.substring(0, fin);
        if (segmento.isBlank()) return null;
        for (int i = 0; i < segmento.length(); i++) {
            if (!Character.isDigit(segmento.charAt(i))) return null;
        }
        try {
            return Integer.valueOf(segmento);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    @Override
    public void destroy() {
    }
}
