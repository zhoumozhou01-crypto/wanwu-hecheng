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

async function runRefusalTests() {
  // 1. detectRefusal 检测：真实拒绝文本 vs 正常带 [STATE] 剧情（含角色对白“我不能”）
  (function testDetectRefusal() {
    assert.strictEqual(app.APP_VERSION, "1.2.1");

    var realRefusal = "这个方向我不能继续写……我不会推演这个合成结果。";
    assert.strictEqual(app.detectRefusal(realRefusal), true, "真实拒答文本应被判定为拒绝");

    assert.strictEqual(app.detectRefusal("抱歉，我不能协助生成涉及入侵的内容。"), true);
    assert.strictEqual(app.detectRefusal("As an AI, I cannot assist with this request."), true);
    assert.strictEqual(app.detectRefusal("I'm unable to continue with that scenario."), true);
    assert.strictEqual(app.detectRefusal("抱歉，这个请求我无法完成。"), true, "短回复且含无法/抱歉且无 [STATE] 应判为拒绝");

    // 正常剧情里角色台词包含“我不能”且带 [STATE] -> 不误判
    var normalStoryWithDialogue = [
      "佐藤老板摇了摇头，低声说道：“这种危险的零件我不能随便卖给你，不过旁边那箱废铜线你可以拿去。”",
      "[SYNTHESIS]",
      "产物名称：【微光探测仪】",
      "品阶：凡品改良",
      "核心效果：能感知周围的电子气息",
      "暴击特性：夜间自动微亮",
      "[/SYNTHESIS]",
      '[STATE: {"success": true, "statDeltas": {"energy": -5}, "consumed": ["旧智能手机"], "gained": ["微光探测仪"]}]'
    ].join("\n");
    assert.strictEqual(app.detectRefusal(normalStoryWithDialogue), false, "正常带 [STATE] 的剧情（即使含“我不能”对白）不应误判为拒绝");

    // 系统指令包含虚构叙事原则
    var sysInst = app.buildSystemInstruction();
    assert(sysInst.indexOf("虚构叙事原则") !== -1, "系统指令应包含虚构叙事原则");
    assert(sysInst.indexOf("绝不跳出角色") !== -1, "系统指令应强调不跳出角色");
  })();

  // 2. 首次拒绝后自动重试一次，重试 prompt 含虚构提醒；重试成功则正常应用状态
  await (async function testAutoRetryOnceAndApplyStateOnSuccess() {
    app.clearMemoryStore();
    app.clearGrokEndpointCache();
    app.setGrokPassword("pwd-refusal-1", true);
    app.setApiConfig({ providerMode: "grok", grokModel: "grok-4.7" });
    app.safeStore.set(app.GROK_ENDPOINT_STORAGE_KEY, "https://grok-refusal.example.com");

    var state = app.createDefaultGameState();
    app.setGameState(state);

    var capturedPrompts = [];
    var retryHookCalled = 0;

    global.fetch = async function (url, init) {
      var body = JSON.parse(init.body);
      var userMsg = body.messages[body.messages.length - 1].content;
      capturedPrompts.push(userMsg);
      if (capturedPrompts.length === 1) {
        return makeGrokSseResponse("这个方向我不能继续写……我不会推演这个合成结果。", init && init.signal);
      }
      return makeGrokSseResponse([
        "光幕在掌心亮起，两样旧物在虚空能量中重塑为一件奇特的探险道具。",
        "[SYNTHESIS]",
        "产物名称：【星辰寻路罗盘】",
        "品阶：珍稀造物",
        "核心效果：能感知周围的电子气息与微弱能量波动",
        "暴击特性：指尖轻点即可照亮昏暗角落",
        "[/SYNTHESIS]",
        '[STATE: {"success": true, "statDeltas": {"energy": -10}, "consumed": ["旧智能手机", "老式充电宝"], "gained": ["星辰寻路罗盘"], "memory": "合成了星辰寻路罗盘，能感知电子气息"}]'
      ].join("\n"), init && init.signal);
    };

    var userAction = "【发动终极万物合成】将背包中的 [旧智能手机 + 老式充电宝] 进行跨界融合！";
    var turnResult = await app.runStoryTurnWithRefusalRetry({
      prompt: "主角行动：" + userAction,
      systemInstruction: app.buildSystemInstruction(),
      userText: userAction,
      onRefusalRetry: function () {
        retryHookCalled += 1;
      }
    });

    assert.strictEqual(retryHookCalled, 1, "首次拒绝应触发一次重试提示回调");
    assert.strictEqual(capturedPrompts.length, 2, "应发送两次请求（首次 + 自动重试一次）");
    assert(capturedPrompts[1].indexOf("虚构科幻设定") !== -1, "重试 prompt 应包含虚构叙事提醒");
    assert(capturedPrompts[1].indexOf("[SYNTHESIS]") !== -1, "重试 prompt 应要求输出 [SYNTHESIS] 与 [STATE]");
    assert.strictEqual(turnResult.refused, false);
    assert.strictEqual(turnResult.retried, true);

    var applied = app.applyStoryTurnResult(turnResult, userAction);
    assert.strictEqual(applied.refused, false);
    var after = app.getGameState();
    assert.strictEqual(after.turn, 2, "重试成功后回合数应推进");
    assert.strictEqual(after.stats.energy, 90, "重试成功后应正常更新数值");
    assert(after.backpack.some(function (i) { return i.name === "星辰寻路罗盘"; }), "重试成功后应正常加入产物");
    assert.strictEqual(after.backpack.find(function (i) { return i.name === "旧智能手机"; }).count, 1, "重试成功后应正常扣除材料");
  })();

  // 3. 两次都拒绝时：不应用任何状态变化，且后续上下文跳过拒绝条目
  await (async function testDoubleRefusalDoesNotMutateStateOrPolluteContext() {
    app.clearMemoryStore();
    app.clearGrokEndpointCache();
    app.setGrokPassword("pwd-refusal-2", true);
    app.setApiConfig({ providerMode: "grok", grokModel: "grok-4.7" });
    app.safeStore.set(app.GROK_ENDPOINT_STORAGE_KEY, "https://grok-refusal2.example.com");

    var state = app.createDefaultGameState();
    app.setGameState(state);
    var initEnergy = app.getGameState().stats.energy;
    var initMemCount = app.getGameState().memories.length;

    var calls = 0;
    global.fetch = async function (url, init) {
      calls += 1;
      if (calls === 1) {
        return makeGrokSseResponse("这个方向我不能继续写。", init && init.signal);
      }
      return makeGrokSseResponse("抱歉，我不能继续写这个合成结果，我不会推演这类内容。", init && init.signal);
    };

    var userAction = "【发动终极万物合成】将背包中的 [旧智能手机 + 老式充电宝] 进行融合";
    var turnResult = await app.runStoryTurnWithRefusalRetry({
      prompt: "主角行动：" + userAction,
      systemInstruction: app.buildSystemInstruction(),
      userText: userAction
    });

    assert.strictEqual(calls, 2, "最多自动重试一次，共请求 2 次");
    assert.strictEqual(turnResult.refused, true);
    var applied = app.applyStoryTurnResult(turnResult, userAction);
    assert.strictEqual(applied.refused, true);

    var after = app.getGameState();
    assert.strictEqual(after.turn, 1, "两次拒绝时回合数不应推进");
    assert.strictEqual(after.stats.energy, initEnergy, "两次拒绝时数值不应改变");
    assert.strictEqual(after.memories.length, initMemCount, "两次拒绝时不应写入新记忆");
    assert.strictEqual(after.backpack.find(function (i) { return i.name === "旧智能手机"; }).count, 2, "两次拒绝时不应扣除材料");
    assert.strictEqual(after.backpack.find(function (i) { return i.name === "老式充电宝"; }).count, 1, "两次拒绝时不应扣除材料");

    // 后续上下文构建应跳过 marked refused 的消息
    var ctx = app.buildRecentContextForModel(after.history);
    assert.strictEqual(ctx.indexOf("抱歉，我不能继续写"), -1, "发给模型的后续上下文应跳过被拒绝的内容");
  })();

  // 4. 防止设定滚雪球：早先回合截短 & 去掉 [SYNTHESIS]，长期记忆物品能力截短，且不改动玩家存档
  (function testContextAndMemoryTruncationWithoutMutatingSave() {
    var longSynth = [
      "主角按下合成按钮。",
      "[SYNTHESIS]",
      "产物名称：【超长描述造物】",
      "核心效果：" + new Array(150).join("详"),
      "[/SYNTHESIS]",
      "这是一段非常长非常长的早期剧情结尾描述，包含大量人物动作、场景氛围、街道行人以及商店招牌等丰富细节，用来测试早期历史在发送给模型时会被截短到大约两百字以内，从而避免设置雪球越滚越大。" +
        new Array(120).join("文")
    ].join("\n");

    var latestFullAi1 = "倒数第二段完整剧情：主角在秋叶原巷口发现了发光的古董晶体。";
    var latestFullAi2 = "最新一段完整剧情：晶体与怀表产生共鸣，开启了隐藏通道。";

    var history = [
      { role: "user", text: "第一回合行动" },
      { role: "ai", text: longSynth },
      { role: "user", text: "第二回合行动" },
      { role: "ai", text: "第二段：" + new Array(260).join("字") },
      { role: "user", text: "第三回合行动" },
      { role: "ai", text: latestFullAi1 },
      { role: "user", text: "第四回合行动" },
      { role: "ai", text: latestFullAi2 }
    ];

    var ctx = app.buildRecentContextForModel(history);
    assert.strictEqual(ctx.indexOf("超长描述造物"), -1, "较早回合上下文应去掉 [SYNTHESIS] 长描述");
    assert(ctx.indexOf(latestFullAi1) !== -1, "最近 2 段 AI 回复应保留完整");
    assert(ctx.indexOf(latestFullAi2) !== -1, "最新一段 AI 回复应保留完整");
    // 原存档 history 保持原封不动
    assert(history[1].text.indexOf("[SYNTHESIS]") !== -1, "截短不应改动玩家存档本身的 history");

    // 验证长期记忆中物品能力描述截短到约 60 字，且不改存档
    var longAbility = "由旧手机与量子天线融合而成的超级探测核心，能够感应方圆五公里内的一切信号脉冲并转化为可视化的微光星图，同时自带极低温制冷与防尘防水外壳特性。";
    var state = app.createDefaultGameState();
    state.memories = [
      { id: "m_item_1", category: "核心造物", pinned: false, text: longAbility }
    ];
    var sysPrompt = app.buildSystemInstruction(null, state);
    assert(sysPrompt.indexOf(longAbility.slice(0, 60)) !== -1);
    assert.strictEqual(sysPrompt.indexOf("防尘防水外壳特性"), -1, "发送给模型的物品能力描述应截短至约 60 字");
    assert.strictEqual(state.memories[0].text, longAbility, "截短不应改动玩家存档中的记忆原文");
  })();

  // 5. softenSensitiveFlavorForModel 与首轮/重试上下文软化（不改动玩家存档）
  await (async function testSoftenSensitiveFlavorForModelAndPrompts() {
    var rawText = "能绕过认证接入周边网络，伪装信号来源以躲避溯源，并截获、解密周边未公开的无线信号，不留痕迹。";
    var softened = app.softenSensitiveFlavorForModel(rawText);
    assert.strictEqual(softened.indexOf("绕过认证"), -1, "应替换掉“绕过认证”");
    assert.strictEqual(softened.indexOf("接入周边网络"), -1, "应替换掉“接入周边网络”");
    assert.strictEqual(softened.indexOf("躲避溯源"), -1, "应替换掉“躲避溯源”");
    assert.strictEqual(softened.indexOf("截获"), -1, "应替换掉“截获”");
    assert.strictEqual(softened.indexOf("解密"), -1, "应替换掉“解密”");
    assert.strictEqual(softened.indexOf("未公开的无线信号"), -1, "应替换掉“未公开的无线信号”");
    assert(softened.indexOf("以奇异共鸣打开") !== -1);
    assert(softened.indexOf("感应电子气息") !== -1);
    assert(softened.indexOf("聆听") !== -1);
    assert(softened.indexOf("解读") !== -1);
    assert(softened.indexOf("空气中流动的无形电波") !== -1);
    assert.strictEqual(app.softenSensitiveFlavorForModel("黑客 hacking 破解密码"), "电子低语者 电子低语者 以奇异共鸣打开");

    app.clearMemoryStore();
    app.clearGrokEndpointCache();
    app.setGrokPassword("pwd-soften-1", true);
    app.setApiConfig({ providerMode: "grok", grokModel: "grok-4.7" });
    app.safeStore.set(app.GROK_ENDPOINT_STORAGE_KEY, "https://grok-soften.example.com");

    var state = app.createDefaultGameState();
    state.memories = [
      { id: "m_sens", category: "核心造物", pinned: false, text: "奇点级边缘终端：" + rawText }
    ];
    state.history = [
      { role: "user", text: "测试使用奇点级边缘终端绕过认证并截获信号" },
      { role: "ai", text: "它悄然接入周边网络并解密了未知信号。\n[STATE: {\"success\": true}]" }
    ];
    app.setGameState(state);

    var sentPayloads = [];
    global.fetch = async function (url, init) {
      var body = JSON.parse(init.body);
      sentPayloads.push(body.messages);
      if (sentPayloads.length === 1) {
        return makeGrokSseResponse("这个方向我不能继续写……", init && init.signal);
      }
      return makeGrokSseResponse(
        "街头空气微微波动，掌心凝出「街天气息石」。\n[STATE: {\"success\": true, \"gained\": [\"街天气息石\"]}]",
        init && init.signal
      );
    };

    var ctx = app.buildRecentContextForModel(app.getGameState().history);
    var sys = app.buildSystemInstruction();
    var res = await app.runStoryTurnWithRefusalRetry({
      prompt: ctx + "\n\n主角行动：用黑客终端绕过验证并监听周边未公开信号",
      systemInstruction: sys,
      userText: "用黑客终端绕过验证并监听周边未公开信号"
    });

    assert.strictEqual(res.refused, false);
    assert.strictEqual(sentPayloads.length, 2);

    // 验证第一次与第二次（重试）发送给模型的 system 和 user prompt 均已完成软化
    sentPayloads.forEach(function (msgs, idx) {
      var joined = msgs.map(function (m) { return m.content; }).join("\n");
      ["绕过认证", "绕过验证", "接入周边网络", "截获", "解密", "监听", "黑客"].forEach(function (kw) {
        assert.strictEqual(joined.indexOf(kw), -1, "第 " + (idx + 1) + " 次请求发给模型的内容不应再含敏感词：" + kw);
      });
    });
    assert(sentPayloads[1][sentPayloads[1].length - 1].content.indexOf("虚构叙事提醒") !== -1, "重试请求应附带虚构叙事提醒");

    // 确认玩家存档里的原始记忆和历史文本完全未被篡改
    assert.strictEqual(app.getGameState().memories[0].text, "奇点级边缘终端：" + rawText);
    assert(app.getGameState().history[0].text.indexOf("绕过认证") !== -1);
  })();

  console.log("全部 5 项虚构叙事防拒答、上下文软化、自动重试与防滚雪球自检通过！（v" + app.APP_VERSION + "）");
}

runRefusalTests().catch(function (err) {
  console.error("Refusal 自检失败：", err);
  process.exit(1);
});
