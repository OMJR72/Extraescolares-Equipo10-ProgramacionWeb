/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package com.my.json.servlets;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.my.json.dao.InscripcionDAO;
import com.my.json.util.Http;
import com.my.json.util.Sesion;
import com.my.json.util.ValidacionException;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;
/**
 *
 * @author DELL
 */

@WebServlet(urlPatterns = {"/api/inscripciones", "/api/inscripciones/*"})
public class InscripcionServlet extends HttpServlet {

    private final InscripcionDAO dao = new InscripcionDAO();

    @Override
    protected void service(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        req.setCharacterEncoding("UTF-8");
        if ("PATCH".equalsIgnoreCase(req.getMethod())) doPatch(req, resp);
        else super.service(req, resp);
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        try {
            String[] ids = Http.ids(req);
            if (ids.length == 0) {
                String idUsuario = req.getParameter("idUsuario");
                if (idUsuario == null || idUsuario.isBlank()) {
                    Http.enviar(resp, 200, dao.listar());
                } else {
                    Http.enviar(resp, 200, dao.listarVigentesPorUsuario(Integer.parseInt(idUsuario)));
                }
                return;
            }
            if (ids.length != 1) { Http.error(resp, 400, "Id inválido"); return; }
            var obj = dao.buscarPorId(Integer.parseInt(ids[0]));
            if (obj == null) Http.error(resp, 404, "No encontrado");
            else Http.enviar(resp, 200, obj);
        } catch (NumberFormatException e) {
            Http.error(resp, 400, "Id inválido");
        } catch (SQLException e) {
            Http.errorSql(this, resp, e);
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (!puedeInscribirse(req, resp)) return;
        try {
            Map<String, Object> body = Http.MAPPER.readValue(
                    req.getReader(), new TypeReference<Map<String, Object>>() {});
            Integer idGrupo = entero(body, "idGrupo");
            if (idGrupo == null) {
                Http.error(resp, 400, "El grupo es obligatorio");
                return;
            }
            Http.enviar(resp, 201, dao.crear(Sesion.idUsuario(req), idGrupo));
        } catch (JsonProcessingException e) {
            Http.error(resp, 400, "JSON de entrada inválido");
        } catch (ValidacionException e) {
            Http.error(resp, 409, e.getMessage());
        } catch (SQLException e) {
            Http.errorSql(this, resp, e);
        }
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        Http.error(resp, 405, "Método no permitido");
    }

    protected void doPatch(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        Http.error(resp, 405, "Método no permitido");
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (!puedeInscribirse(req, resp)) return;
        try {
            String[] ids = Http.ids(req);
            if (ids.length != 1) { Http.error(resp, 400, "Falta el id en la URL"); return; }
            if (dao.darDeBaja(Integer.parseInt(ids[0]), Sesion.idUsuario(req))) {
                Http.mensaje(resp, "Inscripción dada de baja");
            } else {
                Http.error(resp, 404, "No encontrado");
            }
        } catch (NumberFormatException e) {
            Http.error(resp, 400, "Id inválido");
        } catch (SQLException e) {
            Http.errorSql(this, resp, e);
        }
    }

    private boolean puedeInscribirse(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (Sesion.puedeInscribirse(req) && Sesion.idUsuario(req) != null) return true;
        Http.error(resp, 403, "Solo un estudiante puede gestionar sus inscripciones");
        return false;
    }

    private Integer entero(Map<String, Object> body, String clave) {
        Object valor = body.get(clave);
        if (valor instanceof Number) return ((Number) valor).intValue();
        if (valor == null) return null;
        try {
            return Integer.parseInt(valor.toString());
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
