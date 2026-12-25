import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
if (existsSync(resolve(root, ".env")) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(resolve(root, ".env"));
}

const publicFiles = new Set([
  "/",
  "/index.html",
  "/disclaimer.html",
  "/terms.html",
  "/privacy.html",
  "/sw.js",
]);

const apiRoutes = new Map([
  ["/api/brief", "./app/api/brief/route.ts"],
  ["/api/institutions", "./app/api/institutions/route.ts"],
  ["/api/news", "./app/api/news/route.ts"],
  ["/api/macro", "./app/api/macro/route.ts"],
]);

const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

const server = createServer(async (request, response) => {
  const requestUrl = new URL(request.url || "/", "http://localhost");
  const routePath = apiRoutes.get(requestUrl.pathname);
  if (request.method === "GET" && routePath) {
    try {
      const { GET } = await import(routePath);
      const result = await GET(new Request(requestUrl));
      response.writeHead(result.status, Object.fromEntries(result.headers.entries()));
      response.end(await result.text());
    } catch (error) {
      console.error(`${requestUrl.pathname} request failed:`, error);
      response.writeHead(500, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      response.end(JSON.stringify({ error: "API route failed to initialize." }));
    }
    return;
  }
  if (request.method === "GET" && requestUrl.pathname === "/api/brief") {
    try {
      const { GET } = await import("./app/api/brief/route.ts");
      const result = await GET();
      response.writeHead(result.status, Object.fromEntries(result.headers.entries()));
      response.end(await result.text());
    } catch (error) {
      console.error("Market brief request failed:", error);
      response.writeHead(500, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      response.end(JSON.stringify({ error: "Market brief failed to load." }));
    }
    return;
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end("Method not allowed");
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(requestUrl.pathname);
  } catch {
    response.writeHead(400);
    response.end("Bad request");
    return;
  }
  if (!publicFiles.has(pathname)) {
    response.writeHead(404);
    response.end("Not found");
    return;
  }
  if (pathname === "/") pathname = "/index.html";
  const file = resolve(root, `.${pathname}`);
  if (file !== root && !file.startsWith(root + sep)) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }
  try {
    if (!statSync(file).isFile()) throw new Error("Not a file");
  } catch {
    response.writeHead(404);
    response.end("Not found");
    return;
  }
  response.writeHead(200, {
    "Content-Type": mimeTypes[extname(file).toLowerCase()] || "application/octet-stream",
    "X-Content-Type-Options": "nosniff",
  });
  if (request.method === "HEAD") response.end();
  else createReadStream(file).pipe(response);
});

const port = Number(process.env.PORT || 4173);
server.listen(port, "127.0.0.1", () => {
  console.log(`SoloxEmpire server listening at http://127.0.0.1:${port}`);
});
