const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const { NextRequest } = require("next/server");

function load(file, overrides = {}, cache = new Map()) {
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  const source = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  vm.runInNewContext(source, {
    exports, TextDecoder, Response, URL, Date,
    console: { log() {}, error() {} },
    process: { env: { RESEND_API_KEY: "test", CONTACT_TO_EMAIL: "to@example.test", CONTACT_FROM_EMAIL: "from@example.test" } },
    require: id => {
      if (id in overrides) return overrides[id];
      if (id.startsWith("@/lib/")) return load(id.replace("@/", "") + ".ts", overrides, cache);
      if (id.startsWith("@/components/") || id === "next/link") return { __esModule: true, default: id };
      return require(id);
    },
  }, { filename: file });
  return exports;
}

test("real middleware preserves exact migrations, queries, host and slash normalization", () => {
  const { middleware } = load("middleware.ts");
  const cases = [
    ["/hello-world/santa-apps/", "/santa-apps"],
    ["/hello-world/santa-voice-demo", "/santa-voice-demo"],
    ["/santa-message", "/santa-guy-message"],
    ["/contact-santa/", "/contact-santa-guy"],
    ["/hello-world/gone/", "/hello-world/gone"],
  ];
  for (const [path, target] of cases) {
    const response = middleware(new NextRequest(`http://santaguy.co.uk${path}?a=1&b=two`, {
      headers: { host: "santaguy.co.uk", "x-forwarded-proto": "http" },
    }));
    assert.equal(response.status, 301);
    assert.equal(response.headers.get("location"), `https://www.santaguy.co.uk${target}?a=1&b=two`);
  }
});

test("removed legacy content passes middleware to its real 410 handler", async () => {
  const { middleware } = load("middleware.ts");
  for (const path of ["/hello-world", "/hello-world/gone", "/hello-world/santa-apps/unknown"]) {
    const response = middleware(new NextRequest(`https://www.santaguy.co.uk${path}?source=test`, {
      headers: { host: "www.santaguy.co.uk" },
    }));
    assert.equal(response.headers.get("x-middleware-next"), "1");
    const gone = await load("app/hello-world/[[...slug]]/route.ts").GET();
    assert.equal(gone.status, 410);
    assert.match(await gone.text(), /noindex/);
  }
});

function radio() {
  const audios = [], states = [];
  const { RadioPlayback } = load("lib/radioPlayback.ts");
  const player = new RadioPlayback(() => {
    const listeners = new Map();
    let resolve, reject;
    const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
    const audio = {
      volume: 1, paused: false, unloaded: false, listeners, resolve, reject,
      addEventListener: (name, fn) => listeners.set(name, fn),
      removeEventListener: name => listeners.delete(name),
      play: () => promise,
      pause() { this.paused = true; },
      removeAttribute(name) { assert.equal(name, "src"); this.unloaded = true; },
      load() {},
      emit(name) { listeners.get(name)?.(); },
    };
    audios.push(audio);
    return audio;
  }, (playing, loading) => states.push([playing, loading]));
  return { player, audios, states };
}

test("rapid shared toggles cancel pending streams before starting another", async () => {
  const { player, audios, states } = radio();
  player.toggle(0.4);
  const stalePlaying = audios[0].listeners.get("playing");
  player.toggle(0.4);
  assert.equal(audios.length, 1);
  assert.ok(audios[0].paused && audios[0].unloaded);
  player.toggle(0.7);
  assert.equal(audios.length, 2);
  assert.equal(audios[1].volume, 0.7);
  stalePlaying();
  audios[0].reject(new Error("cancelled"));
  await new Promise(setImmediate);
  assert.deepEqual(states.at(-1), [false, true]);
  audios[1].emit("playing");
  assert.deepEqual(states.at(-1), [true, false]);
  player.setVolume(0);
  assert.equal(audios[1].volume, 0);
});

test("stop during connection ignores late events and play completion", async () => {
  const { player, audios, states } = radio();
  player.toggle(1);
  const stalePlaying = audios[0].listeners.get("playing");
  player.stop();
  stalePlaying();
  audios[0].resolve();
  await new Promise(setImmediate);
  assert.deepEqual(states.at(-1), [false, false]);
  assert.ok(audios[0].paused && audios[0].unloaded);
  assert.equal(audios[0].listeners.size, 0);
});

test("radio errors release the stream and allow retry", async () => {
  const { player, audios, states } = radio();
  player.toggle(1);
  audios[0].reject(new Error("network"));
  await new Promise(setImmediate);
  assert.deepEqual(states.at(-1), [false, false]);
  assert.ok(audios[0].unloaded);
  player.toggle(1);
  audios[1].emit("error");
  assert.ok(audios[1].unloaded);
});

const valid = { name: "Test", email: "person@example.test", reason: "Voiceover", message: "A sufficiently detailed test enquiry." };
function contact() {
  const sent = [];
  class Resend { emails = { send: async data => { sent.push(data); return { data: { id: "fake" } }; } }; }
  return { post: load("app/api/contact/route.ts", { resend: { Resend } }).POST, sent };
}
function request(body, headers = {}) {
  return new Request("https://example.test/api/contact", { method: "POST", body, headers });
}

test("contact rejects malformed JSON, non-objects, wrong types and invalid fields without sending", async () => {
  for (const body of ["{", "null", "[]", "42", ...[
    {}, { ...valid, name: {} }, { ...valid, email: 42 }, { ...valid, reason: [] },
    { ...valid, message: true }, { ...valid, website: {} }, { ...valid, name: "  " },
    { ...valid, email: "invalid" }, { ...valid, message: "too short" },
    ...Object.entries({ name: 100, email: 254, reason: 200, message: 5000, website: 200 })
      .map(([key, max]) => ({ ...valid, [key]: "x".repeat(max + 1) })),
  ].map(JSON.stringify)]) {
    const { post, sent } = contact();
    const response = await post(request(body));
    assert.equal(response.status, 400, body.slice(0, 80));
    assert.ok((await response.json()).error);
    assert.equal(sent.length, 0);
  }
});

test("contact caps declared and streamed body sizes", async () => {
  for (const req of [
    request("{}", { "content-length": "30000" }),
    request(JSON.stringify({ ...valid, extra: "x".repeat(25000) })),
    new Request("https://example.test/api/contact", { method: "POST", duplex: "half",
      body: new ReadableStream({ start(controller) {
        controller.enqueue(new Uint8Array(12000));
        controller.enqueue(new Uint8Array(14000));
        controller.close();
      } }),
    }),
  ]) {
    const { post, sent } = contact();
    assert.equal((await post(req)).status, 413);
    assert.equal(sent.length, 0);
  }
});

test("valid contact sends via mock only, escapes HTML, retains honeypot and rate limit", async () => {
  const { post, sent } = contact();
  const response = await post(request(JSON.stringify({ ...valid, name: " <Test> " })));
  assert.equal(response.status, 200);
  assert.match(sent[0].html, /&lt;Test&gt;/);
  assert.equal(sent[0].replyTo, valid.email);
  assert.equal((await post(request(JSON.stringify({ ...valid, website: "bot" })))).status, 200);
  assert.equal(sent.length, 1);
  for (let i = 0; i < 3; i++) await post(request("{}"));
  assert.equal((await post(request(JSON.stringify(valid)))).status, 429);
  assert.equal(sent.length, 1);
});

test("limiter evicts all expired keys at the exact window boundary", () => {
  let now = 0;
  const { ContactRateLimiter } = load("lib/contactInput.ts");
  const limiter = new ContactRateLimiter(() => now);
  for (let i = 0; i < 5; i++) assert.equal(limiter.isLimited("one"), false);
  assert.equal(limiter.isLimited("one"), true);
  limiter.isLimited("two");
  now = 3600000;
  assert.equal(limiter.isLimited("three"), false);
  assert.equal(limiter.size, 1);
});

test("public pages retain social images and truthful text-alert metadata/schema", () => {
  const pages = load("app/sitemap.ts").default();
  for (const { url } of pages) {
    const path = new URL(url).pathname;
    const metadata = load(`app${path === "/" ? "" : path}/page.tsx`).metadata;
    for (const key of ["openGraph", "twitter"]) {
      if (!metadata[key]) continue; // Root layout is inherited when the field is absent.
      assert.ok(metadata[key].images?.length, `${path} ${key}`);
      for (const image of metadata[key].images) {
        const src = typeof image === "string" ? image : image.url;
        assert.ok(fs.existsSync("public" + new URL(src, "https://www.santaguy.co.uk").pathname));
      }
    }
  }
  const page = load("app/santa-text-alerts/page.tsx");
  assert.match(page.metadata.description, /currently unavailable/);
  const tree = JSON.stringify(page.default());
  assert.doesNotMatch(tree, /Sign up|Download and set|available.*shortly|Coming Soon|Simple download/);
  assert.match(tree, /WebPage/);
  assert.match(tree, /not an SMS signup/);
  assert.match(fs.readFileSync("components/DownloadCard.tsx", "utf8"), /<h3 /);
});
