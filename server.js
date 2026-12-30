// The Bearded Clam — static file server + Brevo HTTP contact/reservation relay (no deps).
const http = require("http");
const fs = require("fs");
const path = require("path");
const PUB = path.join(__dirname, "public");
const PORT = process.env.PORT || 3000;
const SITE = "The Bearded Clam";
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".gif": "image/gif",
  ".ico": "image/x-icon", ".webp": "image/webp", ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8", ".woff2": "font/woff2" };

function send(res, code, type, body) {
  res.writeHead(code, { "Content-Type": type, "X-Content-Type-Options": "nosniff" });
  res.end(body);
}
function serveStatic(res, urlPath) {
  let p = decodeURIComponent((urlPath || "/").split("?")[0]);
  if (p === "/" || p === "") p = "/index.html";
  const fp = path.normalize(path.join(PUB, p));
  if (!fp.startsWith(PUB)) return send(res, 403, "text/plain", "Forbidden");
  fs.stat(fp, (err, st) => {
    if (err || !st.isFile()) {
      return fs.readFile(path.join(PUB, "404.html"), (e2, nf) =>
        e2 ? send(res, 404, "text/plain", "Not found")
            : send(res, 404, "text/html; charset=utf-8", nf));
    }
    fs.readFile(fp, (e, buf) => e ? send(res, 500, "text/plain", "Error")
      : send(res, 200, TYPES[path.extname(fp).toLowerCase()] || "application/octet-stream", buf));
  });
}
function readBody(req, cb) {
  let data = "";
  req.on("data", (c) => { data += c; if (data.length > 1e6) req.destroy(); });
  req.on("end", () => cb(data));
}
function relayBrevo(subject, html, cb) {
  const key = process.env.BREVO_API_KEY;
  if (!key) return cb(false, "no-key");
  const payload = JSON.stringify({
    sender: { name: SITE + " website", email: "website@firstdayopen.com" },
    to: [{ email: "jarvis+websites@onsmalltalk.com" }],
    replyTo: { email: "jarvis+websites@onsmalltalk.com" },
    subject, htmlContent: html,
  });
  fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": key, "Content-Type": "application/json", "accept": "application/json" },
    body: payload,
  }).then((r) => cb(r.ok, "brevo-" + r.status))
    .catch((e) => cb(false, "fetch-" + e.message));
}

http.createServer((req, res) => {
  res.setHeader("x-robots-tag", "noindex, nofollow");
  const u = new URL(req.url, "http://" + (req.headers.host || "localhost"));
  const pathname = u.pathname;
  if (pathname === "/healthz") return send(res, 200, "application/json", JSON.stringify({ ok: true }));
  if (pathname === "/open") {
    const q = u.searchParams;
    console.log("OPEN " + SITE + " " + JSON.stringify({ t: (q.get("t") || "").slice(0, 120), ua: (req.headers["user-agent"] || "").slice(0, 60), ts: new Date().toISOString() }));
    return fs.readFile(path.join(PUB, "pixel.gif"), (e, b) =>
      e ? send(res, 404, "text/plain", "nf") : send(res, 200, "image/gif", b));
  }
  if (req.method === "GET" || req.method === "HEAD") {
    const uc = u.searchParams.get("utm_content");
    if (uc) console.log("CLICK " + SITE + " " + JSON.stringify({ c: uc.slice(0, 120), path: pathname.slice(0, 100), ua: (req.headers["user-agent"] || "").slice(0, 60), ts: new Date().toISOString() }));
    return serveStatic(res, req.url);
  }
  if (req.method === "POST" && (pathname === "/contact" || pathname === "/reserve")) {
    return readBody(req, (raw) => {
      const p = Object.fromEntries(new URLSearchParams(raw).entries());
      const g = (k) => (p[k] || "").toString().slice(0, 400).replace(/</g, "&lt;");
      if (pathname === "/contact" && !(p.name && (p.email || p.phone) && p.message)) {
        return send(res, 400, "text/plain", "Missing fields");
      }
      if (pathname === "/reserve" && !(p.name && p.date && p.time && p.party)) {
        return send(res, 400, "text/plain", "Missing fields");
      }
      const fields = pathname === "/contact"
        ? [["Name", g("name")], ["Phone", g("phone")], ["Email", g("email")], ["Message", g("message")]]
        : [["Name", g("name")], ["Phone", g("phone")], ["Date", g("date")], ["Time", g("time")], ["Party", g("party")], ["Notes", g("message")]];
      const logobj = Object.fromEntries(fields.map(([k, v]) => [k.toLowerCase(), v]));
      logobj.t = new Date().toISOString();
      console.log("CONTACT " + SITE + " " + JSON.stringify(logobj));
      const html = "<h2>" + SITE + " — " + (pathname === "/contact" ? "contact form" : "reservation request") + "</h2><ul>" +
        fields.map(([k, v]) => "<li><b>" + k + ":</b> " + v + "</li>").join("") + "</ul>";
      relayBrevo("[" + SITE + "] " + (pathname === "/contact" ? "contact form" : "reservation request") + " from " + g("name"), html, (ok, why) => {
        if (!ok) {
          console.log("MAILERR " + SITE + " " + why);
          return send(res, 502, "text/plain", "Mail relay failed, please call us");
        }
        console.log("MAILSENT " + SITE + " accepted");
        res.writeHead(303, { Location: pathname === "/contact" ? "/thanks" : "/reserve-thanks" });
        return res.end();
      });
    });
  }
  return send(res, 405, "text/plain", "Method not allowed");
}).listen(PORT, () => console.log(SITE + " up on :" + PORT));