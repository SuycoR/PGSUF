package pe.edu.unmsm.servicios.usuario.service;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import pe.edu.unmsm.servicios.config.AppProperties;
import pe.edu.unmsm.servicios.usuario.repository.UsuarioRepository;

class AdminInicialRunnerTest {

    private static final String PASSWORD_VALIDA = "Clave2026#segura";

    private final UsuarioRepository usuarios = mock(UsuarioRepository.class);
    private final UsuarioService usuarioService = mock(UsuarioService.class);

    private AdminInicialRunner runner(String email, String password, String... perfiles) {
        AppProperties props = new AppProperties(new AppProperties.Jwt("x", 60), new AppProperties.Cors(List.of()),
                "./uploads", new AppProperties.Admin(email, password));
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles(perfiles);
        return new AdminInicialRunner(props, usuarios, usuarioService, env);
    }

    @Test
    void createsTheAdministratorWhenNoneExists() {
        runner("admin@unmsm.edu.pe", PASSWORD_VALIDA, "dev").run(null);

        // true: the environment chose this password, so the administrator must replace it on first sign-in.
        verify(usuarioService).crear("Administrador", "admin@unmsm.edu.pe", PASSWORD_VALIDA, "ADMIN", null, true);
    }

    @Test
    void doesNothingWhenAnAdministratorAlreadyExists() {
        when(usuarios.existsByRolNombre("ADMIN")).thenReturn(true);

        runner("admin@unmsm.edu.pe", PASSWORD_VALIDA, "dev").run(null);

        verify(usuarioService, never()).crear(any(), any(), any(), any(), any(), anyBoolean());
    }

    @Test
    void doesNothingWhenTheVariablesAreMissing() {
        runner("", "", "dev").run(null);

        verify(usuarioService, never()).crear(any(), any(), any(), any(), any(), anyBoolean());
    }

    @Test
    void refusesAWeakPasswordInProduction() {
        assertThatThrownBy(() -> runner("admin@unmsm.edu.pe", "admin", "prod").run(null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("RN-21");
        verify(usuarioService, never()).crear(any(), any(), any(), any(), any(), anyBoolean());
    }

    @Test
    void outsideProductionAWeakPasswordIsReportedWithoutStoppingTheApplication() {
        // The policy is checked before creating the user: otherwise the exception would escape
        // from the runner and the application would not start at all (e.g. ADMIN_PASSWORD=Admin123!).
        runner("admin@unmsm.edu.pe", "Admin123!", "dev").run(null);

        verify(usuarioService, never()).crear(any(), any(), any(), any(), any(), anyBoolean());
    }

    @Test
    void refusesAPasswordThatContainsTheAdministratorEmail() {
        runner("admin@unmsm.edu.pe", "Admin2026#clave", "dev").run(null);

        verify(usuarioService, never()).crear(any(), any(), any(), any(), any(), anyBoolean());
    }
}
