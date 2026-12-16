/**
 * Smoke checks for the running menu app.
 * Usage: npm run smoke            (defaults to http://localhost:3000)
 *        BASE_URL=... npm run smoke
 */
const BASE = (process.env.BASE_URL || "http://localhost:3000").replace(/\/+$/, "");

let pass = 0;
let fail = 0;

function check(name, ok, detail = "") {
  if (ok) {
    pass += 1;
    console.log(`  ok   ${name}`);
  } else {
    fail += 1;
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function get(path) {
  const res = await fetch(`${BASE}${path}`, { redirect: "manual" });
  const body = await res.text();
  return { res, body };
}

console.log(`\nSmoke test → ${BASE}\n`);

// 1. Menu page
{
  const { res, body } = await get("/");
  check("menu responds 200", res.status === 200, `status ${res.status}`);
  check("menu is Persian + RTL", body.includes('lang="fa"') && body.includes('dir="rtl"'));
  check("menu renders the full menu", body.includes("منوی کامل"));
  check("menu renders dishes", body.includes("کباب کوبیده دوقلو"));
}

// 2. Table deep link
{
  const { body } = await get("/?t=7");
  check("table number reaches the menu", /میز[\s\S]{0,16}۷/.test(body));
}

// 3. Admin guard
{
  const { res } = await get("/admin");
  const location = res.headers.get("location") || "";
  check(
    "guest is sent to login",
    res.status >= 300 && res.status < 400 && location.includes("/admin/login"),
    `${res.status} ${location}`
  );

  const login = await get("/admin/login");
  check("login page renders", login.res.status === 200 && login.body.includes("ورود به پنل"));

  const wrong = await fetch(`${BASE}/admin/login`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "password=definitely-wrong",
    redirect: "manual",
  });
  check("bad password sets no session", !wrong.headers.get("set-cookie"));
}

// 4. QR endpoint
{
  const png = await fetch(`${BASE}/api/qr?size=320`);
  const type = png.headers.get("content-type") || "";
  const buf = Buffer.from(await png.arrayBuffer());
  check("QR png responds", png.status === 200 && type === "image/png", type);
  check("QR png is a real image", buf.length > 400 && buf.subarray(1, 4).toString() === "PNG");

  const svg = await get("/api/qr?format=svg&t=3");
  check("QR svg responds", svg.res.status === 200 && svg.body.includes("<svg"));
}

// 5. PWA + static assets
{
  const manifest = await get("/manifest.webmanifest");
  check("manifest responds", manifest.res.status === 200 && manifest.body.includes("name"));

  for (const [path, label] of [
    ["/fonts/Vazirmatn.woff2", "font"],
    ["/brand.svg", "brand mark"],
    ["/uploads/koobideh.webp", "dish photo"],
  ]) {
    const res = await fetch(`${BASE}${path}`, { method: "HEAD" });
    check(`${label} is served`, res.status === 200);
  }
}

// 6. Analytics endpoint
{
  const res = await fetch(`${BASE}/api/track`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind: "view", productId: null }),
  });
  check("track endpoint accepts events", res.status < 400, `status ${res.status}`);
}

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail === 0 ? 0 : 1);
