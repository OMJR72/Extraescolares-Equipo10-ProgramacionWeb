package com.my.json.servlets;

import com.fasterxml.jackson.core.type.TypeReference;
import com.my.json.constantes.Constantes;
import com.my.json.dao.AuthDAO;
import com.my.json.dao.RolDAO;
import com.my.json.dao.UsuarioDAO;
import com.my.json.modelos.Rol;
import com.my.json.modelos.Usuario;
import com.my.json.util.Http;
import com.my.json.util.Sesion;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;

@WebServlet(urlPatterns = {"/api/auth", "/api/auth/*"})
public class AuthServlet extends HttpServlet {

    private final UsuarioDAO usuarios = new UsuarioDAO();
    private final RolDAO roles = new RolDAO();
    private final AuthDAO auth = new AuthDAO();

    @Override
    protected void service(HttpServletRequest req, HttpServletResponse resp)
            throws IOException {
        req.setCharacterEncoding("UTF-8");
        if ("POST".equalsIgnoreCase(req.getMethod())) doPost(req, resp);
        else Http.error(resp, 405, "Método no permitido");
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String[] segmentos = Http.ids(req);
        if (segmentos.length != 1) {
            Http.error(resp, 400, "Ruta de autenticación inválida");
            return;
        }
        Map<String, Object> body;
        try {
            body = Http.MAPPER.readValue(req.getReader(), new TypeReference<Map<String, Object>>() {});
        } catch (IOException e) {
            Http.error(resp, 400, "JSON de entrada inválido");
            return;
        }
        try {
            switch (segmentos[0]) {
                case "login" -> login(body, req, resp);
                case "logout" -> logout(req, resp);
                case "cambiar-contrasena" -> cambiarContrasena(body, resp);
                case "recuperar-clave" -> recuperarClave(body, resp);
                case "validar-clave" -> validarClave(body, resp);
                case "restablecer-contrasena" -> restablecerContrasena(body, resp);
                case "foto" -> foto(body, req, resp);
                default -> Http.error(resp, 404, "No encontrado");
            }
        } catch (SQLException e) {
            Http.errorSql(this, resp, e);
        }
    }

    private void login(Map<String, Object> body, HttpServletRequest req, HttpServletResponse resp)
            throws IOException, SQLException {
        String email = texto(body, "email");
        String password = texto(body, "password");
        String rolSolicitado = texto(body, "rol");
        if (email.isEmpty() || password.isEmpty()) {
            Http.error(resp, 400, "Correo y contraseña son obligatorios");
            return;
        }
        Usuario usuario = usuarios.buscarPorEmail(email);
        if (usuario == null || !usuarios.verificarCredenciales(email, password)) {
            Http.error(resp, 401, "Credenciales inválidas");
            return;
        }
        Rol rol = usuario.getIdRol() == null ? null : roles.buscarPorId(usuario.getIdRol());
        String nombreRol = rol == null ? "" : rol.getNombre();
        if (Sesion.seguridadEstricta()
                && !Constantes.ROL_ALUMNO.equals(nombreRol)
                && !Constantes.ROL_ENCARGADO.equals(nombreRol)
                && !Constantes.ROL_ADMINISTRADOR.equals(nombreRol)) {
            Http.error(resp, 403, "Rol no válido");
            return;
        }

        if (!rolSolicitado.isEmpty() && !rolSolicitado.equalsIgnoreCase(nombreRol)) {
            Http.error(resp, 403, "Esta cuenta no tiene acceso con el rol seleccionado");
            return;
        }
        
        HttpSession sesionAnterior = req.getSession(false);
        if (sesionAnterior != null) sesionAnterior.invalidate();
        HttpSession sesion = req.getSession(true);
        sesion.setAttribute(Constantes.ATRIBUTO_ID_USUARIO, usuario.getIdUsuario());
        sesion.setAttribute(Constantes.ATRIBUTO_ROL, nombreRol);
        Http.enviar(resp, 200, publico(usuario, nombreRol));
    }

    private void logout(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        HttpSession sesion = req.getSession(false);
        if (sesion != null) sesion.invalidate();
        Http.mensaje(resp, "Sesión cerrada");
    }

    private void cambiarContrasena(Map<String, Object> body, HttpServletResponse resp)
            throws IOException, SQLException {
        String email = texto(body, "email");
        String actual = texto(body, "contrasenaActual");
        String nueva = texto(body, "nuevaContrasena");
        if (email.isEmpty() || actual.isEmpty() || nueva.isEmpty()) {
            Http.error(resp, 400, "Datos incompletos");
            return;
        }
        if (nueva.length() < 6) {
            Http.error(resp, 400, "La contraseña debe tener al menos 6 caracteres");
            return;
        }
        if (!auth.cambiarContrasena(email, actual, nueva)) {
            Http.error(resp, 401, "Credenciales inválidas");
            return;
        }
        Http.mensaje(resp, "Contraseña actualizada");
    }

    private void recuperarClave(Map<String, Object> body, HttpServletResponse resp)
            throws IOException, SQLException {
        String email = texto(body, "email");
        Usuario usuario = email.isEmpty() ? null : usuarios.buscarPorEmail(email);
        if (usuario == null) {
            Http.mensaje(resp, "Si el correo existe, se ha generado una clave de recuperación");
            return;
        }
        String codigo = String.format("%06d", (int) (Math.random() * 1000000));
        auth.registrarCodigo(email, codigo);
        Map<String, Object> salida = new LinkedHashMap<>();
        salida.put("mensaje", "Clave de recuperación generada");
        salida.put("clave", codigo);
        Http.enviar(resp, 200, salida);
    }

    private void validarClave(Map<String, Object> body, HttpServletResponse resp)
            throws IOException, SQLException {
        String codigo = texto(body, "clave");
        String email = auth.validarCodigo(codigo);
        if (email == null) {
            Http.error(resp, 401, "La clave es incorrecta o ya venció");
            return;
        }
        Map<String, Object> salida = new LinkedHashMap<>();
        salida.put("email", email);
        Http.enviar(resp, 200, salida);
    }

    private void restablecerContrasena(Map<String, Object> body, HttpServletResponse resp)
            throws IOException, SQLException {
        String email = texto(body, "email");
        String nueva = texto(body, "nuevaContrasena");
        if (email.isEmpty() || nueva.length() < 6) {
            Http.error(resp, 400, "Datos inválidos");
            return;
        }
        String sql = "UPDATE usuarios SET password=? WHERE email=?";
        try (var con = com.my.json.db.ConexionDB.getConexion();
             var ps = con.prepareStatement(sql)) {
            ps.setString(1, com.my.json.util.PasswordHasher.hash(nueva));
            ps.setString(2, email);
            if (ps.executeUpdate() == 0) {
                Http.error(resp, 404, "No encontrado");
                return;
            }
        }
        Http.mensaje(resp, "Contraseña restablecida");
    }

    private void foto(Map<String, Object> body, HttpServletRequest req, HttpServletResponse resp)
            throws IOException, SQLException {
        Object id = body.get("idUsuario");
        String foto = texto(body, "foto");
        if (id == null || foto.isEmpty()) {
            Http.error(resp, 400, "Datos incompletos");
            return;
        }
        Integer idSesion = Sesion.idUsuario(req);
        int idUsuario;
        try {
            idUsuario = Integer.parseInt(id.toString());
        } catch (NumberFormatException e) {
            Http.error(resp, 400, "idUsuario inválido");
            return;
        }
        if (Sesion.seguridadEstricta()) {
            if (idSesion == null) {
                Http.error(resp, 401, "Inicia sesión para continuar");
                return;
            }
            if (!Objects.equals(idSesion, idUsuario)) {
                Http.error(resp, 403, "Solo puedes actualizar tu propia foto");
                return;
            }
        }
        auth.guardarFoto(idUsuario, foto);
        Http.mensaje(resp, "Foto actualizada");
    }

    private Map<String, Object> publico(Usuario u, String nombreRol) throws SQLException {
        Map<String, Object> salida = new LinkedHashMap<>();
        salida.put("idUsuario", u.getIdUsuario());
        salida.put("rol", nombreRol);
        salida.put("nombre", u.getNombre());
        salida.put("apellidoP", u.getApellidoP());
        salida.put("apellidoM", u.getApellidoM());
        salida.put("email", u.getEmail());
        salida.put("telefono", u.getTelefono());
        salida.put("emailInstitucional", u.getEmailInstitucional());
        salida.put("noDeControl", u.getNoDeControl());
        salida.put("genero", u.getGenero());
        salida.put("idRol", u.getIdRol());
        salida.put("idCarrera", u.getIdCarrera());
        salida.put("foto", auth.obtenerFoto(u.getIdUsuario()));
        return salida;
    }

    private String texto(Map<String, Object> body, String clave) {
        Object valor = body.get(clave);
        return valor == null ? "" : valor.toString();
    }
}
