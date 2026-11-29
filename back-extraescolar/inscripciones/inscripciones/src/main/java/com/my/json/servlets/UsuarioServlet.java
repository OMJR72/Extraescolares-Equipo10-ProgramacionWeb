/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package com.my.json.servlets;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.my.json.constantes.Constantes;
import com.my.json.dao.UsuarioDAO;
import com.my.json.modelos.Usuario;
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

@WebServlet(urlPatterns = {"/api/usuarios", "/api/usuarios/*"})
public class UsuarioServlet extends HttpServlet {

    private final UsuarioDAO dao = new UsuarioDAO();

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
                if (!Sesion.tieneRol(req, Constantes.ROL_ADMINISTRADOR, Constantes.ROL_ENCARGADO)) {
                    Http.error(resp, 403, "No tienes permiso para listar usuarios");
                    return;
                }
                Http.enviar(resp, 200, dao.listar());
                return;
            }
            if (ids.length == 1 && "encargados".equalsIgnoreCase(ids[0])) {
                if (!Sesion.tieneRol(req, Constantes.ROL_ADMINISTRADOR, Constantes.ROL_ENCARGADO)) {
                    Http.error(resp, 403, "No tienes permiso para listar encargados");
                    return;
                }
                Http.enviar(resp, 200, dao.listarPorRol(Constantes.ROL_ENCARGADO));
                return;
            }
            if (ids.length != 1) { Http.error(resp, 400, "Id inválido"); return; }
            int id = Integer.parseInt(ids[0]);
            if (!puedeVer(req, resp, id)) return;
            Usuario obj = dao.buscarPorId(id);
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
        if (!Sesion.tieneRol(req, Constantes.ROL_ADMINISTRADOR)) {
            Http.error(resp, 403, "Solo un administrador puede registrar usuarios");
            return;
        }
        try {
            Usuario obj = Http.MAPPER.readValue(req.getReader(), Usuario.class);
            Http.enviar(resp, 201, dao.crear(obj));
        } catch (JsonProcessingException e) {
            Http.error(resp, 400, "JSON de entrada inválido");
        } catch (SQLException e) {
            Http.errorSql(this, resp, e);
        }
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        try {
            String[] ids = Http.ids(req);
            if (ids.length != 1) { Http.error(resp, 400, "Falta el id en la URL"); return; }
            int id = Integer.parseInt(ids[0]);
            if (!puedeEditar(req, resp, id)) return;
            Usuario obj = Http.MAPPER.readValue(req.getReader(), Usuario.class);
            protegerPerfil(obj, req);
            if (dao.actualizar(id, obj)) Http.mensaje(resp, "Actualizado por completo");
            else Http.error(resp, 404, "No encontrado");
        } catch (NumberFormatException | JsonProcessingException e) {
            Http.error(resp, 400, "Id o JSON inválido");
        } catch (SQLException e) {
            Http.errorSql(this, resp, e);
        }
    }

    protected void doPatch(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        try {
            String[] ids = Http.ids(req);
            if (ids.length != 1) { Http.error(resp, 400, "Falta el id en la URL"); return; }
            int id = Integer.parseInt(ids[0]);
            if (!puedeEditar(req, resp, id)) return;
            Usuario obj = Http.MAPPER.readValue(req.getReader(), Usuario.class);
            protegerPerfil(obj, req);
            if (dao.actualizarParcial(id, obj)) Http.mensaje(resp, "Actualizado parcialmente");
            else Http.error(resp, 404, "No encontrado");
        } catch (NumberFormatException | JsonProcessingException e) {
            Http.error(resp, 400, "Id o JSON inválido");
        } catch (SQLException e) {
            Http.errorSql(this, resp, e);
        }
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        if (!Sesion.tieneRol(req, Constantes.ROL_ADMINISTRADOR)) {
            Http.error(resp, 403, "Solo un administrador puede eliminar usuarios");
            return;
        }
        try {
            String[] ids = Http.ids(req);
            if (ids.length != 1) { Http.error(resp, 400, "Falta el id en la URL"); return; }
            if (dao.eliminar(Integer.parseInt(ids[0]))) Http.mensaje(resp, "Eliminado");
            else Http.error(resp, 404, "No encontrado");
        } catch (NumberFormatException e) {
            Http.error(resp, 400, "Id inválido");
        } catch (SQLException e) {
            Http.errorSql(this, resp, e);
        }
    }

    private boolean puedeVer(HttpServletRequest req, HttpServletResponse resp, int id) throws IOException {
        if (Sesion.tieneRol(req, Constantes.ROL_ADMINISTRADOR, Constantes.ROL_ENCARGADO)) return true;
        if (Objects.equals(Sesion.idUsuario(req), id)) return true;
        Http.error(resp, 403, "No tienes permiso para ver este usuario");
        return false;
    }

    private boolean puedeEditar(HttpServletRequest req, HttpServletResponse resp, int id) throws IOException {
        if (Sesion.tieneRol(req, Constantes.ROL_ADMINISTRADOR)) return true;
        if (Objects.equals(Sesion.idUsuario(req), id)) return true;
        Http.error(resp, 403, "No tienes permiso para editar este usuario");
        return false;
    }

    private void protegerPerfil(Usuario obj, HttpServletRequest req) {
        if (!Sesion.tieneRol(req, Constantes.ROL_ADMINISTRADOR)) obj.setIdRol(null);
    }
}