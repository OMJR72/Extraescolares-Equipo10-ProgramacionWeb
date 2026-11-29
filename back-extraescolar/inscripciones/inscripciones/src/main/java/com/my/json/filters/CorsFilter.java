package com.my.json.filters;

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
import java.util.LinkedHashSet;
import java.util.Set;

@WebFilter(urlPatterns = "/*")
public class CorsFilter implements Filter {

    private static final String VARIABLE_ORIGENES = "CORS_ALLOWED_ORIGINS";

    private static final Set<String> ORIGENES_POR_DEFECTO = Set.of(
            "http://localhost:4200",
            "https://TU-APP.pages.dev"
    );

    private Set<String> origenesPermitidos;

    @Override
    public void init(FilterConfig config) throws ServletException {
        Set<String> origenes = new LinkedHashSet<>(ORIGENES_POR_DEFECTO);
        String configurados = System.getenv(VARIABLE_ORIGENES);
        if (configurados == null) {
            configurados = System.getProperty(VARIABLE_ORIGENES);
        }
        if (configurados != null) {
            for (String origen : configurados.split(",")) {
                String limpio = origen.trim();
                if (!limpio.isEmpty()) {
                    origenes.add(limpio);
                }
            }
        }
        this.origenesPermitidos = Set.copyOf(origenes);
    }

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest req = (HttpServletRequest) request;
        HttpServletResponse resp = (HttpServletResponse) response;

        resp.addHeader("Vary", "Origin");

        String origen = req.getHeader("Origin");
        if (origen != null && this.origenesPermitidos.contains(origen)) {
            resp.setHeader("Access-Control-Allow-Origin", origen);
            resp.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
            resp.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
            resp.setHeader("Access-Control-Max-Age", "3600");
            resp.setHeader("Access-Control-Allow-Credentials", "true");

            if ("OPTIONS".equalsIgnoreCase(req.getMethod())) {
                resp.setStatus(HttpServletResponse.SC_OK);
                return;
            }
        }

        chain.doFilter(request, response);
    }

    @Override
    public void destroy() {
    }
}
