package pe.edu.unmsm.servicios.usuario.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

import pe.edu.unmsm.servicios.auth.dto.CambiarPasswordRequest;
import pe.edu.unmsm.servicios.auth.jwt.UsuarioAutenticado;
import pe.edu.unmsm.servicios.catalogo.entity.Rol;
import pe.edu.unmsm.servicios.usuario.dto.UsuarioResponse;
import pe.edu.unmsm.servicios.usuario.repository.UsuarioRepository;
import pe.edu.unmsm.servicios.usuario.service.UsuarioService;

@RestController
@RequestMapping("/api/usuarios")
@Tag(name = "Usuarios", description = "Consultas operativas de usuarios (HU-08) y cuenta propia")
public class UsuarioController {

    private final UsuarioRepository usuarioRepository;
    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioRepository usuarioRepository, UsuarioService usuarioService) {
        this.usuarioRepository = usuarioRepository;
        this.usuarioService = usuarioService;
    }

    @GetMapping("/tecnicos")
    @PreAuthorize("hasAnyRole('SUPERVISOR', 'ADMIN')")
    @Transactional(readOnly = true)
    @Operation(summary = "Lista técnicos activos, opcionalmente filtrados por área (HU-08)")
    @ApiResponse(responseCode = "200", description = "Listado de técnicos activos")
    @ApiResponse(responseCode = "403", description = "Solo disponible para supervisores y administradores")
    public List<UsuarioResponse> tecnicos(@RequestParam(required = false) Integer areaId) {
        return usuarioRepository.buscarActivosPorRolYArea(Rol.TECNICO, areaId).stream()
                .map(UsuarioResponse::de)
                .toList();
    }

    @PutMapping("/me/password")
    @Operation(summary = "Cambia la contraseña del usuario autenticado (RNF-01)")
    @ApiResponse(responseCode = "204", description = "Contraseña actualizada")
    @ApiResponse(responseCode = "400", description = "Campos obligatorios ausentes")
    @ApiResponse(responseCode = "401", description = "No autenticado")
    @ApiResponse(responseCode = "422", description = "Contraseña actual incorrecta, repetida o insegura")
    public ResponseEntity<Void> cambiarPassword(@AuthenticationPrincipal UsuarioAutenticado autenticado,
            @Valid @RequestBody CambiarPasswordRequest request) {
        usuarioService.cambiarPassword(autenticado.id(), request.passwordActual(), request.passwordNueva());
        return ResponseEntity.noContent().build();
    }
}
