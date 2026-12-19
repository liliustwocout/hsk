// Dùng chung cho test BE: gọi thẳng handler như Vercel/VPS gọi, không cần mở cổng mạng.
export async function call(handler, { method = "GET", body, cookie, origin, query = {}, headers: extra = {} } = {}) {
  const req = { method, body, query, headers: { host: "localhost", ...extra, ...(cookie ? { cookie } : {}), ...(origin ? { origin } : {}) } };
  const headers = {};
  let resolve;
  const done = new Promise(r => (resolve = r));
  const res = {
    statusCode: 200, writableEnded: false,
    setHeader: (k, v) => { headers[k.toLowerCase()] = v; },
    end(txt) { this.writableEnded = true; resolve(txt); },
  };
  await handler(req, res);
  const text = await Promise.race([done, new Promise(r => setTimeout(() => r(""), 50))]);
  const setCookie = headers["set-cookie"];
  return { status: res.statusCode, json: text ? JSON.parse(text) : null, cookie: setCookie ? setCookie.split(";")[0] : null, raw: text };
}
