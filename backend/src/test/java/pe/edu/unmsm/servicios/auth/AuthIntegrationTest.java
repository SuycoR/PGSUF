package pe.edu.unmsm.servicios.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import pe.edu.unmsm.servicios.IntegrationTest;
import pe.edu.unmsm.servicios.usuario.repository.UsuarioRepository;

@IntegrationTest
class AuthIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @Autowired
    private UsuarioRepository usuarios;

    private ResultActions registrar(String nombre, String correo, String password) throws Exception {
        return mvc.perform(post("/api/auth/registro").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(new Body(nombre, correo, password))));
    }

    private ResultActions registrarDesde(String ip, String nombre, String correo) throws Exception {
        return mvc.perform(post("/api/auth/registro").contentType(MediaType.APPLICATION_JSON)
                .with(request -> {
                    request.setRemoteAddr(ip);
                    return request;
                })
                .content(json.writeValueAsString(new Body(nombre, correo, "Clave2026#segura"))));
    }

    private ResultActions login(String correo, String password) throws Exception {
        return mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"correo\":\"" + correo + "\",\"password\":\"" + password + "\"}"));
    }

    record Body(String nombre, String correo, String password) {
    }

    @Test
    void hu02Scenario1RegistersARequesterThatCanLogIn() throws Exception {
        registrar("Ana Estudiante", "Ana@UNMSM.edu.pe", "Clave2026#segura")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.rol").value("SOLICITANTE"))
                .andExpect(jsonPath("$.correo").value("ana@unmsm.edu.pe"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());

        String body = login("ana@unmsm.edu.pe", "Clave2026#segura")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.usuario.nombre").value("Ana Estudiante"))
                .andReturn().getResponse().getContentAsString();
        String token = json.readTree(body).get("token").asText();

        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correo").value("ana@unmsm.edu.pe"));
    }

    @Test
    void hu02Scenario2RejectsADuplicateEmailIgnoringCase() throws Exception {
        registrar("Ana", "ana@unmsm.edu.pe", "Clave2026#segura").andExpect(status().isCreated());

        registrar("Otra Ana", "ANA@unmsm.edu.pe", "Clave2026#segura")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("CORREO_DUPLICADO"));
    }

    @Test
    void hu02Scenario3RejectsAShortPassword() throws Exception {
        // The password rules are a business rule (RNF-01), so they answer 422 with the list of
        // everything that is missing, not the 400 of Bean Validation.
        registrar("Ana", "ana@unmsm.edu.pe", "corta")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.codigo").value("PASSWORD_INSEGURA"))
                .andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("al menos 12 caracteres")));
    }

    @Test
    void rechazaUnaPasswordSinSimboloNiMayuscula() throws Exception {
        registrar("Ana", "ana@unmsm.edu.pe", "clave20261234")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.codigo").value("PASSWORD_INSEGURA"));
    }

    @Test
    void rechazaUnaPasswordQueContieneElCorreoDelUsuario() throws Exception {
        registrar("Ana", "rodriguez@unmsm.edu.pe", "Rodriguez2026#")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.codigo").value("PASSWORD_INSEGURA"));
    }

    @Test
    void limitaLosIntentosDeRegistroRepetidosDesdeLaMismaIp() throws Exception {
        // The limiter lives in memory and is not rolled back with the transaction, so this test
        // uses an IP of its own and leaves the bucket of the other tests untouched.
        String ip = "203.0.113.7";
        registrar("Ana", "ana@unmsm.edu.pe", "Clave2026#segura").andExpect(status().isCreated());

        // Probing which emails exist produces 409s; after the configured maximum the IP is blocked.
        for (int intento = 0; intento < 5; intento++) {
            registrarDesde(ip, "Otra", "ana@unmsm.edu.pe").andExpect(status().isConflict());
        }

        registrarDesde(ip, "Otra", "ana@unmsm.edu.pe")
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));
    }

    @Test
    void hu01Scenario2SameErrorForWrongPasswordAndUnknownEmail() throws Exception {
        registrar("Ana", "ana@unmsm.edu.pe", "Clave2026#segura");

        login("ana@unmsm.edu.pe", "incorrecta")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("CREDENCIALES_INVALIDAS"));
        login("nadie@unmsm.edu.pe", "incorrecta")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("CREDENCIALES_INVALIDAS"));
    }

    @Test
    void hu01Scenario4AnInactiveUserCannotLogIn() throws Exception {
        registrar("Ana", "ana@unmsm.edu.pe", "Clave2026#segura");
        usuarios.findByCorreo("ana@unmsm.edu.pe").orElseThrow().setActivo(false);

        login("ana@unmsm.edu.pe", "Clave2026#segura")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("CREDENCIALES_INVALIDAS"));
    }

    @Test
    void hu03Scenario3ProfileWithoutTokenIsUnauthorized() throws Exception {
        mvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("NO_AUTENTICADO"));
    }

    @Test
    void theTokenOfOneUserDoesNotGiveAccessToAnotherProfile() throws Exception {
        registrar("Ana", "ana@unmsm.edu.pe", "Clave2026#segura");
        registrar("Beto", "beto@unmsm.edu.pe", "Clave2026#segura");
        JsonNode sesion = json.readTree(login("beto@unmsm.edu.pe", "Clave2026#segura").andReturn().getResponse().getContentAsString());

        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + sesion.get("token").asText()))
                .andExpect(jsonPath("$.correo").value("beto@unmsm.edu.pe"));
    }
}
