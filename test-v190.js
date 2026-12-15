"use strict";

var assert = require("assert");
var fs = require("fs");
var path = require("path");

function createV190TestDom() {
  var elements = {};

  function collectTree(root, out) {
    out.push(root);
    (root.children || []).forEach(function (ch) {
      collectTree(ch, out);
    });
  }

  function matchesSelector(el, sel) {
    if (!el) return false;
    var classes = String(el.className || "").split(/\s+/).filter(Boolean);
    if (sel === ".inv-check") return classes.indexOf("inv-check") !== -1;
    if (sel === ".inv-check:checked") return classes.indexOf("inv-check") !== -1 && Boolean(el.checked);
    if (sel === ".inv-qty-picker") return classes.indexOf("inv-qty-picker") !== -1;
    if (sel === ".inv-qty-minus") return classes.indexOf("inv-qty-minus") !== -1;
    if (sel === ".inv-qty-plus") return classes.indexOf("inv-qty-plus") !== -1;
    if (sel === ".inv-qty-val") return classes.indexOf("inv-qty-val") !== -1;
    return false;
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
      querySelectorAll: function (sel) {
        var all = [];
        collectTree(el, all);
        return all.slice(1).filter(function (node) { return matchesSelector(node, sel); });
      },
      querySelector: function (sel) {
        return el.querySelectorAll(sel)[0] || null;
      }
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
        if (children.length > 0) {
          return children.map(function (c) { return c.innerHTML || c.textContent || ""; }).join("");
        }
        return el._rawHtml || "";
      },
      set: function (val) {
        el._rawHtml = String(val || "");
        if (val === "") children.length = 0;
      }
    });
    if (id) elements[id] = el;
    return el;
  }

  [
    "toast",
    "drawer-location",
    "drawer-backpack-label",
    "backpack-list",
    "synth-selected-btn",
    "npc-list",
    "drawer-version-label",
    "action-input",
    "story-stream",
    "send-btn"
  ].forEach(function (id) { makeEl(id, "div"); });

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
    querySelectorAll: function (sel) {
      var results = [];
      Object.keys(elements).forEach(function (k) {
        var found = elements[k].querySelectorAll(sel);
        found.forEach(function (item) {
          if (results.indexOf(item) === -1) results.push(item);
        });
      });
      return results;
    },
    querySelector: function (sel) { return doc.querySelectorAll(sel)[0] || null; },
    createElement: function (tag) { return makeEl("", tag); }
  };

  return {
    elements: elements,
    document: doc
  };
}

var dom = createV190TestDom();
global.document = dom.document;

var app = require("./app.js");

function findItem(backpack, name) {
  return backpack.find(function (i) { return i.name === name; });
}

async function runV190Tests() {
  // 1. 版本号与界面文案检查
  (function testVersionAndCopy() {
    assert.strictEqual(app.APP_VERSION, "1.15.0");
    var verJson = JSON.parse(fs.readFileSync(path.join(__dirname, "version.json"), "utf8"));
    assert(["1.13.1", "1.14.0", "1.15.0"].indexOf(verJson.version) !== -1);
    var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
    assert(html.indexOf("style.css?v=1.15.0") !== -1);
    assert(html.indexOf("app.js?v=1.15.0") !== -1);
    assert.strictEqual(html.indexOf("2项以上"), -1, "index.html 不应再出现「2项以上」旧提示");
    assert(html.indexOf("合计2件以上可合成") !== -1, "index.html 应提示按合计件数合成");
  })();

  // 2. 只勾选「旧智能手机 x2」+ 数量选择器交互（默认 2 个可用、调为 1 个不可用、库存为 1 不显示选择器、阻止冒泡）
  (function testSingleItemMultipleCountAndQtyPicker() {
    app.clearMemoryStore();
    app.setApiConfig({ providerMode: "openai", customUrl: "https://example.com/v1", customKey: "k", customModel: "m" });
    app.loadWorldbooks();
    var state = app.createDefaultGameState();
    state.backpack = [
      { name: "旧智能手机", count: 2 },
      { name: "老式充电宝", count: 1 }
    ];
    app.setGameState(state);
    app.renderDrawer();

    assert(dom.elements["drawer-backpack-label"].textContent.indexOf("同一种物品有多个也可合成") !== -1);

    var bpEl = dom.elements["backpack-list"];
    var rows = bpEl.children;
    assert.strictEqual(rows.length, 2);

    var phoneRow = rows[0];
    var chargerRow = rows[1];
    var phoneCb = phoneRow.querySelector(".inv-check");
    var phonePicker = phoneRow.querySelector(".inv-qty-picker");
    var chargerPicker = chargerRow.querySelector(".inv-qty-picker");

    assert(phonePicker, "库存 >= 2 的旧智能手机应生成数量选择器");
    assert.strictEqual(phonePicker.style.display, "none", "未勾选时数量选择器应隐藏");
    assert.strictEqual(chargerPicker, null, "库存为 1 的老式充电宝不应显示数量选择器");
    assert.strictEqual(dom.elements["synth-selected-btn"].style.display, "none");

    // 勾选旧智能手机（默认使用全部库存 2）
    phoneCb.checked = true;
    phoneCb.onchange();
    assert.strictEqual(phonePicker.style.display, "inline-flex", "勾选后应显示数量选择器");
    assert.strictEqual(phoneRow.querySelector(".inv-qty-val").textContent, "2", "默认使用数量应为全部库存 2");
    assert.strictEqual(dom.elements["synth-selected-btn"].style.display, "block", "只勾选旧智能手机 x2（用 2 个）时合成按钮必须可用");
    assert.strictEqual(dom.elements["synth-selected-btn"].textContent, "⚡ 立即合成选中物品（共 2 件）");

    // 点击 - 减少为 1 个：阻止默认和冒泡、按钮隐藏
    var prevented = false;
    var stopped = false;
    phoneRow.querySelector(".inv-qty-minus").onclick({
      preventDefault: function () { prevented = true; },
      stopPropagation: function () { stopped = true; }
    });
    assert.strictEqual(prevented, true, "点击减号必须阻止默认行为以防触发 label checkbox");
    assert.strictEqual(stopped, true, "点击减号必须阻止冒泡");
    assert.strictEqual(phoneCb.checked, true, "checkbox 仍保持勾选");
    assert.strictEqual(phoneRow.querySelector(".inv-qty-val").textContent, "1");
    assert.strictEqual(dom.elements["synth-selected-btn"].style.display, "none", "使用 1 个时合计 < 2，合成按钮不可用");

    // 点击 + 增加回 2 个：合成按钮恢复可用
    phoneRow.querySelector(".inv-qty-plus").onclick({ preventDefault: function () {}, stopPropagation: function () {} });
    assert.strictEqual(phoneRow.querySelector(".inv-qty-val").textContent, "2");
    assert.strictEqual(dom.elements["synth-selected-btn"].style.display, "block");
    assert.strictEqual(dom.elements["synth-selected-btn"].textContent, "⚡ 立即合成选中物品（共 2 件）");

    // 取消勾选后隐藏选择器且按钮隐藏
    phoneCb.checked = false;
    phoneCb.onchange();
    assert.strictEqual(phonePicker.style.display, "none");
    assert.strictEqual(dom.elements["synth-selected-btn"].style.display, "none");
  })();

  // 3. 勾选两个各 1 个的不同物品可用，且提示词写明「名称 x数量」
  (function testTwoDifferentSingleItemsPrompt() {
    app.clearMemoryStore();
    var state = app.createDefaultGameState();
    state.backpack = [
      { name: "旧智能手机", count: 2 },
      { name: "老式充电宝", count: 1 },
      { name: "智能手环", count: 1 }
    ];
    app.setGameState(state);
    app.renderDrawer();

    var rows = dom.elements["backpack-list"].children;
    var chargerCb = rows[1].querySelector(".inv-check");
    var bandCb = rows[2].querySelector(".inv-check");
    chargerCb.checked = true;
    chargerCb.onchange();
    bandCb.checked = true;
    bandCb.onchange();

    assert.strictEqual(dom.elements["synth-selected-btn"].style.display, "block");
    assert.strictEqual(dom.elements["synth-selected-btn"].textContent, "⚡ 立即合成选中物品（共 2 件）");

    var prompt = app.buildSynthPromptFromSelection(app.getSelectedSynthMaterials().items);
    assert(prompt.indexOf("[老式充电宝 x1 + 智能手环 x1]") !== -1, "多种材料提示词应写明各自数量：" + prompt);
    assert(prompt.indexOf("本次消耗材料：老式充电宝 x1、智能手环 x1") !== -1);

    var singleTwoPrompt = app.buildSynthPromptFromSelection([{ name: "旧智能手机", count: 2 }]);
    assert(singleTwoPrompt.indexOf("[旧智能手机 x2]") !== -1, "单种 2 件提示词应包含「旧智能手机 x2」：" + singleTwoPrompt);
    assert(singleTwoPrompt.indexOf("本次消耗材料：旧智能手机 x2") !== -1);

    var sysPrompt = app.buildSystemInstruction(null, state);
    assert(sysPrompt.indexOf("旧智能手机 x2") !== -1, "系统指令应提醒模型按名称 x数量写明 consumed");
  })();

  // 4. 按钮发起合成的背包扣减准确性：模型漏写数量 / 没写 consumed / 写对数量（不重扣）/ 全部用光移除
  (function testPendingMaterialsAccurateDeduction() {
    var userPrompt = app.buildSynthPromptFromSelection([{ name: "旧智能手机", count: 2 }]);

    // 场景 A：模型只写了 "旧智能手机"（不带数量），库存 3 -> 准确扣减 2，剩 1
    var stA = app.createDefaultGameState();
    stA.backpack = [{ name: "旧智能手机", count: 3 }];
    app.setGameState(stA);
    app.setPendingSynthMaterials([{ name: "旧智能手机", count: 2 }], userPrompt);
    app.parseAndApplyState(
      '两部手机融合成一台设备。\n[SYNTHESIS]\n产物名称：【双核共鸣机】\n[/SYNTHESIS]\n[STATE: {"success": true, "consumed": ["旧智能手机"], "gained": ["双核共鸣机"]}]',
      userPrompt
    );
    assert.strictEqual(findItem(app.getGameState().backpack, "旧智能手机").count, 1, "模型漏写数量时应准确扣 2 个剩 1 个");
    assert.strictEqual(findItem(app.getGameState().backpack, "双核共鸣机").count, 1);
    assert.strictEqual(app.getPendingSynthMaterials(), null, "结算后待扣减材料应清除");

    // 场景 B：模型根本没写 consumed（或 consumed: []），库存 3 -> 准确扣减 2，剩 1
    var stB = app.createDefaultGameState();
    stB.backpack = [{ name: "旧智能手机", count: 3 }];
    app.setGameState(stB);
    app.setPendingSynthMaterials([{ name: "旧智能手机", count: 2 }], userPrompt);
    app.parseAndApplyState(
      '光芒凝聚。\n[SYNTHESIS]\n产物名称：【量子手机】\n[/SYNTHESIS]\n[STATE: {"success": true, "consumed": [], "gained": ["量子手机"]}]',
      userPrompt
    );
    assert.strictEqual(findItem(app.getGameState().backpack, "旧智能手机").count, 1, "模型未写 consumed 时也应准确扣 2 个");

    // 场景 C：模型写对了 "旧智能手机 x2"，库存 3 -> 不能重复扣成 4 个，必须剩 1 个
    var stC = app.createDefaultGameState();
    stC.backpack = [{ name: "旧智能手机", count: 3 }];
    app.setGameState(stC);
    app.setPendingSynthMaterials([{ name: "旧智能手机", count: 2 }], userPrompt);
    app.parseAndApplyState(
      '融合完成。\n[SYNTHESIS]\n产物名称：【星辰终端】\n[/SYNTHESIS]\n[STATE: {"success": true, "consumed": ["旧智能手机 x2"], "gained": ["星辰终端"]}]',
      userPrompt
    );
    assert.strictEqual(findItem(app.getGameState().backpack, "旧智能手机").count, 1, "模型写对数量时绝不能重复扣减");

    // 场景 D：库存 2 用 2 个 -> 减到 0 移除
    var stD = app.createDefaultGameState();
    stD.backpack = [{ name: "旧智能手机", count: 2 }];
    app.setGameState(stD);
    app.setPendingSynthMaterials([{ name: "旧智能手机", count: 2 }], userPrompt);
    app.parseAndApplyState(
      '两部旧智能手机熔铸成新造物。\n[SYNTHESIS]\n产物名称：【全息终端】\n[/SYNTHESIS]\n[STATE: {"success": true, "consumed": ["旧智能手机"], "gained": ["全息终端"]}]',
      userPrompt
    );
    assert.strictEqual(findItem(app.getGameState().backpack, "旧智能手机"), undefined, "旧智能手机 x2 消耗后应从背包移除");
    assert.strictEqual(findItem(app.getGameState().backpack, "全息终端").count, 1);
  })();

  // 5. 合成失败或回复缺少 [STATE] 时不扣减，且清除待扣减材料；保留成人安全底线
  (function testFailureAndMissingStateNoDeduction() {
    var userPrompt = app.buildSynthPromptFromSelection([{ name: "旧智能手机", count: 2 }]);

    // 失败
    var stFail = app.createDefaultGameState();
    stFail.backpack = [{ name: "旧智能手机", count: 2 }];
    app.setGameState(stFail);
    app.setPendingSynthMaterials([{ name: "旧智能手机", count: 2 }], userPrompt);
    app.parseAndApplyState(
      '能量不稳定，这次融合失败了。\n[STATE: {"success": false, "consumed": ["旧智能手机 x2"], "gained": []}]',
      userPrompt
    );
    assert.strictEqual(findItem(app.getGameState().backpack, "旧智能手机").count, 2, "合成失败时绝不能扣减");
    assert.strictEqual(app.getPendingSynthMaterials(), null, "失败结算后也应清除待扣减材料");

    // 缺少 [STATE]
    var stNoState = app.createDefaultGameState();
    stNoState.backpack = [{ name: "旧智能手机", count: 2 }];
    app.setGameState(stNoState);
    app.setPendingSynthMaterials([{ name: "旧智能手机", count: 2 }], userPrompt);
    app.parseAndApplyState("设备在桌上微微震动，光幕缓缓散开。", userPrompt);
    assert.strictEqual(findItem(app.getGameState().backpack, "旧智能手机").count, 2, "回复缺少 [STATE] 时绝不能扣减");
    assert.strictEqual(app.getPendingSynthMaterials(), null);

    // 文字输入“合成两部旧智能手机”仍正常工作
    var stTyped = app.createDefaultGameState();
    stTyped.backpack = [{ name: "旧智能手机", count: 2 }];
    app.setGameState(stTyped);
    app.parseAndApplyState(
      '两部手机化作一体。\n[SYNTHESIS]\n产物名称：【极客核心】\n[/SYNTHESIS]\n[STATE: {"success": true, "gained": ["极客核心"]}]',
      "合成两部旧智能手机"
    );
    assert.strictEqual(findItem(app.getGameState().backpack, "旧智能手机"), undefined, "文字输入合成两部旧智能手机应继续正常工作");

    // 成人安全底线保持原样
    assert(app.ADULT_CONTENT_PROMPT_BLOCK.indexOf("任何情况下都不得涉及未成年人或任何看起来未成年的角色的性或暧昧内容。") !== -1);
    assert(app.ADULT_CONTENT_PROMPT_BLOCK.indexOf("任何情况下都不得描写非自愿、强迫、胁迫或无法表示同意的性内容；亲密关系必须建立在双方自愿之上。") !== -1);
    assert(app.SAFETY_BASELINE_PROMPT_LINE.indexOf("未成年人") !== -1);
  })();

  console.log("ALL V1.9.0 TESTS PASSED!");
}

runV190Tests().catch(function (err) {
  console.error(err);
  process.exit(1);
});
