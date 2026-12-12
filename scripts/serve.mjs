import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("../docs", import.meta.url)));
const port = Number(process.argv[2] || 7790);
const mime = {
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  json: "application/json; charset=utf-8",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  mp4: "video/mp4",
  webm: "video/webm",
};

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
    const requested = resolve(root, "." + pathname);
    if (requested !== root && !requested.startsWith(root + sep)) {
      response.writeHead(404).end();
      return;
    }
    const file = pathname.endsWith("/") ? resolve(requested, "index.html") : requested;
    const info = await stat(file);
    if (!info.isFile()) {
      response.writeHead(404).end();
      return;
    }
    const ext = file.split(".").at(-1).toLowerCase();
    const contentType = mime[ext] || "application/octet-stream";
    const isMedia = /^(png|jpe?g|gif|webp|svg|mp4|webm)$/.test(ext);
    const cacheControl = isMedia ? "public, max-age=3600" : "no-store";
    const total = info.size;
    const range = request.headers.range;
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      if (m) {
        const start = m[1] === "" ? Math.max(0, total - Number(m[2])) : Number(m[1]);
        const end = m[2] === "" || m[1] === "" ? total - 1 : Math.min(total - 1, Number(m[2]));
        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
          response.writeHead(416, { "Content-Range": `bytes */${total}` }).end();
          return;
        }
        response.writeHead(206, {
          "Content-Type": contentType,
          "Content-Range": `bytes ${start}-${end}/${total}`,
          "Accept-Ranges": "bytes",
          "Content-Length": end - start + 1,
          "Cache-Control": cacheControl,
        });
        createReadStream(file, { start, end }).pipe(response);
        return;
      }
    }
    response.writeHead(200, {
      "Content-Type": contentType,
      "Accept-Ranges": "bytes",
      "Content-Length": total,
      "Cache-Control": cacheControl,
    });
    createReadStream(file).pipe(response);
  } catch {
    response.writeHead(404).end();
  }
});

server.listen(port, "127.0.0.1", () => console.log("评审预览 http://127.0.0.1:" + server.address().port + "/"));
