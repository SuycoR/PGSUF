package pe.edu.unmsm.servicios.auth.password;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import pe.edu.unmsm.servicios.common.BusinessException;

class PoliticaPasswordTest {

    private static final String CORREO = "ana.torres@unmsm.edu.pe";
    private static final String NOMBRE = "Ana Torres";

    @Test
    void aceptaUnaPasswordQueCumpleTodasLasReglas() {
        assertThat(PoliticaPassword.revisar("Clave2026#segura", CORREO, NOMBRE)).isEmpty();
    }

    @Test
    void exigeAlMenosDoceCaracteres() {
        assertThat(PoliticaPassword.revisar("Corta1#aa", CORREO, NOMBRE))
                .containsExactly("debe tener al menos 12 caracteres");
    }

    @Test
    void rechazaUnaPasswordMasLargaQueElLimiteDeBcrypt() {
        String demasiadoLarga = "A1#" + "a".repeat(PoliticaPassword.LONGITUD_MAXIMA);

        assertThat(PoliticaPassword.revisar(demasiadoLarga, CORREO, NOMBRE))
                .contains("admite hasta 72 caracteres");
    }

    @Test
    void exigeLasCuatroClasesDeCaracteres() {
        assertThat(PoliticaPassword.revisar("clave2026#segura", CORREO, NOMBRE))
                .containsExactly("debe incluir una letra mayúscula");
        assertThat(PoliticaPassword.revisar("CLAVE2026#SEGURA", CORREO, NOMBRE))
                .containsExactly("debe incluir una letra minúscula");
        assertThat(PoliticaPassword.revisar("ClaveSegura#xyz", CORREO, NOMBRE))
                .containsExactly("debe incluir un número");
        assertThat(PoliticaPassword.revisar("ClaveSegura2026", CORREO, NOMBRE))
                .containsExactly("debe incluir un símbolo");
    }

    @Test
    void acumulaTodasLasReglasIncumplidas() {
        assertThat(PoliticaPassword.revisar("abc", CORREO, NOMBRE)).containsExactly(
                "debe tener al menos 12 caracteres",
                "debe incluir una letra mayúscula",
                "debe incluir un número",
                "debe incluir un símbolo");
    }

    @Test
    void rechazaUnaPasswordVacia() {
        assertThat(PoliticaPassword.revisar("", CORREO, NOMBRE)).containsExactly("es obligatoria");
        assertThat(PoliticaPassword.revisar(null, CORREO, NOMBRE)).containsExactly("es obligatoria");
    }

    @ParameterizedTest
    @ValueSource(strings = {"Ana.Torres2026#", "TORRES#2026abc", "AnaTorres#2026", "Ana.torres@unmsm.edu.pe1#A"})
    void rechazaQueContengaElNombreOElCorreo(String password) {
        assertThat(PoliticaPassword.revisar(password, CORREO, NOMBRE))
                .contains("no puede contener su nombre ni su correo");
    }

    @Test
    void ignoraAcentosYMayusculasAlBuscarDatosPersonales() {
        assertThat(PoliticaPassword.revisar("JOSE#maria2026", "jm@unmsm.edu.pe", "José María"))
                .contains("no puede contener su nombre ni su correo");
    }

    @Test
    void noConfundeFragmentosCortosDelCorreoConDatoPersonal() {
        // "jm" has fewer than 4 characters, so it must not disqualify every password containing it.
        assertThat(PoliticaPassword.revisar("Jmclave2026#ok", "jm@unmsm.edu.pe", "Luis Paz")).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"Password1", "Admin123!", "Contrasena", "Qwerty123"})
    void rechazaLasPasswordsComunes(String password) {
        // Only decoration is ignored: the letters and digits still spell a common password.
        assertThat(PoliticaPassword.revisar(password, CORREO, NOMBRE)).contains("es demasiado común");
    }

    @Test
    void rechazaElAdminPorDefectoDelDespliegue() {
        // "Admin123!" is the compose fallback: it must never be accepted again.
        assertThat(PoliticaPassword.revisar("Admin123!", "admin@unmsm.edu.pe", "Administrador"))
                .contains("debe tener al menos 12 caracteres", "es demasiado común");
    }

    @Test
    void validarLanza422ConElCodigoYTodasLasReglas() {
        assertThatThrownBy(() -> PoliticaPassword.validar("corta", CORREO, NOMBRE))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("al menos 12 caracteres")
                .hasMessageContaining("mayúscula")
                .satisfies(ex -> {
                    BusinessException business = (BusinessException) ex;
                    assertThat(business.getCodigo()).isEqualTo("PASSWORD_INSEGURA");
                    assertThat(business.getStatus().value()).isEqualTo(422);
                });
    }

    @Test
    void validarNoLanzaCuandoLaPasswordEsAceptable() {
        PoliticaPassword.validar("Clave2026#segura", CORREO, NOMBRE);
    }
}
