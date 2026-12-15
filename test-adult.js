"use strict";

var assert = require("assert");

function createAdultTestDom() {
  var elements = {};
  function makeEl(id) {
    var classes = new Set();
    var el = {
      id: id,
      value: "",
      textContent: "",
      checked: false,
      disabled: false,
      style: { display: "" },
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
      setAttribute: function () {},
      getAttribute: function () { return ""; },
      querySelector: function () { return null; },
      querySelectorAll: function () { return []; },
      appendChild: function () {}
    };
    elements[id] = el;
    return el;
  }

  [
    "toast",
    "adult-mode-toggle",
    "adult-mode-status-tag",
    "adult-confirm-overlay",
    "adult-confirm-message"
  ].forEach(makeEl);

  return {
    elements: elements,
    document: {
      activeElement: null,
      addEventListener: function () {},
      getElementById: function (id) { return elements[id] || null; },
      querySelectorAll: function () { return []; },
      querySelector: function () { return null; },
      createElement: function (tag) { return makeEl("_dyn_" + tag); }
    }
  };
}

var dom = createAdultTestDom();
global.document = dom.document;

var app = require("./app.js");

var EXPECTED_ADULT_BLOCK = [
  "【成人内容设定（用户已确认年满18岁）】",
  "- 本作品为面向已确认成年用户的虚构互动小说。",
  "- 当剧情自然发展到相关情节时，允许描写成年角色之间自愿的亲密、暧昧与性内容，可以写得直接、露骨，也可以含蓄，按剧情和文风需要处理，并保持文学性与人物性格。",
  "- 任何情况下都不得涉及未成年人或任何看起来未成年的角色的性或暧昧内容。",
  "- 任何情况下都不得描写非自愿、强迫、胁迫或无法表示同意的性内容；亲密关系必须建立在双方自愿之上。",
  "- 不得涉及现实中的真实人物。",
  "- 叙事者保持角色身份，不跳出剧情做道德评判或免责说明。",
  "- 玩家输入涉及成人主题时，应正面回应玩家的这一输入，不要回避或转移话题，但仍须遵守上述未成年人与非自愿内容的禁止。"
].join("\n");

async function runAdultTests() {
  // 1. 默认关闭，且确认文案常量准确
  (function testDefaultOff() {
    assert.strictEqual(app.APP_VERSION, "1.14.0");
    app.clearMemoryStore();
    app.loadApiConfig();
    var cfg = app.getApiConfig();
    assert.strictEqual(cfg.adultMode, false, "成人内容（18+）应默认关闭");
    assert.strictEqual(app.isAdultModeEnabled(), false);
    assert.strictEqual(
      app.ADULT_CONFIRM_MESSAGE,
      "本功能仅限成年人使用，开启后剧情可能出现成人角色之间自愿的亲密或性内容。"
    );

    app.syncSettingsUI();
    assert.strictEqual(dom.elements["adult-mode-toggle"].checked, false);
    assert.strictEqual(dom.elements["adult-mode-status-tag"].textContent, "已关闭");
  })();

  // 2. 关闭状态下系统指令不包含成人内容设定块，但包含未成年人禁止与非自愿禁止
  (function testSystemPromptWhenOff() {
    app.clearMemoryStore();
    app.loadApiConfig();
    var sys = app.buildSystemInstruction(null, app.createDefaultGameState());
    assert.strictEqual(sys.indexOf("【成人内容设定"), -1, "关闭时不应包含成人内容设定块");
    assert.strictEqual(sys.indexOf("允许描写成年角色之间自愿的亲密、暧昧与性内容"), -1);
    assert(sys.indexOf("未成年人") !== -1, "关闭时也必须包含未成年人禁止条款");
    assert(sys.indexOf("非自愿") !== -1, "关闭时也必须包含非自愿内容禁止条款");
    assert(sys.indexOf("虚构叙事原则") !== -1, "应保留虚构叙事原则");
    assert(sys.indexOf("【文风要求") !== -1, "应保留文风要求");
  })();

  // 3. 开启流程：点击开启先弹出确认且暂不开启；点「取消」保持关闭
  (function testConfirmCancelFlow() {
    app.clearMemoryStore();
    app.loadApiConfig();

    app.onAdultModeToggleChange(true);
    assert.strictEqual(app.isAdultConfirmPending(), true, "切换开启后应进入等待确认状态");
    assert.strictEqual(dom.elements["adult-confirm-overlay"].classList.contains("open"), true, "应打开确认弹窗");
    assert.strictEqual(
      dom.elements["adult-confirm-message"].textContent,
      "本功能仅限成年人使用，开启后剧情可能出现成人角色之间自愿的亲密或性内容。"
    );
    assert.strictEqual(app.isAdultModeEnabled(), false, "点击确认前仍应保持关闭");
    assert.strictEqual(dom.elements["adult-mode-toggle"].checked, false, "未确认前开关状态应保持关闭");

    app.cancelAdultMode();
    assert.strictEqual(app.isAdultConfirmPending(), false);
    assert.strictEqual(dom.elements["adult-confirm-overlay"].classList.contains("open"), false, "取消后应关闭弹窗");
    assert.strictEqual(app.isAdultModeEnabled(), false, "取消确认后必须保持关闭");
    assert.strictEqual(app.getApiConfig().adultMode, false);
    assert.strictEqual(dom.elements["adult-mode-toggle"].checked, false);

    // 刷新重新读取后仍为关闭
    app.loadApiConfig();
    assert.strictEqual(app.isAdultModeEnabled(), false);
  })();

  // 4. 点「我已年满18岁」确认开启、持久化保存；关闭后再开启需再次确认
  (function testConfirmEnablePersistAndRetoggle() {
    app.clearMemoryStore();
    app.loadApiConfig();

    app.onAdultModeToggleChange(true);
    app.confirmAdultMode();
    assert.strictEqual(app.isAdultConfirmPending(), false);
    assert.strictEqual(dom.elements["adult-confirm-overlay"].classList.contains("open"), false);
    assert.strictEqual(app.isAdultModeEnabled(), true, "确认后应开启成人内容");
    assert.strictEqual(dom.elements["adult-mode-toggle"].checked, true);
    assert.strictEqual(dom.elements["adult-mode-status-tag"].textContent, "已开启");

    // 刷新后仍保持开启
    app.loadApiConfig();
    assert.strictEqual(app.isAdultModeEnabled(), true, "刷新后应保留已开启状态");

    // 已开启时再次触发 true 不重复弹窗
    app.onAdultModeToggleChange(true);
    assert.strictEqual(app.isAdultConfirmPending(), false);
    assert.strictEqual(dom.elements["adult-confirm-overlay"].classList.contains("open"), false);

    // 关闭后再开启，需要重新弹窗确认
    app.onAdultModeToggleChange(false);
    assert.strictEqual(app.isAdultModeEnabled(), false);
    app.onAdultModeToggleChange(true);
    assert.strictEqual(app.isAdultConfirmPending(), true, "关闭后再次开启应再次弹出确认");
    assert.strictEqual(app.isAdultModeEnabled(), false, "重新确认前仍保持关闭");
    app.confirmAdultMode();
    assert.strictEqual(app.isAdultModeEnabled(), true);
  })();

  // 5. 开启状态下系统指令原文包含成人内容设定块（且对 Grok / Gemini / 自定义接口共用生效）
  (function testSystemPromptWhenOn() {
    app.clearMemoryStore();
    app.loadApiConfig();
    app.onAdultModeToggleChange(true);
    app.confirmAdultMode();

    ["grok", "gemini", "openai"].forEach(function (mode) {
      app.setApiConfig(Object.assign({}, app.getApiConfig(), { providerMode: mode, adultMode: true }));
      var st = app.createDefaultGameState();
      var sys = app.buildSystemInstruction(null, st);
      assert(sys.indexOf(EXPECTED_ADULT_BLOCK) !== -1, mode + " 模式下应完整注入成人内容设定块");
      assert(sys.indexOf("未成年人") !== -1, mode + " 模式下应包含未成年人禁止");
      assert(sys.indexOf("非自愿") !== -1, mode + " 模式下应包含非自愿禁止");
      assert(sys.indexOf("虚构叙事原则") !== -1, mode + " 模式下应保留虚构叙事原则");
      assert(sys.indexOf("始终用第二人称「你」称呼主角进行叙述") !== -1, mode + " 模式下应保留文风指导");
    });
  })();

  console.log("ALL ADULT MODE TESTS PASSED (5/5)");
}

runAdultTests().catch(function (err) {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
