// Reads the JWTs stored in localStorage and checks role and expiry in the browser.
// The backend still verifies the signature on every API call; this only decides
// which pages to show, so a logged-out or expired session never sees a protected page.

export const USER_TOKEN_KEY = 'authorization';
export const ADMIN_TOKEN_KEY = 'adminAuthorization';

const stripBearer = (t) => (t && t.startsWith('Bearer ') ? t.slice(7) : t);

export const decodeToken = (token) => {
    try {
        const payload = stripBearer(token).split('.')[1];
        const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
        return JSON.parse(decodeURIComponent(escape(json)));
    } catch {
        return null;
    }
};

const isLive = (claims) => !!claims && (!claims.exp || claims.exp * 1000 > Date.now() + 5000);

// Returns the admin's claims ({ id, email, role, exp }) or null. Clears a bad/expired token.
export const getAdminSession = () => {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    if (!token) return null;
    const claims = decodeToken(token);
    if (!isLive(claims) || claims.role !== 'admin' || !claims.id) {
        localStorage.removeItem(ADMIN_TOKEN_KEY);
        return null;
    }
    return claims;
};

// Returns the family account's claims ({ userId, exp }) or null. Clears a bad/expired token.
export const getUserSession = () => {
    const token = localStorage.getItem(USER_TOKEN_KEY);
    if (!token) return null;
    const claims = decodeToken(token);
    if (!isLive(claims) || !claims.userId) {
        localStorage.removeItem(USER_TOKEN_KEY);
        return null;
    }
    return claims;
};

// Stores the token for the role the server returned and drops the other one,
// so a browser is never signed in as both an admin and a family account.
export const saveSession = (role, token) => {
    localStorage.removeItem(USER_TOKEN_KEY);
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    if (token) localStorage.setItem(role === 'admin' ? ADMIN_TOKEN_KEY : USER_TOKEN_KEY, token);
};

export const clearSessions = () => {
    localStorage.removeItem(USER_TOKEN_KEY);
    localStorage.removeItem(ADMIN_TOKEN_KEY);
};
