package pe.edu.unmsm.servicios.usuario;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import pe.edu.unmsm.servicios.IntegrationTest;
import pe.edu.unmsm.servicios.auth.jwt.JwtService;
import pe.edu.unmsm.servicios.usuario.service.UsuarioService;

/** RNF-01: password change for the authenticated user and forced change on first sign-in. */
@IntegrationTest
class CambioPasswordIntegrationTest {

    private static final String PASSWORD_INICIAL = "Clave2026#segura";
    private static final String PASSWORD_NUEVA = "Otra2026#clave";
    private static final String CORREO = "ana.pass@unmsm.edu.pe";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private UsuarioService usuarioService;

    @Autowired
    private JwtService jwtService;

    private String token;

    @BeforeEach
    void setUp() {
        token = jwtService.generar(usuarioService.crear("Ana", CORREO, PASSWORD_INICIAL, "SOLICITANTE", null));
    }

    private ResultActions cambiar(String actual, String nueva) throws Exception {
        return mvc.perform(put("/api/usuarios/me/password")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"passwordActual\":\"" + actual + "\",\"passwordNueva\":\"" + nueva + "\"}"));
    }

    private ResultActions login(String correo, String password) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"correo\":\"" + correo + "\",\"password\":\"" + password + "\"}"));
    }

    @Test
    void cambiaLaPasswordYPermiteIniciarSesionConLaNueva() throws Exception {
        cambiar(PASSWORD_INICIAL, PASSWORD_NUEVA).andExpect(status().isNoContent());

        login(CORREO, PASSWORD_NUEVA).andExpect(status().isOk());
        login(CORREO, PASSWORD_INICIAL).andExpect(status().isUnauthorized());
    }

    @Test
    void rechazaLaPasswordActualIncorrecta() throws Exception {
        cambiar("Equivocada2026#", PASSWORD_NUEVA)
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.codigo").value("PASSWORD_ACTUAL_INVALIDA"));

        login(CORREO, PASSWORD_INICIAL).andExpect(status().isOk());
    }

    @Test
    void rechazaRepetirLaPasswordActual() throws Exception {
        cambiar(PASSWORD_INICIAL, PASSWORD_INICIAL)
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.codigo").value("PASSWORD_REPETIDA"));
    }

    @Test
    void rechazaUnaPasswordNuevaInsegura() throws Exception {
        cambiar(PASSWORD_INICIAL, "corta")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.codigo").value("PASSWORD_INSEGURA"));
    }

    @Test
    void exigeAutenticacion() throws Exception {
        mvc.perform(put("/api/usuarios/me/password").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"passwordActual\":\"a\",\"passwordNueva\":\"b\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void elRegistroPublicoNoExigeCambioPeroElAltaDelAdminSi() throws Exception {
        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.debeCambiarPassword").value(false));

        String tokenCreado = jwtService.generar(
                usuarioService.crear("Beto", "beto.pass@unmsm.edu.pe", PASSWORD_INICIAL, "SOLICITANTE", null, true));

        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + tokenCreado))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.debeCambiarPassword").value(true));
    }

    @Test
    void cambiarLaPasswordApagaLaExigenciaDeCambio() throws Exception {
        String correoCreado = "carla.pass@unmsm.edu.pe";
        token = jwtService.generar(
                usuarioService.crear("Carla", correoCreado, PASSWORD_INICIAL, "SOLICITANTE", null, true));

        cambiar(PASSWORD_INICIAL, PASSWORD_NUEVA).andExpect(status().isNoContent());

        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(jsonPath("$.debeCambiarPassword").value(false));
    }
}
