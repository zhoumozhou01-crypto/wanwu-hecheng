"use strict";

var assert = require("assert");
var app = require("./app.js");

function makeSseStream(chunks, signal) {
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
          controller.error(Object.assign(new Error("The operation was aborted"), { name: "AbortError" }));
          return;
        }
        if (idx >= chunks.length) {
          controller.close();
          return;
        }
        var item = chunks[idx++];
        setTimeout(function () {
          if (cancelled) {
            controller.error(Object.assign(new Error("The operation was aborted"), { name: "AbortError" }));
            return;
          }
          if (item.hangForever) {
            // 等待外部 signal 中止
            if (signal) {
              signal.addEventListener("abort", function () {
                try {
                  controller.error(Object.assign(new Error("The operation was aborted"), { name: "AbortError" }));
                } catch (e) {}
              }, { once: true });
            }
            return;
          }
          var encoder = new TextEncoder();
          controller.enqueue(encoder.encode(item.data));
          pushNext();
        }, item.delayMs || 0);
      }
      pushNext();
    }
  });
  return {
    ok: true,
    status: 200,
    body: stream
  };
}

function makeErrorResponse(status, message, errStatus) {
  return {
    ok: false,
    status: status,
    json: async function () {
      return {
        error: {
          code: status,
          status: errStatus || "",
          message: message || ("HTTP " + status)
        }
      };
    }
  };
}

function extractModelFromUrl(url) {
  var m = String(url).match(/\/models\/([^:]+):/);
  return m ? decodeURIComponent(m[1]) : "";
}

async function runAllTests() {
  // 1. 默认配置与版本检查
  (function testDefaultsAndVersion() {
    assert.strictEqual(app.APP_VERSION, "1.15.0", "APP_VERSION 应为 1.15.0");
    assert.strictEqual(app.DEFAULT_GEMINI_MODEL, "gemini-3-flash-preview", "默认模型应为 gemini-3-flash-preview");
    app.clearMemoryStore();
    app.loadApiConfig();
    var cfg = app.getApiConfig();
    assert.strictEqual(cfg.geminiModel, "gemini-3-flash-preview");
    assert.strictEqual(cfg.thinkingLevel, "medium", "默认思考深度应为 medium");
    assert.strictEqual(cfg.firstByteTimeoutSec, 30, "默认首字节超时应为 30 秒");
    assert.deepStrictEqual(cfg.fallbackChain, ["gemini-3-flash-preview", "gemini-flash-lite-latest"]);
  })();

  // 2. 已存旧设置不强制覆盖 & 回退链去重
  (function testPreserveSavedConfigAndDedupe() {
    app.clearMemoryStore();
    app.safeStore.set("synth_earth_api_config", JSON.stringify({
      providerMode: "gemini",
      geminiKey: "AQ.AbCdEf123456",
      geminiModel: "gemini-4-hydrogen",
      thinkingLevel: "medium"
    }));
    app.loadApiConfig();
    var cfg = app.getApiConfig();
    assert.strictEqual(cfg.geminiModel, "gemini-4-hydrogen", "已存旧模型设置不应被强制覆盖");
    assert.strictEqual(cfg.geminiKey, "AQ.AbCdEf123456", "应正常保留 AQ. 开头密钥");
    assert.strictEqual(cfg.thinkingLevel, "medium");

    var chain = app.buildGeminiAttemptChain();
    assert.deepStrictEqual(chain, ["gemini-4-hydrogen", "gemini-3-flash-preview", "gemini-flash-lite-latest"]);

    // 若用户所选模型已在回退链中，应去重
    app.setApiConfig({
      geminiKey: "AQ.TestKey",
      geminiModel: "gemini-3-flash-preview",
      fallbackChain: ["gemini-3-flash-preview", "gemini-flash-lite-latest", "gemini-3-flash-preview"]
    });
    assert.deepStrictEqual(app.buildGeminiAttemptChain(), ["gemini-3-flash-preview", "gemini-flash-lite-latest"]);
  })();

  // 3. 503 -> 429 -> 正常流回退，且记住本会话成功模型并在下一回合优先使用
  await (async function test503And429FallbackAndSessionSticky() {
    app.resetSessionActualModel();
    app.setApiConfig({
      geminiKey: "AQ.TestKey503",
      geminiModel: "gemini-4-hydrogen",
      fallbackChain: ["gemini-3-flash-preview", "gemini-flash-lite-latest"]
    });

    var calledModels = [];
    var switches = [];
    var turn = 1;

    global.fetch = async function (url, opts) {
      var model = extractModelFromUrl(url);
      calledModels.push(model);
      if (turn === 1) {
        if (model === "gemini-4-hydrogen") {
          return makeErrorResponse(503, "The model is overloaded.", "UNAVAILABLE");
        }
        if (model === "gemini-3-flash-preview") {
          return makeErrorResponse(429, "Quota exceeded.", "RESOURCE_EXHAUSTED");
        }
        if (model === "gemini-flash-lite-latest") {
          return makeSseStream([
            { delayMs: 5, data: 'data: {"candidates":[{"content":{"parts":[{"text":"正常流首字"}]}}]}\n\n' },
            { delayMs: 5, data: 'data: {"candidates":[{"content":{"parts":[{"text":"回复完成"}]},"finishReason":"STOP"}]}\n\n' }
          ], opts && opts.signal);
        }
      } else {
        // 第 2 回合应直接优先尝试上次成功的 gemini-flash-lite-latest
        return makeSseStream([
          { delayMs: 5, data: 'data: {"candidates":[{"content":{"parts":[{"text":"第二回合直接命中"}]},"finishReason":"STOP"}]}\n\n' }
        ], opts && opts.signal);
      }
      return makeErrorResponse(500, "unexpected");
    };

    var res1 = await app.callLLM("你好", "系统", {
      onModelSwitch: function (fromM, toM, reason, msg) {
        switches.push({ from: fromM, to: toM, reason: reason, msg: msg });
      }
    });
    assert.strictEqual(res1, "正常流首字回复完成");
    assert.deepStrictEqual(calledModels, ["gemini-4-hydrogen", "gemini-3-flash-preview", "gemini-flash-lite-latest"]);
    assert.strictEqual(switches.length, 2);
    assert(switches[0].msg.indexOf("gemini-4-hydrogen 繁忙/额度不足") !== -1);
    assert(switches[0].msg.indexOf("已自动切换到 gemini-3-flash-preview") !== -1);
    assert(switches[1].msg.indexOf("gemini-3-flash-preview 繁忙/额度不足") !== -1);
    assert(switches[1].msg.indexOf("已自动切换到 gemini-flash-lite-latest") !== -1);
    assert.strictEqual(app.getSessionActualModel(), "gemini-flash-lite-latest", "应记住本次会话成功的模型");

    turn = 2;
    calledModels = [];
    var res2 = await app.callLLM("继续", "系统");
    assert.strictEqual(res2, "第二回合直接命中");
    assert.deepStrictEqual(calledModels, ["gemini-flash-lite-latest"], "下一回合应优先直接调用上次成功的模型");
  })();

  // 4. 首字节超时中止并切换，且一旦开始收到文字不再被首字节超时中断
  await (async function testFirstByteTimeoutAndNoInterruptAfterFirstText() {
    app.resetSessionActualModel();
    app.setApiConfig({
      geminiKey: "AQ.TestTimeout",
      geminiModel: "gemini-4-hydrogen",
      fallbackChain: ["gemini-3-flash-preview", "gemini-flash-lite-latest"]
    });

    var calledModels = [];
    var switches = [];
    var chunks = [];

    global.fetch = async function (url, opts) {
      var model = extractModelFromUrl(url);
      calledModels.push(model);
      if (model === "gemini-4-hydrogen") {
        // 连接后长时间不返回任何 SSE 数据（模拟卡死）
        return makeSseStream([{ delayMs: 10, hangForever: true }], opts && opts.signal);
      }
      if (model === "gemini-3-flash-preview") {
        // 第1块在 10ms（< 45ms 首字节超时）到达，第2块在 90ms（> 45ms）到达，验证收到文字后不中断
        return makeSseStream([
          { delayMs: 10, data: 'data: {"candidates":[{"content":{"parts":[{"text":"首字已到，"}]}}]}\n\n' },
          { delayMs: 90, data: 'data: {"candidates":[{"content":{"parts":[{"text":"长文本继续输出"}]}}]}\n\n' },
          { delayMs: 5, data: 'data: {"candidates":[{"content":{"parts":[{"text":"！"}]},"finishReason":"STOP"}]}\n\n' }
        ], opts && opts.signal);
      }
      return makeErrorResponse(500, "unexpected");
    };

    var text = await app.callLLM("测试超时与续流", "系统", {
      firstByteTimeoutMs: 45,
      timeoutMs: 2000,
      onModelSwitch: function (fromM, toM, reason, msg) {
        switches.push({ from: fromM, to: toM, reason: reason, msg: msg });
      },
      onChunk: function (partial) {
        chunks.push(partial);
      }
    });

    assert.strictEqual(text, "首字已到，长文本继续输出！");
    assert.deepStrictEqual(calledModels, ["gemini-4-hydrogen", "gemini-3-flash-preview"]);
    assert.strictEqual(switches.length, 1);
    assert(switches[0].msg.indexOf("已自动切换到 gemini-3-flash-preview") !== -1);
    assert(chunks.length >= 2, "应收到多段流式文字且不被首字节超时中断");
    assert.strictEqual(app.getSessionActualModel(), "gemini-3-flash-preview");
  })();

  // 5. 404 自动迁移用户所选模型到 gemini-3-flash-preview
  await (async function test404AutoMigration() {
    app.resetSessionActualModel();
    app.setApiConfig({
      geminiKey: "AQ.Test404",
      geminiModel: "gemini-2.5-flash",
      fallbackChain: []
    });

    var calledModels = [];
    global.fetch = async function (url, opts) {
      var model = extractModelFromUrl(url);
      calledModels.push(model);
      if (model === "gemini-2.5-flash") {
        return makeErrorResponse(404, "models/gemini-2.5-flash is not found", "NOT_FOUND");
      }
      return makeSseStream([
        { delayMs: 5, data: 'data: {"candidates":[{"content":{"parts":[{"text":"迁移成功"}]}}]}\n\n' }
      ], opts && opts.signal);
    };

    var reply = await app.callLLM("hi", "sys");
    assert.strictEqual(reply, "迁移成功");
    assert.deepStrictEqual(calledModels, ["gemini-2.5-flash", "gemini-3-flash-preview"]);
    assert.strictEqual(app.getApiConfig().geminiModel, "gemini-3-flash-preview", "404 时应自动迁移已存模型为 gemini-3-flash-preview");
  })();

  // 6. 中文错误分类与测速函数验证
  await (async function testErrorClassificationAndBenchmark() {
    assert(app.formatGeminiError(503, {}, "m").indexOf("谷歌服务器繁忙") !== -1);
    assert(app.formatGeminiError(429, {}, "m").indexOf("免费额度用完或该模型需付费") !== -1);
    assert(app.formatGeminiError(404, {}, "m").indexOf("模型已下架或无权限") !== -1);
    assert(app.formatGeminiError(401, {}, "m").indexOf("密钥无效") !== -1);
    assert(app.formatGeminiError(403, {}, "m").indexOf("密钥无效") !== -1);

    // 测速候选列表最多 10 个，过滤生图/嵌入模型
    var list = app.collectBenchmarkCandidateModels(
      ["gemini-3-flash-preview", "gemini-2.5-flash-image", "text-embedding-004", "gemma-3-27b-it"],
      ["gemini-flash-lite-latest", "gemini-4-hydrogen", "gemini-4-neon", "gemini-4-carbon", "gemini-flash-latest", "gemini-pro-latest", "gemma-3-12b-it", "gemma-3-4b-it", "gemini-3.5-flash"],
      ""
    );
    assert(list.length <= 10, "测速模型数量最多 10 个");
    assert.strictEqual(list.indexOf("text-embedding-004"), -1);
    assert.strictEqual(list.indexOf("gemini-2.5-flash-image"), -1);

    global.fetch = async function (url, opts) {
      var model = extractModelFromUrl(url);
      if (model === "m-ok") {
        return makeSseStream([{ delayMs: 5, data: 'data: {"candidates":[{"content":{"parts":[{"text":"好"}]}}]}\n\n' }], opts && opts.signal);
      }
      if (model === "m-503") return makeErrorResponse(503, "busy");
      if (model === "m-429") return makeErrorResponse(429, "quota");
      if (model === "m-404") return makeErrorResponse(404, "missing");
      if (model === "m-timeout") return makeSseStream([{ delayMs: 10, hangForever: true }], opts && opts.signal);
      return makeErrorResponse(401, "bad key");
    };

    var rOk = await app.benchmarkSingleGeminiModel("m-ok", "AQ.k", 500);
    assert.strictEqual(rOk.status, "ok");
    assert(rOk.label.indexOf("可用（首字耗时") !== -1);

    var r503 = await app.benchmarkSingleGeminiModel("m-503", "AQ.k", 500);
    assert.strictEqual(r503.label, "繁忙 503");

    var r429 = await app.benchmarkSingleGeminiModel("m-429", "AQ.k", 500);
    assert.strictEqual(r429.label, "需付费 429");

    var r404 = await app.benchmarkSingleGeminiModel("m-404", "AQ.k", 500);
    assert.strictEqual(r404.label, "已下架 404");

    var rTo = await app.benchmarkSingleGeminiModel("m-timeout", "AQ.k", 40);
    assert.strictEqual(rTo.status, "timeout");
    assert(rTo.label.indexOf("超时") !== -1);
  })();

  console.log("全部 6 项回退链、首字节超时、404迁移、中文错误分类与模型测速自检通过！（v" + app.APP_VERSION + "）");
}

runAllTests().catch(function (err) {
  console.error("自检失败：", err);
  process.exit(1);
});
