"use strict";

var assert = require("assert");
var fs = require("fs");
var path = require("path");

function createApkTestDom() {
  var elements = {};
  var overlayOrder = [
    "drawer-overlay",
    "worldbook-editor-overlay",
    "wb-import-overlay",
    "model-overlay",
    "wb-action-overlay",
    "adult-confirm-overlay",
    "sim-overlay",
    "memory-overlay",
    "persona-overlay",
    "new-game-persona-overlay",
    "saves-overlay",
    "npc-chat-overlay"
  ];

  function makeEl(id) {
    var classes = new Set();
    var attrs = {};
    var children = [];
    var el = {
      id: id,
      value: "",
      textContent: "",
      innerHTML: "",
      placeholder: "",
      checked: false,
      disabled: false,
      style: { display: "" },
      className: "",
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
      querySelectorAll: function () { return []; },
      querySelector: function () { return null; }
    };
    elements[id] = el;
    return el;
  }

  overlayOrder.forEach(makeEl);
  [
    "toast",
    "lobby-view",
    "game-view",
    "lobby-fullscreen-btn",
    "fullscreen-toggle-btn",
    "fullscreen-compact-btn",
    "game-header",
    "header-compact-text",
    "header-collapse-btn",
    "header-expand-btn",
    "adult-mode-toggle",
    "adult-mode-status-tag",
    "adult-confirm-message"
  ].forEach(makeEl);

  var docEl = makeEl("_documentElement");
  var bodyEl = makeEl("_body");

  var doc = {
    fullscreenElement: null,
    webkitFullscreenElement: null,
    msFullscreenElement: null,
    documentElement: docEl,
    body: bodyEl,
    activeElement: null,
    addEventListener: function () {},
    removeEventListener: function () {},
    getElementById: function (id) { return elements[id] || makeEl(id); },
    querySelectorAll: function (sel) {
      if (sel === ".overlay.open") {
        return overlayOrder
          .map(function (id) { return elements[id]; })
          .filter(function (el) { return el && el.classList.contains("open"); });
      }
      return [];
    },
    querySelector: function () { return null; },
    createElement: function (tag) { return makeEl("_dyn_" + tag + "_" + Math.random()); }
  };

  return {
    elements: elements,
    documentElement: docEl,
    body: bodyEl,
    document: doc
  };
}

var dom = createApkTestDom();
global.document = dom.document;
global.window = { addEventListener: function () {} };
var mockUa = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36";
Object.defineProperty(global, "navigator", {
  configurable: true,
  get: function () { return { userAgent: mockUa }; }
});

var app = require("./app.js");

async function runApkTests() {
  // 1. 版本保持 1.9.0 且 CSS 安全区兼容变量存在
  (function testVersionAndCssSafeArea() {
    assert.strictEqual(app.APP_VERSION, "1.9.0", "版本号应保持 1.9.0 不变");
    var css = fs.readFileSync(path.join(__dirname, "style.css"), "utf8");
    assert(css.indexOf("var(--wanwu-safe-top, 0px)") !== -1, "CSS 应兼容 --wanwu-safe-top");
    assert(css.indexOf("var(--wanwu-safe-bottom, 0px)") !== -1, "CSS 应兼容 --wanwu-safe-bottom");
    assert(css.indexOf("var(--wanwu-safe-left, 0px)") !== -1, "CSS 应兼容 --wanwu-safe-left");
    assert(css.indexOf("var(--wanwu-safe-right, 0px)") !== -1, "CSS 应兼容 --wanwu-safe-right");
    assert(css.indexOf("html.is-android-app #lobby-fullscreen-btn") !== -1, "CSS 应在 App 模式下隐藏全屏按钮");
    assert(app.ADULT_CONTENT_PROMPT_BLOCK.indexOf("任何情况下都不得涉及未成年人或任何看起来未成年的角色的性或暧昧内容。") !== -1);
    assert(app.SAFETY_BASELINE_PROMPT_LINE.indexOf("非自愿") !== -1);
  })();

  // 2. 非 App 浏览器环境 UA 检测为 false，不加 is-android-app 类
  (function testBrowserUaDetection() {
    mockUa = "Mozilla/5.0 (Linux; Android 14) Chrome/126.0 Mobile Safari/537.36";
    assert.strictEqual(app.isAndroidAppEnv(), false);
    assert.strictEqual(app.applyAndroidAppClass(), false);
    assert.strictEqual(dom.documentElement.classList.contains("is-android-app"), false);
  })();

  // 3. 安卓 App 内：UA 识别、加 html.is-android-app、隐藏全屏按钮、禁用全屏切换与本地偏好触发
  await (async function testAndroidAppEnvFullscreenDisabled() {
    app.clearMemoryStore();
    app.setApiConfig({ providerMode: "openai", customUrl: "https://example.com/v1", customKey: "k", customModel: "m" });
    app.loadWorldbooks();

    mockUa = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Mobile Safari/537.36 WanwuHechengApp/1.0";
    assert.strictEqual(app.isAndroidAppEnv(), true);
    assert.strictEqual(app.applyAndroidAppClass(), true);
    assert.strictEqual(dom.documentElement.classList.contains("is-android-app"), true, "html 应添加 is-android-app 类");

    // 即使本地保存了全屏偏好，App 内也不应开启伪全屏或请求系统全屏
    var reqCalled = false;
    dom.documentElement.requestFullscreen = function () {
      reqCalled = true;
      return Promise.resolve();
    };
    app.safeStore.set(app.FULLSCREEN_PREF_STORAGE_KEY, "1");
    assert.strictEqual(app.loadFullscreenPreference(), false, "App 内应忽略全屏偏好");
    assert.strictEqual(app.isPseudoFullscreenActive(), false);
    assert.strictEqual(dom.body.classList.contains("is-pseudo-fullscreen"), false);
    assert.strictEqual(reqCalled, false);

    // 三个全屏按钮均应隐藏
    app.syncHeaderAndFullscreenUI();
    assert.strictEqual(dom.elements["lobby-fullscreen-btn"].style.display, "none");
    assert.strictEqual(dom.elements["fullscreen-toggle-btn"].style.display, "none");
    assert.strictEqual(dom.elements["fullscreen-compact-btn"].style.display, "none");

    // 调用 toggleFullscreenMode() 在 App 内不做任何事
    var toggled = await app.toggleFullscreenMode();
    assert.strictEqual(toggled, false);
    assert.strictEqual(reqCalled, false, "App 内不得请求系统全屏");
    assert.strictEqual(dom.body.classList.contains("is-pseudo-fullscreen"), false, "App 内不得启用伪全屏");
    assert.strictEqual(app.isAnyFullscreenActive(), false);
  })();

  // 4. window.wanwuHandleBack() 返回键分层处理
  (function testWanwuHandleBack() {
    assert.strictEqual(typeof global.window.wanwuHandleBack, "function", "window.wanwuHandleBack 必须存在");
    app.clearMemoryStore();
    app.setApiConfig({ providerMode: "openai", customUrl: "https://example.com/v1", customKey: "k", customModel: "m" });
    app.loadWorldbooks();

    // 初始大厅、无弹窗 -> 返回 false（交由 App 再按一次退出）
    dom.elements["lobby-view"].style.display = "flex";
    dom.elements["game-view"].style.display = "none";
    assert.strictEqual(global.window.wanwuHandleBack(), false, "大厅且无弹窗时应返回 false");

    // 进入剧情页 -> 无弹窗时返回大厅并返回 true
    app.enterWorldbook("wb_modern_synth");
    assert.strictEqual(dom.elements["game-view"].style.display, "flex");
    assert.strictEqual(dom.elements["lobby-view"].style.display, "none");

    // 若叠加了多层弹窗（sim-overlay + npc-chat-overlay），优先逐层关闭最上层并返回 true
    global.window.openOverlay("sim-overlay");
    global.window.openOverlay("npc-chat-overlay");
    assert.strictEqual(dom.elements["npc-chat-overlay"].classList.contains("open"), true);
    assert.strictEqual(dom.elements["sim-overlay"].classList.contains("open"), true);

    assert.strictEqual(global.window.wanwuHandleBack(), true, "应先关闭最上层的角色私聊弹窗");
    assert.strictEqual(dom.elements["npc-chat-overlay"].classList.contains("open"), false);
    assert.strictEqual(dom.elements["sim-overlay"].classList.contains("open"), true);
    assert.strictEqual(dom.elements["game-view"].style.display, "flex", "关闭弹窗时不应直接离开剧情页");

    assert.strictEqual(global.window.wanwuHandleBack(), true, "再次按返回应关闭 sim-overlay");
    assert.strictEqual(dom.elements["sim-overlay"].classList.contains("open"), false);

    // 成人确认弹窗打开时按返回应走取消确认逻辑并保持 adultMode 关闭
    app.onAdultModeToggleChange(true);
    assert.strictEqual(app.isAdultConfirmPending(), true);
    assert.strictEqual(global.window.wanwuHandleBack(), true, "应关闭成人确认弹窗");
    assert.strictEqual(app.isAdultConfirmPending(), false);
    assert.strictEqual(app.isAdultModeEnabled(), false);

    // 无弹窗时在剧情页按返回 -> 返回大厅并返回 true
    assert.strictEqual(global.window.wanwuHandleBack(), true, "剧情页无弹窗按返回应回大厅并返回 true");
    assert.strictEqual(dom.elements["lobby-view"].style.display, "flex");
    assert.strictEqual(dom.elements["game-view"].style.display, "none");

    // 再次在大厅按返回 -> 返回 false
    assert.strictEqual(global.window.wanwuHandleBack(), false, "回到大厅后无弹窗按返回应返回 false");
  })();

  console.log("ALL APK TESTS PASSED!");
}

runApkTests().catch(function (err) {
  console.error(err);
  process.exit(1);
});
