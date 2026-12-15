"use strict";

var assert = require("assert");
var fs = require("fs");
var path = require("path");

function createMockElement(tagName, id) {
  var attrs = {};
  var classes = [];
  var children = [];
  var _innerHTML = "";
  var _textContent = "";
  var _value = "";
  var _disabled = false;

  var el = {
    id: id || "",
    tagName: String(tagName || "div").toUpperCase(),
    style: {},
    dataset: {},
    options: [],
    focus: function () {},
    children: children,
    childNodes: children,
    scrollTop: 0,
    scrollHeight: 0,
    placeholder: "",
    onclick: null,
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
    get value() { return _value; },
    set value(v) { _value = String(v == null ? "" : v); },
    get disabled() { return _disabled; },
    set disabled(v) { _disabled = Boolean(v); },
    get textContent() {
      if (children.length > 0) {
        return children.map(function (c) { return c.textContent || ""; }).join("");
      }
      return _textContent;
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
    get lastElementChild() {
      return children.length > 0 ? children[children.length - 1] : null;
    },
    setAttribute: function (k, v) { attrs[k] = String(v); },
    getAttribute: function (k) { return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null; },
    appendChild: function (child) {
      child._parent = el;
      children.push(child);
      return child;
    },
    remove: function () {
      if (el._parent && Array.isArray(el._parent.children)) {
        var idx = el._parent.children.indexOf(el);
        if (idx !== -1) el._parent.children.splice(idx, 1);
      }
    },
    querySelectorAll: function (sel) {
      var out = [];
      var targetClass = sel && sel.charAt(0) === "." ? sel.slice(1) : "";
      function walk(node) {
        (node.children || []).forEach(function (ch) {
          if (targetClass && ch.classList && ch.classList.contains(targetClass)) {
            out.push(ch);
          }
          walk(ch);
        });
      }
      walk(el);
      return out;
    },
    querySelector: function (sel) {
      return el.querySelectorAll(sel)[0] || null;
    },
    addEventListener: function () {},
    removeEventListener: function () {}
  };
  return el;
}

var domElements = {};
function resetMockDom() {
  domElements = {
    "lobby-view": createMockElement("section", "lobby-view"),
    "game-view": createMockElement("section", "game-view"),
    "story-stream": createMockElement("main", "story-stream"),
    "status-strip": createMockElement("div", "status-strip"),
    "action-input": createMockElement("textarea", "action-input"),
    "send-btn": createMockElement("button", "send-btn"),
    "undo-turn-btn": createMockElement("button", "undo-turn-btn"),
    "ooc-toggle-btn": createMockElement("button", "ooc-toggle-btn"),
    "quick-chips": createMockElement("div", "quick-chips"),
    "game-title": createMockElement("h1", "game-title"),
    "header-sub": createMockElement("div", "header-sub"),
    "toast": createMockElement("div", "toast")
  };
  domElements["undo-turn-btn"].style.display = "none";
  domElements["undo-turn-btn"].disabled = true;
}
resetMockDom();

global.document = {
  documentElement: createMockElement("html"),
  body: createMockElement("body"),
  getElementById: function (id) {
    if (!domElements[id]) {
      domElements[id] = createMockElement("div", id);
    }
    return domElements[id];
  },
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

async function runV1150Tests() {
  // 1. 版本号、HTML 与 CSS 结构检查（且不修改 version.json）
  (function testVersionHtmlCss() {
    assert.strictEqual(app.APP_VERSION, "1.15.0", "APP_VERSION 应为 1.15.0");
    var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
    assert(html.indexOf("style.css?v=1.15.0") !== -1, "index.html 应更新 style.css?v=1.15.0");
    assert(html.indexOf("app.js?v=1.15.0") !== -1, "index.html 应更新 app.js?v=1.15.0");
    assert(html.indexOf("当前版本 v1.15.0") !== -1, "index.html 应显示当前版本 v1.15.0");
    assert(html.indexOf('id="undo-turn-btn"') !== -1, "index.html 应包含撤回上一回合按钮");
    assert(html.indexOf("撤回上一回合") !== -1);

    var css = fs.readFileSync(path.join(__dirname, "style.css"), "utf8");
    assert(css.indexOf(".settlement-card") !== -1, "style.css 应定义 .settlement-card");
    assert(css.indexOf(".settlement-item") !== -1, "style.css 应定义 .settlement-item");
    assert(css.indexOf(".undo-turn-btn") !== -1, "style.css 应定义 .undo-turn-btn");
    assert(css.indexOf(".footer-top-row") !== -1, "style.css 应定义 .footer-top-row");

    var verJson = JSON.parse(fs.readFileSync(path.join(__dirname, "version.json"), "utf8"));
    assert.strictEqual(verJson.version, "1.14.0", "version.json 不应被修改");
  })();

  // 2. 结算差异计算（时间、各世界书精力/体力字段、XP 与连续升级、NPC 好感/新认识、物品/地点/资金）及无变化行不显示
  (function testSettlementDiffAndZeroChangeOmission() {
    app.clearMemoryStore();
    app.loadWorldbooks();
    var wbSynth = app.createBuiltinWorldbook();
    app.setGameState(app.createDefaultGameState(wbSynth), wbSynth);

    // 默认 XP=0, Lv=1, 充能=100
    var initSt = app.getGameState();
    assert.strictEqual(initSt.stats.xp, 0);
    assert.strictEqual(initSt.stats.level, 1);
    assert.strictEqual(initSt.stats.energy, 100);

    // 2a. 现代合成世界：充能、时间、XP、NPC 好感 + 新 NPC、地点、物品、资金变化
    var reply1 = [
      "你在五金街买下铜线并改进了手机，佐藤大叔看得目瞪口呆。",
      '[STATE: {"success": true, "statDeltas": {"energy": -5, "money": -500, "xp": 20}, "location": "五金街", "timeAdvance": "2小时", "consumed": ["旧智能手机"], "gained": ["微光探测仪"], "npcUpdates": [{"name": "佐藤健太", "affectionDelta": 5}, {"name": "林雨", "relation": "路人", "role": "记者"}]}]'
    ].join("\n");

    var res1 = app.applyStoryTurnResult({ rawReply: reply1, refused: false }, "去五金街买零件并合成");
    assert.strictEqual(res1.refused, false);
    assert(res1.settlement && res1.settlement.hasChanges, "应生成有效回合结算");
    var texts1 = res1.settlement.items.map(function (it) { return it.text; }).join(" | ");
    assert(texts1.indexOf("时间 +") !== -1 && texts1.indexOf("第1天 · 上午") !== -1, "应显示时间推进与当前时间：" + texts1);
    assert(texts1.indexOf("充能 -5（95/100）") !== -1, "现代合成世界应显示充能标签：" + texts1);
    assert(texts1.indexOf("经验 +20（20/100）") !== -1, "应显示 XP 获得与当前进度：" + texts1);
    assert.strictEqual(texts1.indexOf("升级！"), -1, "未达 100 XP 不应显示升级");
    assert(texts1.indexOf("佐藤健太 好感 +5") !== -1, "应显示 NPC 好感变化：" + texts1);
    assert(texts1.indexOf("新认识：林雨") !== -1, "应显示新认识 NPC：" + texts1);
    assert(texts1.indexOf("地点：") !== -1 && texts1.indexOf("五金街") !== -1, "应显示地点变化：" + texts1);
    assert(texts1.indexOf("资金 -500") !== -1, "应显示资金变化：" + texts1);
    assert(texts1.indexOf("获得：微光探测仪") !== -1, "应显示获得物品：" + texts1);
    assert(texts1.indexOf("消耗：旧智能手机") !== -1, "应显示消耗物品：" + texts1);

    // 2b. 再获得 +15 -> 经验 +15（35/100），且只有经验变化，其它未变化行不显示
    var reply2 = '你复盘了系统光幕。\n[STATE: {"statDeltas": {"xp": 15}}]';
    var res2 = app.applyStoryTurnResult({ rawReply: reply2, refused: false }, "复盘系统");
    var items2 = res2.settlement.items;
    assert.strictEqual(items2.length, 1, "无变化的行不应显示，只应保留经验行");
    assert.strictEqual(items2[0].text, "✨ 经验 +15（35/100）");

    // 2c. 连续升级：当前 Lv.1 (35/100)，再获 +280 XP -> 总 315：升 Lv.2 (剩215) -> 升 Lv.3 (剩15/300)
    var reply3 = '灵光一现，连续突破！\n[STATE: {"statDeltas": {"xp": 280}}]';
    var res3 = app.applyStoryTurnResult({ rawReply: reply3, refused: false }, "深入领悟");
    var stAfter3 = app.getGameState();
    assert.strictEqual(stAfter3.stats.level, 3, "应连续升到 Lv.3");
    assert.strictEqual(stAfter3.stats.xp, 15, "升级溢出经验应正确结转（315 - 100 - 200 = 15）");
    var texts3 = res3.settlement.items.map(function (it) { return it.text; }).join(" | ");
    assert(texts3.indexOf("经验 +280（15/300）") !== -1, "连续升级后应显示精确总经验与下级上限：" + texts3);
    assert(texts3.indexOf("升级！Lv.3") !== -1, "应显示升级至 Lv.3：" + texts3);

    // 2d. 完全无变化 [STATE: {}] -> hasChanges=false
    var replyEmpty = "四周风平浪静。\n[STATE: {}]";
    var resEmpty = app.applyStoryTurnResult({ rawReply: replyEmpty, refused: false }, "静静观察");
    assert.strictEqual(resEmpty.settlement, null, "没有任何变化时 settlement 应为 null");

    // 2e. 被拒绝回合不产生结算
    var resRefused = app.applyStoryTurnResult({ rawReply: "我不能继续写。", refused: true }, "违规请求");
    assert.strictEqual(resRefused.settlement, null, "被拒绝回合不显示结算");
  })();

  // 3. 其他世界书精力字段适配（末日「体力」、修仙无精力字段自动补「精力=100」）及旧存档默认值
  (function testEnergyFieldAcrossWorldbooksAndLegacyDefaults() {
    app.clearMemoryStore();
    app.loadWorldbooks();

    // 3a. 末日世界：stamina -> 体力
    var apo = app.createApocalypseWorldbook();
    app.setGameState(app.createDefaultGameState(apo), apo);
    var resApo = app.applyStoryTurnResult({
      rawReply: '翻过铁闸废墟。\n[STATE: {"statDeltas": {"stamina": -15}}]',
      refused: false
    }, "潜入废墟");
    assert(resApo.settlement.items.some(function (it) {
      return it.text.indexOf("体力 -15（70/100）") !== -1;
    }), "末日世界应按 statFields 标签显示「体力」");

    // 3b. 修仙世界：无精力类字段，自动补充 energy（标签「精力」，默认 100）
    var xianxia = app.createXianxiaWorldbook();
    var xxState = app.createDefaultGameState(xianxia);
    assert.strictEqual(xxState.stats.energy, 100, "无精力字段的世界应默认补 energy=100");
    app.setGameState(xxState, xianxia);
    app.renderStatusStrip();
    var stripHtml = domElements["status-strip"].innerHTML;
    assert(stripHtml.indexOf("精力 <b>100/100</b>") !== -1, "状态栏应显示自动补充的「精力」");
    assert(stripHtml.indexOf("等级 <b>Lv.1 (0/100)</b>") !== -1, "状态栏应显示等级与经验");

    var resXx = app.applyStoryTurnResult({
      rawReply: '打坐吐纳。\n[STATE: {"statDeltas": {"energy": -10, "xp": 25}}]',
      refused: false
    }, "打坐");
    assert(resXx.settlement.items.some(function (it) {
      return it.text.indexOf("精力 -10（90/100）") !== -1;
    }), "无精力字段的世界应显示「精力 -10（90/100）」");

    // 3c. 旧存档缺少 xp/level/energy/settlement/undoSnapshots 时安全补齐默认值
    var oldSave = {
      worldbookId: "wb_xianxia",
      turn: 4,
      location: "青云宗·外门药园",
      stats: { role: "外门杂役", realm: "炼气二层", hp: 90, qi: 60, stones: 20 },
      backpack: [{ name: "粗瓷养气丹", count: 1 }],
      history: [
        { role: "user", text: "打坐" },
        { role: "ai", turn: 2, text: "灵气入体。" }
      ]
    };
    var mergedOld = app.mergeGameState(oldSave, xianxia);
    assert.strictEqual(mergedOld.stats.xp, 0, "旧存档缺省 xp 应默认为 0");
    assert.strictEqual(mergedOld.stats.level, 1, "旧存档缺省 level 应默认为 1");
    assert.strictEqual(mergedOld.stats.energy, 100, "旧存档缺省精力应默认为 100");
    assert.deepStrictEqual(mergedOld.undoSnapshots, [], "旧存档缺省 undoSnapshots 应为空数组");
  })();

  // 4. 结算随历史保存、存档码导入导出保留、刷新/重建流后重新渲染且开场/拒答不渲染
  (function testSettlementPersistenceAndRebuildRendering() {
    app.clearMemoryStore();
    app.setApiConfig({ providerMode: "openai", customUrl: "https://example.com/v1", customKey: "k", customModel: "m" });
    app.loadWorldbooks();
    resetMockDom();
    var wb = app.createBuiltinWorldbook();
    app.enterWorldbook(wb.id, { forceNew: true });

    var st = app.getGameState();
    st.openingEntry = { title: "第 1 段 · 专属序章", sub: "东京", text: "序章开启。" };
    st.history = [
      { role: "ai", turn: 1, text: "序章开启。", isOpening: true },
      { role: "user", text: "合成旧手机" }
    ];
    app.applyStoryTurnResult({
      rawReply: '双机合一。\n[STATE: {"statDeltas": {"energy": -5, "xp": 20}, "timeAdvance": "2小时", "consumed": ["旧智能手机 x2"], "gained": ["全息手机"]}]',
      refused: false
    }, "合成旧手机");
    // 再加一条无变化回合与一条被拒绝回合
    st.history.push({ role: "user", text: "发呆" });
    app.applyStoryTurnResult({ rawReply: "无事发生。\n[STATE: {}]", refused: false }, "发呆");
    st.history.push({ role: "user", text: "危险请求" });
    app.applyStoryTurnResult({ rawReply: "我无法满足。", refused: true }, "危险请求");

    app.persistAutoSave();

    // 模拟刷新 / 重新载入存档（包含 JSON 存档码往返）
    var exportedJson = JSON.stringify(app.getGameState());
    var importedState = app.mergeGameState(JSON.parse(exportedJson), wb);
    app.setGameState(importedState, wb);
    app.rebuildStreamFromHistory();

    var streamEl = domElements["story-stream"];
    var settleCards = streamEl.querySelectorAll(".settlement-card");
    assert.strictEqual(settleCards.length, 1, "仅有效且有变化的剧情回合应渲染 1 张结算卡片（开场、无变化、拒答均不显示）");
    var settleHtml = settleCards[0].innerHTML;
    assert(settleHtml.indexOf("📋 回合结算") !== -1, "结算卡应显示「📋 回合结算」");
    assert(settleHtml.indexOf("充能 -5（95/100）") !== -1);
    assert(settleHtml.indexOf("经验 +20（20/100）") !== -1);
  })();

  // 5. 撤回上一回合：恢复完整状态、输入框回填、连续多次撤回、按钮隐藏/禁用、快照上限与持久化、存档隔离
  await (async function testUndoTurnFullLifecycleAndIsolation() {
    app.clearMemoryStore();
    app.setApiConfig({ providerMode: "openai", customUrl: "https://example.com/v1", customKey: "k", customModel: "m" });
    app.loadWorldbooks();
    resetMockDom();
    app.setGrokPassword("pwd-v1150", true);
    app.setApiConfig({ providerMode: "grok", grokModel: "grok-4.7" });
    app.safeStore.set(app.GROK_ENDPOINT_STORAGE_KEY, "https://grok-v1150.example.com");

    var wb = app.createBuiltinWorldbook();
    app.enterWorldbook(wb.id, { forceNew: true });
    app.syncUndoButtonUI();

    var undoBtn = domElements["undo-turn-btn"];
    assert.strictEqual(app.canUndoTurn(), false, "初始无回合时不可撤回");
    assert.strictEqual(undoBtn.style.display, "none", "无撤回回合时按钮应隐藏");
    assert.strictEqual(undoBtn.disabled, true, "无撤回回合时按钮应禁用");

    // 回合 1（第1->2段）
    var turnCount = 0;
    global.fetch = async function (_url, init) {
      turnCount += 1;
      var bodyText = [
        "第 " + turnCount + " 次推演正文。",
        '[STATE: {"statDeltas": {"energy": -5, "xp": 30, "money": 100}, "location": "地点' + turnCount + '", "timeAdvance": "2小时", "gained": ["战利品' + turnCount + '"], "npcUpdates": [{"name": "佐藤健太", "affectionDelta": 2}], "suggestions": ["下一步' + turnCount + '"], "memory": "记忆' + turnCount + '"}]'
      ].join("\n");
      return makeGrokSseResponse(bodyText, init && init.signal);
    };

    domElements["action-input"].value = "第一次探索五金街";
    await app.handleSend();
    assert.strictEqual(app.getGameState().turn, 2);
    assert.strictEqual(app.getGameState().stats.energy, 95);
    assert.strictEqual(app.getGameState().stats.xp, 30);
    assert.strictEqual(app.getGameState().location, "地点1");
    assert.strictEqual(app.canUndoTurn(), true);
    assert.strictEqual(undoBtn.style.display, "", "有可撤回回合时按钮应显示");
    assert.strictEqual(undoBtn.disabled, false, "有可撤回回合时按钮应启用");

    // 连续再跑 12 个回合（共 13 个回合），验证快照上限 = 10 且快照精简（不含 nested history / undoSnapshots）
    for (var t = 2; t <= 13; t++) {
      domElements["action-input"].value = "第" + t + "次行动";
      await app.handleSend();
    }
    var st13 = app.getGameState();
    assert.strictEqual(st13.turn, 14);
    assert.strictEqual(st13.undoSnapshots.length, 10, "最多保留最近 10 个回合快照");
    st13.undoSnapshots.forEach(function (snap) {
      assert.strictEqual(snap.history, undefined, "精简快照不应嵌套存储 history");
      assert.strictEqual(snap.undoSnapshots, undefined, "精简快照不应嵌套存储 undoSnapshots");
      assert.strictEqual(typeof snap.historyLength, "number");
    });

    // 模拟刷新后重新载入当前存档，快照仍持久化并可连续撤回
    var activeId = st13.activeSaveId;
    app.loadSaveSlotById(wb.id, activeId);
    assert.strictEqual(app.getGameState().undoSnapshots.length, 10, "重新载入存档后应保留快照");

    // 连续撤回 2 回合（从 turn 14 -> 13 -> 12）
    var u1 = app.undoLastTurn();
    assert.strictEqual(u1.ok, true);
    assert.strictEqual(u1.recalledText, "第13次行动");
    assert.strictEqual(domElements["action-input"].value, "第13次行动", "撤回后应把玩家输入放回输入框");
    var afterU1 = app.getGameState();
    assert.strictEqual(afterU1.turn, 13);
    assert.strictEqual(afterU1.location, "地点12", "撤回后地点应恢复至第 12 回合后");
    assert.strictEqual(afterU1.stats.energy, 40, "撤回后充能应恢复至 100 - 12*5 = 40");
    assert.strictEqual(afterU1.stats.level, 3, "12*30=360 XP: Lv.1->2 (100), Lv.2->3 (200), 剩 60/300 -> Lv.3");
    assert.strictEqual(afterU1.stats.xp, 60);
    assert.strictEqual(afterU1.backpack.some(function (it) { return it.name === "战利品13"; }), false, "被撤回回合获得的物品应移除");
    assert.strictEqual(afterU1.backpack.some(function (it) { return it.name === "战利品12"; }), true, "上一回合获得的物品应保留");

    var u2 = app.undoLastTurn();
    assert.strictEqual(u2.ok, true);
    assert.strictEqual(u2.recalledText, "第12次行动");
    assert.strictEqual(domElements["action-input"].value, "第12次行动");
    var afterU2 = app.getGameState();
    assert.strictEqual(afterU2.turn, 12);
    assert.strictEqual(afterU2.location, "地点11");
    assert.strictEqual(afterU2.suggestions[0], "下一步11", "建议行动应恢复");
    assert.strictEqual(afterU2.npcs.find(function (n) { return n.name === "佐藤健太"; }).affection, 77, "NPC 好感应恢复到初始55 + 11*2 = 77");

    // 存档隔离：切换到新建存档 / 新游戏时快照不能串到别的存档
    var slot2 = app.createNewSaveSlot(wb.id, { name: "第二个干净存档" });
    assert.strictEqual(slot2.ok, true);
    app.loadSaveSlotById(wb.id, slot2.slot.id);
    assert.strictEqual(app.getGameState().undoSnapshots.length, 0, "新建存档快照必须为空，不能串存档");
    assert.strictEqual(app.canUndoTurn(), false);
    assert.strictEqual(domElements["undo-turn-btn"].style.display, "none");

    // 在新存档推进 1 回合、测试重写本段不重复叠加数值、再撤回到初始
    domElements["action-input"].value = "新存档第一招";
    await app.handleSend();
    assert.strictEqual(app.getGameState().turn, 2);
    var energyAfterFirst = app.getGameState().stats.energy;
    var xpAfterFirst = app.getGameState().stats.xp;
    await app.rewriteLastSegment();
    assert.strictEqual(app.getGameState().turn, 2, "重写本段后回合数应保持 2");
    assert.strictEqual(app.getGameState().stats.energy, energyAfterFirst, "重写本段不应重复扣除精力");
    assert.strictEqual(app.getGameState().stats.xp, xpAfterFirst, "重写本段不应重复叠加经验");
    assert.strictEqual(domElements["story-stream"].querySelectorAll(".settlement-card").length, 1, "重写后应只有 1 张新结算卡片");

    var uNew = app.undoLastTurn();
    assert.strictEqual(uNew.ok, true);
    assert.strictEqual(uNew.recalledText, "新存档第一招");
    assert.strictEqual(app.getGameState().turn, 1);
    assert.strictEqual(app.getGameState().history.length, 0);
    assert.strictEqual(app.canUndoTurn(), false, "撤回完所有回合后按钮应再次隐藏禁用");
    assert.strictEqual(domElements["undo-turn-btn"].style.display, "none");
    assert.strictEqual(domElements["undo-turn-btn"].disabled, true);
  })();

  // 6. 保留 1.14.0 提示词与安全规则（文风块在最后且主导、temperature 0.9、xp schema 提示）
  (function testPromptPreservationAndXpSchema() {
    app.clearMemoryStore();
    var wb = app.createBuiltinWorldbook();
    var st = app.createDefaultGameState(wb);
    var sys = app.buildSystemInstruction(wb, st);
    assert.strictEqual(app.STORY_TURN_TEMPERATURE, 0.9);
    assert(sys.indexOf('"xp": 0') !== -1, "[STATE] schema 应允许输出 xp 变化");
    assert(sys.indexOf(app.SAFETY_BASELINE_PROMPT_LINE) !== -1, "应保留内容安全底线");
    assert(sys.indexOf("文风与叙事要求优先于其他风格性描述") !== -1, "应保留 1.14.0 文风主导块");
    assert(sys.lastIndexOf("【文风要求（主导风格）】") > sys.indexOf("[STATE:"), "文风块应位于系统提示词最后");
  })();

  console.log("ALL V1.15.0 TESTS PASSED!");
}

runV1150Tests().catch(function (err) {
  console.error("V1.15.0 自检失败：", err);
  process.exit(1);
});
