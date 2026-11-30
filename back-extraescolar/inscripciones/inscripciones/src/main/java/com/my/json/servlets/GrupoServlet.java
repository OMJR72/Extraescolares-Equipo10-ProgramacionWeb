/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package com.my.json.servlets;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.my.json.constantes.Constantes;
import com.my.json.dao.GrupoDAO;
import com.my.json.modelos.Grupo;
import com.my.json.util.Http;
import com.my.json.util.Sesion;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Objects;
/**
 *
 * @author DELL
 */


@WebServlet(urlPatterns = {"/api/grupos", "/api/grupos/*"})
public class GrupoServlet extends HttpServlet {

    private final GrupoDAO dao = new GrupoDAO();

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
                String periodo = req.getParameter("periodo");
                boolean sinPeriodo = periodo == null || periodo.isBlank();
                Integer idUsuario = null;
                if (Sesion.seguridadEstricta() && Sesion.tieneRol(req, Constantes.ROL_ENCARGADO)) {
                    idUsuario = Sesion.idUsuario(req);
                } else {
                    String param = req.getParameter("idUsuario");
                    if (param != null && !param.isBlank()) idUsuario = Integer.valueOf(param.trim());
                }

                if (idUsuario != null) {
                    Http.enviar(resp, 200, sinPeriodo
                            ? dao.listarPorUsuario(idUsuario)
                            : dao.listarPorUsuarioPeriodo(idUsuario, periodo.trim()));
                } else {
                    Http.enviar(resp, 200, sinPeriodo ? dao.listar() : dao.listarPorPeriodo(periodo.trim()));
                }
                return;
            }
            if (ids.length != 1) { Http.error(resp, 400, "Id inválido"); return; }
            Grupo obj = dao.buscarPorId(Integer.parseInt(ids[0]));
            if (obj == null) Http.error(resp, 404, "No encontrado");
            else if (!esPropio(req, obj)) Http.error(resp, 403, "No puedes ver grupos de otro encargado");
            else Http.enviar(resp, 200, obj);
        } catch (NumberFormatException e) {
            Http.error(resp, 400, "Id inválido");
        } catch (SQLException e) {
            Http.errorSql(this, resp, e);
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (!puedeGestionar(req, resp)) return;
        try {
            Grupo obj = Http.MAPPER.readValue(req.getReader(), Grupo.class);
            if (!validarPeriodo(obj, resp)) return;
            if (!validarResponsable(obj, req, resp)) return;
            Http.enviar(resp, 201, dao.crear(obj));
        } catch (JsonProcessingException e) {
            Http.error(resp, 400, "JSON de entrada inválido");
        } catch (SQLException e) {
            Http.errorSql(this, resp, e);
        }
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (!puedeGestionar(req, resp)) return;
        try {
            String[] ids = Http.ids(req);
            if (ids.length != 1) { Http.error(resp, 400, "Falta el id en la URL"); return; }
            Grupo actual = grupoAccesible(req, resp, Integer.parseInt(ids[0]));
            if (actual == null) return;
            Grupo obj = Http.MAPPER.readValue(req.getReader(), Grupo.class);
            if (!validarPeriodo(obj, resp)) return;
            if (!validarResponsable(obj, req, resp)) return;
            if (dao.actualizar(Integer.parseInt(ids[0]), obj)) Http.mensaje(resp, "Actualizado por completo");
            else Http.error(resp, 404, "No encontrado");
        } catch (NumberFormatException | JsonProcessingException e) {
            Http.error(resp, 400, "Id o JSON inválido");
        } catch (SQLException e) {
            Http.errorSql(this, resp, e);
        }
    }

    protected void doPatch(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (!puedeGestionar(req, resp)) return;
        try {
            String[] ids = Http.ids(req);
            if (ids.length == 2 && "requisitos".equalsIgnoreCase(ids[1])) {
                guardarRequisitos(req, resp, Integer.parseInt(ids[0]));
                return;
            }
            if (ids.length != 1) { Http.error(resp, 400, "Falta el id en la URL"); return; }
            int id = Integer.parseInt(ids[0]);
            Grupo actual = grupoAccesible(req, resp, id);
            if (actual == null) return;
            JsonNode nodo = Http.MAPPER.readTree(req.getReader());
            Grupo obj = Http.MAPPER.treeToValue(nodo, Grupo.class);
            if (!validarPeriodo(obj, resp)) return;
            if (!validarResponsable(obj, req, resp)) return;
            boolean quitarEncargado = nodo.has("idUsuario") && nodo.get("idUsuario").isNull();
            if (quitarEncargado) {
                if (dao.quitarEncargado(id)) Http.mensaje(resp, "Encargado retirado del grupo");
                else Http.error(resp, 404, "No encontrado");
                return;
            }
            if (dao.actualizarParcial(id, obj)) Http.mensaje(resp, "Actualizado parcialmente");
            else Http.error(resp, 404, "No encontrado");
        } catch (NumberFormatException | JsonProcessingException e) {
            Http.error(resp, 400, "Id o JSON inválido");
        } catch (SQLException e) {
            Http.errorSql(this, resp, e);
        }
    }

    private void guardarRequisitos(HttpServletRequest req, HttpServletResponse resp, int idGrupo) throws IOException {
        try {
            if (grupoAccesible(req, resp, idGrupo) == null) return;
            Grupo obj = Http.MAPPER.readValue(req.getReader(), Grupo.class);
            if (dao.guardarRequisitos(idGrupo, obj.getRequisitos())) Http.mensaje(resp, "Requisitos guardados");
            else Http.error(resp, 404, "No encontrado");
        } catch (JsonProcessingException e) {
            Http.error(resp, 400, "JSON de entrada inválido");
        } catch (SQLException e) {
            Http.errorSql(this, resp, e);
        }
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (!puedeGestionar(req, resp)) return;
        try {
            String[] ids = Http.ids(req);
            if (ids.length != 1) { Http.error(resp, 400, "Falta el id en la URL"); return; }
            if (grupoAccesible(req, resp, Integer.parseInt(ids[0])) == null) return;
            if (dao.eliminar(Integer.parseInt(ids[0]))) Http.mensaje(resp, "Eliminado");
            else Http.error(resp, 404, "No encontrado");
        } catch (NumberFormatException e) {
            Http.error(resp, 400, "Id inválido");
        } catch (SQLException e) {
            Http.errorSql(this, resp, e);
        }
    }

    private Grupo grupoAccesible(HttpServletRequest req, HttpServletResponse resp, int id)
            throws IOException, SQLException {
        Grupo actual = dao.buscarPorId(id);
        if (actual == null) {
            Http.error(resp, 404, "No encontrado");
            return null;
        }
        if (!esPropio(req, actual)) {
            Http.error(resp, 403, "No puedes gestionar grupos de otro encargado");
            return null;
        }
        return actual;
    }

    private boolean esPropio(HttpServletRequest req, Grupo grupo) {
        if (!Sesion.seguridadEstricta()) return true;
        if (!Sesion.tieneRol(req, Constantes.ROL_ENCARGADO)) return true;
        Integer idUsuario = Sesion.idUsuario(req);
        return idUsuario != null && Objects.equals(idUsuario, grupo.getIdUsuario());
    }

    private boolean puedeGestionar(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (!Sesion.seguridadEstricta()) return true;
        if (Sesion.puedeGestionarGrupos(req)) return true;
        Http.error(resp, 403, "Solo un encargado o administrador puede gestionar grupos");
        return false;
    }

    private boolean validarResponsable(Grupo grupo, HttpServletRequest req, HttpServletResponse resp)
            throws IOException {
        if (!Sesion.seguridadEstricta()) return true;
        if (Sesion.tieneRol(req, Constantes.ROL_ENCARGADO)) {
            grupo.setIdUsuario(Sesion.idUsuario(req));
            return true;
        }
        if (Objects.equals(grupo.getIdUsuario(), Sesion.idUsuario(req))) {
            Http.error(resp, 400, "El administrador no puede ser responsable de grupos");
            return false;
        }
        return true;
    }

    private boolean validarPeriodo(Grupo grupo, HttpServletResponse resp) throws IOException {
        if (grupo.getPeriodo() == null || grupo.getPeriodo().isBlank()) {
            Http.error(resp, 400, "El periodo es obligatorio");
            return false;
        }
        grupo.setPeriodo(grupo.getPeriodo().trim());
        return true;
    }
}