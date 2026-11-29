package com.my.json.db;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import java.sql.Connection;
import java.sql.SQLException;

public final class ConexionDB {

    private static final HikariDataSource DATA_SOURCE = crearDataSource();

    private ConexionDB() {
    }

    private static HikariDataSource crearDataSource() {
        HikariConfig config = new HikariConfig();
        config.setPoolName("inscripciones-pool");
        config.setDriverClassName("org.postgresql.Driver");
        config.setJdbcUrl(url(obtener("DB_URL")));
        config.setUsername(obtener("DB_USER"));
        config.setPassword(obtener("DB_PASSWORD"));
        config.setMaximumPoolSize(entero("DB_MAX_POOL_SIZE", 10));
        config.setMinimumIdle(entero("DB_MIN_IDLE", 2));
        config.setConnectionTimeout(30000);
        config.setIdleTimeout(600000);
        config.setMaxLifetime(1800000);
        config.addDataSourceProperty("stringtype", "unspecified");
        return new HikariDataSource(config);
    }

    private static String obtener(String nombre) {
        String valor = System.getenv(nombre);
        return valor == null ? "" : valor;
    }

    private static String url(String valor) {
        if (valor.isBlank() || valor.contains("sslmode=")) return valor;
        return valor + (valor.contains("?") ? "&" : "?") + "sslmode=require";
    }

    private static int entero(String nombre, int valorPorDefecto) {
        String valor = obtener(nombre);
        if (valor.isBlank()) return valorPorDefecto;
        try {
            return Integer.parseInt(valor);
        } catch (NumberFormatException e) {
            return valorPorDefecto;
        }
    }

    public static Connection getConexion() throws SQLException {
        return DATA_SOURCE.getConnection();
    }

    public static void cerrar() {
        if (!DATA_SOURCE.isClosed()) {
            DATA_SOURCE.close();
        }
    }
}   