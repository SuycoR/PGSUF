package pe.edu.unmsm.servicios.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** The password rules live in PoliticaPassword, which answers 422 listing everything that is missing. */
public record RegistroRequest(
        @NotBlank(message = "es obligatorio") @Size(max = 120, message = "admite hasta 120 caracteres") String nombre,
        @NotBlank(message = "es obligatorio") @Email(message = "no es un correo válido") @Size(max = 120, message = "admite hasta 120 caracteres") String correo,
        @NotBlank(message = "es obligatoria") String password) {
}
