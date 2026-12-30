const catalog = require("../lib/catalog");

const textTools = {
  "base64-encode": (v) => Buffer.from(String(v ?? ""), "utf8").toString("base64"),
  "base64-decode": (v) => Buffer.from(String(v ?? ""), "base64").toString("utf8"),
  "url-encode": (v) => encodeURIComponent(String(v ?? "")),
  "url-decode": (v) => decodeURIComponent(String(v ?? "")),
  "uppercase": (v) => String(v ?? "").toUpperCase(),
  "lowercase": (v) => String(v ?? "").toLowerCase(),
  "title-case": (v) => String(v ?? "").toLowerCase().replace(/\b\w/g, c => c.toUpperCase()),
  "reverse": (v) => [...String(v ?? "")].reverse().join(""),
  "slug": (v) => String(v ?? "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
  "word-count": (v) => String(v ?? "").trim() ? String(v).trim().split(/\s+/).length : 0,
  "char-count": (v) => [...String(v ?? "")].length,
  "remove-space": (v) => String(v ?? "").replace(/\s+/g, ""),
  "remove-duplicate-lines": (v) => [...new Set(String(v ?? "").split(/\r?\n/))].join("\n"),
  "sort-lines": (v) => String(v ?? "").split(/\r?\n/).sort((a,b) => a.localeCompare(b)).join("\n"),
  "randomize-lines": (v) => {
    const a = String(v ?? "").split(/\r?\n");
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.join("\n");
  },
  "json-format": (v) => JSON.stringify(JSON.parse(String(v ?? "")), null, 2),
  "json-minify": (v) => JSON.stringify(JSON.parse(String(v ?? "")))
};

function send(res, status, payload) {
  return res.status(status).json(payload);
}
function getInput(req) {
  return { ...(req.query || {}), ...(req.body && typeof req.body === "object" ? req.body : {}) };
}

module.exports = (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", process.env.CORS_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-api-key, Authorization");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (!["GET", "POST"].includes(req.method)) {
    return send(res, 405, { status: false, message: "Method not allowed. Use GET or POST." });
  }

  const requiredKey = process.env.ZENFRIX_API_KEY;
  if (requiredKey && req.headers["x-api-key"] !== requiredKey) {
    return send(res, 401, { status: false, message: "Invalid or missing API key." });
  }

  const parts = (req.query.path || []).map(s => String(s).toLowerCase());
  const route = "/" + parts.join("/");
  const input = getInput(req);

  if (route === "/" || route === "/index") {
    return send(res, 200, {
      status: true, name: "ZENFRIX REST API", version: "1.0.0",
      developers: ["Kaizen", "Febzz"], totalEndpoints: catalog.length,
      message: "Welcome to ZENFRIX API", docs: "/api/docs"
    });
  }
  if (route === "/health") {
    return send(res, 200, { status: true, service: "ZENFRIX REST API", uptime: process.uptime(), timestamp: new Date().toISOString() });
  }
  if (route === "/endpoints") {
    const category = String(input.category || "").toLowerCase();
    const list = category ? catalog.filter(x => x.category === category) : catalog;
    return send(res, 200, { status: true, total: list.length, endpoints: list });
  }
  if (route === "/docs") {
    return send(res, 200, {
      status: true, title: "ZENFRIX REST API Documentation",
      developers: ["Kaizen", "Febzz"], totalEndpoints: catalog.length,
      baseUrl: "https://YOUR-PROJECT.vercel.app/api",
      authentication: "Optional x-api-key header; configure ZENFRIX_API_KEY in Vercel Environment Variables.",
      usage: "GET /api/endpoints or POST /api/text/base64-encode with JSON body {\"text\":\"Hello\"}",
      note: "Some listed integrations require provider credentials and must be configured before they can return live data."
    });
  }

  const category = parts[0];
  const name = parts.slice(1).join("/");
  const found = catalog.find(x => x.category === category && x.name === name);
  if (!found) return send(res, 404, { status: false, message: "Endpoint not found.", docs: "/api/endpoints" });

  if (category === "text" && textTools[name]) {
    try {
      const value = input.text ?? input.value ?? "";
      const result = textTools[name](value);
      return send(res, 200, { status: true, endpoint: found.path, result });
    } catch (e) {
      return send(res, 400, { status: false, endpoint: found.path, message: "Invalid input.", error: e.message });
    }
  }

  if (category === "utility" && name === "calculator") {
    const a = Number(input.a), b = Number(input.b), op = String(input.op || "add");
    if (!Number.isFinite(a) || !Number.isFinite(b)) return send(res, 400, { status: false, message: "a and b must be numbers." });
    const operations = { add: a+b, subtract: a-b, multiply: a*b, divide: b === 0 ? null : a/b };
    if (!(op in operations)) return send(res, 400, { status: false, message: "Supported op: add, subtract, multiply, divide." });
    if (op === "divide" && b === 0) return send(res, 400, { status: false, message: "Cannot divide by zero." });
    return send(res, 200, { status: true, result: operations[op] });
  }

  if (category === "utility" && name === "percentage") {
    const value = Number(input.value), total = Number(input.total);
    if (!Number.isFinite(value) || !Number.isFinite(total) || total === 0) return send(res, 400, { status: false, message: "Provide numeric value and non-zero total." });
    return send(res, 200, { status: true, result: value / total * 100 });
  }

  if (category === "utility" && name === "random-number") {
    const min = Number(input.min ?? 1), max = Number(input.max ?? 100);
    if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) return send(res, 400, { status: false, message: "min/max must be valid integers." });
    return send(res, 200, { status: true, result: Math.floor(Math.random() * (max - min + 1)) + min });
  }

  if (category === "utility" && name === "timestamp") {
    const date = input.date ? new Date(input.date) : new Date();
    if (Number.isNaN(date.getTime())) return send(res, 400, { status: false, message: "Invalid date." });
    return send(res, 200, { status: true, iso: date.toISOString(), unix: Math.floor(date.getTime()/1000), milliseconds: date.getTime() });
  }

  if (category === "utility" && name === "unix-time") {
    return send(res, 200, { status: true, unix: Math.floor(Date.now()/1000), milliseconds: Date.now() });
  }

  if (category === "encoding" && name === "rot13") {
    const value = String(input.text ?? input.value ?? "");
    const result = value.replace(/[a-zA-Z]/g, c => String.fromCharCode(c.charCodeAt(0) + (c.toLowerCase() <= "m" ? 13 : -13)));
    return send(res, 200, { status: true, result });
  }

  if (category === "validation" && name === "email") {
    const value = String(input.email || "");
    return send(res, 200, { status: true, valid: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) });
  }
  if (category === "validation" && name === "url") {
    try { new URL(String(input.url)); return send(res, 200, { status: true, valid: true }); }
    catch { return send(res, 200, { status: true, valid: false }); }
  }

  return send(res, 501, {
    status: false,
    endpoint: found.path,
    message: "Endpoint catalogued but provider integration is not configured yet.",
    required: "Implement the provider adapter and add its credentials as Vercel Environment Variables.",
    developers: ["Kaizen", "Febzz"]
  });
};
