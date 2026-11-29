package com.my.json.constantes;

public final class Constantes {

    public static final String ROL_ESTUDIANTE = "Estudiante";
    public static final String ROL_ENCARGADO = "Encargado";
    public static final String ROL_ADMINISTRADOR = "Administrador";

    public static final String ESTATUS_INSCRITO = "inscrito";
    public static final String ESTATUS_BAJA = "Baja";
    public static final String ESTATUS_CANCELADA = "Cancelada";

    public static final String ATRIBUTO_ID_USUARIO = "idUsuario";
    public static final String ATRIBUTO_ROL = "rol";

    public static final String MENSAJE_PERIODO_DUPLICADO =
            "Ya tienes una actividad complementaria inscrita en este periodo";
    public static final String MENSAJE_CUPO_LLENO = "El grupo ya alcanzó su cupo máximo";
    public static final String INDICE_UNICO_INSCRIPCION = "uq_inscripcion_estudiante_periodo";

    private Constantes() {
    }
}
