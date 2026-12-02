import { NextResponse, type NextRequest } from "next/server";

/**
 * Primer filtro: sin cookie de sesión, a la pantalla de entrada.
 * La comprobación real de la sesión se hace en el servidor (layout, acciones y descargas).
 */
const PUBLICAS = ["/entrar", "/configuracion-inicial"];

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (PUBLICAS.some((p) => pathname === p || pathname.startsWith(p + "/"))) return NextResponse.next();
  if (req.cookies.has("rrss_sesion")) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = "/entrar";
  url.search = pathname === "/" ? "" : `?volver=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
