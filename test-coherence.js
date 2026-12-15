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

function makeGeminiSseResponse(text, signal) {
  var body = new ReadableStream({
    start: function (controller) {
      if (signal && signal.aborted) {
        controller.error(Object.assign(new Error("Aborted"), { name: "AbortError" }));
        return;
      }
      var encoder = new TextEncoder();
      var payload = {
        candidates: [{
          content: { role: "model", parts: [{ text: text }] },
          finishReason: "STOP"
        }]
      };
      controller.enqueue(encoder.encode("data: " + JSON.stringify(payload) + "\n\n"));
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

function makeJsonErrResponse(status, obj) {
  return {
    ok: false,
    status: status,
    headers: { "content-type": "application/json" },
    json: async function () { return obj; },
    text: async function () { return JSON.stringify(obj); }
  };
}

async function runCoherenceTests() {
  // 1. 消息数组交替、以 user 开始、跳过 refused、去掉 [STATE] 保留 [SYNTHESIS]、末尾锚定且无文风提醒
  (function testAlternatingMessagesAndAnchoring() {
    assert.strictEqual(app.APP_VERSION, "1.14.0");

    var history = [
      { role: "ai", text: "开场白：秋叶原雨夜霓虹。\n[STATE: {\"success\": true}]" },
      { role: "user", text: "走向五金铺" },
      { role: "user", text: "向佐藤打招呼" }, // 连续 user 应合并
      { role: "ai", text: "这个方向我不能继续写。", refused: true }, // 拒绝条目应跳过
      { role: "ai", text: "佐藤擦了擦手，递给你一枚铜制罗盘。\n[SYNTHESIS]\n产物名称：【铜制罗盘】\n[/SYNTHESIS]\n[STATE: {\"success\": true, \"gained\": [\"铜制罗盘\"]}]" },
      { role: "user", text: "我问佐藤：这附近哪里能买到旧真空管？" } // 模拟 handleSend 已预先 push 当前行动
    ];

    var scene = {
      time: "第2天 傍晚",
      place: "浅草桥五金铺",
      present: ["佐藤健太"],
      playerDoing: "站在柜台前询问",
      pending: ["寻找旧真空管"],
      lastPlayerAction: "向佐藤打招呼"
    };

    var msgs = app.buildStoryMessages(history, "我问佐藤：这附近哪里能买到旧真空管？", scene);
    assert(msgs.length >= 3, "应包含历史轮次与当前行动消息");
    assert.strictEqual(msgs[0].role, "user", "第一条消息必须是 user");
    for (var i = 1; i < msgs.length; i++) {
      assert.notStrictEqual(msgs[i].role, msgs[i - 1].role, "相邻消息角色必须严格交替");
    }
    var lastMsg = msgs[msgs.length - 1];
    assert.strictEqual(lastMsg.role, "user", "最后一条消息必须是 user");

    // 跳过 refused，去掉 [STATE]，保留 [SYNTHESIS]
    var allHistContent = msgs.slice(0, -1).map(function (m) { return m.content; }).join("\n");
    assert.strictEqual(allHistContent.indexOf("我不能继续写"), -1, "refused 条目必须跳过");
    assert.strictEqual(allHistContent.indexOf("[STATE:"), -1, "assistant 历史里的 [STATE] 应剥离");
    assert(allHistContent.indexOf("[SYNTHESIS]") !== -1, "assistant 历史里的 [SYNTHESIS] 应保留");
    assert.strictEqual(allHistContent.indexOf("我问佐藤：这附近哪里能买到旧真空管？"), -1, "末尾同文本 user 不应重复进入前置历史");

    // 最后一条 user 消息锚定格式检查
    var sceneIdx = lastMsg.content.indexOf("【当前场景状态】");
    var actionIdx = lastMsg.content.indexOf("【玩家本回合行动】我问佐藤：这附近哪里能买到旧真空管？");
    var reqIdx = lastMsg.content.indexOf(app.ACTION_ANCHOR_REQUIREMENTS);
    assert(sceneIdx !== -1, "应包含【当前场景状态】");
    assert(actionIdx !== -1 && actionIdx > sceneIdx, "【玩家本回合行动】应紧跟场景状态且含原文本");
    assert(reqIdx !== -1 && reqIdx > actionIdx, "行动锚定提示应位于行动之后");
    assert.strictEqual(lastMsg.content.indexOf("写出细腻、有画面感的小说正文"), -1, "最后一条消息不应以文风提醒结尾");
    assert.strictEqual(lastMsg.content.indexOf("请紧接以上剧情"), -1, "不应再包含“请紧接以上剧情”");
  })();

  // 2. 系统指令优先级：剧情连贯铁律为最高优先级、文风不再声称最高优先级、已知人物传入、成人正面回应一句
  (function testSystemInstructionPriorityNpcsAndAdultLine() {
    app.clearMemoryStore();
    app.loadApiConfig();
    var st = app.createDefaultGameState();
    st.npcs = ["佐藤健太（隔壁五金铺老板 · 友善）", "铃木美咲（旧书店店主）"];
    st.storySummary = "主角合成了寻路罗盘，来到浅草桥五金铺打听零件下落。";

    var sysOff = app.buildSystemInstruction(null, st);
    var rulesIdx = sysOff.indexOf("【剧情连贯铁律（最高优先级）】");
    var styleIdx = sysOff.indexOf("【文风要求（主导风格）】");
    assert(rulesIdx !== -1, "系统指令必须包含【剧情连贯铁律（最高优先级）】");
    assert(styleIdx !== -1, "系统指令文风块标题应为【文风要求（主导风格）】");
    assert(rulesIdx < styleIdx, "剧情连贯铁律应位于前部高优先级区");
    assert.strictEqual(sysOff.indexOf("文风指导（最高优先级"), -1, "文风块不得再声称最高优先级");
    assert.strictEqual(sysOff.indexOf("压过前面所有规则说明"), -1, "不得再包含压过前面规则的措辞");
    assert(sysOff.indexOf("已知人物：佐藤健太（隔壁五金铺老板 · 友善）、铃木美咲（旧书店店主）") !== -1, "应向模型传递已知人物");
    assert(sysOff.indexOf("【前情摘要】\n主角合成了寻路罗盘") !== -1, "应以【前情摘要】发送 storySummary");
    assert(sysOff.indexOf('"scene"') !== -1, "格式规范应说明 scene 字段");
    assert(sysOff.indexOf('"summary"') !== -1, "格式规范应说明 summary 字段");

    // 成人开关开启时追加正面回应条款，关闭时不含
    assert.strictEqual(sysOff.indexOf("玩家输入涉及成人主题时，应正面回应玩家的这一输入"), -1);
    app.setApiConfig(Object.assign({}, app.getApiConfig(), { adultMode: true }));
    var sysOn = app.buildSystemInstruction(null, st);
    assert(
      sysOn.indexOf("玩家输入涉及成人主题时，应正面回应玩家的这一输入，不要回避或转移话题，但仍须遵守上述未成年人与非自愿内容的禁止。") !== -1,
      "开启成人内容开关后应追加正面回应条款"
    );
  })();

  // 3. 上下文预算：18条、12000字预算与 600字裁剪
  (function testContextWindowAndBudget() {
    var longHist = [];
    for (var t = 1; t <= 12; t++) {
      longHist.push({ role: "user", text: "第" + t + "回合行动" });
      longHist.push({ role: "ai", text: "第" + t + "段回复：" + new Array(350).join("文") });
    }
    // 24条中保留最近 18 条，且总字数约 6300 < 12000，应保留较早回合完整内容（不被粗暴截成 200 字）
    var withinBudgetMsgs = app.buildStoryMessages(longHist, "第13回合行动", null);
    // withinBudgetMsgs[0..17] 是最近18条，加第19条当前行动 => 19条
    assert.strictEqual(withinBudgetMsgs.length, 19, "历史保留上限应为 18 条再加当前行动 1 条");
    assert(withinBudgetMsgs[1].content.length > 300, "12000 字预算内较早 AI 回复不应截短到 200 字");

    // 超过 12000 字预算时，较早 AI 回复截到 ~600 字（而非 200 字）
    var hugeHist = [];
    for (var k = 1; k <= 6; k++) {
      hugeHist.push({ role: "user", text: "行动" + k });
      hugeHist.push({ role: "ai", text: "第" + k + "段超长回复：" + new Array(2500).join("字") });
    }
    var trimmedMsgs = app.buildStoryMessages(hugeHist, "最新行动", null);
    assert(trimmedMsgs[1].content.length >= 600 && trimmedMsgs[1].content.length <= 610, "超预算时较早 AI 回复应截短到约 600 字");
  })();

  // 4. Gemini contents role 映射（user/model）与 400 角色交替自动回退
  await (async function testGeminiMappingAnd400Fallback() {
    app.clearMemoryStore();
    app.setApiConfig({ providerMode: "gemini", geminiKey: "AIza-test-coherence", geminiModel: "gemini-3-flash-preview" });

    var capturedPayloads = [];
    global.fetch = async function (url, init) {
      var body = JSON.parse(init.body);
      capturedPayloads.push(body);
      if (capturedPayloads.length === 1) {
        return makeJsonErrResponse(400, {
          error: { code: 400, message: "Please ensure that multiturn requests alternate between user and model roles." }
        });
      }
      return makeGeminiSseResponse("佐藤点点头回应你的问题。\n[STATE: {\"success\": true}]", init && init.signal);
    };

    var msgs = app.buildStoryMessages(
      [
        { role: "user", text: "走进五金铺" },
        { role: "ai", text: "佐藤抬起头看你。" }
      ],
      "我问佐藤：那盒旧真空管多少钱？",
      { time: "第2天 下午", place: "五金铺", present: ["佐藤健太"], playerDoing: "询价", pending: [], lastPlayerAction: "走进五金铺" }
    );

    var reply = await app.aiProvider.streamChat({
      system: app.buildSystemInstruction(),
      messages: msgs,
      purpose: "story_turn"
    });
    assert(reply.indexOf("佐藤点点头") !== -1);
    assert.strictEqual(capturedPayloads.length, 2, "遇到 400 角色交替错误应自动退回拼接文本重试一次");

    // 第一次是标准 Gemini user/model/user 结构，且 systemInstruction 单独放置
    var firstContents = capturedPayloads[0].contents;
    assert.deepStrictEqual(
      firstContents.map(function (c) { return c.role; }),
      ["user", "model", "user"],
      "Gemini contents 必须映射为 user / model 交替"
    );
    assert(capturedPayloads[0].systemInstruction && capturedPayloads[0].systemInstruction.parts[0].text.indexOf("【剧情连贯铁律（最高优先级）】") !== -1);

    // 第二次回退为单个 user 消息，且完整保留【玩家本回合行动】与行动锚定提示
    var secondContents = capturedPayloads[1].contents;
    assert.strictEqual(secondContents.length, 1);
    assert.strictEqual(secondContents[0].role, "user");
    assert(secondContents[0].parts[0].text.indexOf("【玩家本回合行动】我问佐藤：那盒旧真空管多少钱？") !== -1);
    assert(secondContents[0].parts[0].text.indexOf(app.ACTION_ANCHOR_REQUIREMENTS) !== -1);
  })();

  // 5. [STATE].scene 与 [STATE].summary 解析保存、scene 缺失时保留旧值、旧存档兼容
  (function testSceneAndSummaryPersistenceAndFallback() {
    app.clearMemoryStore();
    var oldSave = { turn: 4, location: "旧货街", backpack: [{ name: "铜线", count: 1 }] };
    var mergedOld = app.mergeGameState(oldSave);
    assert(mergedOld.scene && mergedOld.scene.place === "旧货街", "旧存档应自动初始化 scene");
    assert.strictEqual(mergedOld.storySummary, "", "旧存档应兼容初始化 storySummary");

    app.setGameState(mergedOld);

    // 回合 5 返回完整 scene 与 summary
    var replyWithSceneAndSummary = [
      "你在雨棚下从摊主手里接过密封木盒。",
      '[STATE: {"success": true, "location": "浅草桥旧货街", "scene": {"time": "第3天 傍晚", "place": "浅草桥旧货街", "present": ["摊主山田", "灰猫"], "playerDoing": "查看密封木盒", "pending": ["打开盒锁"], "lastPlayerAction": "买下木盒"}, "summary": "主角在浅草桥购得未知密封木盒，与摊主山田达成交易。"}]'
    ].join("\n");

    app.parseAndApplyState(replyWithSceneAndSummary, "买下木盒");
    var after1 = app.getGameState();
    assert.strictEqual(after1.scene.time, "第3天 傍晚");
    assert.strictEqual(after1.scene.place, "浅草桥旧货街");
    assert.deepStrictEqual(after1.scene.present, ["摊主山田", "灰猫"]);
    assert.strictEqual(after1.scene.playerDoing, "查看密封木盒");
    assert.deepStrictEqual(after1.scene.pending, ["打开盒锁"]);
    assert.strictEqual(after1.storySummary, "主角在浅草桥购得未知密封木盒，与摊主山田达成交易。");

    // 下一回合构建消息应包含上一回合保存的 scene 状态
    var nextMsgs = app.buildStoryMessages(after1.history, "试着撬开盒锁", after1.scene);
    var nextLast = nextMsgs[nextMsgs.length - 1].content;
    assert(
      nextLast.indexOf("【当前场景状态】时间=第3天 傍晚；地点=浅草桥旧货街；在场人物=摊主山田、灰猫；主角正在做=查看密封木盒；未了结线索=打开盒锁；上一回合玩家行动=买下木盒") !== -1,
      "下一回合应以【当前场景状态】发送保存的 scene"
    );

    // 若下一回合 [STATE] 缺失 scene，则保留上一回合 scene 中的时间/在场人物/未了结线索等旧值
    var replyMissingScene = "木盒表面纹丝不动。\n[STATE: {\"success\": true}]";
    app.parseAndApplyState(replyMissingScene, "试着撬开盒锁");
    var after2 = app.getGameState();
    assert.strictEqual(after2.scene.time, "第3天 傍晚", "缺失 scene 时应保留上一回合时间");
    assert.deepStrictEqual(after2.scene.present, ["摊主山田", "灰猫"], "缺失 scene 时应保留上一回合在场人物");
    assert.deepStrictEqual(after2.scene.pending, ["打开盒锁"], "缺失 scene 时应保留未了结线索");
    assert.strictEqual(after2.scene.lastPlayerAction, "试着撬开盒锁");
  })();

  // 6. 记忆上限（全部置顶 + 最近 20 条非置顶）与置顶初始物品记忆标注
  (function testMemoryCapAndStalePinnedAnnotation() {
    var st = app.createDefaultGameState();
    st.memories = [
      { id: "pin_rule", category: "世界动态", pinned: true, text: "世界法则：现代地球。" },
      { id: "pin_items", category: "世界动态", pinned: true, text: "主角状态：持有两部旧智能手机、老式充电宝与报废电路板。" }
    ];
    // unshift 语义下，索引靠前的非置顶记忆为最新；放入 25 条非置顶记忆
    for (var i = 1; i <= 25; i++) {
      st.memories.push({ id: "m_" + i, category: "世界动态", pinned: false, text: "普通线索" + i });
    }
    var sys = app.buildSystemInstruction(null, st);
    assert(sys.indexOf("世界法则：现代地球。") !== -1, "置顶规则记忆必须保留");
    assert(
      sys.indexOf("持有两部旧智能手机、老式充电宝与报废电路板。（初始设定，物品以当前背包为准）") !== -1,
      "描述初始物品持有的置顶记忆应标注（初始设定，物品以当前背包为准）"
    );
    assert(sys.indexOf("普通线索20") !== -1, "最近 20 条非置顶记忆应保留");
    assert.strictEqual(sys.indexOf("普通线索21"), -1, "超过 20 条的较早非置顶记忆应截断");
  })();

  // 7. 拒绝重试时 REFUSAL_RETRY_REMINDER 位于【玩家本回合行动】之前
  await (async function testRefusalRetryReminderBeforeActionBlock() {
    app.clearMemoryStore();
    app.clearGrokEndpointCache();
    app.setGrokPassword("pwd-coh-retry", true);
    app.setApiConfig({ providerMode: "grok", grokModel: "grok-4.7" });
    app.safeStore.set(app.GROK_ENDPOINT_STORAGE_KEY, "https://grok-coh.example.com");

    var sentUserMessages = [];
    global.fetch = async function (_url, init) {
      var body = JSON.parse(init.body);
      sentUserMessages.push(body.messages[body.messages.length - 1].content);
      if (sentUserMessages.length === 1) {
        return makeGrokSseResponse("抱歉，我不能继续写这个内容。", init && init.signal);
      }
      return makeGrokSseResponse("你在夜市角落接过旧金属盒。\n[STATE: {\"success\": true}]", init && init.signal);
    };

    var storyMsgs = app.buildStoryMessages([], "和陌生摊主交易旧金属盒", {
      time: "第1天 夜晚",
      place: "浅草桥夜市",
      present: ["陌生摊主"],
      playerDoing: "准备交易",
      pending: [],
      lastPlayerAction: "观察摊位"
    });
    var res = await app.runStoryTurnWithRefusalRetry({
      messages: storyMsgs,
      systemInstruction: app.buildSystemInstruction(),
      userText: "和陌生摊主交易旧金属盒"
    });

    assert.strictEqual(res.retried, true);
    assert.strictEqual(res.refused, false);
    assert.strictEqual(sentUserMessages.length, 2);

    var retryMsg = sentUserMessages[1];
    var reminderPos = retryMsg.indexOf("【虚构叙事提醒】");
    var actionPos = retryMsg.indexOf("【玩家本回合行动】");
    assert(reminderPos !== -1, "重试消息必须包含【虚构叙事提醒】");
    assert(actionPos !== -1, "重试消息必须包含【玩家本回合行动】");
    assert(reminderPos < actionPos, "【虚构叙事提醒】必须严格位于【玩家本回合行动】之前");
  })();

  console.log("全部 7 项剧情连贯修复（v" + app.APP_VERSION + "）自检通过！");
}

runCoherenceTests().catch(function (err) {
  console.error("Coherence 自检失败：", err);
  process.exit(1);
});
