"use strict";

var assert = require("assert");

function createMiniDom() {
  var elements = {};
  function makeEl(id, initialValue) {
    var classes = new Set();
    var el = {
      id: id,
      value: initialValue || "",
      textContent: "",
      checked: false,
      disabled: false,
      style: { display: "" },
      dataset: {},
      options: [],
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
      appendChild: function () {}
    };
    elements[id] = el;
    return el;
  }

  [
    "toast", "error-banner", "error-text", "api-status-badge", "lobby-api-hint",
    "active-model-bar", "actual-model-label", "effective-model-label",
    "source-card-grok", "source-card-gemini", "source-radio-grok", "source-radio-gemini",
    "grok-config-panel", "gemini-source-wrapper", "mode-gemini-btn", "mode-openai-btn",
    "gemini-config-panel", "openai-config-panel",
    "gemini-api-key", "gemini-model-select", "gemini-model-custom",
    "custom-base-url", "custom-api-key", "custom-model-id",
    "first-byte-timeout-sec", "fallback-chain-input",
    "grok-password", "grok-first-byte-timeout-sec", "grok-model-select",
    "grok-online-badge", "grok-pair-badge", "grok-endpoint-short",
    "think-low", "think-medium", "think-high", "len-short", "len-medium", "len-long",
    "auto-enhance-toggle", "custom-writing-style"
  ].forEach(function (id) { makeEl(id); });

  return {
    elements: elements,
    document: {
      activeElement: null,
      addEventListener: function () {},
      getElementById: function (id) { return elements[id] || null; },
      querySelectorAll: function () { return []; },
      querySelector: function () { return null; },
      createElement: function (tag) { return makeEl("_dyn_" + tag + "_" + Math.random()); }
    }
  };
}

var mini = createMiniDom();
global.document = mini.document;

var app = require("./app.js");

function makeJsonResponse(status, obj) {
  return {
    ok: status >= 200 && status < 300,
    status: status,
    headers: { "content-type": "application/json" },
    text: async function () { return JSON.stringify(obj); },
    json: async function () { return obj; }
  };
}

async function runProviderTests() {
  // 1. 状态栏与设置面板在三种提供方下显示正确且 UI 状态完全同步
  (function testStatusLabelsAndProviderSync() {
    app.clearMemoryStore();
    app.setApiConfig({
      providerMode: "openai",
      providerChosen: true,
      customUrl: "https://api.deepseek.com/v1",
      customKey: "sk-mock-123",
      customModel: "deepseek-v4-flash",
      geminiKey: "AQ.MockGeminiKey"
    });
    app.syncSettingsUI();

    assert.strictEqual(mini.elements["active-model-bar"].textContent, "当前实际使用：自定义接口 · deepseek-v4-flash");
    assert.strictEqual(mini.elements["actual-model-label"].textContent, "当前实际使用：自定义接口 · deepseek-v4-flash");
    assert.strictEqual(mini.elements["source-radio-gemini"].checked, true);
    assert.strictEqual(mini.elements["source-radio-grok"].checked, false);
    assert.strictEqual(mini.elements["mode-openai-btn"].classList.contains("active"), true);
    assert.strictEqual(mini.elements["mode-gemini-btn"].classList.contains("active"), false);
    assert.strictEqual(mini.elements["openai-config-panel"].style.display, "block");
    assert.strictEqual(mini.elements["gemini-config-panel"].style.display, "none");
    assert.strictEqual(mini.elements["grok-config-panel"].style.display, "none");

    // 切换到 Grok
    app.selectAiSource("grok");
    assert.strictEqual(app.getApiConfig().providerMode, "grok");
    assert.strictEqual(mini.elements["active-model-bar"].textContent, "当前实际使用：Grok 订阅 · grok-4.7");
    assert.strictEqual(mini.elements["actual-model-label"].textContent, "当前实际使用：Grok 订阅 · grok-4.7");
    assert.strictEqual(mini.elements["source-radio-grok"].checked, true);
    assert.strictEqual(mini.elements["grok-config-panel"].style.display, "block");
    assert.strictEqual(mini.elements["gemini-source-wrapper"].style.display, "none");

    // 切换到 Gemini
    app.selectAiSource("gemini");
    assert.strictEqual(app.getApiConfig().providerMode, "gemini");
    assert.strictEqual(mini.elements["source-radio-gemini"].checked, true);
    assert.strictEqual(mini.elements["mode-gemini-btn"].classList.contains("active"), true);
    assert.strictEqual(mini.elements["gemini-config-panel"].style.display, "block");
    assert.strictEqual(mini.elements["openai-config-panel"].style.display, "none");
    assert(mini.elements["active-model-bar"].textContent.indexOf("gemini-3-flash-preview") !== -1);
  })();

  // 2. 自定义模式下测试连接：只请求 customUrl + "/chat/completions"，401 只报失败，绝不请求 Gemini 或弹成功提示
  await (async function testCustomOpenAIConnectionTest401And200() {
    app.clearMemoryStore();
    app.setApiConfig({
      providerMode: "gemini",
      geminiKey: "AQ.MockGeminiKey",
      geminiModel: "gemini-flash-lite-latest"
    });
    app.syncSettingsUI();

    // 在自定义面板填好参数（即便当前 providerMode 还是 gemini，点自定义面板的测试连接也应自动启用 openai 并只测 openai）
    mini.elements["custom-base-url"].value = "https://api.deepseek.com/v1";
    mini.elements["custom-api-key"].value = "sk-bad-key";
    mini.elements["custom-model-id"].value = "deepseek-v4-flash";

    var requestedUrls = [];
    global.fetch = async function (url) {
      requestedUrls.push(String(url));
      assert(String(url).indexOf("generativelanguage.googleapis.com") === -1, "自定义模式下绝不能请求 Gemini");
      return makeJsonResponse(401, { error: { message: "Invalid API key" } });
    };

    await app.testApiConnection("openai");
    assert.strictEqual(app.getApiConfig().providerMode, "openai");
    assert.deepStrictEqual(requestedUrls, ["https://api.deepseek.com/v1/chat/completions"]);
    assert.strictEqual(mini.elements["error-banner"].style.display, "flex");
    assert(mini.elements["error-text"].textContent.indexOf("自定义接口密钥无效或无权限（401）") !== -1);
    assert.strictEqual(mini.elements["toast"].textContent.indexOf("连接成功"), -1, "401 失败时绝不能出现成功提示");

    // 再测试 200 成功：提示必须显示自定义接口与模型名，不能显示 gemini 模型名
    mini.elements["custom-api-key"].value = "sk-good-key";
    requestedUrls = [];
    global.fetch = async function (url) {
      requestedUrls.push(String(url));
      assert(String(url).indexOf("generativelanguage.googleapis.com") === -1);
      return makeJsonResponse(200, {
        choices: [{ message: { content: "连接成功" } }]
      });
    };

    await app.testApiConnection("openai");
    assert.deepStrictEqual(requestedUrls, ["https://api.deepseek.com/v1/chat/completions"]);
    assert.strictEqual(mini.elements["error-banner"].style.display, "none");
    assert.strictEqual(mini.elements["toast"].textContent, "✅ 自定义接口连接成功！当前使用：自定义接口 · deepseek-v4-flash");
  })();

  // 3. 进行中的 Gemini 测试连接在切换至自定义模式并测试时应被作废，绝不晚到弹出 Gemini 成功提示
  await (async function testSupersedingInFlightGeminiTestWithOpenAI() {
    app.clearMemoryStore();
    app.setApiConfig({
      providerMode: "gemini",
      geminiKey: "AQ.MockGeminiKey",
      geminiModel: "gemini-flash-lite-latest"
    });
    app.syncSettingsUI();

    mini.elements["custom-base-url"].value = "https://api.deepseek.com/v1";
    mini.elements["custom-api-key"].value = "sk-bad";
    mini.elements["custom-model-id"].value = "deepseek-v4-flash";

    var geminiResolve;
    global.fetch = function (url) {
      var u = String(url);
      if (u.indexOf("generativelanguage.googleapis.com") !== -1) {
        return new Promise(function (resolve) {
          geminiResolve = function () {
            resolve({
              ok: true,
              status: 200,
              text: async function () {
                return 'data: {"candidates":[{"content":{"parts":[{"text":"连接成功"}]}}]}\n\n';
              }
            });
          };
        });
      }
      return Promise.resolve(makeJsonResponse(401, { error: { message: "bad key" } }));
    };

    var pGemini = app.testApiConnection("gemini");
    // 切换并立即测自定义 OpenAI
    await app.testApiConnection("openai");
    assert.strictEqual(mini.elements["error-banner"].style.display, "flex");

    // 即使旧的 Gemini 网络响应稍后到达，也不得覆盖当前报错或弹 Gemini 成功 toast
    if (geminiResolve) geminiResolve();
    await pGemini;
    assert.strictEqual(mini.elements["toast"].textContent.indexOf("gemini"), -1, "已作废的 Gemini 测试绝不能在自定义模式下弹出成功提示");
  })();

  // 4. 自定义模式下剧情调用只走自定义接口，503/429 不触发 Gemini 回退链
  await (async function testCustomOpenAIStoryTurnAndNoGeminiFallback() {
    app.clearMemoryStore();
    app.setApiConfig({
      providerMode: "openai",
      providerChosen: true,
      customUrl: "https://api.deepseek.com/v1",
      customKey: "sk-good",
      customModel: "deepseek-v4-flash",
      geminiKey: "AQ.HasGeminiKey",
      fallbackChain: ["gemini-3-flash-preview", "gemini-flash-lite-latest"]
    });

    var urls = [];
    global.fetch = async function (url) {
      urls.push(String(url));
      assert(String(url).indexOf("generativelanguage.googleapis.com") === -1, "自定义模式剧情调用绝不能请求 Gemini");
      return makeJsonResponse(503, { error: { message: "Service Unavailable" } });
    };

    await assert.rejects(
      () => app.runStoryTurnWithRefusalRetry({
        prompt: "探索浅草桥",
        systemInstruction: app.buildSystemInstruction(),
        userText: "探索浅草桥"
      }),
      /自定义接口服务端异常（503）/
    );
    assert.deepStrictEqual(urls, ["https://api.deepseek.com/v1/chat/completions"], "自定义模式 503 不应回退到 Gemini 或多次重试 Gemini");

    // 正常返回剧情
    urls = [];
    global.fetch = async function (url, init) {
      urls.push(String(url));
      var body = JSON.parse(init.body);
      assert.strictEqual(body.model, "deepseek-v4-flash");
      return makeJsonResponse(200, {
        choices: [{ message: { content: '夜色温柔。\n[STATE: {"success": true}]' } }]
      });
    };

    var res = await app.runStoryTurnWithRefusalRetry({
      prompt: "探索浅草桥",
      systemInstruction: app.buildSystemInstruction(),
      userText: "探索浅草桥"
    });
    assert.strictEqual(res.refused, false);
    assert.deepStrictEqual(urls, ["https://api.deepseek.com/v1/chat/completions"]);
  })();

  console.log("全部 4 项提供方一致性、自定义接口隔离与并发测试取消自检通过！（v" + app.APP_VERSION + "）");
}

runProviderTests().catch(function (err) {
  console.error("Provider 自检失败：", err);
  process.exit(1);
});
