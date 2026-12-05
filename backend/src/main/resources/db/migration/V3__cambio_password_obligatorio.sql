-- V3: users created by an administrator must choose their own password on first sign-in.
-- Existing users keep their password, so the flag defaults to FALSE.
ALTER TABLE usuario
    ADD COLUMN debe_cambiar_password BOOLEAN NOT NULL DEFAULT FALSE;
