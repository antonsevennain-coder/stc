import { getCurrentUserProfile, verifyAccessToken } from '../services/authService.js';

export async function authenticateRequest(req, _res, next) {
  try {
    const authorization = req.headers.authorization || '';
    const [scheme, token] = authorization.split(' ');

    if (scheme !== 'Bearer' || !token) {
      const error = new Error('Token autentikasi diperlukan');
      error.status = 401;
      throw error;
    }

    const claims = verifyAccessToken(token);
    const currentUser = await getCurrentUserProfile(claims.sub);

    req.user = {
      ...claims,
      ...currentUser,
      sub: String(claims.sub),
    };
    req.accessToken = token;
    next();
  } catch (error) {
    error.status = 401;
    next(error);
  }
}