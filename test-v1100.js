"use strict";

var assert = require("assert");
var fs = require("fs");
var path = require("path");

function createV1100TestDom() {
  var elements = {};

  function collectText(el) {
    if (!el) return "";
    if (el.children && el.children.length > 0) {
      return el.children.map(collectText).join(" ");
    }
    return el.textContent || el._rawHtml || "";
  }

  function collectTree(root, out) {
    out.push(root);
    (root.children || []).forEach(function (ch) { collectTree(ch, out); });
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
      placeholder: "",
      checked: false,
      disabled: false,
      style: { display: "" },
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
        if (sel === ".wb-enter-btn") {
          return all.filter(function (n) { return n.classList.contains("wb-enter-btn"); });
        }
        if (sel === ".wb-save-meta") {
          return all.filter(function (n) { return n.classList.contains("wb-save-meta"); });
        }
        if (sel === ".all-save-card") {
          return all.filter(function (n) { return n.classList.contains("all-save-card"); });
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
      get: function () {
        if (children.length > 0) return children.map(function (c) { return c.innerHTML || c.textContent || ""; }).join("");
        return el._rawHtml || "";
      },
      set: function (val) {
        el._rawHtml = String(val || "");
        if (val === "") children.length = 0;
      }
    });
    el.collectText = function () { return collectText(el); };
    if (id) elements[id] = el;
    return el;
  }

  [
    "toast",
    "lobby-view",
    "game-view",
    "lobby-tab-books",
    "lobby-tab-saves",
    "lobby-tab-personas",
    "lobby-pane-books",
    "lobby-pane-saves",
    "lobby-pane-personas",
    "lobby-saves-badge",
    "worldbook-list",
    "all-saves-list",
    "lobby-persona-list",
    "lobby-version-label",
    "restore-builtin-btn",
    "story-stream",
    "send-btn",
    "action-input",
    "quick-chips"
  ].forEach(function (id) { makeEl(id, "div"); });
  elements["lobby-view"].style.display = "flex";
  elements["game-view"].style.display = "none";

  var docEl = makeEl("_documentElement", "html");
  var bodyEl = makeEl("_body", "body");

  var doc = {
    fullscreenElement: null,
    webkitFullscreenElement: null,
    msFullscreenElement: null,
    documentElement: docEl,
    body: bodyEl,
    activeElement: null,
    addEventListener: function () {},
    removeEventListener: function () {},
    getElementById: function (id) { return elements[id] || makeEl(id, "div"); },
    querySelectorAll: function () { return []; },
    querySelector: function () { return null; },
    createElement: function (tag) { return makeEl("", tag); }
  };

  return {
    elements: elements,
    document: doc
  };
}

var dom = createV1100TestDom();
global.document = dom.document;
global.window = { addEventListener: function () {} };

var app = require("./app.js");

function makeJsonResp(obj, status) {
  var body = typeof obj === "string" ? obj : JSON.stringify(obj);
  return {
    ok: (status || 200) >= 200 && (status || 200) < 300,
    status: status || 200,
    headers: {
      get: function (k) { return String(k || "").toLowerCase() === "content-type" ? "application/json" : null; }
    },
    text: async function () { return body; },
    json: async function () { return typeof obj === "string" ? JSON.parse(obj) : obj; }
  };
}

async function runV1100Tests() {
  // 1. 版本号、HTML 结构与封面 3:4 样式检查
  (function testVersionStructureAndCoverCss() {
    assert.strictEqual(app.APP_VERSION, "1.15.0");
    var verJson = JSON.parse(fs.readFileSync(path.join(__dirname, "version.json"), "utf8"));
    assert(["1.13.1", "1.14.0", "1.15.0"].indexOf(verJson.version) !== -1);

    var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
    assert(html.indexOf("style.css?v=1.15.0") !== -1);
    assert(html.indexOf("app.js?v=1.15.0") !== -1);
    assert(html.indexOf('id="lobby-tab-books"') !== -1);
    assert(html.indexOf('id="lobby-tab-saves"') !== -1);
    assert(html.indexOf('id="all-saves-list"') !== -1);
    assert.strictEqual(html.indexOf("handleWorldbookMenuAction('saves')"), -1, "世界书⋯菜单不应再混入存档列表入口");

    var css = fs.readFileSync(path.join(__dirname, "style.css"), "utf8");
    assert(css.indexOf(".wb-cover-wrap") !== -1 && css.indexOf("aspect-ratio: 3 / 4;") !== -1, "世界书封面应使用 3:4 比例");
    assert(css.indexOf(".wb-cover-img") !== -1 && css.indexOf("object-fit: cover;") !== -1, "世界书封面图应使用 object-fit: cover");
    assert(css.indexOf(".save-thumb-wrap") !== -1 && css.indexOf(".save-thumb-img") !== -1, "我的存档缩略图应设置 3:4 比例与 object-fit: cover");
    assert(css.indexOf("flex: 0 0 auto;") !== -1, "封面容器应禁止 flex 拉伸");
  })();

  // 2. 修复 1：世界书库只有「进入」（哪怕已有存档也无「继续」和存档信息）+ 「我的存档」汇总、重命名、删除、空状态、返回保留标签
  (function testSeparateLibraryAndAllSaves() {
    app.clearMemoryStore();
    app.setApiConfig({ providerMode: "openai", customUrl: "https://example.com/v1", customKey: "k", customModel: "m" });
    app.loadWorldbooks();
    app.loadPersonas();

    var hero = app.savePersona({ name: "沈夜", gender: "男", background: "午夜电台记者" });

    // 给两个不同世界书创建存档，以及一个旧版 autosave 迁移测试
    var s1 = app.createNewSaveSlot("wb_modern_synth", { name: "都市奇遇", persona: hero });
    assert.strictEqual(s1.ok, true);

    app.safeStore.set(app.getWorldbookAutosaveKey("wb_xianxia"), JSON.stringify({
      worldbookId: "wb_xianxia",
      turn: 6,
      location: "青云宗·外门药园",
      clock: { day: 3, slot: 4 },
      stats: { role: "药园弟子", realm: "炼气三层", root: "木火双灵根", hp: 100, qi: 90, stones: 30 },
      history: [{ role: "user", text: "查看灵草" }, { role: "ai", turn: 6, text: "赤露草在暮色中泛起微光。" }]
    }));

    // 渲染世界书库：即使两部世界书都有存档，卡片主按钮也必须全部是「进入」，绝无「继续」或「共 N 个存档」
    app.switchLobbyTab("books");
    var enterBtns = dom.elements["worldbook-list"].querySelectorAll(".wb-enter-btn");
    assert.strictEqual(enterBtns.length, 6);
    enterBtns.forEach(function (btn) {
      assert.strictEqual(btn.textContent, "进入", "世界书库主按钮必须统一为「进入」");
      assert.strictEqual(btn.classList.contains("is-continue"), false);
    });
    assert.strictEqual(dom.elements["worldbook-list"].querySelectorAll(".wb-save-meta").length, 0, "世界书库不得显示存档信息");
    assert.strictEqual(dom.elements["worldbook-list"].collectText().indexOf("个存档"), -1);

    // 切换到「我的存档」标签：汇总全部世界的存档
    app.switchLobbyTab("saves");
    assert.strictEqual(app.getActiveLobbyTab(), "saves");
    assert.strictEqual(dom.elements["lobby-pane-saves"].style.display, "block");
    assert.strictEqual(dom.elements["lobby-pane-books"].style.display, "none");

    var allSaves = app.collectAllWorldbookSaves();
    assert.strictEqual(allSaves.length, 2, "应汇总来自现代地球与修仙两个世界的全部存档");

    var saveCards = dom.elements["all-saves-list"].querySelectorAll(".all-save-card");
    assert.strictEqual(saveCards.length, 2);
    var savesText = dom.elements["all-saves-list"].collectText();
    assert(savesText.indexOf("都市奇遇") !== -1);
    assert(savesText.indexOf("沈夜") !== -1, "应显示角色卡主角名");
    assert(savesText.indexOf("青云宗") !== -1, "应显示世界名或地点");
    assert(savesText.indexOf("继续") !== -1 && savesText.indexOf("重命名") !== -1 && savesText.indexOf("删除") !== -1);

    // 返回键：在「我的存档」标签按返回先切回「世界书库」并返回 true；在「世界书库」再按返回 false
    assert.strictEqual(global.window.wanwuHandleBack(), true, "非世界书库标签按返回应回到世界书库");
    assert.strictEqual(app.getActiveLobbyTab(), "books");
    assert.strictEqual(global.window.wanwuHandleBack(), false, "世界书库无弹窗按返回应交给系统");

    // 从「我的存档」继续进入游戏后，点返回大厅应保留在「我的存档」标签
    app.switchLobbyTab("saves");
    app.loadSaveSlotById("wb_modern_synth", s1.slot.id);
    assert.strictEqual(dom.elements["game-view"].style.display, "flex");
    app.returnToLobby();
    assert.strictEqual(app.getActiveLobbyTab(), "saves", "返回大厅后应保留之前所在的「我的存档」标签");

    // 重命名与删除
    assert.strictEqual(app.renameSaveSlot("wb_modern_synth", s1.slot.id, "沈夜的奇妙都市"), true);
    assert.strictEqual(app.collectAllWorldbookSaves().some(function (x) { return x.name === "沈夜的奇妙都市"; }), true);

    app.collectAllWorldbookSaves().forEach(function (x) {
      app.deleteSaveSlot(x.wbId, x.saveId);
    });
    app.switchLobbyTab("saves");
    assert.strictEqual(app.collectAllWorldbookSaves().length, 0);
    assert(dom.elements["all-saves-list"].innerHTML.indexOf("暂无存档记录") !== -1, "无存档时应显示简体中文空状态提示");
  })();

  // 3. 修复 2：自定义角色卡开局走 AI 生成专属开场 + [STATE] 初始化 + 写入存档/历史 + 失败回退 + 默认主角保持固定开场
  await (async function testCustomPersonaOpeningGeneration() {
    app.clearMemoryStore();
    app.setApiConfig({ providerMode: "openai", customUrl: "https://example.com/v1", customKey: "k-test", customModel: "m-test" });
    app.loadWorldbooks();
    app.loadPersonas();

    var persona = app.savePersona({
      name: "陆星遥",
      gender: "女",
      appearance: "短发冷白皮，佩戴银色机械腕表",
      personality: "敏锐果决，观察力强",
      background: "前航天测控中心信号分析师，因追查异常脉冲流落至此"
    });

    // 3a. 默认主角开局：不调用 AI，保持世界书固定开场白
    var fetchCalledForDefault = false;
    global.fetch = async function () {
      fetchCalledForDefault = true;
      throw new Error("should not call fetch");
    };
    var defaultSt = app.enterWorldbook("wb_xianxia", { forceNew: true, saveName: "默认主角测试" });
    assert.strictEqual(fetchCalledForDefault, false);
    assert.strictEqual(defaultSt.openingEntry, null);
    assert.strictEqual(defaultSt.history.length, 0);
    var defaultHtml = dom.elements["story-stream"].collectText();
    assert(defaultHtml.indexOf("寅时末刻，青云山腰尚浮着一层乳白灵雾") !== -1, "默认主角应保留世界书固定开场白");

    // 3b. 自定义角色卡开局：走 AI 生成，包含角色资料与 [STATE] 初始化，写入存档和历史记录
    var capturedRequest = null;
    global.fetch = async function (_url, init) {
      capturedRequest = JSON.parse(init.body);
      return makeJsonResp({
        choices: [{
          message: {
            content: [
              "冷雨顺着观测站破损的穹顶滴落，你低头看向腕间仍在微弱跳动的银色机械腕表。",
              "身为前航天测控中心信号分析师，你敏锐地察觉空气中正回荡着既像电磁波又像灵气潮汐的古怪脉动。",
              '[STATE: {"statSets": {"role": "异界信号分析师", "realm": "感气初醒"}, "location": "青云外峰·荒废观星台", "time": "第1天 深夜", "gained": ["银色机械腕表"], "npcUpdates": [{"name": "守夜散修", "role": "观星台旧客", "relation": "陌生", "affection": 15}], "quests": [{"title": "破译青云异常脉动", "type": "主线", "status": "进行中", "progress": "在荒废观星台寻找共鸣源"}], "suggestions": ["用机械腕表测定灵气频率", "检查荒废观星台石碑", "向守夜散修打听方位"], "scene": {"time": "第1天 深夜", "place": "青云外峰·荒废观星台", "present": ["守夜散修"], "playerDoing": "测定腕表与灵气共振频率", "pending": ["异常脉冲源头"], "lastPlayerAction": ""}}]'
            ].join("\n\n")
          }
        }]
      });
    };

    var customSt = app.enterWorldbook("wb_xianxia", { forceNew: true, personaId: persona.id, saveName: "星遥专属开局" });
    var genRes = await app.generatePersonaOpening(app.getActiveWorldbook(), customSt);

    assert.strictEqual(genRes.ok, true);
    assert.strictEqual(genRes.usedFallback, false);
    assert(capturedRequest && JSON.stringify(capturedRequest.messages).indexOf("前航天测控中心信号分析师") !== -1, "AI 请求必须携带角色卡背景");
    assert(JSON.stringify(capturedRequest.messages).indexOf("不要照抄原世界书固定开场白") !== -1);

    var afterSt = app.getGameState();
    assert(afterSt.openingEntry && afterSt.openingEntry.text.indexOf("银色机械腕表") !== -1, "应保存专属开场到 openingEntry");
    assert(afterSt.history.length === 1 && afterSt.history[0].isOpening === true, "生成的开场应写入 history 历史记录");
    assert.strictEqual(afterSt.location, "青云外峰·荒废观星台", "[STATE] 地点应已按专属开场更新");
    assert.strictEqual(afterSt.stats.role, "异界信号分析师", "[STATE] 身份应已初始化");
    assert(afterSt.backpack.some(function (i) { return i.name === "银色机械腕表"; }), "[STATE] 物品应已初始化");

    // 刷新/重新读取存档后，展示的仍然是 AI 生成的专属开场（而非固定开场白）
    var savedSlotId = afterSt.activeSaveId;
    app.enterWorldbook("wb_modern_synth");
    app.loadSaveSlotById("wb_xianxia", savedSlotId);
    var reloadedHtml = dom.elements["story-stream"].collectText();
    assert(reloadedHtml.indexOf("银色机械腕表") !== -1, "继续存档后应显示生成的专属开场");
    assert.strictEqual(reloadedHtml.indexOf("寅时末刻，青云山腰尚浮着一层乳白灵雾"), -1, "不应再显示固定开场白");

    // 3c. 生成失败（网络错误或缺少 [STATE]）时退回固定开场白
    global.fetch = async function () {
      throw new Error("模拟断网");
    };
    var failSt = app.enterWorldbook("wb_xianxia", { forceNew: true, personaId: persona.id, saveName: "失败回退档" });
    var failRes = await app.generatePersonaOpening(app.getActiveWorldbook(), failSt);
    assert.strictEqual(failRes.ok, false);
    assert.strictEqual(failRes.usedFallback, true);
    assert.strictEqual(app.getGameState().openingEntry, null);
    assert.strictEqual(app.getGameState().history.length, 0);

    // 缺少 [STATE] 时也回退固定开场白
    global.fetch = async function () {
      return makeJsonResp({ choices: [{ message: { content: "一段忘记写状态块的纯文字开场。" } }] });
    };
    var noStateRes = await app.generatePersonaOpening(app.getActiveWorldbook(), failSt);
    assert.strictEqual(noStateRes.ok, false);
    assert.strictEqual(noStateRes.usedFallback, true);
  })();

  console.log("ALL V1.13.1 TESTS PASSED!");
}

runV1100Tests().catch(function (err) {
  console.error(err);
  process.exit(1);
});
