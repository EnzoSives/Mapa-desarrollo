// Manejo de sesión con duración máxima de 1 día
export const SESSION_DURATION_MS = 24 * 60 * 60 * 1000;

export interface SessionData {
  token: string;
  user: string;
  rol: string;
}

function jwtExpMs(token: string): number | null {
  try {
    const payload = JSON.parse(
      atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
    );
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function saveSession({ token, user, rol }: SessionData) {
  // Vence a las 24 h, o antes si el JWT trae un exp menor
  const limit = Date.now() + SESSION_DURATION_MS;
  const exp = jwtExpMs(token);
  const expiresAt = exp ? Math.min(limit, exp) : limit;

  localStorage.setItem('token', token);
  localStorage.setItem('user', user);
  localStorage.setItem('rol', rol);
  localStorage.setItem('expiresAt', String(expiresAt));
}

export function clearSession() {
  ['token', 'user', 'rol', 'expiresAt'].forEach((k) =>
    localStorage.removeItem(k)
  );
}

export function getSessionRemainingMs(): number {
  if (!localStorage.getItem('token')) return 0;
  const expiresAt = Number(localStorage.getItem('expiresAt'));
  // Sesiones previas sin expiresAt se consideran vencidas
  if (!expiresAt) return 0;
  return expiresAt - Date.now();
}

/** Devuelve true si hay sesión vigente; si venció, la limpia. */
export function isSessionValid(): boolean {
  if (getSessionRemainingMs() > 0) return true;
  clearSession();
  return false;
}
