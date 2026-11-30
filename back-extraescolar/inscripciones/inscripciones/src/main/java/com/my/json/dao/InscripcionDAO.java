/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package com.my.json.dao;

import com.my.json.constantes.Constantes;
import com.my.json.db.ConexionDB;
import com.my.json.modelos.Inscripcion;
import com.my.json.util.Sql;
import com.my.json.util.ValidacionException;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;
/**
 *
 * @author DELL
 */

public class InscripcionDAO {

    private Inscripcion mapear(ResultSet rs) throws SQLException {
        Inscripcion i = new Inscripcion();
        i.setIdInscripcion(rs.getInt("id_inscripcion"));
        i.setPeriodo(rs.getString("periodo"));
        i.setEstatus(rs.getString("estatus"));
        i.setCreditosObtenidos(Sql.entero(rs, "creditos_obtenidos"));
        i.setResultadoFinal(rs.getString("resultado_final"));
        i.setIdUsuario(rs.getInt("id_usuario"));
        i.setIdGrupo(rs.getInt("id_grupo"));
        return i;
    }

    private int bind(PreparedStatement ps, Inscripcion i) throws SQLException {
        ps.setString(1, i.getPeriodo());
        ps.setString(2, i.getEstatus());
        Sql.setEntero(ps, 3, i.getCreditosObtenidos());
        ps.setString(4, i.getResultadoFinal());
        Sql.setEntero(ps, 5, i.getIdUsuario());
        Sql.setEntero(ps, 6, i.getIdGrupo());
        return 6;
    }

    public List<Inscripcion> listar() throws SQLException {
        List<Inscripcion> lista = new ArrayList<>();
        String sql = "SELECT * FROM inscripciones WHERE estatus NOT IN (?, ?) ORDER BY id_inscripcion";
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setString(1, Constantes.ESTATUS_BAJA);
            ps.setString(2, Constantes.ESTATUS_CANCELADA);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) lista.add(mapear(rs));
            }
        }
        return lista;
    }

    public List<Inscripcion> listarTodas() throws SQLException {
        List<Inscripcion> lista = new ArrayList<>();
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement("SELECT * FROM inscripciones ORDER BY id_inscripcion");
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) lista.add(mapear(rs));
        }
        return lista;
    }

    public List<Inscripcion> listarPorUsuario(int idUsuario) throws SQLException {
        List<Inscripcion> lista = new ArrayList<>();
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement(
                     "SELECT * FROM inscripciones WHERE id_usuario = ? ORDER BY id_inscripcion")) {
            ps.setInt(1, idUsuario);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) lista.add(mapear(rs));
            }
        }
        return lista;
    }

    public List<Inscripcion> listarVigentesPorResponsable(int idEncargado) throws SQLException {
        List<Inscripcion> lista = new ArrayList<>();
        String sql = "SELECT i.* FROM inscripciones i JOIN grupos g ON i.id_grupo = g.id_grupo "
                + "WHERE g.id_usuario = ? AND i.estatus NOT IN (?, ?) ORDER BY i.id_inscripcion";
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, idEncargado);
            ps.setString(2, Constantes.ESTATUS_BAJA);
            ps.setString(3, Constantes.ESTATUS_CANCELADA);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) lista.add(mapear(rs));
            }
        }
        return lista;
    }

    public List<Inscripcion> listarVigentesPorUsuario(int idUsuario) throws SQLException {
        List<Inscripcion> lista = new ArrayList<>();
        String sql = "SELECT * FROM inscripciones WHERE id_usuario = ? AND estatus NOT IN (?, ?) "
                + "ORDER BY id_inscripcion";
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, idUsuario);
            ps.setString(2, Constantes.ESTATUS_BAJA);
            ps.setString(3, Constantes.ESTATUS_CANCELADA);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) lista.add(mapear(rs));
            }
        }
        return lista;
    }

    public Inscripcion buscarPorId(int id) throws SQLException {
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement(
                     "SELECT * FROM inscripciones WHERE id_inscripcion = ?")) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) { return rs.next() ? mapear(rs) : null; }
        }
    }

    public Inscripcion crear(int idUsuario, int idGrupo) throws SQLException, ValidacionException {
        String sqlGrupo = "SELECT periodo, cupo_maximo FROM grupos WHERE id_grupo = ? FOR UPDATE";
        String sqlDuplicado = "SELECT COUNT(*) FROM inscripciones WHERE id_usuario = ? AND periodo = ? "
                + "AND estatus NOT IN (?, ?)";
        String sqlCupo = "SELECT COUNT(*) FROM inscripciones WHERE id_grupo = ? AND estatus NOT IN (?, ?)";
        String sqlInsert = "INSERT INTO inscripciones (estatus, id_usuario, id_grupo) VALUES (?,?,?) RETURNING *";

        try (Connection con = ConexionDB.getConexion()) {
            boolean autoCommit = con.getAutoCommit();
            con.setAutoCommit(false);
            try {
                String periodo;
                Integer cupoMaximo;
                try (PreparedStatement ps = con.prepareStatement(sqlGrupo)) {
                    ps.setInt(1, idGrupo);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next()) throw new ValidacionException("Grupo no encontrado");
                        periodo = rs.getString("periodo");
                        cupoMaximo = Sql.entero(rs, "cupo_maximo");
                    }
                }

                try (PreparedStatement ps = con.prepareStatement(sqlDuplicado)) {
                    ps.setInt(1, idUsuario);
                    ps.setString(2, periodo);
                    ps.setString(3, Constantes.ESTATUS_BAJA);
                    ps.setString(4, Constantes.ESTATUS_CANCELADA);
                    try (ResultSet rs = ps.executeQuery()) {
                        rs.next();
                        if (rs.getInt(1) > 0) {
                            throw new ValidacionException(Constantes.MENSAJE_PERIODO_DUPLICADO);
                        }
                    }
                }

                try (PreparedStatement ps = con.prepareStatement(sqlCupo)) {
                    ps.setInt(1, idGrupo);
                    ps.setString(2, Constantes.ESTATUS_BAJA);
                    ps.setString(3, Constantes.ESTATUS_CANCELADA);
                    try (ResultSet rs = ps.executeQuery()) {
                        rs.next();
                        if (cupoMaximo != null && rs.getInt(1) >= cupoMaximo) {
                            throw new ValidacionException(Constantes.MENSAJE_CUPO_LLENO);
                        }
                    }
                }

                try (PreparedStatement ps = con.prepareStatement(sqlInsert)) {
                    ps.setString(1, Constantes.ESTATUS_INSCRITO);
                    ps.setInt(2, idUsuario);
                    ps.setInt(3, idGrupo);
                    try (ResultSet rs = ps.executeQuery()) {
                        rs.next();
                        Inscripcion creada = mapear(rs);
                        con.commit();
                        return creada;
                    }
                }
            } catch (SQLException e) {
                try { con.rollback(); } catch (SQLException rollback) { e.addSuppressed(rollback); }
                throw e;
            } catch (ValidacionException e) {
                try { con.rollback(); } catch (SQLException rollback) { e.addSuppressed(rollback); }
                throw e;
            } finally {
                con.setAutoCommit(autoCommit);
            }
        }
    }

    public boolean darDeBaja(int idInscripcion, int idUsuario) throws SQLException {
        String sql = "UPDATE inscripciones SET estatus = ? WHERE id_inscripcion = ? AND id_usuario = ?";
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setString(1, Constantes.ESTATUS_BAJA);
            ps.setInt(2, idInscripcion);
            ps.setInt(3, idUsuario);
            return ps.executeUpdate() > 0;
        }
    }

    public boolean actualizar(int id, Inscripcion i) throws SQLException {
        String sql = "UPDATE inscripciones SET periodo=?, estatus=?, creditos_obtenidos=?, "
                + "resultado_final=?, id_usuario=?, id_grupo=? WHERE id_inscripcion = ?";
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement(sql)) {
            int n = bind(ps, i);
            ps.setInt(n + 1, id);
            return ps.executeUpdate() > 0;
        }
    }

    public boolean actualizarParcial(int id, Inscripcion i) throws SQLException {
        String sql = "UPDATE inscripciones SET periodo=COALESCE(?,periodo), estatus=COALESCE(?,estatus), "
                + "creditos_obtenidos=COALESCE(?,creditos_obtenidos), "
                + "resultado_final=COALESCE(?,resultado_final), id_usuario=COALESCE(?,id_usuario), "
                + "id_grupo=COALESCE(?,id_grupo) WHERE id_inscripcion = ?";
        try (Connection con = ConexionDB.getConexion();
             PreparedStatement ps = con.prepareStatement(sql)) {
            int n = bind(ps, i);
            ps.setInt(n + 1, id);
            return ps.executeUpdate() > 0;
        }
    }
}
