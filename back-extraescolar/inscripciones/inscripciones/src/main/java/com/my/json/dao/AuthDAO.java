package com.my.json.dao;

import com.my.json.db.ConexionDB;
import com.my.json.modelos.Usuario;
import com.my.json.util.PasswordHasher;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class AuthDAO {

    private static final class Codigo {
        private final String email;
        private final long expira;

        private Codigo(String email, long expira) {
            this.email = email;
            this.expira = expira;
        }
    }

    private static final Map<String, Codigo> CODIGOS = new ConcurrentHashMap<>();

    public List<String> guardarCodigo(String email) throws SQLException {
        List<String> existentes = new ArrayList<>();
        long ahora = System.currentTimeMillis();
        CODIGOS.entrySet().removeIf(entry -> entry.getValue().expira < ahora);
        for (Map.Entry<String, Codigo> entry : CODIGOS.entrySet()) {
            if (entry.getValue().email.equals(email)) existentes.add(entry.getKey());
        }
        return existentes;
    }

    public void registrarCodigo(String email, String codigo) throws SQLException {
        CODIGOS.put(codigo, new Codigo(email, System.currentTimeMillis() + 15 * 60 * 1000));
    }

    public String validarCodigo(String codigo) throws SQLException {
        Codigo dato = CODIGOS.remove(codigo);
        if (dato == null || dato.expira < System.currentTimeMillis()) return null;
        return dato.email;
    }

    public boolean cambiarContrasena(String email, String actual, String nueva) throws SQLException {
        UsuarioDAO usuarios = new UsuarioDAO();
        Usuario usuario = usuarios.buscarPorEmail(email);
        if (usuario == null || !usuarios.verificarCredenciales(email, actual)) return false;
        String sql = "UPDATE usuarios SET password=? WHERE id_usuario=?";
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setString(1, PasswordHasher.hash(nueva));
            ps.setInt(2, usuario.getIdUsuario());
            return ps.executeUpdate() > 0;
        }
    }

    public void guardarFoto(int idUsuario, String foto) throws SQLException {
        try (Connection con = ConexionDB.getConexion();
             Statement st = con.createStatement()) {
            st.executeUpdate("CREATE TABLE IF NOT EXISTS fotos_perfil ("
                    + "id_usuario INTEGER PRIMARY KEY REFERENCES usuarios(id_usuario) ON DELETE CASCADE, "
                    + "foto TEXT NOT NULL)");
        }
        String sql = "INSERT INTO fotos_perfil (id_usuario, foto) VALUES (?,?) "
                + "ON CONFLICT (id_usuario) DO UPDATE SET foto=EXCLUDED.foto";
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, idUsuario);
            ps.setString(2, foto);
            ps.executeUpdate();
        }
    }

    public String obtenerFoto(int idUsuario) throws SQLException {
        try (Connection con = ConexionDB.getConexion();
             Statement st = con.createStatement()) {
            st.executeUpdate("CREATE TABLE IF NOT EXISTS fotos_perfil ("
                    + "id_usuario INTEGER PRIMARY KEY REFERENCES usuarios(id_usuario) ON DELETE CASCADE, "
                    + "foto TEXT NOT NULL)");
        }
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement("SELECT foto FROM fotos_perfil WHERE id_usuario=?")) {
            ps.setInt(1, idUsuario);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getString("foto") : null;
            }
        }
    }
}
