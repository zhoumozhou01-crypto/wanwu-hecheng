"use strict";

var assert = require("assert");
var fs = require("fs");
var path = require("path");

function createV181TestDom() {
  var elements = {};
  var listeners = {};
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
      getAttribute: function (k) { return attrs[k] || ""; },
      appendChild: function (child) { children.push(child); return child; },
      querySelector: function () { return null; },
      querySelectorAll: function () { return []; }
    };
    elements[id] = el;
    return el;
  }

  [
    "toast",
    "lobby-view",
    "game-view",
    "lobby-fullscreen-btn",
    "game-header",
    "header-compact-text",
    "header-collapse-btn",
    "header-expand-btn",
    "fullscreen-toggle-btn",
    "fullscreen-compact-btn"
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
    addEventListener: function (type, fn) {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(fn);
    },
    removeEventListener: function (type, fn) {
      if (!listeners[type]) return;
      listeners[type] = listeners[type].filter(function (f) { return f !== fn; });
    },
    dispatch: function (type, ev) {
      (listeners[type] || []).slice().forEach(function (fn) { fn(ev || {}); });
    },
    getElementById: function (id) { return elements[id] || makeEl(id); },
    querySelectorAll: function () { return []; },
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

var dom = createV181TestDom();
global.document = dom.document;

var app = require("./app.js");

async function runV181Tests() {
  // 1. HTML 与 CSS 结构：大厅全屏按钮、全局伪全屏样式覆盖所有视图（含大厅与亮/暗主题背景）
  (function testLobbyButtonAndGlobalPseudoCss() {
    assert.strictEqual(app.APP_VERSION, "1.15.0");
    var verJson = JSON.parse(fs.readFileSync(path.join(__dirname, "version.json"), "utf8"));
    assert(["1.13.1", "1.14.0", "1.15.0"].indexOf(verJson.version) !== -1);

    var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
    assert(html.indexOf('id="lobby-fullscreen-btn"') !== -1, "大厅顶部应有全屏按钮");
    assert(html.indexOf("style.css?v=1.15.0") !== -1);
    assert(html.indexOf("app.js?v=1.15.0") !== -1);

    var css = fs.readFileSync(path.join(__dirname, "style.css"), "utf8");
    assert(css.indexOf("body.is-pseudo-fullscreen .app-view") !== -1, "伪全屏样式应覆盖所有 .app-view");
    assert(css.indexOf("body.is-pseudo-fullscreen #lobby-view") !== -1, "伪全屏样式应覆盖大厅 #lobby-view");
    assert(css.indexOf("var(--bg-page)") === -1, "不应使用不存在的 --bg-page 变量");
    assert(css.indexOf("background: var(--bg-main);") !== -1, "应使用主题变量 --bg-main");
  })();

  // 2. 跨视图保持全屏：剧情页开启全屏 -> 返回大厅仍全屏 -> 再进世界仍全屏
  await (async function testFullscreenPersistsAcrossViews() {
    app.clearMemoryStore();
    app.setApiConfig({ providerMode: "openai", customUrl: "https://example.com/v1", customKey: "k", customModel: "m" });
    app.loadWorldbooks();

    // 模拟系统全屏接口
    var exitCalls = 0;
    dom.documentElement.requestFullscreen = async function () {
      dom.document.fullscreenElement = dom.documentElement;
      app.handleFullscreenChangeEvent();
    };
    dom.document.exitFullscreen = async function () {
      exitCalls += 1;
      dom.document.fullscreenElement = null;
      app.handleFullscreenChangeEvent();
    };

    app.enterWorldbook("wb_modern_synth");
    await app.toggleFullscreenMode();
    assert.strictEqual(app.isAnyFullscreenActive(), true, "剧情页开启系统全屏成功");
    assert.strictEqual(dom.elements["game-header"].classList.contains("is-collapsed"), true, "全屏下剧情页顶栏自动折叠");
    assert.strictEqual(dom.elements["lobby-fullscreen-btn"].textContent, "⛶ 退出", "大厅按钮应同步为退出");
    assert.strictEqual(dom.elements["fullscreen-toggle-btn"].textContent, "⛶ 退出", "剧情页按钮应同步为退出");

    // 返回大厅：绝不能退出全屏
    var retOk = app.returnToLobby();
    assert.strictEqual(retOk, true);
    assert.strictEqual(exitCalls, 0, "returnToLobby 不应调用 exitFullscreen");
    assert.strictEqual(app.isAnyFullscreenActive(), true, "返回大厅后全屏必须保持开启");
    assert.strictEqual(dom.document.fullscreenElement, dom.documentElement, "系统全屏元素不应被退出");
    assert.strictEqual(dom.elements["lobby-view"].style.display, "flex");
    assert.strictEqual(dom.elements["lobby-fullscreen-btn"].textContent, "⛶ 退出", "返回大厅后大厅按钮仍显示退出");

    // 再进入另一部世界：继续保持全屏与顶栏折叠
    app.enterWorldbook("wb_xianxia");
    assert.strictEqual(app.isAnyFullscreenActive(), true, "再进入世界仍应保持全屏");
    assert.strictEqual(dom.elements["game-header"].classList.contains("is-collapsed"), true, "进入世界时顶部栏应继续自动折叠");

    // 同样验证页面内伪全屏跨视图保持
    await app.toggleFullscreenMode();
    assert.strictEqual(app.isAnyFullscreenActive(), false);
    delete dom.documentElement.requestFullscreen;
    delete dom.documentElement.webkitRequestFullscreen;
    delete dom.documentElement.msRequestFullscreen;

    await app.toggleFullscreenMode();
    assert.strictEqual(app.isPseudoFullscreenActive(), true, "应进入伪全屏");
    assert.strictEqual(dom.body.classList.contains("is-pseudo-fullscreen"), true);

    app.returnToLobby();
    assert.strictEqual(app.isPseudoFullscreenActive(), true, "伪全屏返回大厅后仍应保持");
    assert.strictEqual(dom.body.classList.contains("is-pseudo-fullscreen"), true, "body 伪全屏类名应保持");

    app.enterWorldbook("wb_fantasy");
    assert.strictEqual(app.isPseudoFullscreenActive(), true, "伪全屏进入新世界仍应保持");
    assert.strictEqual(dom.body.classList.contains("is-pseudo-fullscreen"), true);
    assert.strictEqual(dom.elements["game-header"].classList.contains("is-collapsed"), true);
  })();

  // 3. 偏好保存与刷新恢复：启用伪全屏保持视觉，并在下次用户点击时静默尝试请求系统全屏
  await (async function testPreferenceRestoreAndGestureUpgrade() {
    app.clearMemoryStore();
    app.safeStore.set(app.FULLSCREEN_PREF_STORAGE_KEY, "1");

    var reqCount = 0;
    dom.documentElement.requestFullscreen = function () {
      reqCount += 1;
      return Promise.reject(new Error("blocked"));
    };

    app.loadFullscreenPreference();
    assert.strictEqual(app.isAnyFullscreenActive(), true, "刷新恢复偏好应开启全屏");
    assert.strictEqual(app.isPseudoFullscreenActive(), true, "刷新后应先以伪全屏保持视觉全屏");
    assert.strictEqual(dom.body.classList.contains("is-pseudo-fullscreen"), true);
    assert.strictEqual(dom.elements["lobby-fullscreen-btn"].textContent, "⛶ 退出");

    // 清空 toast，模拟第一次用户轻触页面：尝试一次系统全屏，失败后静默保持伪全屏不反复弹提示
    dom.elements["toast"].textContent = "";
    dom.document.dispatch("click", { target: { closest: function () { return null; } } });
    await Promise.resolve();
    await Promise.resolve();
    assert.strictEqual(reqCount, 1, "首次轻触应尝试一次请求系统全屏");
    assert.strictEqual(app.isPseudoFullscreenActive(), true, "拒绝后应继续保持伪全屏");
    assert.strictEqual(dom.elements["toast"].textContent, "", "静默失败时不应反复弹出提示");

    // 再次点击不再重复请求
    dom.document.dispatch("click", { target: { closest: function () { return null; } } });
    assert.strictEqual(reqCount, 1, "只能自动尝试一次系统全屏");
  })();

  // 4. 系统外部退出全屏时（fullscreenchange），同步全局状态与所有按钮
  await (async function testSystemFullscreenChangeSync() {
    app.clearMemoryStore();
    app.setApiConfig({ providerMode: "openai", customUrl: "https://example.com/v1", customKey: "k", customModel: "m" });
    app.loadWorldbooks();
    app.setHeaderCollapsed(false);

    dom.documentElement.requestFullscreen = async function () {
      dom.document.fullscreenElement = dom.documentElement;
      app.handleFullscreenChangeEvent();
    };

    app.enterWorldbook("wb_modern_synth");
    await app.toggleFullscreenMode();
    assert.strictEqual(app.isAnyFullscreenActive(), true);
    assert.strictEqual(app.safeStore.get(app.FULLSCREEN_PREF_STORAGE_KEY), "1");

    // 模拟用户在系统层面按 Esc / 返回手势退出系统全屏
    dom.document.fullscreenElement = null;
    app.handleFullscreenChangeEvent();

    assert.strictEqual(app.isAnyFullscreenActive(), false, "系统退出后应同步全局全屏状态为关闭");
    assert.strictEqual(app.safeStore.get(app.FULLSCREEN_PREF_STORAGE_KEY), "0", "系统退出后偏好同步更新为关闭");
    assert.strictEqual(dom.elements["lobby-fullscreen-btn"].textContent, "⛶", "大厅按钮应同步为进入全屏");
    assert.strictEqual(dom.elements["fullscreen-toggle-btn"].textContent, "⛶", "剧情页按钮应同步为进入全屏");
    assert.strictEqual(dom.elements["game-header"].classList.contains("is-collapsed"), false, "应恢复进入全屏前的顶部展开状态");
  })();

  console.log("ALL V1.8.1 TESTS PASSED!");
}

runV181Tests().catch(function (err) {
  console.error(err);
  process.exit(1);
});
