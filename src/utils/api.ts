/**
 * Dirección del backend.
 * Se define con API_URL (archivo .env). Si no está, se usa el mismo host
 * desde el que se abrió la página, en el puerto 3006.
 */
export const API_URL: string =
  process.env.API_URL || `http://${window.location.hostname}:3006`;
