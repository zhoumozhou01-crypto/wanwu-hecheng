"use strict";

var assert = require("assert");
var app = require("./app.js");

function makeGrokSseResponse(text, signal) {
  var body = new ReadableStream({
    start: function (controller) {
      if (signal && signal.aborted) {
        controller.error(Object.assign(new Error("Aborted"), { name: "AbortError" }));
        return;
      }
      var encoder = new TextEncoder();
      controller.enqueue(encoder.encode("data: " + JSON.stringify({ choices: [{ delta: { content: text } }] }) + "\n\n"));
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    }
  });
  return {
    ok: true,
    status: 200,
    headers: { "content-type": "text/event-stream" },
    body: body
  };
}

async function runStyleTests() {
  // 1. 默认文风为细腻文学，默认篇幅为中，且旧存档正确迁移
  (function testDefaultsAndLengthMigration() {
    assert.strictEqual(app.APP_VERSION, "1.15.0");

    var defState = app.createDefaultGameState();
    assert.strictEqual(defState.settings.writingStyle, "literary", "默认文风应为细腻文学");
    assert.strictEqual(defState.settings.length, "medium", "默认篇幅应为中");
    assert.strictEqual(defState.settings.customWritingStyle, "");

    // 旧存档 length="short"（无 lengthVersion）迁移为 "medium"
    var migratedShort = app.mergeGameState({
      turn: 3,
      settings: { engine: "pro", length: "short" }
    });
    assert.strictEqual(migratedShort.settings.length, "medium", "旧存档默认 short 应迁移为 medium");
    assert.strictEqual(migratedShort.settings.writingStyle, "literary", "旧存档应补齐默认文风 literary");

    // 旧存档 length="long" 保持为 "long"
    var migratedLong = app.mergeGameState({
      turn: 3,
      settings: { engine: "pro", length: "long" }
    });
    assert.strictEqual(migratedLong.settings.length, "long", "旧存档 long 应保持为 long");

    // v1.3.0 新存档显式选 short 应保留为 short
    var explicitShort = app.mergeGameState({
      turn: 3,
      settings: { engine: "pro", length: "short", lengthVersion: 2 }
    });
    assert.strictEqual(explicitShort.settings.length, "short", "新版显式设置的 short 应保留");
  })();

  // 2. 系统指令末尾包含详细文风指导块，[SYNTHESIS]/[STATE] 协议说明仍在且位于文风指导之前
  (function testSystemInstructionLayoutAndProtocols() {
    var st = app.createDefaultGameState();
    var sys = app.buildSystemInstruction(null, st);

    var styleIdx = sys.indexOf("【文风要求");
    var stateIdx = sys.indexOf("[STATE:");
    var synthIdx = sys.indexOf("[SYNTHESIS]");

    assert(synthIdx !== -1, "系统指令应保留 [SYNTHESIS] 协议说明");
    assert(stateIdx !== -1, "系统指令应保留 [STATE] 协议说明");
    assert(styleIdx !== -1, "系统指令应包含文风指导块");
    assert(styleIdx > stateIdx, "文风指导块应放在系统指令最后（位于协议说明之后）");

    // 检查核心写作要求关键词
    assert(sys.indexOf("中文小说作者") !== -1);
    assert(sys.indexOf("始终用第二人称「你」称呼主角进行叙述") !== -1, "文风指导应要求使用第二人称「你」");
    assert(sys.indexOf("感官细节") !== -1);
    assert(sys.indexOf("展示而非讲述") !== -1);
    assert(sys.indexOf("长短句交错") !== -1);
    assert(sys.indexOf("[STATE: {}]") !== -1);
  })();

  // 3. 四套文风预设、自定义文风、三档篇幅字数与 max_tokens 校验
  (function testPresetsCustomStyleAndThreeLengths() {
    var presetAssertions = [
      { key: "literary", keyword: "细腻文学" },
      { key: "light_novel", keyword: "轻小说" },
      { key: "web_novel", keyword: "网文爽文" },
      { key: "concise_fast", keyword: "简洁快节奏" }
    ];

    presetAssertions.forEach(function (item) {
      var st = app.createDefaultGameState();
      st.settings.writingStyle = item.key;
      var sys = app.buildSystemInstruction(null, st);
      assert(sys.indexOf(item.keyword) !== -1, "文风 " + item.key + " 应在系统指令中生效");
    });

    // 自定义文风
    var customSt = app.createDefaultGameState();
    customSt.settings.customWritingStyle = "模仿鲁迅与张爱玲混合的冷峻反讽笔触";
    var customSys = app.buildSystemInstruction(null, customSt);
    assert(customSys.indexOf("模仿鲁迅与张爱玲混合的冷峻反讽笔触") !== -1, "自定义文风应追加到系统指令中");

    // 三档篇幅字数要求
    var lenAssertions = [
      { key: "short", expectedRange: "600-800", minTok: 4096 },
      { key: "medium", expectedRange: "900-1300", minTok: 4096 },
      { key: "long", expectedRange: "1500-2200", minTok: 8192 }
    ];
    lenAssertions.forEach(function (item) {
      var st = app.createDefaultGameState();
      st.settings.length = item.key;
      st.settings.lengthVersion = 2;
      var sys = app.buildSystemInstruction(null, st);
      assert(sys.indexOf(item.expectedRange) !== -1, "篇幅 " + item.key + " 应输出字数要求 " + item.expectedRange);
      assert(app.getStoryMaxOutputTokens(item.key) >= item.minTok, "篇幅 " + item.key + " 的 maxOutputTokens 应至少 4096");
    });
  })();

  // 4. 用户消息末尾带文风提醒；Grok/Gemini 均传足够 max_tokens；与拒绝重试提醒可共存
  await (async function testUserReminderMaxTokensAndCoexistenceWithRefusalRetry() {
    app.clearMemoryStore();
    app.clearGrokEndpointCache();
    app.setGrokPassword("pwd-style-1", true);
    app.setApiConfig({ providerMode: "grok", grokModel: "grok-4.7" });
    app.safeStore.set(app.GROK_ENDPOINT_STORAGE_KEY, "https://grok-style.example.com");

    var state = app.createDefaultGameState();
    state.settings.length = "long";
    state.settings.lengthVersion = 2;
    state.settings.writingStyle = "light_novel";
    app.setGameState(state);

    var capturedBodies = [];
    global.fetch = async function (url, init) {
      var body = JSON.parse(init.body);
      capturedBodies.push(body);
      if (capturedBodies.length === 1) {
        return makeGrokSseResponse("这个方向我不能继续写……", init && init.signal);
      }
      return makeGrokSseResponse(
        "巷口路灯发出轻微电流嗡鸣。\n[STATE: {\"success\": true}]",
        init && init.signal
      );
    };

    var storyMessages = app.buildStoryMessages([], "观察浅草桥高架下的夜市摊位", state.scene);
    var res = await app.runStoryTurnWithRefusalRetry({
      messages: storyMessages,
      systemInstruction: app.buildSystemInstruction(),
      userText: "观察浅草桥高架下的夜市摊位"
    });

    assert.strictEqual(res.refused, false);
    assert.strictEqual(capturedBodies.length, 2);

    // 首次请求的系统指令包含文风要求，user 消息不再以文风提醒结尾，且 max_tokens >= 4096
    var sysMsg = capturedBodies[0].messages[0].content;
    assert(sysMsg.indexOf("【文风要求（主导风格）】") !== -1, "文风要求应位于系统指令中");
    var firstUserMsg = capturedBodies[0].messages[capturedBodies[0].messages.length - 1].content;
    assert.strictEqual(firstUserMsg.indexOf("请按上述文风指导"), -1, "最后一条 user 消息不应再附带旧文风提醒");
    assert(firstUserMsg.indexOf(app.ACTION_ANCHOR_REQUIREMENTS) !== -1, "最后一条 user 消息应包含行动锚定提示");
    assert(capturedBodies[0].max_tokens >= 8192, "长档 Grok max_tokens 应至少为 8192");

    // 重试请求的 user 消息包含虚构叙事提醒，且位于【玩家本回合行动】之前
    var secondUserMsg = capturedBodies[1].messages[capturedBodies[1].messages.length - 1].content;
    assert(secondUserMsg.indexOf("【虚构叙事提醒】") !== -1, "重试时应注入虚构叙事提醒");
    assert(
      secondUserMsg.indexOf("【虚构叙事提醒】") < secondUserMsg.indexOf("【玩家本回合行动】"),
      "虚构叙事提醒必须位于【玩家本回合行动】之前"
    );
  })();

  console.log("全部 4 项文风指导、预设/自定义文风、三档篇幅迁移与 token 上限自检通过！（v" + app.APP_VERSION + "）");
}

runStyleTests().catch(function (err) {
  console.error("Style 自检失败：", err);
  process.exit(1);
});
