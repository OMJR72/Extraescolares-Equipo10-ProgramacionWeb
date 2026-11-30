/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package com.my.json.dao;

import com.my.json.db.ConexionDB;
import com.my.json.modelos.Grupo;
import com.my.json.util.Sql;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

/**
 *
 * @author DELL
 */

public class GrupoDAO {

    private static boolean columnaRequisitosPreparada = false;

    private synchronized void asegurarColumnaRequisitos() throws SQLException {
        if (columnaRequisitosPreparada) return;
        try (Connection con = ConexionDB.getConexion();
             Statement st = con.createStatement()) {
            st.executeUpdate("ALTER TABLE grupos ADD COLUMN IF NOT EXISTS requisitos TEXT");
            columnaRequisitosPreparada = true;
        }
    }

    private Grupo mapear(ResultSet rs) throws SQLException {
        Grupo g = new Grupo();
        g.setIdGrupo(rs.getInt("id_grupo"));
        g.setClave(rs.getString("clave"));
        g.setPeriodo(rs.getString("periodo"));
        g.setCupoMaximo(rs.getInt("cupo_maximo"));
        g.setCupoMinimo(rs.getInt("cupo_minimo"));
        g.setGenero(rs.getString("genero"));
        g.setIdActividad(rs.getInt("id_actividad"));
        g.setIdUsuario(Sql.entero(rs, "id_usuario"));
        g.setRequisitos(rs.getString("requisitos"));
        return g;
    }

    private int bind(PreparedStatement ps, Grupo g) throws SQLException {
        ps.setString(1, g.getClave());
        ps.setString(2, g.getPeriodo());
        Sql.setEntero(ps, 3, g.getCupoMaximo());
        Sql.setEntero(ps, 4, g.getCupoMinimo());
        ps.setString(5, g.getGenero());
        Sql.setEntero(ps, 6, g.getIdActividad());
        Sql.setEntero(ps, 7, g.getIdUsuario());
        return 7;
    }

    public List<Grupo> listar() throws SQLException {
        asegurarColumnaRequisitos();
        List<Grupo> lista = new ArrayList<>();
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement("SELECT * FROM grupos ORDER BY id_grupo");
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) lista.add(mapear(rs));
        }
        return lista;
    }

    public List<Grupo> listarPorPeriodo(String periodo) throws SQLException {
        return listar("SELECT * FROM grupos WHERE periodo = ? ORDER BY id_grupo", ps -> ps.setString(1, periodo));
    }

    public List<Grupo> listarPorUsuario(int idUsuario) throws SQLException {
        return listar("SELECT * FROM grupos WHERE id_usuario = ? ORDER BY id_grupo", ps -> ps.setInt(1, idUsuario));
    }

    public List<Grupo> listarPorUsuarioPeriodo(int idUsuario, String periodo) throws SQLException {
        return listar("SELECT * FROM grupos WHERE id_usuario = ? AND periodo = ? ORDER BY id_grupo", ps -> {
            ps.setInt(1, idUsuario);
            ps.setString(2, periodo);
        });
    }

    private List<Grupo> listar(String sql, Preparador ps) throws SQLException {
        asegurarColumnaRequisitos();
        List<Grupo> lista = new ArrayList<>();
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement statement = con.prepareStatement(sql)) {
            ps.preparar(statement);
            try (ResultSet rs = statement.executeQuery()) {
                while (rs.next()) lista.add(mapear(rs));
            }
        }
        return lista;
    }

    @FunctionalInterface
    private interface Preparador {
        void preparar(PreparedStatement ps) throws SQLException;
    }

    public Grupo buscarPorId(int id) throws SQLException {
        asegurarColumnaRequisitos();
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement("SELECT * FROM grupos WHERE id_grupo = ?")) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) { return rs.next() ? mapear(rs) : null; }
        }
    }

    public Grupo crear(Grupo g) throws SQLException {
        asegurarColumnaRequisitos();
        String sql = "INSERT INTO grupos (clave, periodo, cupo_maximo, cupo_minimo, genero, id_actividad, id_usuario) "
                + "VALUES (?,?,?,?,?,?,?) RETURNING *";
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement(sql)) {
            bind(ps, g);
            try (ResultSet rs = ps.executeQuery()) { rs.next(); return mapear(rs); }
        }
    }

    public boolean actualizar(int id, Grupo g) throws SQLException {
        String sql = "UPDATE grupos SET clave=?, periodo=?, cupo_maximo=?, cupo_minimo=?, genero=?, "
                + "id_actividad=?, id_usuario=? WHERE id_grupo = ?";
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement(sql)) {
            int n = bind(ps, g);
            ps.setInt(n + 1, id);
            return ps.executeUpdate() > 0;
        }
    }

    public boolean actualizarParcial(int id, Grupo g) throws SQLException {
        String sql = "UPDATE grupos SET clave=COALESCE(?,clave), periodo=COALESCE(?,periodo), "
                + "cupo_maximo=COALESCE(?,cupo_maximo), cupo_minimo=COALESCE(?,cupo_minimo), "
                + "genero=COALESCE(?,genero), id_actividad=COALESCE(?,id_actividad), "
                + "id_usuario=COALESCE(?,id_usuario) WHERE id_grupo = ?";
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement(sql)) {
            int n = bind(ps, g);
            ps.setInt(n + 1, id);
            return ps.executeUpdate() > 0;
        }
    }

    public boolean quitarEncargado(int id) throws SQLException {
        String sql = "UPDATE grupos SET id_usuario=NULL WHERE id_grupo = ?";
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, id);
            return ps.executeUpdate() > 0;
        }
    }

    public boolean guardarRequisitos(int id, String requisitos) throws SQLException {
        asegurarColumnaRequisitos();
        String sql = "UPDATE grupos SET requisitos=? WHERE id_grupo = ?";
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement(sql)) {
            String valor = requisitos == null || requisitos.isBlank() ? null : requisitos.trim();
            ps.setString(1, valor);
            ps.setInt(2, id);
            return ps.executeUpdate() > 0;
        }
    }

    public boolean eliminar(int id) throws SQLException {
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement("DELETE FROM grupos WHERE id_grupo = ?")) {
            ps.setInt(1, id);
            return ps.executeUpdate() > 0;
        }
    }
}