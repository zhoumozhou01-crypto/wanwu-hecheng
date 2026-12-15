"use strict";

var assert = require("assert");
var fs = require("fs");
var path = require("path");

function createMockElement(tagName) {
  var attrs = {};
  var classes = [];
  var children = [];
  var _innerHTML = "";
  var _textContent = "";

  var el = {
    tagName: String(tagName || "div").toUpperCase(),
    style: {},
    dataset: {},
    children: children,
    childNodes: children,
    classList: {
      add: function () {
        for (var i = 0; i < arguments.length; i++) {
          var c = arguments[i];
          if (c && classes.indexOf(c) === -1) classes.push(c);
        }
      },
      remove: function () {
        for (var i = 0; i < arguments.length; i++) {
          var idx = classes.indexOf(arguments[i]);
          if (idx !== -1) classes.splice(idx, 1);
        }
      },
      contains: function (c) { return classes.indexOf(c) !== -1; },
      toggle: function (c, force) {
        var has = classes.indexOf(c) !== -1;
        var next = force !== undefined ? Boolean(force) : !has;
        if (next && !has) classes.push(c);
        if (!next && has) classes.splice(classes.indexOf(c), 1);
      }
    },
    get className() { return classes.join(" "); },
    set className(v) { classes = String(v || "").split(/\s+/).filter(Boolean); },
    get textContent() {
      if (_textContent) return _textContent;
      return children.map(function (c) { return c.textContent || ""; }).join("");
    },
    set textContent(v) {
      _textContent = String(v == null ? "" : v);
      children.length = 0;
      _innerHTML = "";
    },
    get innerHTML() {
      if (children.length > 0) {
        return children.map(function (c) {
          var tag = String(c.tagName || "div").toLowerCase();
          var cls = c.className ? (' class="' + c.className + '"') : "";
          return "<" + tag + cls + ">" + (c.innerHTML || "") + "</" + tag + ">";
        }).join("");
      }
      if (_innerHTML) return _innerHTML;
      return _textContent
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    },
    set innerHTML(v) {
      _innerHTML = String(v == null ? "" : v);
      _textContent = "";
      children.length = 0;
    },
    setAttribute: function (k, v) { attrs[k] = String(v); },
    getAttribute: function (k) { return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null; },
    appendChild: function (child) { children.push(child); return child; },
    querySelectorAll: function () { return []; },
    querySelector: function () { return null; },
    addEventListener: function () {},
    removeEventListener: function () {}
  };
  return el;
}

global.document = {
  documentElement: createMockElement("html"),
  body: createMockElement("body"),
  getElementById: function () { return null; },
  querySelectorAll: function () { return []; },
  querySelector: function () { return null; },
  createElement: function (tag) { return createMockElement(tag); },
  addEventListener: function () {},
  removeEventListener: function () {}
};

var app = require("./app.js");

function makeGrokSseResponse(text) {
  var body = new ReadableStream({
    start: function (controller) {
      var enc = new TextEncoder();
      controller.enqueue(enc.encode("data: " + JSON.stringify({ choices: [{ delta: { content: text } }] }) + "\n\n"));
      controller.enqueue(enc.encode("data: [DONE]\n\n"));
      controller.close();
    }
  });
  return { ok: true, status: 200, headers: { "content-type": "text/event-stream" }, body: body };
}

function makeGeminiSseResponse(text) {
  var body = new ReadableStream({
    start: function (controller) {
      var enc = new TextEncoder();
      controller.enqueue(enc.encode("data: " + JSON.stringify({
        candidates: [{ content: { role: "model", parts: [{ text: text }] }, finishReason: "STOP" }]
      }) + "\n\n"));
      controller.close();
    }
  });
  return { ok: true, status: 200, headers: { "content-type": "text/event-stream" }, body: body };
}

function makeJsonResponse(ok, status, obj) {
  return {
    ok: ok,
    status: status,
    headers: { "content-type": "application/json" },
    json: async function () { return obj; },
    text: async function () { return JSON.stringify(obj); }
  };
}

async function runV1140Tests() {
  // 1. 版本号、HTML 与 CSS 检查
  (function testVersionHtmlAndCss() {
    assert.strictEqual(app.APP_VERSION, "1.14.0", "APP_VERSION 应为 1.14.0");
    var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
    assert(html.indexOf("style.css?v=1.14.0") !== -1);
    assert(html.indexOf("app.js?v=1.14.0") !== -1);
    assert(html.indexOf("当前版本 v1.14.0") !== -1);
    assert(html.indexOf("600-800字") !== -1, "短档按钮应显示 600-800字");
    assert(html.indexOf("900-1300字") !== -1, "中档按钮应显示 900-1300字");
    assert(html.indexOf("1500-2200字") !== -1, "长档按钮应显示 1500-2200字");
    assert.strictEqual(html.indexOf("紧凑凝练"), -1, "index.html 不应包含紧凑凝练");

    var css = fs.readFileSync(path.join(__dirname, "style.css"), "utf8");
    assert(css.indexOf("h3.story-heading") !== -1, "CSS 应定义小标题样式");
    assert(css.indexOf("blockquote.story-panel") !== -1, "CSS 应定义系统面板引用块样式");
    assert(css.indexOf("ul.story-list") !== -1, "CSS 应定义列表样式");
    assert(css.indexOf('html[data-theme="light"] .story-card blockquote.story-panel') !== -1, "CSS 应定义浅色主题系统面板样式");
  })();

  // 2. 新篇幅数值、maxTokens 与旧存档迁移
  (function testStoryLengthSpecsAndMigration() {
    assert(app.STORY_LENGTH_SPECS.short.wordRange.indexOf("600-800") !== -1);
    assert(app.STORY_LENGTH_SPECS.medium.wordRange.indexOf("900-1300") !== -1);
    assert(app.STORY_LENGTH_SPECS.long.wordRange.indexOf("1500-2200") !== -1);
    assert.strictEqual(app.STORY_LENGTH_SPECS.short.promptLine.indexOf("紧凑凝练"), -1);
    assert(app.STORY_LENGTH_SPECS.medium.promptLine.indexOf("仅指小说正文") !== -1);
    var synthCheckSys = app.buildSystemInstruction(app.createBuiltinWorldbook(), app.createDefaultGameState());
    assert(synthCheckSys.indexOf("不含 [SYNTHESIS] 与 [STATE]") !== -1);
    assert(app.getStoryMaxOutputTokens("short") >= 4096);
    assert(app.getStoryMaxOutputTokens("medium") >= 4096);
    assert(app.getStoryMaxOutputTokens("long") >= 8192);

    assert.strictEqual(app.normalizeStoryLength("short", undefined), "medium", "旧存档 short 应继续迁移为 medium");
    assert.strictEqual(app.normalizeStoryLength("long", undefined), "long", "旧存档 long 应保持 long");
    assert.strictEqual(app.normalizeStoryLength("short", 2), "short", "新版显式 short 应保留");
  })();

  // 3. 提示词重写、文风主导、去公式化、去套话、世界书软化、安全底线保留与去重
  (function testPromptRewriteAndDedup() {
    app.clearMemoryStore();
    var wb = app.createBuiltinWorldbook();
    assert.strictEqual(wb.narrativePrompt.indexOf("都市烟火气"), -1, "默认世界书应软化都市烟火气措辞");

    var st = app.createDefaultGameState(wb);
    st.settings.writingStyle = "web_novel";
    st.openingEntry = { title: "第 1 段 · 专属序章", sub: "东京", text: "主角在浅草桥雨夜觉醒系统。" };
    st.history = [{ role: "ai", turn: 1, text: "主角在浅草桥雨夜觉醒系统。", isOpening: true }];
    st.memories = [
      { id: "m1", category: "世界动态", pinned: true, text: "世界法则：2026年真实现代地球，主角绑定终极万物合成系统。" },
      { id: "dup_pinned", category: "世界动态", pinned: false, text: "2026年真实现代地球，主角绑定终极万物合成系统。" },
      { id: "dup_wb", category: "世界动态", pinned: false, text: wb.worldSetting },
      { id: "uniq_1", category: "核心造物", pinned: false, text: "合成出了双生终端，能扫描电路纹路。" },
      { id: "dup_uniq", category: "世界动态", pinned: false, text: "合成出了双生终端，可以扫描电路纹路。" }
    ];

    var sys = app.buildSystemInstruction(wb, st);
    assert(sys.indexOf("文风与叙事要求优先于其他风格性描述") !== -1, "应明确文风优先声明");
    assert(sys.indexOf("以用户选定的文风为准") !== -1);
    assert(sys.indexOf("不要套用固定的每回合结构或节拍公式") !== -1);
    assert(sys.indexOf("不强制每回合结尾都留钩子") !== -1);
    assert.strictEqual(sys.indexOf("落地→爽点→钩子"), -1, "不应出现节拍公式");
    assert.strictEqual(sys.indexOf("瞳孔微缩"), -1, "web_novel 不应再包含套话示例");
    assert.strictEqual(sys.indexOf("动作凝滞"), -1);
    assert.strictEqual(sys.indexOf("低声惊呼"), -1);
    assert.strictEqual(sys.indexOf("严谨细腻"), -1, "engine pro 应去掉严谨细腻措辞");
    assert(sys.indexOf("系统提示、造物面板、扫描结果、战利品清单") !== -1, "应允许系统面板与清单");
    assert.strictEqual(sys.indexOf("【专属开场回顾】"), -1, "history[0].isOpening 为真时不应重复注入开场回顾");
    assert(sys.indexOf("只输出本回合实际发生变化的字段") !== -1);
    assert(sys.indexOf("[STATE: {}]") !== -1);
    assert(sys.indexOf(app.SAFETY_BASELINE_PROMPT_LINE) !== -1, "必须保留安全底线");

    var mems = app.buildMemoriesForModel(st.memories, st.backpack, 20, wb);
    var memTexts = mems.map(function (m) { return m.text; });
    assert.strictEqual(memTexts.filter(function (t) { return t.indexOf("双生终端") !== -1; }).length, 1, "高度重复的非置顶记忆应去重");
    assert.strictEqual(memTexts.indexOf(wb.worldSetting), -1, "与世界设定重复的记忆应去重");

    // history 无 isOpening 时仍保留专属开场回顾
    st.history = [];
    var sysNoOpenHist = app.buildSystemInstruction(wb, st);
    assert(sysNoOpenHist.indexOf("【专属开场回顾】") !== -1);

    // 末尾 user 消息应包含新的自然叙事锚定提示
    var msgs = app.buildStoryMessages([], "推开五金店木门", st.scene);
    var lastUser = msgs[msgs.length - 1].content;
    assert(lastUser.indexOf(app.ACTION_ANCHOR_REQUIREMENTS) !== -1);
    assert(lastUser.indexOf("不替玩家角色做关键决定") !== -1);
  })();

  // 4. Gemini thinkingLevel 默认 medium，且不覆盖用户已有选择
  (function testThinkingLevelDefaultAndPreservation() {
    app.clearMemoryStore();
    app.loadApiConfig();
    assert.strictEqual(app.getApiConfig().thinkingLevel, "medium", "新建配置默认 thinkingLevel 应为 medium");
    assert.strictEqual(app.getEffectiveThinkingLevel(), "medium");

    // 旧配置没有 thinkingLevel 字段 -> 默认 medium
    app.clearMemoryStore();
    app.safeStore.set("synth_earth_api_config", JSON.stringify({
      providerMode: "gemini",
      providerChosen: true,
      geminiKey: "AIza-old-user"
    }));
    app.loadApiConfig();
    assert.strictEqual(app.getApiConfig().thinkingLevel, "medium", "旧配置缺省 thinkingLevel 应回退 medium");

    // 用户手动选过 low -> 保留 low
    app.clearMemoryStore();
    app.safeStore.set("synth_earth_api_config", JSON.stringify({
      providerMode: "gemini",
      providerChosen: true,
      geminiKey: "AIza-low-user",
      thinkingLevel: "low"
    }));
    app.loadApiConfig();
    assert.strictEqual(app.getApiConfig().thinkingLevel, "low", "用户已选 low 不应被覆盖");
  })();

  // 5. 剧情请求在 Grok / OpenAI / Gemini 均带 temperature ≈ 0.9，非剧情不带，拒绝 temperature 时自动去掉重试
  await (async function testTemperatureAcrossProvidersAndAutoRetry() {
    // 5a. Grok 正常带 0.9 + 400 temperature 不支持时剥离重试
    app.clearMemoryStore();
    app.clearGrokEndpointCache();
    app.setGrokPassword("pwd-v1140", true);
    app.setApiConfig({ providerMode: "grok", grokModel: "grok-4.7" });
    app.safeStore.set(app.GROK_ENDPOINT_STORAGE_KEY, "https://grok-v1140.example.com");

    var grokBodies = [];
    global.fetch = async function (_url, init) {
      var b = JSON.parse(init.body);
      grokBodies.push(b);
      if (grokBodies.length === 1) {
        return makeJsonResponse(false, 400, { error: { message: "Unsupported parameter: temperature is not supported" } });
      }
      return makeGrokSseResponse("雨水敲打着铁皮棚。\n[STATE: {}]");
    };
    var grokRes = await app.runStoryTurnWithRefusalRetry({
      messages: app.buildStoryMessages([], "走进小巷", null),
      systemInstruction: app.buildSystemInstruction(),
      userText: "走进小巷"
    });
    assert.strictEqual(grokRes.refused, false);
    assert.strictEqual(grokBodies.length, 2);
    assert.strictEqual(grokBodies[0].temperature, 0.9, "Grok 剧情请求应包含 temperature=0.9");
    assert.strictEqual(grokBodies[1].temperature, undefined, "Grok 拒绝 temperature 后重试应剥离 temperature");

    // 5b. 自定义 OpenAI 兼容接口带 0.9 + 400 temperature 不支持时剥离重试
    app.setApiConfig({
      providerMode: "openai",
      providerChosen: true,
      customUrl: "https://custom-v1140.example.com/v1",
      customKey: "sk-test",
      customModel: "o-reasoner"
    });
    var openaiBodies = [];
    global.fetch = async function (_url, init) {
      var b = JSON.parse(init.body);
      openaiBodies.push(b);
      if (openaiBodies.length === 1) {
        return makeJsonResponse(false, 400, { error: { message: "Unsupported value: 'temperature' does not support 0.9 with this model." } });
      }
      return makeJsonResponse(true, 200, { choices: [{ message: { content: "你推开老旧木门。\n[STATE: {}]" } }] });
    };
    var openaiRes = await app.runStoryTurnWithRefusalRetry({
      messages: app.buildStoryMessages([], "推开木门", null),
      systemInstruction: app.buildSystemInstruction(),
      userText: "推开木门"
    });
    assert.strictEqual(openaiRes.refused, false);
    assert.strictEqual(openaiBodies.length, 2);
    assert.strictEqual(openaiBodies[0].temperature, 0.9, "自定义 OpenAI 剧情请求应包含 temperature=0.9");
    assert.strictEqual(openaiBodies[1].temperature, undefined, "自定义 OpenAI 拒绝 temperature 后重试应剥离 temperature");

    // 5c. Gemini 带 generationConfig.temperature=0.9 与 thinkingLevel="medium" + 拒绝 temperature 时剥离重试，且非剧情请求不带 temperature
    app.setApiConfig({
      providerMode: "gemini",
      providerChosen: true,
      geminiKey: "AIza-v1140-test",
      geminiModel: "gemini-3-flash-preview"
    });
    var geminiBodies = [];
    global.fetch = async function (_url, init) {
      var b = JSON.parse(init.body);
      geminiBodies.push(b);
      if (geminiBodies.length === 1) {
        return makeJsonResponse(false, 400, { error: { code: 400, status: "INVALID_ARGUMENT", message: "temperature is not supported for this model" } });
      }
      return makeGeminiSseResponse("屋檐滴水声清脆。\n[STATE: {}]");
    };
    var gemRes = await app.runStoryTurnWithRefusalRetry({
      messages: app.buildStoryMessages([], "观察屋檐", null),
      systemInstruction: app.buildSystemInstruction(),
      userText: "观察屋檐"
    });
    assert.strictEqual(gemRes.refused, false);
    assert.strictEqual(geminiBodies.length, 2);
    assert.strictEqual(geminiBodies[0].generationConfig.temperature, 0.9, "Gemini 剧情请求应传 temperature=0.9");
    assert.strictEqual(geminiBodies[0].generationConfig.thinkingConfig.thinkingLevel, "medium", "Gemini 思考深度默认 medium");
    assert.strictEqual(geminiBodies[1].generationConfig.temperature, undefined, "Gemini 拒绝 temperature 后重试应剥离 temperature");
    assert.strictEqual(geminiBodies[1].generationConfig.thinkingConfig.thinkingLevel, "medium", "剥离 temperature 时不应误删 thinkingConfig");

    // 非剧情请求（记忆增强）不应注入 temperature
    var memReqBody = null;
    global.fetch = async function (_url, init) {
      memReqBody = JSON.parse(init.body);
      return makeGeminiSseResponse("主角检查了门口屋檐。");
    };
    await app.aiProvider.complete({
      system: "记忆助手",
      messages: [{ role: "user", content: "浓缩一下" }],
      purpose: "memory_enhance"
    });
    assert.strictEqual(memReqBody.generationConfig.temperature, undefined, "非剧情请求不应自动加 temperature");
  })();

  // 6. [STATE] 空对象 {} / 部分字段 / 旧完整格式向后兼容
  (function testStateBackwardCompatibility() {
    app.clearMemoryStore();
    var wb = app.createBuiltinWorldbook();
    var st = app.createDefaultGameState(wb);
    st.location = "浅草桥五金铺";
    st.stats.energy = 85;
    st.stats.money = 4200;
    st.backpack = [{ name: "旧智能手机", count: 2 }, { name: "铜线", count: 3 }];
    st.npcs = app.normalizeNpcList(["佐藤健太（五金铺老板 · 友善）"]);
    st.quests = app.normalizeQuestList([{ id: "q1", title: "测试委托", type: "主线", status: "进行中", progress: "准备中" }]);
    st.locations = app.normalizeLocationsList([{ name: "浅草桥五金铺", desc: "老店", connections: ["出租屋"] }], "浅草桥五金铺");
    st.suggestions = ["和佐藤打招呼", "观察货架"];
    st.scene = {
      time: "第2天 下午",
      place: "浅草桥五金铺",
      present: ["佐藤健太"],
      playerDoing: "站在柜台前",
      pending: ["修好收音机"],
      lastPlayerAction: "走进五金铺"
    };
    app.setGameState(st, wb);

    // 6a. 空对象 [STATE: {}] 不清空任何已有状态
    var cleanedEmpty = app.parseAndApplyState("佐藤冲你点了点头，继续擦拭手里的扳手。\n[STATE: {}]", "看看他在忙什么");
    assert.strictEqual(cleanedEmpty, "佐藤冲你点了点头，继续擦拭手里的扳手。");
    var afterEmpty = app.getGameState();
    assert.strictEqual(afterEmpty.location, "浅草桥五金铺");
    assert.strictEqual(afterEmpty.stats.energy, 85);
    assert.strictEqual(afterEmpty.stats.money, 4200);
    assert.strictEqual(afterEmpty.backpack.length, 2);
    assert.strictEqual(afterEmpty.npcs.length, 1);
    assert.strictEqual(afterEmpty.quests.length, 1);
    assert.strictEqual(afterEmpty.locations.length, 1);
    assert.deepStrictEqual(afterEmpty.suggestions, ["和佐藤打招呼", "观察货架"]);
    assert.deepStrictEqual(afterEmpty.scene.present, ["佐藤健太"]);
    assert.deepStrictEqual(afterEmpty.scene.pending, ["修好收音机"]);

    // 6b. 部分字段 [STATE: {"statDeltas": {"energy": -10}}] 仅更新变化字段
    app.parseAndApplyState("你搬起一箱铜件。\n[STATE: {\"statDeltas\": {\"energy\": -10}}]", "帮忙搬铜件");
    var afterPartial = app.getGameState();
    assert.strictEqual(afterPartial.stats.energy, 75);
    assert.strictEqual(afterPartial.stats.money, 4200);
    assert.strictEqual(afterPartial.backpack.length, 2);
    assert.strictEqual(afterPartial.npcs[0].name, "佐藤健太");
    assert.strictEqual(afterPartial.quests[0].title, "测试委托");

    // 6c. 旧的完整 [STATE] 仍可解析并正确应用
    var legacyReply = [
      "老式收音机被改装成频谱仪。",
      "[SYNTHESIS]",
      "产物名称：【声波频谱仪】",
      "品阶：珍稀造物",
      "核心效果：监听周围电磁波动",
      "暴击特性：附带主动降噪",
      "[/SYNTHESIS]",
      '[STATE: {"success": true, "statDeltas": {"energy": -5, "shock": 8}, "consumed": ["铜线 x1"], "gained": ["声波频谱仪"], "location": "五金铺后院", "timeAdvance": "2小时", "npcUpdates": [{"name": "佐藤健太", "affectionDelta": 5, "notes": "大开眼界"}], "quests": [{"title": "测试委托", "status": "已完成", "progress": "已修好设备"}], "suggestions": ["测试频谱仪", "告别离开"], "scene": {"time": "第2天 傍晚", "place": "五金铺后院", "present": ["佐藤健太"], "playerDoing": "调试声波频谱仪", "pending": ["追踪异常频段"], "lastPlayerAction": "合成声波频谱仪"}}]'
    ].join("\n");
    app.parseAndApplyState(legacyReply, "用铜线合成声波频谱仪");
    var afterLegacy = app.getGameState();
    assert.strictEqual(afterLegacy.stats.energy, 70);
    assert.strictEqual(afterLegacy.stats.shock, 8);
    assert.strictEqual(afterLegacy.location, "五金铺后院");
    assert.strictEqual(afterLegacy.backpack.find(function (i) { return i.name === "铜线"; }).count, 2);
    assert.strictEqual(afterLegacy.backpack.find(function (i) { return i.name === "声波频谱仪"; }).count, 1);
    assert.strictEqual(afterLegacy.quests[0].status, "已完成");
    assert.deepStrictEqual(afterLegacy.suggestions, ["测试频谱仪", "告别离开"]);
    assert.strictEqual(afterLegacy.scene.place, "五金铺后院");
  })();

  // 7. Markdown 子集渲染与 XSS 防护
  (function testMarkdownRendererAndXss() {
    var box = createMockElement("div");
    var sample = [
      "# 一级章节标题",
      "### 💥 危机降临",
      "> 【系统提示】检测到 **高能反应** <script>alert(1)</script>",
      "> - 第一项：<img src=x onerror=alert(2)>",
      "",
      "这是一段包含 **加粗强调** 和 <script>evil()</script> 的普通正文。",
      "- 无序项 **甲**",
      "* 无序项乙",
      "1. 有序项一",
      "2. 有序项二",
      "[SYNTHESIS]",
      "产物名称：【光幕核心】",
      "备注：<svg onload=alert(3)>",
      "[/SYNTHESIS]"
    ].join("\n");

    app.renderStoryContentInto(box, sample);
    var tags = box.children.map(function (c) { return c.tagName; });
    assert(tags.indexOf("H3") !== -1, "应渲染 H3 小标题");
    assert(tags.indexOf("BLOCKQUOTE") !== -1, "应渲染 blockquote 系统面板");
    assert(tags.indexOf("UL") !== -1, "应渲染无序列表");
    assert(tags.indexOf("OL") !== -1, "应渲染有序列表");
    assert(tags.indexOf("P") !== -1, "应渲染普通段落");
    assert(box.children.some(function (c) { return c.className === "synthesis-box"; }), "应保留 [SYNTHESIS] 卡片");

    var rendered = box.innerHTML;
    assert(rendered.indexOf("<strong>高能反应</strong>") !== -1, "应支持 **加粗**");
    assert(rendered.indexOf("<strong>加粗强调</strong>") !== -1);
    assert(rendered.indexOf("<strong>甲</strong>") !== -1);
    assert.strictEqual(rendered.indexOf("<script"), -1, "必须转义 <script> 标签防 XSS");
    assert.strictEqual(rendered.indexOf("<img"), -1, "必须转义 <img> 标签防 XSS");
    assert.strictEqual(rendered.indexOf("<svg"), -1, "必须转义 <svg> 标签防 XSS");
    assert(rendered.indexOf("&lt;script&gt;alert(1)&lt;/script&gt;") !== -1);
    assert(rendered.indexOf("&lt;img src=x onerror=alert(2)&gt;") !== -1);
    assert(rendered.indexOf("&lt;svg onload=alert(3)&gt;") !== -1);
  })();

  console.log("ALL V1.14.0 TESTS PASSED!");
}

runV1140Tests().catch(function (err) {
  console.error("V1.14.0 自检失败：", err);
  process.exit(1);
});
