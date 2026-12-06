import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT_DIR = process.cwd();
const DIST_DIR = path.resolve(ROOT_DIR, "dist");
const SSR_DIR = path.resolve(ROOT_DIR, "dist-ssr");
const BASE_URL = "https://kotekwema.com";

const STATIC_ROUTES = [
  "/",
  "/expertise/architecture",
  "/expertise/climate",
  "/expertise/engineering",
  "/expertise/interiors",
  "/expertise/technology",
  "/expertise/urban",
  "/projects/all",
  "/projects/residential",
  "/projects/commercial",
  "/projects/cultural",
  "/projects/mixed-use",
  "/studio/about",
  "/studio/history",
  "/studio/process",
  "/studio/studios",
  "/studio/awards",
  "/people/leadership",
  "/people/architects",
  "/news/announcements",
  "/news/news-awards",
  "/careers/positions",
  "/careers/life",
  "/careers/application",
  "/careers/benefits",
  "/contact/nairobi",
  "/contact/consultation",
  "/contact/inquiry",
  "/contact/project",
];

const NOINDEX_ROUTES = [
  {
    route: "/admin",
    title: "Admin Dashboard | Kote Kwema",
    description: "Restricted administration dashboard.",
  },
  {
    route: "/admin/login",
    title: "Admin Login | Kote Kwema",
    description: "Restricted administration login.",
  },
];

function loadEnvFile() {
  const envPath = path.resolve(ROOT_DIR, ".env");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf-8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function parseFirestoreValue(value) {
  if (!value || typeof value !== "object") return undefined;
  if ("stringValue" in value) return value.stringValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return Number(value.doubleValue);
  if ("booleanValue" in value) return Boolean(value.booleanValue);
  if ("timestampValue" in value) return Date.parse(value.timestampValue) || undefined;
  if ("nullValue" in value) return null;
  if ("arrayValue" in value) {
    const values = value.arrayValue?.values || [];
    return values.map(parseFirestoreValue).filter((v) => v !== undefined);
  }
  if ("mapValue" in value) {
    const out = {};
    const fields = value.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = parseFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

async function fetchCollection(projectId, apiKey, collectionName) {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents/${encodeURIComponent(collectionName)}?pageSize=100&key=${encodeURIComponent(
    apiKey
  )}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Firestore REST ${collectionName} returned ${res.status}`);
  }
  const json = await res.json();
  const docs = Array.isArray(json.documents) ? json.documents : [];
  return docs.map((doc) => {
    const id = doc.name.split("/").pop();
    const parsed = { id };
    for (const [k, v] of Object.entries(doc.fields || {})) {
      parsed[k] = parseFirestoreValue(v);
    }
    return parsed;
  });
}

async function fetchInitialSiteData() {
  const projectId = process.env.VITE_FIREBASE_PROJECT_ID;
  const apiKey = process.env.VITE_FIREBASE_API_KEY;
  if (!projectId || !apiKey) {
    console.log("[prerender] Firebase env vars not set; pre-rendering static routes only.");
    return undefined;
  }

  try {
    const [rawProperties, rawNews, rawTeam] = await Promise.all([
      fetchCollection(projectId, apiKey, "properties").catch(() => []),
      fetchCollection(projectId, apiKey, "news").catch(() => []),
      fetchCollection(projectId, apiKey, "teamMembers").catch(() => []),
    ]);

    const properties = rawProperties
      .map((p) => ({
        id: p.id,
        title: p.title ?? "",
        description: p.description ?? "",
        category: p.category ?? "",
        location: p.location ?? "",
        price: typeof p.price === "number" ? p.price : undefined,
        bedrooms: typeof p.bedrooms === "number" ? p.bedrooms : undefined,
        bathrooms: typeof p.bathrooms === "number" ? p.bathrooms : undefined,
        area: typeof p.area === "number" ? p.area : undefined,
        images: Array.isArray(p.images) ? p.images : [],
        team: Array.isArray(p.team) ? p.team : undefined,
        consultants: Array.isArray(p.consultants) ? p.consultants : undefined,
        createdAtMs: typeof p.createdAt === "number" ? p.createdAt : undefined,
      }))
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));

    const news = rawNews
      .filter((n) => n.published === true)
      .map((n) => ({
        id: n.id,
        title: n.title ?? "",
        summary: n.summary ?? "",
        content: n.content ?? "",
        author: n.author,
        category: n.category,
        imageUrl: n.imageUrl,
        published: true,
        publishedDateMs: typeof n.publishedDate === "number" ? n.publishedDate : undefined,
        createdAtMs: typeof n.createdAt === "number" ? n.createdAt : undefined,
      }))
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));

    const teamMembers = rawTeam
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((m) => ({
        name: m.name ?? "",
        role: m.role ?? "",
        bio: m.bio ?? "",
        image:
          m.imageUrl ||
          "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=500&fit=crop&q=80",
      }));

    console.log(
      `[prerender] Loaded ${properties.length} properties, ${news.length} news articles, ${teamMembers.length} team members from Firestore.`
    );

    return { properties, news, teamMembers };
  } catch (err) {
    console.warn("[prerender] Failed to fetch Firestore data, continuing with static routes:", err.message);
    return undefined;
  }
}

function escapeHtmlAttr(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlText(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function replaceOrInsertMeta(html, attrName, attrValue, content) {
  const escaped = escapeHtmlAttr(content);
  const regex = new RegExp(`<meta\\s+[^>]*${attrName}=["']${attrValue}["'][^>]*>`, "i");
  const tag = `<meta ${attrName}="${attrValue}" content="${escaped}" />`;
  if (regex.test(html)) {
    return html.replace(regex, tag);
  }
  return html.replace("</head>", `    ${tag}\n  </head>`);
}

function applyHeadAndBody(template, route, appHtml, head, initialData) {
  let html = template;
  const canonicalUrl = head.url || (route === "/" ? BASE_URL : `${BASE_URL}${route}`);

  if (head.title) {
    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlText(head.title)}</title>`);
    html = replaceOrInsertMeta(html, "property", "og:title", head.title);
    html = replaceOrInsertMeta(html, "name", "twitter:title", head.title);
  }

  if (head.description) {
    html = replaceOrInsertMeta(html, "name", "description", head.description);
    html = replaceOrInsertMeta(html, "property", "og:description", head.description);
    html = replaceOrInsertMeta(html, "name", "twitter:description", head.description);
  }

  if (head.keywords) {
    html = replaceOrInsertMeta(html, "name", "keywords", head.keywords);
  }

  if (head.image) {
    html = replaceOrInsertMeta(html, "property", "og:image", head.image);
    html = replaceOrInsertMeta(html, "name", "twitter:image", head.image);
  }

  if (head.type) {
    html = replaceOrInsertMeta(html, "property", "og:type", head.type);
  }

  if (head.robots) {
    html = replaceOrInsertMeta(html, "name", "robots", head.robots);
  }

  html = replaceOrInsertMeta(html, "property", "og:url", canonicalUrl);

  const canonicalRegex = /<link\s+[^>]*rel=["']canonical["'][^>]*>/i;
  const canonicalTag = `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`;
  if (canonicalRegex.test(html)) {
    html = html.replace(canonicalRegex, canonicalTag);
  } else {
    html = html.replace("</head>", `    ${canonicalTag}\n  </head>`);
  }

  if (Array.isArray(head.structuredData) && head.structuredData.length > 0) {
    const ldScripts = head.structuredData
      .map(
        (item) =>
          `<script data-ssr-ld="true" type="application/ld+json">${JSON.stringify(item).replace(
            /</g,
            "\\u003c"
          )}</script>`
      )
      .join("\n    ");
    html = html.replace("</head>", `    ${ldScripts}\n  </head>`);
  }

  if (initialData) {
    const serialized = JSON.stringify(initialData).replace(/</g, "\\u003c");
    html = html.replace(
      "</body>",
      `  <script id="__INITIAL_DATA__">window.__INITIAL_DATA__=${serialized};</script>\n  </body>`
    );
  }

  html = html.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);
  return html;
}

function generateSitemap(routes) {
  const today = new Date().toISOString().split("T")[0];
  const urls = routes
    .map((route) => {
      const loc = route === "/" ? `${BASE_URL}/` : `${BASE_URL}${route}`;
      const priority = route === "/" ? "1.0" : route.startsWith("/projects/") ? "0.8" : "0.7";
      return `  <url>\n    <loc>${escapeHtmlText(loc)}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${priority}</priority>\n  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

async function main() {
  loadEnvFile();

  const templatePath = path.join(DIST_DIR, "index.html");
  if (!fs.existsSync(templatePath)) {
    throw new Error("dist/index.html not found. Run `vite build` first.");
  }
  const template = fs.readFileSync(templatePath, "utf-8");

  const entryCandidates = ["entry-server.js", "entry-server.mjs"];
  const entryFile = entryCandidates
    .map((f) => path.join(SSR_DIR, f))
    .find((p) => fs.existsSync(p));

  if (!entryFile) {
    throw new Error("SSR bundle not found in dist-ssr/. Run `vite build --ssr src/entry-server.tsx --outDir dist-ssr` first.");
  }

  const { render } = await import(pathToFileURL(entryFile).href);
  const initialData = await fetchInitialSiteData();

  const projectRoutes = (initialData?.properties || []).map((p) => `/projects/project/${p.id}`);
  const publicRoutes = [...STATIC_ROUTES, ...projectRoutes];

  for (const route of publicRoutes) {
    const { html: appHtml, head } = render(route, initialData);
    const fullHtml = applyHeadAndBody(template, route, appHtml, head, initialData);

    const outPath =
      route === "/"
        ? path.join(DIST_DIR, "index.html")
        : path.join(DIST_DIR, route.replace(/^\//, ""), "index.html");

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, fullHtml, "utf-8");
  }

  for (const { route, title, description } of NOINDEX_ROUTES) {
    const fullHtml = applyHeadAndBody(
      template,
      route,
      "",
      {
        title,
        description,
        robots: "noindex, nofollow",
        structuredData: [],
      },
      undefined
    );
    const outPath = path.join(DIST_DIR, route.replace(/^\//, ""), "index.html");
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, fullHtml, "utf-8");
  }

  const sitemapXml = generateSitemap(publicRoutes);
  fs.writeFileSync(path.join(DIST_DIR, "sitemap.xml"), sitemapXml, "utf-8");

  fs.rmSync(SSR_DIR, { recursive: true, force: true });

  console.log(
    `[prerender] Pre-rendered ${publicRoutes.length} public routes (+${NOINDEX_ROUTES.length} noindex admin routes) and generated dist/sitemap.xml.`
  );
}

main().catch((err) => {
  console.error("[prerender] Error:", err);
  process.exit(1);
});
