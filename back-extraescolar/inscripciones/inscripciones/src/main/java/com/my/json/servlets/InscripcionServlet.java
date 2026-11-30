/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package com.my.json.servlets;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.my.json.constantes.Constantes;
import com.my.json.dao.InscripcionDAO;
import com.my.json.modelos.Inscripcion;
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
import java.util.Objects;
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
                String idUsuarioParam = req.getParameter("idUsuario");
                String rolParam = req.getParameter("rol");
                if (Sesion.seguridadEstricta()) {
                    if (Sesion.tieneRol(req, Constantes.ROL_ADMINISTRADOR)) {
                        if (idUsuarioParam == null || idUsuarioParam.isBlank()) {
                            Http.enviar(resp, 200, dao.listarTodas());
                        } else {
                            Http.enviar(resp, 200, dao.listarPorUsuario(Integer.parseInt(idUsuarioParam)));
                        }
                        return;
                    }
                    Integer idSesion = Sesion.idUsuario(req);
                    if (idSesion == null) {
                        Http.error(resp, 403, "No tienes permiso para listar inscripciones");
                        return;
                    }
                    if (Sesion.puedeInscribirse(req)) {
                        Http.enviar(resp, 200, dao.listarVigentesPorUsuario(idSesion));
                        return;
                    }
                    if (Sesion.tieneRol(req, Constantes.ROL_ENCARGADO)) {
                        Http.enviar(resp, 200, dao.listarVigentesPorResponsable(idSesion));
                        return;
                    }
                    Http.error(resp, 403, "No tienes permiso para listar inscripciones");
                    return;
                }
                Integer id = Sesion.idUsuarioEfectivo(req, "idUsuario", null);
                if (id == null) {
                    Http.enviar(resp, 200, dao.listarTodas());
                    return;
                }
                if (Constantes.ROL_ENCARGADO.equalsIgnoreCase(rolParam)) {
                    Http.enviar(resp, 200, dao.listarVigentesPorResponsable(id));
                    return;
                }
                if (Constantes.ROL_ADMINISTRADOR.equalsIgnoreCase(rolParam)) {
                    Http.enviar(resp, 200, dao.listarPorUsuario(id));
                    return;
                }
                Http.enviar(resp, 200, dao.listarVigentesPorUsuario(id));
                return;
            }
            if (ids.length != 1) { Http.error(resp, 400, "Id inválido"); return; }
            Inscripcion obj = dao.buscarPorId(Integer.parseInt(ids[0]));
            if (obj == null) Http.error(resp, 404, "No encontrado");
            else if (puedeVerInscripcion(req, resp, obj)) Http.enviar(resp, 200, obj);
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
            Integer idUsuario = Sesion.idUsuarioEfectivo(req, "idUsuario", body.get("idUsuario"));
            if (idUsuario == null) {
                Http.error(resp, 400, "El idUsuario es obligatorio");
                return;
            }
            Http.enviar(resp, 201, dao.crear(idUsuario, idGrupo));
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
            Integer idUsuario = Sesion.idUsuarioEfectivo(req, "idUsuario", null);
            if (idUsuario == null) {
                Http.error(resp, 400, "El idUsuario es obligatorio");
                return;
            }
            if (dao.darDeBaja(Integer.parseInt(ids[0]), idUsuario)) {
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

    private boolean puedeVerTodas(HttpServletRequest req) {
        return Sesion.tieneRol(req, Constantes.ROL_ADMINISTRADOR, Constantes.ROL_ENCARGADO);
    }

    private boolean puedeVerInscripcion(HttpServletRequest req, HttpServletResponse resp, Inscripcion inscripcion)
            throws IOException {
        if (!Sesion.seguridadEstricta()) return true;
        if (puedeVerTodas(req)) return true;
        if (Sesion.puedeInscribirse(req)
                && Objects.equals(Sesion.idUsuario(req), inscripcion.getIdUsuario())) return true;
        Http.error(resp, 403, "Solo puedes ver tus propias inscripciones");
        return false;
    }

    private boolean puedeInscribirse(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (!Sesion.seguridadEstricta()) return true;
        if (Sesion.puedeInscribirse(req) && Sesion.idUsuario(req) != null) return true;
        Http.error(resp, 403, "Solo un alumno puede gestionar sus inscripciones");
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
