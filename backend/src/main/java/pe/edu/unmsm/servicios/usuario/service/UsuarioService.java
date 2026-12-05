package pe.edu.unmsm.servicios.usuario.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import pe.edu.unmsm.servicios.auth.password.PoliticaPassword;
import pe.edu.unmsm.servicios.catalogo.entity.Area;
import pe.edu.unmsm.servicios.catalogo.entity.Rol;
import pe.edu.unmsm.servicios.catalogo.repository.AreaRepository;
import pe.edu.unmsm.servicios.catalogo.repository.RolRepository;
import pe.edu.unmsm.servicios.common.BusinessException;
import pe.edu.unmsm.servicios.usuario.Correos;
import pe.edu.unmsm.servicios.usuario.entity.Usuario;
import pe.edu.unmsm.servicios.usuario.repository.UsuarioRepository;

/** Single place where users are created, so every path applies the same rules. */
@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final RolRepository rolRepository;
    private final AreaRepository areaRepository;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(UsuarioRepository usuarioRepository, RolRepository rolRepository,
            AreaRepository areaRepository, PasswordEncoder passwordEncoder) {
        this.usuarioRepository = usuarioRepository;
        this.rolRepository = rolRepository;
        this.areaRepository = areaRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public Usuario crear(String nombre, String correo, String password, String rolNombre, Integer areaId) {
        return crear(nombre, correo, password, rolNombre, areaId, false);
    }

    /**
     * RNF-01: every creation path validates the password against the same policy.
     * {@code debeCambiarPassword} is true when somebody else chose the password, so the
     * user has to replace it on first sign-in.
     */
    @Transactional
    public Usuario crear(String nombre, String correo, String password, String rolNombre, Integer areaId,
            boolean debeCambiarPassword) {
        String correoNormalizado = Correos.normalizar(correo);
        if (usuarioRepository.existsByCorreo(correoNormalizado)) {
            throw BusinessException.conflict("CORREO_DUPLICADO", "Correo ya registrado",
                    "El correo ya está registrado.");
        }

        Rol rol = rolRepository.findByNombre(rolNombre)
                .orElseThrow(() -> BusinessException.unprocessable("ROL_INVALIDO", "Rol inválido",
                        "El rol '" + rolNombre + "' no existe."));
        Area area = resolverArea(rol, areaId);
        PoliticaPassword.validar(password, correoNormalizado, nombre);

        Usuario usuario = new Usuario(nombre.trim(), correoNormalizado, passwordEncoder.encode(password), rol, area,
                debeCambiarPassword);
        return usuarioRepository.save(usuario);
    }

    @Transactional(readOnly = true)
    public Usuario obtenerPorId(Long id) {
        return usuarioRepository.findById(id)
                .orElseThrow(() -> BusinessException.notFound("Usuario no encontrado",
                        "El usuario solicitado no existe."));
    }

    @Transactional
    public Usuario actualizar(Long id, String nombre, String correo, String password, String rolNombre, Integer areaId) {
        Usuario usuario = obtenerPorId(id);
        String correoNormalizado = Correos.normalizar(correo);
        if (usuarioRepository.existsByCorreoAndIdNot(correoNormalizado, id)) {
            throw BusinessException.conflict("CORREO_DUPLICADO", "Correo ya registrado",
                    "El correo ya pertenece a otro usuario.");
        }

        Rol rol = rolRepository.findByNombre(rolNombre)
                .orElseThrow(() -> BusinessException.unprocessable("ROL_INVALIDO", "Rol inválido",
                        "El rol '" + rolNombre + "' no existe."));
        Area area = resolverArea(rol, areaId);

        usuario.actualizar(nombre.trim(), rol, area);
        if (password != null && !password.isBlank()) {
            PoliticaPassword.validar(password, correoNormalizado, nombre);
            // Somebody else chose it, so the user has to replace it on the next sign-in.
            usuario.setPasswordHash(passwordEncoder.encode(password));
            usuario.exigirCambioPassword();
        }
        return usuarioRepository.save(usuario);
    }

    /**
     * RNF-01: password change for the authenticated user. The current password is always
     * required, so a stolen token on its own cannot lock the owner out of their account.
     */
    @Transactional
    public Usuario cambiarPassword(Long id, String passwordActual, String passwordNueva) {
        Usuario usuario = obtenerPorId(id);

        if (!passwordEncoder.matches(passwordActual, usuario.getPasswordHash())) {
            throw BusinessException.unprocessable("PASSWORD_ACTUAL_INVALIDA", "Contraseña actual incorrecta",
                    "La contraseña actual no coincide.");
        }
        if (passwordEncoder.matches(passwordNueva, usuario.getPasswordHash())) {
            throw BusinessException.unprocessable("PASSWORD_REPETIDA", "Contraseña repetida",
                    "La nueva contraseña debe ser distinta de la actual.");
        }
        PoliticaPassword.validar(passwordNueva, usuario.getCorreo(), usuario.getNombre());

        usuario.cambiarPassword(passwordEncoder.encode(passwordNueva));
        return usuarioRepository.save(usuario);
    }

    @Transactional
    public Usuario cambiarActivo(Long id, boolean activo) {
        Usuario usuario = obtenerPorId(id);
        usuario.setActivo(activo);
        return usuarioRepository.save(usuario);
    }

    /** RN-10: area is mandatory for TECNICO and PERSONAL_AREA, and must be empty for the other roles. */
    private Area resolverArea(Rol rol, Integer areaId) {
        if (!rol.requiereArea()) {
            if (areaId != null) {
                throw BusinessException.unprocessable("AREA_NO_PERMITIDA", "Área no permitida",
                        "El rol " + rol.getNombre() + " no pertenece a un área.");
            }
            return null;
        }
        if (areaId == null) {
            throw BusinessException.unprocessable("AREA_OBLIGATORIA", "Área obligatoria",
                    "El rol " + rol.getNombre() + " requiere un área.");
        }
        return areaRepository.findById(areaId)
                .filter(Area::isActivo)
                .orElseThrow(() -> BusinessException.unprocessable("AREA_INVALIDA", "Área inválida",
                        "El área indicada no existe o está inactiva."));
    }
}
