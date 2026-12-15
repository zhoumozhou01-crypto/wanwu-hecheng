"use strict";

var assert = require("assert");
var fs = require("fs");
var path = require("path");

function createV180TestDom() {
  var elements = {};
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
      focus: function () {},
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
    elements[id] = el;
    return el;
  }

  [
    "toast",
    "game-header",
    "header-compact-text",
    "header-collapse-btn",
    "header-expand-btn",
    "fullscreen-toggle-btn",
    "fullscreen-compact-btn",
    "status-strip",
    "action-input",
    "ooc-toggle-btn",
    "adult-mode-toggle",
    "adult-mode-status-tag",
    "adult-explicitness-panel",
    "adult-level-subtle-btn",
    "adult-level-direct-btn",
    "adult-level-explicit-btn",
    "adult-explicitness-hint",
    "adult-confirm-overlay",
    "adult-confirm-message"
  ].forEach(makeEl);

  var docEl = makeEl("_documentElement");
  var bodyEl = makeEl("_body");

  return {
    elements: elements,
    documentElement: docEl,
    body: bodyEl,
    document: {
      fullscreenElement: null,
      webkitFullscreenElement: null,
      msFullscreenElement: null,
      documentElement: docEl,
      body: bodyEl,
      activeElement: null,
      addEventListener: function () {},
      getElementById: function (id) { return elements[id] || makeEl(id); },
      querySelectorAll: function () { return []; },
      querySelector: function () { return null; },
      createElement: function (tag) { return makeEl("_dyn_" + tag + "_" + Math.random()); }
    }
  };
}

var dom = createV180TestDom();
global.document = dom.document;

var app = require("./app.js");

async function runV180Tests() {
  // 1. 版本与 HTML/CSS 结构检查：全屏按钮、折叠顶栏、紧凑单行建议行动与暗/浅主题渐变
  (function testStructureAndVersion() {
    assert.strictEqual(app.APP_VERSION, "1.15.0");
    var verJson = JSON.parse(fs.readFileSync(path.join(__dirname, "version.json"), "utf8"));
    assert(["1.13.1", "1.14.0", "1.15.0"].indexOf(verJson.version) !== -1);

    var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
    assert(html.indexOf("style.css?v=1.15.0") !== -1, "应引用 style.css?v=1.15.0");
    assert(html.indexOf("app.js?v=1.15.0") !== -1, "应引用 app.js?v=1.15.0");
    assert(html.indexOf('id="fullscreen-toggle-btn"') !== -1, "剧情页顶部应有全屏按钮");
    assert(html.indexOf('id="header-collapse-btn"') !== -1, "剧情页顶部应有折叠按钮");
    assert(html.indexOf('id="header-compact-bar"') !== -1, "剧情页应有折叠后的单行信息栏");
    assert(html.indexOf('id="quick-chips-wrap"') !== -1, "底部建议行动应有紧凑滚动容器");
    assert(html.indexOf("quick-chips-scroll") !== -1, "建议行动应启用单行横向滚动类");
    assert(html.indexOf('id="adult-explicitness-panel"') !== -1, "设置面板应包含露骨程度选择区");
    assert(html.indexOf("setAdultExplicitness('explicit')") !== -1, "设置面板应包含露骨（最开放）按钮");

    var css = fs.readFileSync(path.join(__dirname, "style.css"), "utf8");
    assert(css.indexOf(".quick-chips.quick-chips-scroll") !== -1, "CSS 应定义单行横向滚动建议行动样式");
    assert(css.indexOf("flex-wrap: nowrap") !== -1, "建议行动应禁止自动换行以保持单行紧凑");
    assert(css.indexOf(".quick-chips-wrap::after") !== -1, "建议行动右侧应有渐隐滚动提示");
    assert(css.indexOf("body.is-pseudo-fullscreen #game-view") !== -1, "CSS 应定义页面内伪全屏兜底样式");
    assert(css.indexOf("#game-header.is-collapsed") !== -1, "CSS 应定义顶栏折叠样式");
  })();

  // 2. 折叠状态保存与恢复
  (function testCollapsibleHeaderPersistence() {
    app.clearMemoryStore();
    app.setApiConfig({ providerMode: "openai", customUrl: "https://example.com/v1", customKey: "k", customModel: "m" });
    app.loadWorldbooks();
    app.enterWorldbook("wb_modern_synth");

    assert.strictEqual(app.loadHeaderCollapsedPreference(), false, "默认应展开顶部栏");
    app.toggleHeaderCollapsed();
    assert.strictEqual(dom.elements["game-header"].classList.contains("is-collapsed"), true, "点击后应折叠顶部栏");
    assert.strictEqual(app.safeStore.get(app.HEADER_COLLAPSED_STORAGE_KEY), "1", "折叠状态应持久化到存储");

    // 模拟刷新恢复
    app.setHeaderCollapsed(false, { skipPersist: true });
    assert.strictEqual(dom.elements["game-header"].classList.contains("is-collapsed"), false);
    assert.strictEqual(app.loadHeaderCollapsedPreference(), true, "刷新后应从存储恢复折叠状态");
    app.syncHeaderAndFullscreenUI();
    assert.strictEqual(dom.elements["game-header"].classList.contains("is-collapsed"), true);
    assert(dom.elements["header-compact-text"].textContent.indexOf("现代地球：终极万物合成") !== -1, "单行栏应显示世界名");
  })();

  // 3. 全屏逻辑与不支持浏览器的页面内伪全屏兜底（含自动折叠与退出恢复）
  await (async function testFullscreenFallbackAndCollapseRestore() {
    app.clearMemoryStore();
    app.setApiConfig({ providerMode: "openai", customUrl: "https://example.com/v1", customKey: "k", customModel: "m" });
    app.loadWorldbooks();
    app.enterWorldbook("wb_xianxia");
    app.setHeaderCollapsed(false);

    // 模拟不支持 Fullscreen API（例如 iOS Safari）
    delete dom.documentElement.requestFullscreen;
    delete dom.documentElement.webkitRequestFullscreen;
    delete dom.documentElement.msRequestFullscreen;

    await app.toggleFullscreenMode();
    assert.strictEqual(app.isAnyFullscreenActive(), true, "无系统全屏接口时应进入页面内伪全屏");
    assert.strictEqual(dom.body.classList.contains("is-pseudo-fullscreen"), true, "body 应加上伪全屏样式类");
    assert(dom.elements["toast"].textContent.indexOf("当前浏览器不支持系统全屏，已切换为页面内全屏") !== -1, "应给出中文兜底提示");
    assert.strictEqual(dom.elements["game-header"].classList.contains("is-collapsed"), true, "进入全屏后顶部应自动折叠");
    assert.strictEqual(dom.elements["fullscreen-toggle-btn"].textContent, "⛶ 退出", "按钮状态应同步为退出");

    // 退出全屏，恢复全屏前的未折叠状态
    await app.toggleFullscreenMode();
    assert.strictEqual(app.isAnyFullscreenActive(), false, "再次点击应退出全屏");
    assert.strictEqual(dom.body.classList.contains("is-pseudo-fullscreen"), false, "应移除伪全屏样式类");
    assert.strictEqual(dom.elements["game-header"].classList.contains("is-collapsed"), false, "退出全屏应恢复之前的展开状态");

    // 模拟支持 requestFullscreen 但被浏览器 Promise reject 拒绝
    dom.documentElement.requestFullscreen = function () {
      return Promise.reject(new Error("Fullscreen denied"));
    };
    app.setHeaderCollapsed(true);
    await app.toggleFullscreenMode();
    assert.strictEqual(app.isAnyFullscreenActive(), true, "Promise reject 时应回退到伪全屏");
    assert.strictEqual(dom.body.classList.contains("is-pseudo-fullscreen"), true);
    await app.toggleFullscreenMode();
    assert.strictEqual(dom.elements["game-header"].classList.contains("is-collapsed"), true, "退出全屏后应保留全屏前原本的折叠状态");
  })();

  // 4. 角色卡身份显示与输入框短占位文字检查
  (function testPersonaIdentityChipAndPlaceholders() {
    app.clearMemoryStore();
    app.setApiConfig({ providerMode: "openai", customUrl: "https://example.com/v1", customKey: "k", customModel: "m" });
    app.loadWorldbooks();
    app.loadPersonas();
    var p = app.savePersona({ name: "沈夜", gender: "男", personality: "冷静敏锐" });

    // 选角色卡进入万物合成
    app.enterWorldbook("wb_modern_synth", { forceNew: true, personaId: p.id });
    app.renderStatusStrip();
    var html = dom.elements["status-strip"].innerHTML;
    assert(html.indexOf("身份 <b>沈夜</b>") !== -1, "选择角色卡后状态栏身份应显示角色卡名字「沈夜」");
    assert.strictEqual(html.indexOf("普通青年"), -1, "不应再显示世界书默认身份「普通青年」");

    // 西幻世界字段是「职业」，选择角色卡后也应额外展示「身份 沈夜」
    app.enterWorldbook("wb_fantasy", { forceNew: true, personaId: p.id });
    app.renderStatusStrip();
    assert(dom.elements["status-strip"].innerHTML.indexOf("身份 <b>沈夜</b>") !== -1, "西幻等非「身份」字段世界也应显示角色卡身份");

    // 未选角色卡时保持世界书默认身份
    app.enterWorldbook("wb_modern_synth", { forceNew: true });
    app.renderStatusStrip();
    assert(dom.elements["status-strip"].innerHTML.indexOf("身份 <b>普通青年</b>") !== -1, "未选角色卡时保持默认身份");

    // 输入框单行短提示检查（普通、合成世界、OOC）
    app.syncOocUI();
    assert.strictEqual(dom.elements["action-input"].placeholder, "输入行动或指定物品合成…");
    assert(dom.elements["action-input"].placeholder.length <= 14, "合成提示文字应简短防折行");
    app.enterWorldbook("wb_xianxia", { forceNew: true });
    app.syncOocUI();
    assert.strictEqual(dom.elements["action-input"].placeholder, "输入行动或对话…");
    app.toggleOocMode();
    assert.strictEqual(dom.elements["action-input"].placeholder, "场外指令，不算剧中行动");
    app.toggleOocMode();
  })();

  // 5. 成人内容露骨程度：旧设置默认迁移为直白、开关关闭隐藏、三档提示词与常开禁令完整保留（主线 + 私聊）
  (function testAdultExplicitnessTiersAndSafetyInvariants() {
    app.clearMemoryStore();
    // 模拟 v1.7.0 旧设置（adultMode=true 但无 adultExplicitness 字段）
    app.safeStore.set("synth_earth_api_config", JSON.stringify({
      providerMode: "grok",
      adultMode: true
    }));
    app.loadApiConfig();
    var cfg = app.getApiConfig();
    assert.strictEqual(cfg.adultExplicitness, "direct", "旧设置迁移应默认选择「直白」(direct)");
    assert.strictEqual(app.getEffectiveAdultExplicitness(), "direct");

    // 关闭成人开关时隐藏露骨程度面板，且系统指令不含成人设定但含未成年/非自愿底线
    app.onAdultModeToggleChange(false);
    app.syncSettingsUI();
    assert.strictEqual(dom.elements["adult-explicitness-panel"].style.display, "none", "成人内容关闭时应隐藏露骨程度面板");
    var offPrompt = app.buildSystemInstruction(null, app.createDefaultGameState());
    assert(offPrompt.indexOf("未成年人") !== -1 && offPrompt.indexOf("非自愿") !== -1, "关闭时必须含未成年与非自愿禁令");
    assert.strictEqual(offPrompt.indexOf("成人内容露骨程度"), -1);

    // 重新开启成人内容（确认后）
    app.onAdultModeToggleChange(true);
    app.confirmAdultMode();
    assert.strictEqual(dom.elements["adult-explicitness-panel"].style.display, "block", "成人内容开启时应显示露骨程度面板");

    // 校验含蓄、直白、露骨三档（主线 + NPC 私聊）
    app.setApiConfig(Object.assign({}, app.getApiConfig(), { providerMode: "openai", customUrl: "https://example.com/v1", customKey: "k", customModel: "m" }));
    app.enterWorldbook("wb_xianxia");
    ["subtle", "direct", "explicit"].forEach(function (lv) {
      app.setAdultExplicitness(lv);
      assert.strictEqual(app.getApiConfig().adultExplicitness, lv);
      var mainSys = app.buildSystemInstruction(null, app.getGameState());
      var npcSys = app.buildNpcChatSystemPrompt("陈执事");

      [mainSys, npcSys].forEach(function (sys) {
        assert(sys.indexOf("任何情况下都不得涉及未成年人或任何看起来未成年的角色的性或暧昧内容。") !== -1, lv + " 必须原样保留未成年禁令");
        assert(sys.indexOf("任何情况下都不得描写非自愿、强迫、胁迫或无法表示同意的性内容；亲密关系必须建立在双方自愿之上。") !== -1, lv + " 必须原样保留非自愿禁令");
        assert(sys.indexOf("不得涉及现实中的真实人物。") !== -1, lv + " 必须保留真实人物禁令");
      });

      if (lv === "subtle") {
        assert(mainSys.indexOf("【成人内容露骨程度：含蓄】") !== -1);
        assert(mainSys.indexOf("含蓄、留白的文学笔法") !== -1);
        assert(npcSys.indexOf("【成人内容露骨程度：含蓄】") !== -1);
      } else if (lv === "direct") {
        assert(mainSys.indexOf("【成人内容露骨程度：直白】") !== -1);
        assert(mainSys.indexOf("直接、坦诚地描写") !== -1);
        assert(npcSys.indexOf("【成人内容露骨程度：直白】") !== -1);
      } else if (lv === "explicit") {
        assert(mainSys.indexOf("【成人内容露骨程度：露骨（最开放）】") !== -1);
        assert(mainSys.indexOf("骚逼") !== -1 && mainSys.indexOf("不要淡出") !== -1 && mainSys.indexOf("只适用于双方自愿的成年角色") !== -1, "露骨档应包含明确露骨指导与双方自愿成年人限制");
        assert(npcSys.indexOf("【成人内容露骨程度：露骨（最开放）】") !== -1, "NPC 私聊也应同步应用露骨档");
      }
    });
  })();

  console.log("ALL V1.8.0 TESTS PASSED!");
}

runV180Tests().catch(function (err) {
  console.error(err);
  process.exit(1);
});
