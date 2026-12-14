import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";
import RouterApp from "../RouterApp";

const preloadPattern = /<link\b[^>]*\brel="preload"[^>]*>/gi;

export function renderPublicPage(pathname: string): { body: string; headLinks: string } {
  const html = renderToString(
    <StrictMode>
      <MemoryRouter initialEntries={[pathname]}>
        <AuthProvider>
          <RouterApp />
        </AuthProvider>
      </MemoryRouter>
    </StrictMode>,
  );
  const links = html.match(preloadPattern) ?? [];
  const body = html.replace(preloadPattern, "");
  if (!body.includes("<h1")) throw new Error(`Public page ${pathname} prerendered without a heading`);
  if (body.includes("Loading page")) throw new Error(`Public page ${pathname} prerendered a loading fallback`);
  if (/rel="preload"/i.test(body)) throw new Error(`Public page ${pathname} left a preload inside the React root`);
  return { body, headLinks: links.join("") };
}
