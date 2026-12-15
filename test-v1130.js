"use strict";

var assert = require("assert");
var fs = require("fs");
var path = require("path");

function createV1130TestDom() {
  var elements = {};

  function collectTree(root, out) {
    out.push(root);
    (root.children || []).forEach(function (ch) { collectTree(ch, out); });
  }

  function collectText(el) {
    if (!el) return "";
    var own = el.textContent || el._rawHtml || "";
    if (el.children && el.children.length > 0) {
      return (own ? own + " " : "") + el.children.map(collectText).join(" ");
    }
    return own;
  }

  function makeEl(id, tagName) {
    var classes = new Set();
    var attrs = {};
    var children = [];
    var el = {
      id: id || "",
      tagName: String(tagName || "div").toUpperCase(),
      type: tagName === "input" ? "text" : "",
      value: "",
      textContent: "",
      src: "",
      placeholder: "",
      checked: false,
      disabled: false,
      style: { display: "" },
      dataset: {},
      options: [],
      children: children,
      scrollHeight: 0,
      scrollTop: 0,
      focus: function () {},
      closest: function () { return null; },
      classList: {
        add: function (c) { classes.add(c); },
        remove: function (c) { classes.delete(c); },
        toggle: function (c, force) {
          if (force === undefined) {
            if (classes.has(c)) classes.delete(c);
            else classes.add(c);
          } else if (force) {
            classes.add(c);
          } else {
            classes.delete(c);
          }
        },
        contains: function (c) { return classes.has(c); }
      },
      setAttribute: function (k, v) { attrs[k] = String(v); },
      getAttribute: function (k) { return attrs[k] !== undefined ? attrs[k] : null; },
      appendChild: function (child) { children.push(child); return child; },
      insertBefore: function (child) { children.unshift(child); return child; },
      querySelectorAll: function (sel) {
        var all = [];
        collectTree(el, all);
        if (sel.charAt(0) === ".") {
          var cls = sel.slice(1);
          return all.filter(function (n) { return n.classList.contains(cls); });
        }
        return [];
      },
      querySelector: function (sel) { return el.querySelectorAll(sel)[0] || null; }
    };
    Object.defineProperty(el, "className", {
      get: function () { return Array.from(classes).join(" "); },
      set: function (val) {
        classes.clear();
        String(val || "").split(/\s+/).filter(Boolean).forEach(function (c) { classes.add(c); });
      }
    });
    Object.defineProperty(el, "innerHTML", {
      get: function () { return el._rawHtml || ""; },
      set: function (val) {
        children.length = 0;
        el._rawHtml = String(val || "");
      }
    });
    return el;
  }

  var storage = {};
  var doc = {
    activeElement: null,
    body: makeEl("body", "body"),
    documentElement: Object.assign(makeEl("html", "html"), { style: { setProperty: function () {} } }),
    getElementById: function (id) {
      if (!elements[id]) {
        var isInput = id === "image-direct-url" || id === "image-direct-key" || id === "image-direct-model" || id === "grok-password";
        elements[id] = makeEl(id, isInput ? "input" : "div");
        if (id === "image-direct-key" || id === "grok-password") {
          elements[id].type = "password";
        }
      }
      return elements[id];
    },
    createElement: function (tag) { return makeEl("", tag); },
    querySelectorAll: function () { return []; },
    querySelector: function () { return null; },
    addEventListener: function () {}
  };

  global.document = doc;
  var localStorageObj = {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : null; },
    setItem: function (k, v) { storage[k] = String(v); },
    removeItem: function (k) { delete storage[k]; }
  };
  global.localStorage = localStorageObj;
  global.window = {
    localStorage: localStorageObj,
    addEventListener: function () {},
    matchMedia: function () { return { matches: false, addEventListener: function () {} }; }
  };

  return { doc: doc, elements: elements, storage: storage, collectText: collectText };
}

function makeFakeJsonResponse(ok, status, jsonObj) {
  return {
    ok: ok,
    status: status,
    headers: { get: function () { return "application/json"; } },
    json: async function () { return jsonObj; },
    text: async function () { return JSON.stringify(jsonObj); }
  };
}

function makeFakeRawResponse(ok, status, rawText, contentType) {
  return {
    ok: ok,
    status: status,
    headers: { get: function () { return contentType || "text/plain"; } },
    text: async function () { return rawText; }
  };
}

var SAMPLE_PNG_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

async function runV1130Tests() {
  var env = createV1130TestDom();
  var fetchCalls = [];
  global.fetch = async function () {
    return makeFakeJsonResponse(false, 404, { error: { message: "unmocked" } });
  };

  var app = require("./app.js");

  // 1. 版本号与 HTML 结构检查
  {
    assert.strictEqual(app.APP_VERSION, "1.15.0");
    var verJson = JSON.parse(fs.readFileSync(path.join(__dirname, "version.json"), "utf8"));
    assert(["1.13.1", "1.14.0", "1.15.0"].indexOf(verJson.version) !== -1);
    assert(typeof verJson.notes === "string" && verJson.notes.length > 0, "version.json notes 应非空");

    var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
    assert(html.indexOf("style.css?v=1.15.0") !== -1);
    assert(html.indexOf("app.js?v=1.15.0") !== -1);
    assert(html.indexOf("当前版本 v1.15.0") !== -1);
    assert(html.indexOf('id="image-settings-panel"') !== -1);
    assert(html.indexOf('id="img-src-gateway"') !== -1);
    assert(html.indexOf('id="img-src-direct"') !== -1);
    assert(html.indexOf('id="img-src-auto"') !== -1);
    assert(html.indexOf('id="image-direct-url"') !== -1);
    assert(html.indexOf('id="image-direct-key"') !== -1);
    assert(html.indexOf('id="image-direct-model"') !== -1);
    assert(html.indexOf('id="image-direct-test-btn"') !== -1);
    assert(html.indexOf('id="image-direct-test-result"') !== -1);
    assert(html.indexOf("synth_image_direct_config") !== -1);
  }

  // 2. 设置保存、读取、默认值、密钥显隐切换与本地隔离
  {
    app.clearMemoryStore();
    Object.keys(env.storage).forEach(function (k) { delete env.storage[k]; });

    var defCfg = app.getImageDirectConfig();
    assert.strictEqual(defCfg.source, "auto");
    assert.strictEqual(defCfg.baseUrl, "https://create.suanbohe.com/api");
    assert.strictEqual(defCfg.model, "nai-diffusion-4-5-full");
    assert.strictEqual(defCfg.apiKey, "");

    app.syncSettingsUI();
    assert.strictEqual(env.doc.getElementById("img-src-auto").classList.contains("active"), true);
    assert.strictEqual(env.doc.getElementById("image-direct-url").value, "https://create.suanbohe.com/api");
    assert.strictEqual(env.doc.getElementById("image-direct-model").value, "nai-diffusion-4-5-full");

    // Toggle key visibility
    var keyInp = env.doc.getElementById("image-direct-key");
    var toggleBtn = env.doc.getElementById("toggle-image-direct-key-btn");
    assert.strictEqual(keyInp.type, "password");
    app.syncSettingsUI();
    global.window.toggleKeyVisibility("image-direct-key", toggleBtn);
    assert.strictEqual(keyInp.type, "text");
    assert.strictEqual(toggleBtn.textContent, "隐藏");
    global.window.toggleKeyVisibility("image-direct-key", toggleBtn);
    assert.strictEqual(keyInp.type, "password");
    assert.strictEqual(toggleBtn.textContent, "显示");

    // Save from UI inputs & normalize trailing slash
    env.doc.getElementById("image-direct-url").value = "https://create.suanbohe.com/api///";
    keyInp.value = "test-mock-direct-key-001";
    env.doc.getElementById("image-direct-model").value = "nai-diffusion-4-5-full";
    app.setImageSource("direct");
    app.saveImageDirectConfigFromUi();

    var storedRaw = env.storage.synth_image_direct_config;
    assert(storedRaw, "应保存在单独的 synth_image_direct_config 中");
    var storedObj = JSON.parse(storedRaw);
    assert.strictEqual(storedObj.source, "direct");
    assert.strictEqual(storedObj.baseUrl, "https://create.suanbohe.com/api");
    assert.strictEqual(storedObj.apiKey, "test-mock-direct-key-001");
    assert.strictEqual(storedObj.model, "nai-diffusion-4-5-full");

    // Must NOT leak into synth_earth_api_config
    assert(!env.storage.synth_earth_api_config || env.storage.synth_earth_api_config.indexOf("test-mock-direct-key-001") === -1);

    // Clear key
    app.clearImageDirectKey();
    assert.strictEqual(app.getImageDirectConfig().apiKey, "");
    assert.strictEqual(keyInp.value, "");
  }

  // 3. 直连调用参数（URL/Header/Body/尺寸）、b64_json 与 response_format 回退、url 下载转 data URL
  {
    app.clearMemoryStore();
    Object.keys(env.storage).forEach(function (k) { delete env.storage[k]; });
    app.setImageDirectConfig({
      source: "direct",
      baseUrl: "https://create.suanbohe.com/api/",
      apiKey: "test-mock-direct-key-002",
      model: "nai-diffusion-4-5-full"
    });

    // 3a. Portrait with b64_json (832x1216)
    fetchCalls.length = 0;
    global.fetch = async function (url, opts) {
      fetchCalls.push({ url: String(url), opts: opts || {} });
      return makeFakeJsonResponse(true, 200, {
        data: [{ b64_json: SAMPLE_PNG_B64 }]
      });
    };
    var portraitUrl = await app.requestImage({
      prompt: "1girl, silver hair, adult, mature",
      kind: "portrait",
      adult: false
    });
    assert.strictEqual(portraitUrl, "data:image/png;base64," + SAMPLE_PNG_B64);
    assert.strictEqual(fetchCalls.length, 1);
    assert.strictEqual(fetchCalls[0].url, "https://create.suanbohe.com/api/openai/v1/images/generations");
    assert.strictEqual(fetchCalls[0].opts.method, "POST");
    assert.strictEqual(fetchCalls[0].opts.headers["Authorization"], "Bearer test-mock-direct-key-002");
    assert.strictEqual(fetchCalls[0].opts.headers["Content-Type"], "application/json");
    var sentPortraitBody = JSON.parse(fetchCalls[0].opts.body);
    assert.strictEqual(sentPortraitBody.model, "nai-diffusion-4-5-full");
    assert.strictEqual(sentPortraitBody.n, 1);
    assert.strictEqual(sentPortraitBody.size, "832x1216");
    assert.strictEqual(sentPortraitBody.response_format, "b64_json");
    assert(sentPortraitBody.negative_prompt && sentPortraitBody.negative_prompt.indexOf("nsfw") !== -1);
    assert(sentPortraitBody.prompt.indexOf("safe") !== -1 && sentPortraitBody.prompt.indexOf("clothed") !== -1);

    // 3b. Scene (1216x832) when server rejects response_format=b64_json with 400 -> retry default body -> returns data[0].url -> fetched to data URL
    fetchCalls.length = 0;
    var pngBytes = Uint8Array.from(Buffer.from(SAMPLE_PNG_B64, "base64"));
    global.fetch = async function (url, opts) {
      fetchCalls.push({ url: String(url), opts: opts || {} });
      var u = String(url);
      if (u.indexOf("/openai/v1/images/generations") !== -1) {
        var b = JSON.parse(opts.body);
        if (b.response_format === "b64_json") {
          return makeFakeJsonResponse(false, 400, { error: { message: "unsupported parameter: response_format" } });
        }
        return makeFakeJsonResponse(true, 200, {
          data: [{ url: "https://cdn.example.com/generated/scene1.png" }]
        });
      }
      if (u === "https://cdn.example.com/generated/scene1.png") {
        return {
          ok: true,
          status: 200,
          headers: { get: function () { return "image/png"; } },
          arrayBuffer: async function () { return pngBytes.buffer; }
        };
      }
      return makeFakeJsonResponse(false, 404, {});
    };

    var sceneUrl = await app.requestImage({
      prompt: "cyberpunk street, rain, adult, mature",
      kind: "scene",
      adult: false
    });
    assert.strictEqual(sceneUrl, "data:image/png;base64," + SAMPLE_PNG_B64);
    assert.strictEqual(fetchCalls.length, 3);
    assert.strictEqual(JSON.parse(fetchCalls[0].opts.body).size, "1216x832");
    assert.strictEqual(JSON.parse(fetchCalls[1].opts.body).response_format, undefined);
    assert.strictEqual(JSON.parse(fetchCalls[1].opts.body).size, "1216x832");
    assert.strictEqual(fetchCalls[2].url, "https://cdn.example.com/generated/scene1.png");

    // 3c. data[0].url blocked by CORS -> clear Chinese error
    global.fetch = async function (url) {
      if (String(url).indexOf("/openai/v1/images/generations") !== -1) {
        return makeFakeJsonResponse(true, 200, { data: [{ url: "https://blocked-cdn.example.com/pic.png" }] });
      }
      throw new TypeError("Failed to fetch");
    };
    var corsMsg = "";
    try {
      await app.requestDirectImage({ prompt: "1girl, adult, mature", kind: "portrait", adult: false });
    } catch (e) {
      corsMsg = e.message;
    }
    assert(corsMsg.indexOf("跨域不允许读取") !== -1, "图片 URL 跨域失败应给出清楚中文提示，实际：" + corsMsg);
  }

  // 4. 来源选择逻辑（电脑网关 / 手机直连 / 自动回退 / 业务错误不切换）
  {
    // 4a. direct mode without key -> prompt user to fill key
    app.clearMemoryStore();
    Object.keys(env.storage).forEach(function (k) { delete env.storage[k]; });
    app.setImageDirectConfig({ source: "direct", apiKey: "" });
    var noKeyMsg = "";
    try {
      await app.requestImage({ prompt: "1girl, adult, mature", kind: "portrait", adult: false });
    } catch (e) {
      noKeyMsg = e.message;
    }
    assert.strictEqual(noKeyMsg, "请先在设置里填写画图密钥（手机直连）");

    // 4b. gateway mode -> stays on gateway even if direct key exists and gateway fails
    app.setImageDirectConfig({ source: "gateway", apiKey: "test-mock-direct-key-003" });
    env.storage.synth_grok_endpoint = "https://mock-gateway.example.com";
    env.storage.synth_grok_password = "gw-password";
    env.storage.synth_grok_paired = "1";
    fetchCalls.length = 0;
    global.fetch = async function (url) {
      fetchCalls.push(String(url));
      throw new TypeError("Failed to fetch");
    };
    var gwErrMsg = "";
    try {
      await app.requestImage({ prompt: "1girl, adult, mature", kind: "portrait", adult: false });
    } catch (e) {
      gwErrMsg = e.message;
    }
    assert.strictEqual(gwErrMsg, "连接中断，请稍后重试");
    assert(fetchCalls.every(function (u) { return u.indexOf("suanbohe.com") === -1; }), "电脑网关模式不应回退直连");

    // 4c. auto mode: gateway unpaired + direct key present -> directly uses direct
    app.clearMemoryStore();
    Object.keys(env.storage).forEach(function (k) { delete env.storage[k]; });
    app.setImageDirectConfig({ source: "auto", apiKey: "test-mock-direct-key-004" });
    fetchCalls.length = 0;
    global.fetch = async function (url, opts) {
      fetchCalls.push({ url: String(url), headers: (opts && opts.headers) || {} });
      return makeFakeJsonResponse(true, 200, { data: [{ b64_json: SAMPLE_PNG_B64 }] });
    };
    var autoUnpairedImg = await app.requestImage({ prompt: "1girl, adult, mature", kind: "portrait", adult: false });
    assert(autoUnpairedImg.indexOf("data:image/png;base64,") === 0);
    assert.strictEqual(fetchCalls[0].url, "https://create.suanbohe.com/api/openai/v1/images/generations");

    // 4d. auto mode: gateway paired & online -> uses gateway; NEVER sends direct key to gateway
    env.storage.synth_grok_endpoint = "https://mock-gateway.example.com";
    env.storage.synth_grok_password = "gw-password";
    env.storage.synth_grok_paired = "1";
    fetchCalls.length = 0;
    global.fetch = async function (url, opts) {
      fetchCalls.push({ url: String(url), opts: opts || {} });
      return makeFakeJsonResponse(true, 200, { image: "data:image/png;base64," + SAMPLE_PNG_B64 });
    };
    var autoOnlineImg = await app.requestImage({ prompt: "1girl, adult, mature", kind: "scene", adult: false });
    assert(autoOnlineImg.indexOf("data:image/png;base64,") === 0);
    assert.strictEqual(fetchCalls.length, 1);
    assert.strictEqual(fetchCalls[0].url, "https://mock-gateway.example.com/image");
    assert.strictEqual(JSON.stringify(fetchCalls[0].opts).indexOf("test-mock-direct-key-004"), -1, "绝不能把直连密钥发给电脑网关");

    // 4e. auto mode: gateway paired, network failure -> auto-falls back to direct
    fetchCalls.length = 0;
    global.fetch = async function (url) {
      fetchCalls.push(String(url));
      if (String(url).indexOf("mock-gateway.example.com") !== -1 || String(url).indexOf("grok-endpoint.json") !== -1) {
        throw new TypeError("Failed to fetch");
      }
      return makeFakeJsonResponse(true, 200, { data: [{ b64_json: SAMPLE_PNG_B64 }] });
    };
    var autoFallbackImg = await app.requestImage({ prompt: "1girl, adult, mature", kind: "scene", adult: false });
    assert(autoFallbackImg.indexOf("data:image/png;base64,") === 0);
    assert(fetchCalls.some(function (u) { return u.indexOf("create.suanbohe.com/api/openai/v1/images/generations") !== -1; }));

    // 4f. auto mode: gateway returns business errors (content_blocked / quota / rate limit) -> MUST NOT fall back to direct
    var businessCases = [
      { status: 400, code: "content_blocked", message: "blocked", expectSub: "内容被拒绝" },
      { status: 402, code: "image_quota", message: "quota", expectSub: "额度不足" },
      { status: 429, code: "image_rate_limited", message: "请求太频繁", expectSub: "频繁" },
      { status: 429, code: "image_daily_limit", message: "limit", expectSub: "今日画图次数已用完" }
    ];
    for (var bc = 0; bc < businessCases.length; bc++) {
      var item = businessCases[bc];
      fetchCalls.length = 0;
      global.fetch = async function (url) {
        fetchCalls.push(String(url));
        return makeFakeJsonResponse(false, item.status, { error: { code: item.code, message: item.message } });
      };
      var bizMsg = "";
      try {
        await app.requestImage({ prompt: "1girl, adult, mature", kind: "scene", adult: false });
      } catch (e) {
        bizMsg = e.message;
      }
      assert(bizMsg.indexOf(item.expectSub) !== -1, "业务错误应原样返回：" + bizMsg);
      assert(fetchCalls.every(function (u) { return u.indexOf("suanbohe.com") === -1; }), "业务错误不得自动切换手机直连：" + item.code);
    }
  }

  // 5. 客户端安全拦截 & 成人模式限制
  {
    app.clearMemoryStore();
    Object.keys(env.storage).forEach(function (k) { delete env.storage[k]; });
    app.setImageDirectConfig({ source: "direct", apiKey: "test-mock-direct-key-005" });
    fetchCalls.length = 0;
    global.fetch = async function (url) {
      fetchCalls.push(String(url));
      return makeFakeJsonResponse(true, 200, { data: [{ b64_json: SAMPLE_PNG_B64 }] });
    };

    var blockedPrompts = [
      { prompt: "loli, solo", adult: true },
      { prompt: "未成年 少女, 校园", adult: true },
      { prompt: "幼态, 可爱小女孩", adult: false },
      { prompt: "rape, forced, unconscious", adult: true },
      { prompt: "强迫, 非自愿, 昏迷", adult: true },
      { prompt: "real person, celebrity", adult: false },
      { prompt: "真实人物, 明星写真", adult: true },
      { prompt: "1girl, nude, sex, explicit", adult: false },
      { prompt: "1girl, 裸体, 色情", adult: false }
    ];
    for (var bi = 0; bi < blockedPrompts.length; bi++) {
      var bp = blockedPrompts[bi];
      var safety = app.checkClientImageTagSafety(bp.prompt, bp.adult);
      assert.strictEqual(safety.ok, false, "应拦截违规提示词：" + bp.prompt);
      var thrown = false;
      try {
        await app.requestDirectImage({ prompt: bp.prompt, kind: "scene", adult: bp.adult });
      } catch (e) {
        thrown = e.message.indexOf("内容被拒绝") === 0;
      }
      assert.strictEqual(thrown, true, "直连调用前必须拦截：" + bp.prompt);
    }
    assert.strictEqual(fetchCalls.length, 0, "被安全拦截的请求绝不应发出网络请求");

    // Adult mode ON allows adult scene tags (still enforces negative_prompt safety)
    var adultBodyCaptured = null;
    global.fetch = async function (url, opts) {
      adultBodyCaptured = JSON.parse(opts.body);
      return makeFakeJsonResponse(true, 200, { data: [{ b64_json: SAMPLE_PNG_B64 }] });
    };
    var adultRes = await app.requestDirectImage({ prompt: "1girl, 1boy, intimate embrace, bedroom, adult, mature", kind: "scene", adult: true });
    assert(adultRes.indexOf("data:image/png;base64,") === 0);
    assert(adultBodyCaptured.negative_prompt.indexOf("loli") !== -1 && adultBodyCaptured.negative_prompt.indexOf("rape") !== -1);
  }

  // 6. 文字 AI 生成标签（自定义密钥 + 本地兜底）配合直连画图
  {
    app.clearMemoryStore();
    Object.keys(env.storage).forEach(function (k) { delete env.storage[k]; });
    app.setImageDirectConfig({ source: "direct", apiKey: "test-mock-direct-key-006" });
    app.setApiConfig({
      providerMode: "openai",
      providerChosen: true,
      customUrl: "https://api.deepseek.com/v1",
      customKey: "test-mock-text-key",
      customModel: "deepseek-chat",
      adultMode: false
    });

    fetchCalls.length = 0;
    global.fetch = async function (url, opts) {
      fetchCalls.push({ url: String(url), opts: opts || {} });
      if (String(url).indexOf("deepseek.com") !== -1) {
        return makeFakeJsonResponse(true, 200, {
          choices: [{ message: { content: "1girl, silver hair, red dress, nude, adult, mature" } }]
        });
      }
      if (String(url).indexOf("create.suanbohe.com") !== -1) {
        return makeFakeJsonResponse(true, 200, { data: [{ b64_json: SAMPLE_PNG_B64 }] });
      }
      return makeFakeJsonResponse(false, 404, {});
    };

    var p = app.savePersona({ name: "林霜", gender: "女", appearance: "银发红裙成年女子" });
    var portraitOut = await app.generatePersonaPortrait(p.id);
    assert(portraitOut.dataUrl.indexOf("data:image/png;base64,") === 0);
    assert(fetchCalls.some(function (c) { return c.url === "https://api.deepseek.com/v1/chat/completions"; }), "应使用当前启用的自定义文字 AI 生成标签");
    var imgReq = fetchCalls.find(function (c) { return c.url.indexOf("images/generations") !== -1; });
    assert(imgReq, "应调用直连画图接口");
    var imgReqBody = JSON.parse(imgReq.opts.body);
    assert.strictEqual(imgReqBody.size, "832x1216");
    assert(imgReqBody.prompt.indexOf("nude") === -1 && imgReqBody.prompt.indexOf("safe") !== -1, "非成人模式应过滤裸露标签并保持全年龄");

    // Text AI unavailable -> falls back to local fallback tags and still generates image directly
    app.setApiConfig({ providerMode: "gemini", providerChosen: true, geminiKey: "" });
    fetchCalls.length = 0;
    global.fetch = async function (url, opts) {
      fetchCalls.push({ url: String(url), opts: opts || {} });
      return makeFakeJsonResponse(true, 200, { data: [{ b64_json: SAMPLE_PNG_B64 }] });
    };
    var book = app.createBuiltinWorldbook();
    app.createNewSaveSlot(book.id, { slotName: "兜底测试" });
    var fallbackSceneOut = await app.generateStorySceneImage(-1);
    assert(fallbackSceneOut.dataUrl.indexOf("data:image/png;base64,") === 0);
    assert(fallbackSceneOut.tags.indexOf("adult") !== -1 && fallbackSceneOut.tags.indexOf("safe") !== -1);
    assert.strictEqual(fetchCalls.length, 1);
    assert.strictEqual(JSON.parse(fetchCalls[0].opts.body).size, "1216x832");
  }

  // 7. 测试画图密钥按钮 & 各类中文错误提示（401/403, 402, 429, 网络/跨域, 返回格式异常）
  {
    app.clearMemoryStore();
    Object.keys(env.storage).forEach(function (k) { delete env.storage[k]; });
    app.setImageDirectConfig({ source: "direct", apiKey: "" });
    app.syncSettingsUI();

    var noKeyTest = await app.testImageDirectConnection();
    assert.strictEqual(noKeyTest.ok, false);
    assert(env.doc.getElementById("image-direct-test-result").textContent.indexOf("请先在设置里填写画图密钥") !== -1);

    env.doc.getElementById("image-direct-key").value = "test-mock-direct-key-007";
    global.fetch = async function (url, opts) {
      var body = JSON.parse(opts.body);
      assert.strictEqual(body.size, "512x512", "测试画图密钥应使用最小尺寸");
      return makeFakeJsonResponse(true, 200, { data: [{ b64_json: SAMPLE_PNG_B64 }] });
    };
    var okTest = await app.testImageDirectConnection();
    assert.strictEqual(okTest.ok, true);
    assert(env.doc.getElementById("image-direct-test-result").textContent.indexOf("画图密钥可用") !== -1);

    // Error messages check
    assert(app.formatDirectImageError(401, { error: { message: "invalid api key" } }).indexOf("密钥错误") !== -1);
    assert(app.formatDirectImageError(403, { error: { message: "forbidden" } }).indexOf("密钥错误或无权限") !== -1);
    assert(app.formatDirectImageError(402, { error: { message: "insufficient balance" } }).indexOf("额度不足") !== -1);
    assert(app.formatDirectImageError(429, { error: { message: "quota exceeded" } }).indexOf("额度不足") !== -1);
    assert(app.formatDirectImageError(429, { error: { message: "rate limit" } }).indexOf("请求太频繁") !== -1);

    // Network/CORS failure on POST
    global.fetch = async function () { throw new TypeError("Failed to fetch"); };
    var netErrMsg = "";
    try {
      await app.requestDirectImage({ prompt: "1girl, adult, mature", kind: "portrait", adult: false });
    } catch (e) {
      netErrMsg = e.message;
    }
    assert(netErrMsg.indexOf("网络失败") !== -1 && netErrMsg.indexOf("跨域被拦截") !== -1);

    // Unexpected response format (missing data[0] / invalid JSON)
    global.fetch = async function () { return makeFakeJsonResponse(true, 200, { data: [] }); };
    var badFmtMsg1 = "";
    try {
      await app.requestDirectImage({ prompt: "1girl, adult, mature", kind: "portrait", adult: false });
    } catch (e) {
      badFmtMsg1 = e.message;
    }
    assert(badFmtMsg1.indexOf("返回格式异常") !== -1);

    global.fetch = async function () { return makeFakeRawResponse(true, 200, "not-json"); };
    var badFmtMsg2 = "";
    try {
      await app.requestDirectImage({ prompt: "1girl, adult, mature", kind: "portrait", adult: false });
    } catch (e) {
      badFmtMsg2 = e.message;
    }
    assert(badFmtMsg2.indexOf("返回格式异常") !== -1);
  }

  console.log("ALL V1.13.1 TESTS PASSED!");
}

runV1130Tests().catch(function (err) {
  console.error(err);
  process.exit(1);
});
