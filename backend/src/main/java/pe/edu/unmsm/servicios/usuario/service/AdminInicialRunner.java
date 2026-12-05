package pe.edu.unmsm.servicios.usuario.service;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

import pe.edu.unmsm.servicios.auth.password.PoliticaPassword;
import pe.edu.unmsm.servicios.catalogo.entity.Rol;
import pe.edu.unmsm.servicios.config.AppProperties;
import pe.edu.unmsm.servicios.usuario.repository.UsuarioRepository;

/**
 * Creates the first administrator from ADMIN_EMAIL / ADMIN_PASSWORD when none exists.
 * No user is ever seeded in the migrations, and the password is never logged.
 */
@Component
public class AdminInicialRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminInicialRunner.class);
    private static final String NOMBRE_ADMIN = "Administrador";

    private final AppProperties properties;
    private final UsuarioRepository usuarioRepository;
    private final UsuarioService usuarioService;
    private final Environment environment;

    public AdminInicialRunner(AppProperties properties, UsuarioRepository usuarioRepository,
            UsuarioService usuarioService, Environment environment) {
        this.properties = properties;
        this.usuarioRepository = usuarioRepository;
        this.usuarioService = usuarioService;
        this.environment = environment;
    }

    @Override
    public void run(ApplicationArguments args) {
        String email = properties.admin().email();
        String password = properties.admin().password();

        if (usuarioRepository.existsByRolNombre(Rol.ADMIN)) {
            return;
        }
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            log.warn("No administrator exists and ADMIN_EMAIL / ADMIN_PASSWORD are not set");
            return;
        }
        // RN-21 is checked here, before creating the user: otherwise the exception would escape
        // from this runner and the whole application would fail to start over a weak variable.
        List<String> incumplimientos = PoliticaPassword.revisar(password, email, NOMBRE_ADMIN);
        if (!incumplimientos.isEmpty()) {
            String detalle = "ADMIN_PASSWORD does not meet the password policy (RN-21): "
                    + String.join("; ", incumplimientos);
            if (environment.acceptsProfiles(Profiles.of("prod"))) {
                throw new IllegalStateException(detalle);
            }
            log.error("{}. The initial administrator was NOT created; set a valid ADMIN_PASSWORD and restart", detalle);
            return;
        }

        // The password comes from the environment and may be a shared default, so it must be replaced.
        usuarioService.crear(NOMBRE_ADMIN, email, password, Rol.ADMIN, null, true);
        log.info("Initial administrator created: {} (must change password on first sign-in)", email);
    }
}
