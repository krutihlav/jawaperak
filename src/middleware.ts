import { defineMiddleware } from 'astro:middleware';

// Bezpečnostní hlavičky pro stránky generované serverem. Statickým souborům
// je přidává public/_headers — hodnoty musí zůstat stejné na obou místech.
export const onRequest = defineMiddleware(async (_context, next) => {
  const odpoved = await next();
  odpoved.headers.set('X-Content-Type-Options', 'nosniff');
  odpoved.headers.set('X-Frame-Options', 'DENY');
  odpoved.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  odpoved.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  return odpoved;
});
