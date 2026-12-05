package pe.edu.unmsm.servicios.auth.password;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import pe.edu.unmsm.servicios.common.BusinessException;

/**
 * RNF-01: the single place that decides whether a password is acceptable.
 * Applied wherever a password is set: public sign-up, administrator creation and update,
 * and the authenticated password change. The frontend mirrors these rules in
 * src/auth/politicaPassword.ts so the user gets feedback before sending.
 */
public final class PoliticaPassword {

    public static final int LONGITUD_MINIMA = 12;
    /** BCrypt ignores anything beyond 72 bytes, so a longer password gives a false sense of strength. */
    public static final int LONGITUD_MAXIMA = 72;

    /** Shortest fragment of the name or the email that is still recognisable inside a password. */
    private static final int MINIMO_FRAGMENTO = 4;

    /** Short list of passwords that are either widely used or already published in this repository. */
    private static final Set<String> COMUNES = Set.of(
            "12345678", "123456789", "1234567890", "11111111", "password", "password1",
            "passw0rd", "contrasena", "qwerty123", "admin123", "admin1234", "admin123!",
            "bienvenido", "universidad", "sanmarcos", "unmsm2026", "iloveyou", "letmein",
            "welcome1", "serviciosuniversitarios");

    private PoliticaPassword() {
    }

    /** Throws 422 PASSWORD_INSEGURA listing every rule the password breaks. */
    public static void validar(String password, String correo, String nombre) {
        List<String> incumplimientos = revisar(password, correo, nombre);
        if (!incumplimientos.isEmpty()) {
            throw BusinessException.unprocessable("PASSWORD_INSEGURA", "Contraseña insegura",
                    "La contraseña " + String.join("; ", incumplimientos) + ".");
        }
    }

    /** Rules broken by the password, in reading order; empty means it is acceptable. */
    public static List<String> revisar(String password, String correo, String nombre) {
        List<String> faltas = new ArrayList<>();
        if (password == null || password.isEmpty()) {
            faltas.add("es obligatoria");
            return faltas;
        }
        if (password.length() < LONGITUD_MINIMA) {
            faltas.add("debe tener al menos " + LONGITUD_MINIMA + " caracteres");
        }
        if (password.length() > LONGITUD_MAXIMA) {
            faltas.add("admite hasta " + LONGITUD_MAXIMA + " caracteres");
        }
        if (password.chars().noneMatch(Character::isUpperCase)) {
            faltas.add("debe incluir una letra mayúscula");
        }
        if (password.chars().noneMatch(Character::isLowerCase)) {
            faltas.add("debe incluir una letra minúscula");
        }
        if (password.chars().noneMatch(Character::isDigit)) {
            faltas.add("debe incluir un número");
        }
        if (password.chars().noneMatch(PoliticaPassword::esSimbolo)) {
            faltas.add("debe incluir un símbolo");
        }
        if (contieneDatoPersonal(password, correo, nombre)) {
            faltas.add("no puede contener su nombre ni su correo");
        }
        if (esComun(password)) {
            faltas.add("es demasiado común");
        }
        return faltas;
    }

    private static boolean esSimbolo(int caracter) {
        return !Character.isLetterOrDigit(caracter) && !Character.isWhitespace(caracter);
    }

    /** Compares without accents or case, so "José" also matches "jose". */
    private static boolean contieneDatoPersonal(String password, String correo, String nombre) {
        String candidata = simplificar(password);
        for (String fragmento : fragmentos(correo, nombre)) {
            if (candidata.contains(fragmento)) {
                return true;
            }
        }
        return false;
    }

    private static List<String> fragmentos(String correo, String nombre) {
        List<String> fragmentos = new ArrayList<>();
        if (correo != null && !correo.isBlank()) {
            String simplificado = simplificar(correo);
            agregarSiEsLargo(fragmentos, simplificado);
            // The part before "@" is what the person recognises as their user name.
            agregarSiEsLargo(fragmentos, simplificado.split("@")[0]);
        }
        if (nombre != null && !nombre.isBlank()) {
            Arrays.stream(simplificar(nombre).split("[^a-z0-9]+"))
                    .forEach(parte -> agregarSiEsLargo(fragmentos, parte));
        }
        return fragmentos;
    }

    private static void agregarSiEsLargo(List<String> destino, String fragmento) {
        if (fragmento != null && fragmento.length() >= MINIMO_FRAGMENTO) {
            destino.add(fragmento);
        }
    }

    /** Symbols and digits that merely decorate a common word do not make it uncommon. */
    private static boolean esComun(String password) {
        String simplificada = simplificar(password);
        String soloLetrasYNumeros = simplificada.replaceAll("[^a-z0-9]", "");
        return COMUNES.contains(simplificada) || COMUNES.contains(soloLetrasYNumeros);
    }

    private static String simplificar(String texto) {
        String sinAcentos = Normalizer.normalize(texto.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "");
        return sinAcentos.toLowerCase(Locale.ROOT);
    }
}
