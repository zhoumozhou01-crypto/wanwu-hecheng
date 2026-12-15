"use strict";

var assert = require("assert");
var app = require("./app.js");

function makeStreamFromChunks(rawStringChunks, signal) {
  var idx = 0;
  var cancelled = false;
  if (signal) {
    signal.addEventListener("abort", function () {
      cancelled = true;
    }, { once: true });
  }
  var stream = new ReadableStream({
    start: function (controller) {
      function pushNext() {
        if (cancelled) {
          try { controller.error(Object.assign(new Error("The operation was aborted"), { name: "AbortError" })); } catch (e) {}
          return;
        }
        if (idx >= rawStringChunks.length) {
          controller.close();
          return;
        }
        var item = rawStringChunks[idx++];
        var delay = typeof item === "string" ? 2 : (item.delayMs || 0);
        var hang = typeof item === "object" && item.hangForever;
        var text = typeof item === "string" ? item : item.data;

        setTimeout(function () {
          if (cancelled) {
            try { controller.error(Object.assign(new Error("The operation was aborted"), { name: "AbortError" })); } catch (e) {}
            return;
          }
          if (hang) {
            if (signal) {
              signal.addEventListener("abort", function () {
                try { controller.error(Object.assign(new Error("The operation was aborted"), { name: "AbortError" })); } catch (e) {}
              }, { once: true });
            }
            return;
          }
          controller.enqueue(new TextEncoder().encode(text));
          pushNext();
        }, delay);
      }
      pushNext();
    }
  });
  return { ok: true, status: 200, body: stream };
}

function makeJsonResponse(status, obj) {
  return {
    ok: status >= 200 && status < 300,
    status: status,
    headers: { "content-type": "application/json" },
    text: async function () { return JSON.stringify(obj); },
    json: async function () { return obj; }
  };
}

function makeHtmlResponse(status, html) {
  return {
    ok: status >= 200 && status < 300,
    status: status,
    headers: { "content-type": "text/html; charset=utf-8" },
    text: async function () { return html || "<html><body>Pinggy Tunnel Expired</body></html>"; },
    json: async function () { throw new SyntaxError("Unexpected token <"); }
  };
}

async function runGrokTests() {
  // 1. 默认提供方策略 & Grok 超时默认120/最小90
  (function testProviderDefaultsAndTimeoutBounds() {
    assert.strictEqual(app.APP_VERSION, "1.13.1");

    // 1a. 全新用户默认 Grok
    app.clearMemoryStore();
    app.clearGrokEndpointCache();
    app.loadApiConfig();
    assert.strictEqual(app.getApiConfig().providerMode, "grok", "全新用户应默认选中 Grok");
    assert.strictEqual(app.getApiConfig().grokFirstByteTimeoutSec, 120, "Grok 默认首字节超时应为 120 秒");

    // 1b. 已有 Gemini 密钥的老用户（未显式选择过提供方）保持 Gemini
    app.clearMemoryStore();
    app.safeStore.set("synth_earth_api_config", JSON.stringify({
      providerMode: "gemini",
      geminiKey: "AQ.LegacyGeminiKey",
      geminiModel: "gemini-3-flash-preview"
    }));
    app.loadApiConfig();
    assert.strictEqual(app.getApiConfig().providerMode, "gemini", "老 Gemini 用户应保持默认 Gemini");

    // 1c. 已有 Grok 密码且未明确选 Gemini -> 默认 Grok
    app.clearMemoryStore();
    app.safeStore.set(app.GROK_PASSWORD_STORAGE_KEY, "secret-1234");
    app.safeStore.set("synth_earth_api_config", JSON.stringify({
      geminiKey: "AQ.LegacyGeminiKey"
    }));
    app.loadApiConfig();
    assert.strictEqual(app.getApiConfig().providerMode, "grok", "已有 Grok 密码且未显式选 Gemini 应默认 Grok");

    // 1d. 已有 Grok 密码但用户显式选择 Gemini -> 尊重选择保持 Gemini
    app.clearMemoryStore();
    app.safeStore.set(app.GROK_PASSWORD_STORAGE_KEY, "secret-1234");
    app.safeStore.set("synth_earth_api_config", JSON.stringify({
      providerMode: "gemini",
      providerChosen: true,
      geminiKey: "AQ.LegacyGeminiKey"
    }));
    app.loadApiConfig();
    assert.strictEqual(app.getApiConfig().providerMode, "gemini", "用户明确选择过 Gemini 时应保持 Gemini");

    // 1e. Grok 首字节超时最小值强制 90 秒
    var cfgMin = app.setApiConfig({ grokFirstByteTimeoutSec: 30 });
    assert.strictEqual(cfgMin.grokFirstByteTimeoutSec, 90, "Grok 首字节超时最小应为 90 秒");
  })();

  // 2. 读取 grok-endpoint.json、配对成功/401/403 与 /v1/models 拉取
  await (async function testDiscoverEndpointPairAndModels() {
    app.clearMemoryStore();
    app.clearGrokEndpointCache();
    app.loadApiConfig();

    var requests = [];
    global.fetch = async function (url, init) {
      requests.push({ url: String(url), init: init || {} });
      if (String(url).indexOf("grok-endpoint.json") === 0) {
        assert.strictEqual(init && init.cache, "no-store", "grok-endpoint.json 应禁用缓存");
        return makeJsonResponse(200, { endpoint: "https://gw-1.example.com/", updatedAt: "2026-12-14T10:00:00Z" });
      }
      if (url === "https://gw-1.example.com/pair") {
        var body = JSON.parse(init.body);
        if (body.password === "badpass") {
          return makeJsonResponse(401, { error: { code: "wrong_password" } });
        }
        if (body.password === "closedpass") {
          return makeJsonResponse(403, { error: { code: "pairing_closed" } });
        }
        return makeJsonResponse(200, { ok: true, paired: true, first: true });
      }
      if (url === "https://gw-1.example.com/v1/models") {
        assert.strictEqual(init.headers["X-Wanwu-Password"], "my-grok-pwd", "请求模型列表应携带 X-Wanwu-Password");
        return makeJsonResponse(200, {
          default: "grok-4.7",
          data: [
            { id: "grok-4.7", name: "Grok 4.7（最强，推荐）" },
            { id: "grok-4.6", name: "Grok 4.6" },
            { id: "grok-4.5", name: "Grok 4.5" }
          ]
        });
      }
      throw new Error("unexpected url: " + url);
    };

    var ep = await app.discoverGrokEndpoint(true);
    assert.strictEqual(ep, "https://gw-1.example.com", "应剥离末尾斜杠并缓存地址");
    assert.strictEqual(app.safeStore.get(app.GROK_ENDPOINT_STORAGE_KEY), "https://gw-1.example.com");

    // 401 密码错误
    app.setGrokPassword("badpass", false);
    var res401 = await app.pairAndSaveGrok();
    assert.strictEqual(res401.ok, false);
    assert.strictEqual(res401.message, "密码错误");

    // 403 pairing_closed
    app.setGrokPassword("closedpass", false);
    var res403 = await app.pairAndSaveGrok();
    assert.strictEqual(res403.ok, false);
    assert(res403.message.indexOf("配对窗口已关闭") !== -1);

    // 200 配对成功 (first: true)
    app.setGrokPassword("my-grok-pwd", false);
    var resOk = await app.pairAndSaveGrok();
    assert.strictEqual(resOk.ok, true);
    assert.strictEqual(resOk.first, true);
    assert.strictEqual(resOk.message, "配对成功！以后用这个密码就行");
    assert.strictEqual(app.isGrokPaired(), true);
    assert.strictEqual(app.getGrokModels().length, 3);
    assert.strictEqual(app.getGrokModels()[0].id, "grok-4.7");
  })();

  // 3. 流式 SSE 解析：忽略 reasoning_content、拼接 content、[DONE] 结束、跨分块截断单行、带 X-Wanwu-Password、不请求 Gemini URL
  await (async function testGrokStreamingSplitLinesAndNoGeminiCalls() {
    app.clearMemoryStore();
    app.clearGrokEndpointCache();
    app.setGrokPassword("pwd-stream-999", true);
    app.setApiConfig({ providerMode: "grok", grokModel: "grok-4.7" });
    app.safeStore.set(app.GROK_ENDPOINT_STORAGE_KEY, "https://gw-stream.example.com");

    var seenUrls = [];
    var seenHeaders = null;
    var deltas = [];

    global.fetch = async function (url, init) {
      seenUrls.push(String(url));
      assert(String(url).indexOf("generativelanguage.googleapis.com") === -1, "Grok 模式下绝不能请求 Gemini URL");
      if (url === "https://gw-stream.example.com/v1/chat/completions") {
        seenHeaders = init.headers;
        var parsedBody = JSON.parse(init.body);
        assert.strictEqual(parsedBody.model, "grok-4.7");
        assert.strictEqual(parsedBody.stream, true);
        assert.strictEqual(parsedBody.messages[0].role, "system");
        assert.strictEqual(parsedBody.messages[1].role, "user");

        // 故意把其中一行在 JSON 中间截断成两个 chunk
        return makeStreamFromChunks([
          'data: {"choices":[{"delta":{"reasoning_content":"这是内部思考过程，不应显示"}}]}\n\n',
          'data: {"choices":[{"delta":{"con',
          'tent":"星光"}}]}\n\n',
          'data: {"choices":[{"delta":{"reasoning_content":"继续思考中..."}}]}\n',
          'data: {"choices":[{"delta":{"content":"闪烁"}}]}\n',
          'data: [DONE]\n',
          'data: {"choices":[{"delta":{"content":"[DONE]之后不应拼接"}}]}\n'
        ], init && init.signal);
      }
      throw new Error("unexpected url: " + url);
    };

    var output = await app.aiProvider.streamChat({
      system: "你是故事系统",
      messages: [{ role: "user", content: "探索浅草桥" }],
      purpose: "story_turn",
      onDelta: function (delta, full) {
        deltas.push({ delta: delta, full: full });
      }
    });

    assert.strictEqual(seenHeaders["X-Wanwu-Password"], "pwd-stream-999");
    assert.strictEqual(output, "星光闪烁", "应忽略 reasoning_content 并只拼接 [DONE] 之前的 content");
    assert.deepStrictEqual(deltas, [
      { delta: "星光", full: "星光" },
      { delta: "闪烁", full: "星光闪烁" }
    ]);
  })();

  // 4. 中文错误分类：401 / 429 / 502 / 403 / 超时
  await (async function testGrokErrorsChinese() {
    app.clearMemoryStore();
    app.clearGrokEndpointCache();
    app.setGrokPassword("pwd-err-test", true);
    app.setApiConfig({ providerMode: "grok", grokModel: "grok-4.7" });
    app.safeStore.set(app.GROK_ENDPOINT_STORAGE_KEY, "https://gw-err.example.com");

    // 401 wrong_password
    global.fetch = async function () {
      return makeJsonResponse(401, { error: { code: "wrong_password", message: "bad" } });
    };
    await assert.rejects(
      () => app.aiProvider.complete({ system: "s", messages: [{ role: "user", content: "hi" }] }),
      /访问密码错误，请在设置里重新输入/
    );

    // 429 rate_limited（直接显示网关中文 message）
    global.fetch = async function () {
      return makeJsonResponse(429, { error: { code: "rate_limited", message: "每分钟最多 5 次请求，请 30 秒后再试" } });
    };
    await assert.rejects(
      () => app.aiProvider.complete({ system: "s", messages: [{ role: "user", content: "hi" }] }),
      /每分钟最多 5 次请求，请 30 秒后再试/
    );

    // 429 无 message 时兜底中文
    global.fetch = async function () {
      return makeJsonResponse(429, { error: { code: "rate_limited" } });
    };
    await assert.rejects(
      () => app.aiProvider.complete({ system: "s", messages: [{ role: "user", content: "hi" }] }),
      /请求太频繁，请稍后再试/
    );

    // 502 upstream_down
    global.fetch = async function () {
      return makeJsonResponse(502, { error: { code: "upstream_down" } });
    };
    await assert.rejects(
      () => app.aiProvider.complete({ system: "s", messages: [{ role: "user", content: "hi" }] }),
      /Grok 订阅接口拒绝了请求（可能是额度用尽或接口变动），可切换到 Gemini 密钥/
    );

    // 403 上游拒绝
    global.fetch = async function () {
      return makeJsonResponse(403, { error: { message: "Forbidden" } });
    };
    await assert.rejects(
      () => app.aiProvider.complete({ system: "s", messages: [{ role: "user", content: "hi" }] }),
      /Grok 订阅接口拒绝了请求（可能是额度用尽或接口变动），可切换到 Gemini 密钥/
    );

    // 超时提示
    global.fetch = async function (url, init) {
      return makeStreamFromChunks([{ delayMs: 5, hangForever: true }], init && init.signal);
    };
    await assert.rejects(
      () => app.aiProvider.streamChat({
        system: "s",
        messages: [{ role: "user", content: "hi" }],
        firstByteTimeoutMs: 40,
        timeoutMs: 200
      }),
      /Grok 太久没回应/
    );
  })();

  // 5. 网络失败时自动重读 grok-endpoint.json 换新地址重试一次；若仍离线则报电脑离线中文提示
  await (async function testNetworkRetryWithFreshEndpointAndOfflineError() {
    app.clearMemoryStore();
    app.clearGrokEndpointCache();
    app.setGrokPassword("pwd-retry-1", true);
    app.setApiConfig({ providerMode: "grok", grokModel: "grok-4.7" });
    app.safeStore.set(app.GROK_ENDPOINT_STORAGE_KEY, "https://old-tunnel.example.com");

    var calls = [];
    global.fetch = async function (url, init) {
      var u = String(url);
      calls.push(u);
      if (u === "https://old-tunnel.example.com/v1/chat/completions") {
        throw new TypeError("Failed to fetch");
      }
      if (u.indexOf("grok-endpoint.json") === 0) {
        return makeJsonResponse(200, { endpoint: "https://new-tunnel.example.com", updatedAt: "2026-12-14T11:00:00Z" });
      }
      if (u === "https://new-tunnel.example.com/v1/chat/completions") {
        assert.strictEqual(init.headers["X-Wanwu-Password"], "pwd-retry-1");
        return makeStreamFromChunks([
          'data: {"choices":[{"delta":{"content":"换新地址重试成功"}}]}\n',
          'data: [DONE]\n'
        ], init && init.signal);
      }
      throw new Error("unexpected url: " + u);
    };

    var res = await app.aiProvider.complete({
      system: "s",
      messages: [{ role: "user", content: "hi" }],
      purpose: "worldbook_generate"
    });
    assert.strictEqual(res, "换新地址重试成功");
    assert.strictEqual(calls[0], "https://old-tunnel.example.com/v1/chat/completions");
    assert(calls[1].indexOf("grok-endpoint.json") === 0, "旧地址网络失败后应重新读取 grok-endpoint.json");
    assert.strictEqual(calls[2], "https://new-tunnel.example.com/v1/chat/completions", "应使用新地址重试一次");
    assert.strictEqual(app.safeStore.get(app.GROK_ENDPOINT_STORAGE_KEY), "https://new-tunnel.example.com");

    // 若新地址也网络失败 -> 报电脑离线中文提示（不自动偷偷切到 Gemini）
    app.setApiConfig({ providerMode: "grok", geminiKey: "AQ.HasGeminiKeyShouldNotAutoSwitch" });
    global.fetch = async function (url) {
      var u = String(url);
      if (u.indexOf("grok-endpoint.json") === 0) {
        return makeJsonResponse(200, { endpoint: "https://dead-tunnel.example.com" });
      }
      throw new TypeError("Failed to fetch");
    };
    await assert.rejects(
      () => app.aiProvider.complete({ system: "s", messages: [{ role: "user", content: "hi" }] }),
      /电脑离线：Grok 网关连不上/
    );
    assert.strictEqual(app.getApiConfig().providerMode, "grok", "Grok 失败时绝不能自动偷偷切换到 Gemini");
  })();

  // 6. 所有网关请求必须携带 X-Pinggy-No-Screen: "1"；text/html 200 或 530 非 JSON 应触发重查 endpoint 重试；/health 返回非 JSON 视为离线
  await (async function testPinggyHeaderAndNonJsonTunnelExpiredRetry() {
    app.clearMemoryStore();
    app.clearGrokEndpointCache();
    app.setGrokPassword("pwd-pinggy-1", true);
    app.setApiConfig({ providerMode: "grok", grokModel: "grok-4.7" });

    // 6a. 检查 /health, /status, /v1/models, /pair, /v1/chat/completions 全部携带 X-Pinggy-No-Screen: "1"
    var seenPinggyPaths = [];
    global.fetch = async function (url, init) {
      var u = String(url);
      if (u.indexOf("grok-endpoint.json") === 0) {
        return makeJsonResponse(200, { endpoint: "https://pinggy-ok.example.com" });
      }
      var headers = (init && init.headers) || {};
      assert.strictEqual(headers["X-Pinggy-No-Screen"], "1", "请求 " + u + " 必须携带 X-Pinggy-No-Screen: 1");
      seenPinggyPaths.push(u.replace("https://pinggy-ok.example.com", ""));

      if (u.endsWith("/health")) return makeJsonResponse(200, { ok: true });
      if (u.endsWith("/status")) return makeJsonResponse(200, { ok: true, pairingOpen: true });
      if (u.endsWith("/v1/models")) return makeJsonResponse(200, { default: "grok-4.7", data: [{ id: "grok-4.7", name: "Grok 4.7" }] });
      if (u.endsWith("/pair")) return makeJsonResponse(200, { ok: true, paired: true, first: false });
      if (u.endsWith("/v1/chat/completions")) {
        return makeStreamFromChunks(['data: {"choices":[{"delta":{"content":"ok"}}]}\n', 'data: [DONE]\n'], init && init.signal);
      }
      throw new Error("unexpected url: " + u);
    };

    var st = await app.refreshGrokStatus(false);
    assert.strictEqual(st.online, true);
    assert.strictEqual(st.pairingOpen, true);
    await app.pairAndSaveGrok();
    await app.aiProvider.complete({ system: "s", messages: [{ role: "user", content: "hi" }] });
    ["/health", "/status", "/v1/models", "/pair", "/v1/chat/completions"].forEach(function (p) {
      assert(seenPinggyPaths.indexOf(p) !== -1, "应验证请求路径 " + p + " 携带了 X-Pinggy-No-Screen");
    });

    // 6b. 第一次聊天请求返回 200 text/html 页面 -> 重新读取 grok-endpoint.json 并成功重试
    app.safeStore.set(app.GROK_ENDPOINT_STORAGE_KEY, "https://stale-html.example.com");
    app.clearGrokEndpointCache();
    app.safeStore.set(app.GROK_ENDPOINT_STORAGE_KEY, "https://stale-html.example.com");
    var htmlCalls = [];
    global.fetch = async function (url, init) {
      var u = String(url);
      htmlCalls.push(u);
      if (u === "https://stale-html.example.com/v1/chat/completions") {
        assert.strictEqual(init.headers["X-Pinggy-No-Screen"], "1");
        return makeHtmlResponse(200, "<html><body>Pinggy Splash Page</body></html>");
      }
      if (u.indexOf("grok-endpoint.json") === 0) {
        return makeJsonResponse(200, { endpoint: "https://fresh-after-html.example.com" });
      }
      if (u === "https://fresh-after-html.example.com/v1/chat/completions") {
        assert.strictEqual(init.headers["X-Pinggy-No-Screen"], "1");
        return makeStreamFromChunks(['data: {"choices":[{"delta":{"content":"HTML失效后重试成功"}}]}\n', 'data: [DONE]\n'], init && init.signal);
      }
      throw new Error("unexpected url: " + u);
    };
    var resHtml = await app.aiProvider.complete({ system: "s", messages: [{ role: "user", content: "hi" }] });
    assert.strictEqual(resHtml, "HTML失效后重试成功");
    assert.strictEqual(htmlCalls[0], "https://stale-html.example.com/v1/chat/completions");
    assert(htmlCalls[1].indexOf("grok-endpoint.json") === 0);
    assert.strictEqual(htmlCalls[2], "https://fresh-after-html.example.com/v1/chat/completions");

    // 6c. 第一次请求返回 530 非 JSON -> 重新读取 grok-endpoint.json 并成功重试
    var err530Calls = [];
    global.fetch = async function (url, init) {
      var u = String(url);
      err530Calls.push(u);
      if (u === "https://fresh-after-html.example.com/v1/chat/completions") {
        return makeHtmlResponse(530, "Origin DNS / Tunnel Error 530");
      }
      if (u.indexOf("grok-endpoint.json") === 0) {
        return makeJsonResponse(200, { endpoint: "https://fresh-after-530.example.com" });
      }
      if (u === "https://fresh-after-530.example.com/v1/chat/completions") {
        return makeStreamFromChunks(['data: {"choices":[{"delta":{"content":"530失效后重试成功"}}]}\n', 'data: [DONE]\n'], init && init.signal);
      }
      throw new Error("unexpected url: " + u);
    };
    var res530 = await app.aiProvider.complete({ system: "s", messages: [{ role: "user", content: "hi" }] });
    assert.strictEqual(res530, "530失效后重试成功");
    assert(err530Calls[1].indexOf("grok-endpoint.json") === 0);
    assert.strictEqual(err530Calls[2], "https://fresh-after-530.example.com/v1/chat/completions");

    // 6d. /health 返回非 JSON（HTML）时视为电脑离线
    global.fetch = async function (url) {
      var u = String(url);
      if (u.indexOf("grok-endpoint.json") === 0) {
        return makeJsonResponse(200, { endpoint: "https://bad-health.example.com" });
      }
      return makeHtmlResponse(200, "<html>Not JSON</html>");
    };
    var badHealth = await app.refreshGrokStatus(false);
    assert.strictEqual(badHealth.online, false, "/health 返回非 JSON 时应视为离线");
  })();

  console.log("全部 6 项 Grok 订阅提供方与 aiProvider 抽象自检通过！（v" + app.APP_VERSION + "）");
}

runGrokTests().catch(function (err) {
  console.error("Grok 自检失败：", err);
  process.exit(1);
});
