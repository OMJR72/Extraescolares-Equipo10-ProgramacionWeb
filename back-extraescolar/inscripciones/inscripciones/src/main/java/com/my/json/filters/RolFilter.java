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

        if ("OPTIONS".equalsIgnoreCase(req.getMethod())) {
            chain.doFilter(request, response);
            return;
        }

        if (Sesion.obtener(req) == null || Sesion.rol(req) == null) {
            Http.error(resp, 401, "Inicia sesión para continuar");
            return;
        }

        String ruta = req.getServletPath();
        if (ruta == null || ruta.isBlank()) ruta = req.getRequestURI();
        if (!autorizado(req, ruta)) {
            Http.error(resp, 403, "No tienes permiso para realizar esta acción");
            return;
        }

        chain.doFilter(request, response);
    }

    private boolean autorizado(HttpServletRequest req, String ruta) {
        String metodo = req.getMethod();
        boolean escritura = !"GET".equalsIgnoreCase(metodo) && !"HEAD".equalsIgnoreCase(metodo);

        if (ruta.startsWith("/api/grupos")) {
            return !escritura || Sesion.puedeGestionarGrupos(req);
        }
        if (ruta.startsWith("/api/inscripciones")) {
            return !escritura || Sesion.puedeInscribirse(req);
        }
        if (ruta.startsWith("/api/usuarios")) {
            return !escritura || Sesion.tieneRol(req, Constantes.ROL_ADMINISTRADOR);
        }
        return true;
    }

    @Override
    public void destroy() {
    }
}
