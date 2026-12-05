package pe.edu.unmsm.servicios.auth.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * The current password is always required, so a stolen token alone cannot change credentials.
 * The new password is checked against PoliticaPassword in the service, not here, because the
 * rules depend on the user's own name and email.
 */
public record CambiarPasswordRequest(
        @NotBlank(message = "es obligatoria") String passwordActual,
        @NotBlank(message = "es obligatoria") String passwordNueva) {
}
