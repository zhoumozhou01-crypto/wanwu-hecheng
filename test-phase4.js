"use strict";

var assert = require("assert");
var fs = require("fs");
var path = require("path");
var app = require("./app.js");

function makeJsonResponse(obj, status) {
  var body = typeof obj === "string" ? obj : JSON.stringify(obj);
  return {
    ok: (status || 200) >= 200 && (status || 200) < 300,
    status: status || 200,
    headers: {
      get: function (k) {
        return String(k || "").toLowerCase() === "content-type" ? "application/json" : null;
      }
    },
    text: async function () { return body; },
    json: async function () { return typeof obj === "string" ? JSON.parse(obj) : obj; }
  };
}

async function runPhase4Tests() {
  // 1. 版本号与页面关键元素检查
  (function testVersionAndHtmlBindings() {
    assert.strictEqual(app.APP_VERSION, "1.8.0");
    var verJson = JSON.parse(fs.readFileSync(path.join(__dirname, "version.json"), "utf8"));
    assert.strictEqual(verJson.version, "1.8.0");
    var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
    assert(html.indexOf("style.css?v=1.8.0") !== -1, "index.html 应包含 style.css?v=1.8.0");
    assert(html.indexOf("app.js?v=1.8.0") !== -1, "index.html 应包含 app.js?v=1.8.0");
    assert(html.indexOf('id="persona-overlay"') !== -1, "应包含我的角色弹窗");
    assert(html.indexOf('id="new-game-persona-overlay"') !== -1, "应包含开局选角弹窗");
    assert(html.indexOf('id="saves-overlay"') !== -1, "应包含多存档列表弹窗");
    assert(html.indexOf('id="npc-chat-overlay"') !== -1, "应包含 NPC 私聊弹窗");
    assert(html.indexOf("openPersonaManager()") !== -1, "世界书大厅应提供我的角色入口");
    assert(html.indexOf("场外指令") === -1 || html.indexOf("handleWorldbookMenuAction('saves')") !== -1, "菜单应包含存档列表");
    assert(html.indexOf("handleWorldbookMenuAction('saves')") !== -1, "⋯ 菜单应含存档列表");
  })();

  // 2. 角色卡（Persona）CRUD 与系统提示注入（含长度限制）
  (function testPersonaCrudAndPromptInjection() {
    app.clearMemoryStore();
    app.loadWorldbooks();
    app.loadPersonas();
    assert.strictEqual(app.getPersonas().length, 0);

    var created = app.savePersona({
      name: "沈夜",
      gender: "男",
      appearance: "黑发微卷，左眼角有浅疤，常穿深灰风衣",
      personality: "冷静克制、重情义、敏锐",
      background: "曾任午夜电台记者，长期调查都市异常信号。" + "细节补充".repeat(60),
      note: "随身带着一枚旧铜币"
    });
    assert(created && created.id, "应生成角色卡 ID");
    assert.strictEqual(app.getPersonas().length, 1);

    var updated = app.savePersona({
      id: created.id,
      name: "沈夜·改",
      gender: "男",
      appearance: "黑发，眼神沉静",
      personality: "理性果断",
      background: "午夜电台调查员",
      note: "随身带旧铜币"
    });
    assert.strictEqual(app.getPersonas().length, 1);
    assert.strictEqual(updated.name, "沈夜·改");

    var promptLine = app.formatPersonaForPrompt({
      name: "超长测试名",
      appearance: "甲".repeat(200),
      personality: "乙".repeat(200),
      background: "丙".repeat(400),
      note: "丁".repeat(200)
    });
    assert(promptLine.indexOf("主角设定") !== -1);
    assert(promptLine.length <= 380, "角色卡注入文本应有长度上限，防止提示词膨胀");

    var xianxia = app.createBuiltinWorldbook("wb_xianxia");
    app.saveWorldbookData(xianxia);
    var st = app.enterWorldbook("wb_xianxia", { forceNew: true, personaId: created.id, saveName: "沈夜仙途" });
    assert(st.persona && st.persona.name === "沈夜·改", "存档应保存选中的角色卡");

    var sysPrompt = app.buildSystemInstruction(xianxia, st);
    assert(sysPrompt.indexOf("主角设定") !== -1 && sysPrompt.indexOf("沈夜·改") !== -1, "主线系统提示词应注入主角角色卡设定");

    assert.strictEqual(app.deletePersonaById(created.id), true);
    assert.strictEqual(app.getPersonas().length, 0);
  })();

  // 3. 多存档：新建、切换读取、覆盖、重命名、删除、上限 10 个、自动存档同步当前槽、导入为新存档
  (function testMultiSaveLifecycleAndCap() {
    app.clearMemoryStore();
    app.loadWorldbooks();
    var wb = app.createBuiltinWorldbook("wb_fantasy");
    app.enterWorldbook(wb.id);

    var store = app.getWorldbookSaves(wb.id);
    assert.strictEqual(store.slots.length, 0);

    var s1 = app.createNewSaveSlot(wb.id, { name: "一周目圣骑士" });
    assert.strictEqual(s1.ok, true);
    app.loadSaveSlotById(wb.id, s1.slot.id);
    app.getGameState().turn = 5;
    app.getGameState().location = "霜风王城";
    app.persistAutoSave();

    var s2 = app.createNewSaveSlot(wb.id, { name: "二周目刺客" });
    assert.strictEqual(s2.ok, true);
    app.loadSaveSlotById(wb.id, s2.slot.id);
    assert.strictEqual(app.getGameState().turn, 1, "新建存档应从第 1 段开始，不影响一周目");
    app.getGameState().turn = 3;
    app.getGameState().location = "暗影酒馆";
    app.persistAutoSave();

    // 切回一周目，验证互不污染
    app.loadSaveSlotById(wb.id, s1.slot.id);
    assert.strictEqual(app.getGameState().turn, 5);
    assert.strictEqual(app.getGameState().location, "霜风王城");

    // 覆盖保存 & 重命名
    app.getGameState().location = "龙脊雪山";
    assert.strictEqual(app.overwriteSaveSlotById(wb.id, s1.slot.id), true);
    assert.strictEqual(app.renameSaveSlot(wb.id, s1.slot.id, "一周目雪山探索"), true);
    var reloaded = app.getWorldbookSaves(wb.id);
    var foundS1 = reloaded.slots.find(function (x) { return x.id === s1.slot.id; });
    assert.strictEqual(foundS1.name, "一周目雪山探索");
    assert.strictEqual(foundS1.state.location, "龙脊雪山");

    // 填充到上限 10 个
    for (var i = reloaded.slots.length; i < app.MAX_SAVES_PER_WORLDBOOK; i++) {
      var extra = app.createNewSaveSlot(wb.id, { name: "额外存档 " + i });
      assert.strictEqual(extra.ok, true);
    }
    var overCap = app.createNewSaveSlot(wb.id, { name: "第11个存档" });
    assert.strictEqual(overCap.ok, false, "超过 10 个存档槽时应拒绝创建");

    // 删除一个后即可导入存档码为新存档
    assert.strictEqual(app.deleteSaveSlot(wb.id, s2.slot.id), true);
    var importRes = app.importSaveAsNewSlot(JSON.stringify({
      worldbookId: wb.id,
      turn: 9,
      location: "遗忘神殿",
      stats: { hp: 80, mp: 40, gold: 120, level: "Lv.3" },
      backpack: [{ name: "古铜钥匙", count: 1 }]
    }), "导入的遗迹进度");
    assert.strictEqual(importRes.ok, true);
    assert.strictEqual(app.getGameState().turn, 9);
    assert.strictEqual(app.getGameState().location, "遗忘神殿");
  })();

  // 4. 旧版存档（autosave + slot_1..3）自动迁移，进度不丢
  (function testLegacySaveMigrationToMultiSave() {
    app.clearMemoryStore();
    app.loadWorldbooks();
    var wbId = "wb_cyberpunk";
    app.safeStore.set(app.getWorldbookAutosaveKey(wbId), JSON.stringify({
      worldbookId: wbId,
      turn: 7,
      location: "新港九区·黑市",
      stats: { hp: 70, credits: 2500, cyberload: 35, rep: "霓虹潜行者" },
      backpack: [{ name: "军用义眼模块", count: 1 }],
      history: [{ role: "user", text: "潜入地下诊所" }, { role: "ai", turn: 7, text: "霓虹灯在雨幕中闪烁。" }]
    }));
    app.safeStore.set(app.getWorldbookSlotKey(wbId, 2), JSON.stringify({
      worldbookId: wbId,
      turn: 4,
      location: "轨道电梯下层",
      stats: { hp: 90, credits: 600, cyberload: 10, rep: "自由雇佣兵" },
      backpack: []
    }));

    var migrated = app.getWorldbookSaves(wbId);
    assert.strictEqual(migrated.slots.length, 2, "旧自动存档和旧槽位 2 应一并迁移");
    var autoSlot = migrated.slots.find(function (s) { return s.id === "save_auto_legacy"; });
    var slot2 = migrated.slots.find(function (s) { return s.id === "save_manual_2"; });
    assert(autoSlot && autoSlot.state.turn === 7 && autoSlot.state.location === "新港九区·黑市");
    assert(slot2 && slot2.state.turn === 4 && slot2.state.location === "轨道电梯下层");
  })();

  // 5. 角色私聊：提示词含 NPC 资料与安全底线、好感更新、剥离标签、独立记录、清空、不改动主线状态
  await (async function testNpcPrivateChatBehaviorAndIsolation() {
    app.clearMemoryStore();
    app.loadWorldbooks();
    app.enterWorldbook("wb_xianxia", {
      forceNew: true,
      persona: { name: "林风", gender: "男", personality: "温和笃定", appearance: "青衫背剑" },
      saveName: "私聊测试档"
    });
    app.setApiConfig({ providerMode: "openai", customUrl: "https://example.com/v1", customKey: "k-test", customModel: "gpt-test", adultMode: false });

    // 检查关闭与开启 18+ 时的私聊提示词都必须包含不可弱化的底线
    var promptSafe = app.buildNpcChatSystemPrompt("陈执事");
    assert(promptSafe.indexOf("陈执事") !== -1, "私聊提示词应包含 NPC 名字");
    assert(promptSafe.indexOf("外门药园管事") !== -1, "私聊提示词应包含 NPC 身份");
    assert(promptSafe.indexOf("林风") !== -1, "私聊提示词应注入主角角色卡");
    assert(promptSafe.indexOf("未成年人") !== -1 && promptSafe.indexOf("非自愿") !== -1, "私聊关闭18+时也必须包含未成年人与非自愿禁止");
    assert(promptSafe.indexOf("成人内容设定") === -1, "关闭18+时私聊不应包含成人内容块");

    app.setApiConfig({ providerMode: "openai", customUrl: "https://example.com/v1", customKey: "k-test", customModel: "gpt-test", adultMode: true });
    var promptAdult = app.buildNpcChatSystemPrompt("陈执事");
    assert(promptAdult.indexOf(app.ADULT_CONTENT_PROMPT_BLOCK) !== -1, "开启18+时私聊提示词应包含完整成人内容设定块及安全底线");

    // 验证好感标签解析与上下限钳制（-3..+3）
    var clampedHigh = app.parseNpcChatReply("（他点点头）做得不错。[好感: +9]");
    assert.strictEqual(clampedHigh.affectionDelta, 3);
    assert.strictEqual(clampedHigh.displayText, "（他点点头）做得不错。");
    var clampedLow = app.parseNpcChatReply("真是胡闹！[好感: -5]");
    assert.strictEqual(clampedLow.affectionDelta, -3);
    assert.strictEqual(clampedLow.displayText, "真是胡闹！");

    // 记录主线快照，发送私聊并验证主线状态零改动
    var stBefore = JSON.parse(JSON.stringify(app.getGameState()));
    var capturedBody = null;
    global.fetch = async function (_url, init) {
      capturedBody = JSON.parse(init.body);
      return makeJsonResponse({
        choices: [{ message: { content: "（陈执事捋了捋胡须，眼中露出一丝赞赏）东三畦的草药多亏你照看。\n[好感: +2]" } }]
      });
    };

    var res = await app.sendNpcPrivateChat("陈执事", "陈执事，近日灵田长势如何？");
    assert(capturedBody && capturedBody.messages[0].role === "system", "私聊应发送 system 提示词");
    assert.strictEqual(res.affectionDelta, 2);
    assert.strictEqual(res.displayText.indexOf("[好感"), -1, "展示给用户的文本不应包含好感标签");

    var stAfter = app.getGameState();
    assert.strictEqual(stAfter.turn, stBefore.turn, "私聊不能改变主线回合数");
    assert.deepStrictEqual(stAfter.history, stBefore.history, "私聊不能改变主线历史");
    assert.deepStrictEqual(stAfter.clock, stBefore.clock, "私聊不能推进游戏内时间");
    assert.deepStrictEqual(stAfter.stats, stBefore.stats, "私聊不能改变主线数值");
    assert.deepStrictEqual(stAfter.backpack, stBefore.backpack, "私聊不能改变背包");
    assert.deepStrictEqual(stAfter.quests, stBefore.quests, "私聊不能改变任务");
    assert.deepStrictEqual(stAfter.locations, stBefore.locations, "私聊不能改变地点");
    assert.deepStrictEqual(stAfter.scene, stBefore.scene, "私聊不能改变场景");

    var chenBefore = stBefore.npcs.find(function (n) { return n.name === "陈执事"; });
    var chen = stAfter.npcs.find(function (n) { return n.name === "陈执事"; });
    assert.strictEqual(chen.affection, chenBefore.affection + 2, "陈执事好感应精确增加 2");
    assert(Array.isArray(stAfter.npcChats["陈执事"]) && stAfter.npcChats["陈执事"].length === 2, "应保存与陈执事的私聊记录");

    // 切换存档再切回，验证私聊按存档隔离保存
    var saveAId = stAfter.activeSaveId;
    var saveB = app.createNewSaveSlot("wb_xianxia", { name: "另一段仙途" });
    app.loadSaveSlotById("wb_xianxia", saveB.slot.id);
    assert.strictEqual(Object.keys(app.getGameState().npcChats || {}).length, 0, "新存档不应混入其他存档的私聊");
    app.loadSaveSlotById("wb_xianxia", saveAId);
    assert.strictEqual(app.getGameState().npcChats["陈执事"].length, 2, "切回原存档时私聊记录仍在");

    app.clearNpcPrivateChat("陈执事", { skipConfirm: true });
    assert.strictEqual(Boolean(app.getGameState().npcChats["陈执事"]), false, "清空后私聊记录应移除");
  })();

  // 6. 修复验证：任务标题改名与旧存档迁移
  (function testQuestRenameAndMigration() {
    app.clearMemoryStore();
    var modern = app.createBuiltinWorldbook("wb_modern_synth");
    assert.strictEqual(modern.initialQuests[0].title, "初试终极万物合成");

    var migrated = app.mergeGameState({
      quests: [{ id: "q_synth_1", title: "测试终极万物合成", type: "主线", status: "进行中", progress: "准备材料" }],
      stats: { money: 1000, energy: 90, shock: 10, level: "初入异能" }
    }, modern);
    assert.strictEqual(migrated.quests[0].title, "初试终极万物合成", "旧存档中的任务标题应自动迁移");
  })();

  // 7. 修复验证：OOC 回合不覆盖 scene.lastPlayerAction
  (function testOocPreservesLastPlayerAction() {
    app.clearMemoryStore();
    var wb = app.createBuiltinWorldbook("wb_modern_synth");
    app.enterWorldbook(wb.id);

    // 先执行一回合普通行动
    app.parseAndApplyState(
      "你走进路边小店。\n[STATE: {\"scene\": {\"lastPlayerAction\": \"走进巷口杂货铺\"}}]",
      "走进巷口杂货铺",
      { isOoc: false }
    );
    assert.strictEqual(app.getGameState().scene.lastPlayerAction, "走进巷口杂货铺");

    // 执行 OOC 场外指令（带显式标志，哪怕模型在 [STATE] 里错误返回了 lastPlayerAction）
    app.parseAndApplyState(
      "好的，接下来切到夜晚雨天氛围。\n[STATE: {\"scene\": {\"lastPlayerAction\": \"OOC: 切到夜晚\"}}]",
      "切到夜晚氛围",
      { isOoc: true }
    );
    assert.strictEqual(app.getGameState().scene.lastPlayerAction, "走进巷口杂货铺", "OOC 不得覆盖上一回合剧中行动");

    // 即使通过前缀触发，不传 applyOpts 时同样不得覆盖
    app.parseAndApplyState(
      "收到，节奏加快。\n[STATE: {\"scene\": {\"lastPlayerAction\": \"（OOC）节奏加快\"}}]",
      "（OOC）节奏加快"
    );
    assert.strictEqual(app.getGameState().scene.lastPlayerAction, "走进巷口杂货铺", "前缀 OOC 同样不得覆盖上一回合剧中行动");
  })();

  // 8. 修复验证：地图同前缀地点树状嵌套
  (function testMapLocationPrefixNesting() {
    var nodes = app.buildLocationTreeNodes([
      { name: "青云宗·外门药园·竹亭", desc: "乘凉饮茶之处" },
      { name: "青云宗·外门药园", desc: "种满灵草" },
      { name: "青云宗", desc: "宗门驻地" },
      { name: "后山灵泉", desc: "灵气充沛" }
    ]);
    assert.strictEqual(nodes.length, 4);
    assert.strictEqual(nodes[0].name, "青云宗");
    assert.strictEqual(nodes[0].depth, 0);
    assert.strictEqual(nodes[1].name, "青云宗·外门药园");
    assert.strictEqual(nodes[1].depth, 1);
    assert.strictEqual(nodes[1].shortLabel, "外门药园");
    assert.strictEqual(nodes[2].name, "青云宗·外门药园·竹亭");
    assert.strictEqual(nodes[2].depth, 2);
    assert.strictEqual(nodes[2].shortLabel, "竹亭");
    assert.strictEqual(nodes[3].name, "后山灵泉");
    assert.strictEqual(nodes[3].depth, 0);

    var pairNodes = app.buildLocationTreeNodes([
      { name: "青云宗·外门药园", desc: "药园" },
      { name: "青云宗·外门药园·竹亭", desc: "竹亭" }
    ]);
    assert.strictEqual(pairNodes[0].depth, 0);
    assert.strictEqual(pairNodes[1].depth, 1);
    assert.strictEqual(pairNodes[1].shortLabel, "竹亭");
    assert.strictEqual(pairNodes[1].name, "青云宗·外门药园·竹亭");
  })();

  console.log("ALL PHASE4 TESTS PASSED!");
}

runPhase4Tests().catch(function (err) {
  console.error(err);
  process.exit(1);
});
