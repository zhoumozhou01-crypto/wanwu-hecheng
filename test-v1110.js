"use strict";

var assert = require("assert");
var fs = require("fs");
var path = require("path");

function createV1110TestDom() {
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
    body: makeEl("body", "body"),
    documentElement: Object.assign(makeEl("html", "html"), { style: { setProperty: function () {} } }),
    getElementById: function (id) {
      if (!elements[id]) elements[id] = makeEl(id, "div");
      return elements[id];
    },
    createElement: function (tag) { return makeEl("", tag); },
    querySelectorAll: function (sel) {
      if (sel === ".overlay.open") {
        return Object.keys(elements).map(function (k) { return elements[k]; })
          .filter(function (n) { return n.classList.contains("open"); });
      }
      return [];
    },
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

function makeFakeResponse(ok, status, jsonObj) {
  return {
    ok: ok,
    status: status,
    headers: { get: function () { return "application/json"; } },
    json: async function () { return jsonObj; },
    text: async function () { return JSON.stringify(jsonObj); }
  };
}

async function runTests() {
  var env = createV1110TestDom();
  var fetchCalls = [];
  var nextImageMock = function () {
    return makeFakeResponse(true, 200, {
      image: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      mimeType: "image/png",
      style: "anime",
      kind: "portrait",
      size: "832x1216"
    });
  };
  var nextTextTags = "1girl, silver hair, purple eyes, hanfu, night, adult, mature";

  global.fetch = async function (url, opts) {
    fetchCalls.push({ url: String(url), opts: opts || {} });
    var u = String(url);
    if (u.indexOf("/v1/chat/completions") !== -1) {
      return makeFakeResponse(true, 200, {
        choices: [{ message: { content: nextTextTags } }]
      });
    }
    if (u.indexOf("/image") !== -1) {
      return nextImageMock(url, opts);
    }
    return makeFakeResponse(false, 404, { error: { code: "not_found", message: "not found" } });
  };

  // Seed paired Grok mode + cached endpoint so tests run purely offline
  env.storage.synth_grok_endpoint = "https://mock-gateway.example.com";
  env.storage.synth_grok_password = "secret-password-123";
  env.storage.synth_grok_paired = "1";
  env.storage.synth_earth_api_config_v1 = JSON.stringify({
    providerMode: "grok",
    grokModel: "grok-4.7",
    imageStyle: "anime"
  });

  var app = require("./app.js");

  // 1. Version & HTML/version.json checks
  {
    assert.strictEqual(app.APP_VERSION, "1.15.0");
    var verJson = JSON.parse(fs.readFileSync(path.join(__dirname, "version.json"), "utf8"));
    assert(["1.13.1", "1.14.0", "1.15.0"].indexOf(verJson.version) !== -1);
    var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
    assert(html.indexOf("style.css?v=1.15.0") !== -1, "index.html 应包含 style.css?v=1.15.0");
    assert(html.indexOf("app.js?v=1.15.0") !== -1, "index.html 应包含 app.js?v=1.15.0");
    assert(html.indexOf("id=\"image-viewer-overlay\"") !== -1, "index.html 应包含全屏看图浮层");
    assert(html.indexOf("id=\"grok-image-style-select\"") !== -1, "index.html 应包含默认画风选择框");
    assert(html.indexOf("id=\"npc-chat-avatar\"") !== -1, "index.html 应包含私聊头像容器");

    // wanwuHandleBack closes #image-viewer-overlay first
    var viewer = env.doc.getElementById("image-viewer-overlay");
    viewer.classList.add("open");
    assert.strictEqual(app.wanwuHandleBack(), true, "wanwuHandleBack 应关闭全屏看图浮层");
    assert.strictEqual(viewer.classList.contains("open"), false);
  }

  // 2. Client tag safety checks & sanitization
  {
    assert.strictEqual(app.checkClientImageTagSafety("loli, schoolgirl", true).ok, false);
    assert.strictEqual(app.checkClientImageTagSafety("未成年 少女", true).ok, false);
    assert.strictEqual(app.checkClientImageTagSafety("rape, forced, unconscious", true).ok, false);
    assert.strictEqual(app.checkClientImageTagSafety("real person, celebrity", false).ok, false);
    assert.strictEqual(app.checkClientImageTagSafety("1girl, adult, mature, red dress", false).ok, true);

    var safeSan = app.sanitizeDanbooruTags("1girl, nude, nipples, red dress", false, false);
    assert(!/\bnude\b/i.test(safeSan), "非成人模式应过滤裸露标签");
    assert(!/\bnipples\b/i.test(safeSan), "非成人模式应过滤敏感部位标签");
    assert(/\bsafe\b/i.test(safeSan) && /\bclothed\b/i.test(safeSan), "非成人模式应附加 safe, clothed");
    assert(/\badult\b/i.test(safeSan), "非成人模式应确保包含 adult");

    var adultSan = app.sanitizeDanbooruTags("1girl, 1boy, nude, sex, bedroom", true, false);
    assert(/\bnude\b/i.test(adultSan) && /\bsex\b/i.test(adultSan), "成人模式应保留成人标签");
    assert(/\badult\b/i.test(adultSan), "成人模式也必须包含 adult");
  }

  // 3. Persona portrait generation + IndexedDB/memory cache + persistence + UI button
  {
    fetchCalls.length = 0;
    var p = app.savePersona({
      name: "沈夜",
      gender: "男",
      appearance: "黑发冷峻青年，穿深色风衣",
      personality: "冷静谨慎",
      background: "原都市观察者"
    });
    var res = await app.generatePersonaPortrait(p.id);
    assert(res.key.indexOf("persona:" + p.id) !== -1);
    assert(res.dataUrl.indexOf("data:image/png;base64,") === 0);
    assert(fetchCalls.some(function (c) {
      return c.url.indexOf("/image") !== -1 && JSON.parse(c.opts.body).kind === "portrait" && JSON.parse(c.opts.body).adult === false;
    }), "角色卡画图应以 kind=portrait, adult=false 调用 /image");
    var pwImgCall = fetchCalls.find(function (c) { return c.url.indexOf("/image") !== -1; });
    var pwHdrs = (pwImgCall && pwImgCall.opts && pwImgCall.opts.headers) || {};
    assert.strictEqual(pwHdrs["X-Wanwu-Password"], "secret-password-123", "v1.11.1：/image 请求必须带上已保存的访问密码");
    assert.strictEqual(pwHdrs["X-Pinggy-No-Screen"], "1", "/image 请求必须带 X-Pinggy-No-Screen");

    var stored = await app.getImageFromStore(res.key);
    assert.strictEqual(stored, res.dataUrl, "图片应能从本地缓存/IndexedDB 读出");
    var updatedP = app.getPersonaById(p.id);
    assert.strictEqual(updatedP.avatarKey, res.key, "角色卡应持久化保存 avatarKey");

    app.switchLobbyTab("personas");
    var personaText = env.collectText(env.doc.getElementById("lobby-persona-list"));
    assert(personaText.indexOf("重绘形象") !== -1, "已有头像的角色卡应显示重绘形象按钮");
  }

  // 4. NPC portrait generation + NPC list & private chat avatar rendering
  {
    var book = app.getActiveWorldbook() || app.createBuiltinWorldbook();
    app.createNewSaveSlot(book.id, { slotName: "画图测试存档" });
    var st = app.getGameState();
    st.npcs = [{ name: "苏婉", role: "同门师姐", affection: 25, relation: "友善", notes: "白衣佩剑的成年女修" }];

    fetchCalls.length = 0;
    var npcRes = await app.generateNpcPortrait("苏婉");
    assert(npcRes.key.indexOf("npc:") !== -1);
    assert.strictEqual(st.npcs[0].avatarKey, npcRes.key, "NPC 对象应保存 avatarKey");

    var npcPanel = env.doc.getElementById("sim-npc-list");
    app.renderNpcPanel();
    var npcText = env.collectText(npcPanel);
    assert(npcText.indexOf("重绘形象") !== -1, "NPC 卡片应显示重绘形象按钮");
    assert(npcText.indexOf("私聊") !== -1, "NPC 卡片应保留私聊按钮");

    global.window.openNpcPrivateChat("苏婉");
    var chatAvatar = env.doc.getElementById("npc-chat-avatar");
    assert(env.collectText(chatAvatar).length > 0 || (chatAvatar.children && chatAvatar.children.length > 0), "私聊头部头像容器应已渲染");
  }

  // 5. Story scene illustration (adult=false vs adult=true) & persistence across rebuild
  {
    var st = app.getGameState();
    st.settings.adultMode = false;
    nextTextTags = "1boy, cyberpunk street, rain, neon, adult, mature";
    fetchCalls.length = 0;
    var sceneRes = await app.generateStorySceneImage(-1);
    assert(sceneRes.dataUrl.indexOf("data:image/png;base64,") === 0);
    assert.strictEqual(st.openingEntry.imageKey, sceneRes.key, "开场故事卡片应保存 imageKey");

    // Non-opening turn with adult=true
    st.settings.adultMode = true;
    st.history.push({ action: "与她相拥", title: "第 2 段", sub: "房间", text: "夜色温柔，成年后的两人在卧室相拥亲吻。" });
    nextTextTags = "1boy, 1girl, intimate embrace, bedroom, explicit, adult, mature";
    fetchCalls.length = 0;
    var turnRes = await app.generateStorySceneImage(0);
    var imgCall = fetchCalls.find(function (c) { return c.url.indexOf("/image") !== -1; });
    assert(imgCall, "应请求网关 /image");
    var sentBody = JSON.parse(imgCall.opts.body);
    assert.strictEqual(sentBody.kind, "scene");
    assert.strictEqual(sentBody.adult, true, "成人开关开启时应传 adult:true");
    assert(sentBody.prompt.indexOf("adult") !== -1, "场景标签应包含 adult");
    assert.strictEqual(st.history[0].imageKey, turnRes.key, "剧情历史应保存 imageKey");

    // Persistence across mergeGameState + rebuildStreamFromHistory
    var snapshot = JSON.parse(JSON.stringify(st));
    var merged = app.mergeGameState(snapshot, app.getActiveWorldbook());
    assert.strictEqual(merged.openingEntry.imageKey, sceneRes.key);
    assert.strictEqual(merged.history[0].imageKey, turnRes.key);

    app.rebuildStreamFromHistory();
    var streamEl = env.doc.getElementById("story-stream");
    var streamText = env.collectText(streamEl);
    assert(streamText.indexOf("重画这一幕") !== -1, "重建剧情流后已有图片的回合应显示重画按钮");
    assert(streamEl.querySelectorAll(".story-image-box").length >= 2, "重建剧情流后应渲染图片容器");
  }

  // 6. Gateway error formatting & rejection propagation
  {
    assert(app.formatGatewayImageError(400, "content_blocked", "不允许未成年描述").indexOf("内容被拒绝") !== -1);
    assert(app.formatGatewayImageError(429, "image_daily_limit", "").indexOf("今日画图次数已用完") !== -1);
    assert(app.formatGatewayImageError(429, "image_rate_limited", "请稍后再试").indexOf("请稍后") !== -1);
    assert(app.formatGatewayImageError(402, "image_quota", "").indexOf("额度不足") !== -1);
    assert(app.formatGatewayImageError(400, "image_refused", "拒绝").indexOf("拒绝") !== -1);
    assert(app.formatGatewayImageError(401, "wrong_password", "").indexOf("密码错误") !== -1);

    nextImageMock = function () {
      return makeFakeResponse(false, 429, { error: { code: "image_daily_limit", message: "limit" } });
    };
    var caught = null;
    try {
      await app.requestGatewayImage({ prompt: "1girl, adult, mature", kind: "scene", adult: false });
    } catch (e) {
      caught = e;
    }
    assert(caught && caught.message.indexOf("今日画图次数已用完") !== -1);
  }

  // 7. Adult safety invariants remain verbatim
  {
    assert(app.ADULT_CONTENT_PROMPT_BLOCK.indexOf("任何情况下都不得涉及未成年人或任何看起来未成年的角色的性或暧昧内容。") !== -1);
    assert(app.ADULT_CONTENT_PROMPT_BLOCK.indexOf("任何情况下都不得描写非自愿、强迫、胁迫或无法表示同意的性内容；亲密关系必须建立在双方自愿之上。") !== -1);
    assert(app.SAFETY_BASELINE_PROMPT_LINE.indexOf("未成年人") !== -1);
  }

  // v1.11.1：网络 / 隧道错误应提示「连接中断，请稍后重试」，而不是密码错误
  var savedFetch = global.fetch;
  global.fetch = async function () { throw new TypeError("Failed to fetch"); };
  var connMsg = "";
  try { await app.requestGatewayImage({ prompt: "1girl, adult, mature, portrait", kind: "portrait", adult: false }); }
  catch (e) { connMsg = e && e.message; }
  global.fetch = savedFetch;
  assert.strictEqual(connMsg, "连接中断，请稍后重试", "网络错误应提示连接中断");

  console.log("ALL V1.13.1 TESTS PASSED!");
}

runTests().catch(function (err) {
  console.error(err);
  process.exit(1);
});
