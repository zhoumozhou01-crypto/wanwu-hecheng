"use strict";

var assert = require("assert");
var app = require("./app.js");

function runSimulationTests() {
  // 1. 游戏内时间推进（timeAdvance / time / 跨天 / scene.time 同步）
  (function testGameClockAdvanceAndFormatting() {
    assert.strictEqual(app.APP_VERSION, "1.13.0");

    app.clearMemoryStore();
    var all = app.loadWorldbooks();
    var xianxia = all.find(function (w) { return w.id === "wb_xianxia"; });
    var st = app.createDefaultGameState(xianxia);
    app.setGameState(st, xianxia);

    assert.strictEqual(app.getGameState().clock.day, 1);
    assert.strictEqual(app.getGameState().clock.timeOfDay, "清晨");
    assert(app.formatClockDisplay(app.getGameState().clock).indexOf("第1天 · 清晨") !== -1);

    // timeAdvance: "2小时" -> 推进到上午
    app.parseAndApplyState('你在药园打理灵草。\n[STATE: {"success": true, "timeAdvance": "2小时"}]', "打理灵草");
    assert.strictEqual(app.getGameState().clock.day, 1);
    assert.strictEqual(app.getGameState().clock.timeOfDay, "上午");

    // timeAdvance: "半天" (+3 时段: 上午[1] -> 傍晚[4])
    app.parseAndApplyState('你在林间吐纳半日。\n[STATE: {"success": true, "timeAdvance": "半天"}]', "打坐半天");
    assert.strictEqual(app.getGameState().clock.day, 1);
    assert.strictEqual(app.getGameState().clock.timeOfDay, "傍晚");

    // timeAdvance: "1天" -> 第2天 傍晚
    app.parseAndApplyState('一夜静修转眼过去。\n[STATE: {"success": true, "timeAdvance": "1天"}]', "静修一夜一天");
    assert.strictEqual(app.getGameState().clock.day, 2);
    assert.strictEqual(app.getGameState().clock.timeOfDay, "傍晚");

    // 直接指定 time
    app.parseAndApplyState('迎来新的清晨。\n[STATE: {"success": true, "time": "第3天 清晨"}]', "早起");
    assert.strictEqual(app.getGameState().clock.day, 3);
    assert.strictEqual(app.getGameState().clock.timeOfDay, "清晨");
  })();

  // 2. NPC 关系：合并、好感增减、新增与未提及 NPC 保留、去空格容错
  (function testNpcUpdatesMergeAndFallback() {
    app.clearMemoryStore();
    var all = app.loadWorldbooks();
    var xianxia = all.find(function (w) { return w.id === "wb_xianxia"; });
    app.setGameState(app.createDefaultGameState(xianxia), xianxia);

    var beforeNpcs = app.getGameState().npcs;
    assert(beforeNpcs.length >= 2);
    var chenBefore = beforeNpcs.find(function (n) { return n.name === "陈执事"; });
    var linBefore = beforeNpcs.find(function (n) { return n.name === "林清雪"; });
    assert(chenBefore && linBefore, "初始人物应包含陈执事与林清雪");
    var chenAffBefore = chenBefore.affection;
    var linAffBefore = linBefore.affection;

    // 去空格匹配“陈 执 事”，新增外门师弟“阿青”，未提及“林清雪”应保持不变
    app.parseAndApplyState([
      "陈执事满意地颔首。",
      '[STATE: {"success": true, "npcUpdates": [{"name": "陈 执 事", "affectionDelta": 8, "relation": "师长", "notes": "夸赞你照料灵田用心"}, {"name": "阿青", "role": "外门弟子", "affection": 62, "relation": "朋友", "location": "外门药园"}]}]'
    ].join("\n"), "向陈执事汇报");

    var afterNpcs = app.getGameState().npcs;
    var chenAfter = afterNpcs.find(function (n) { return n.name === "陈执事"; });
    var linAfter = afterNpcs.find(function (n) { return n.name === "林清雪"; });
    var aqing = afterNpcs.find(function (n) { return n.name === "阿青"; });

    assert(chenAfter, "应保留陈执事");
    assert.strictEqual(chenAfter.notes, "夸赞你照料灵田用心");
    assert.strictEqual(chenAfter.affection, chenAffBefore + 8, "好感度应正向增加 8");
    assert.strictEqual(linAfter.affection, linAffBefore, "未提及的 NPC 应原样保持不变");
    assert(aqing && aqing.affection === 62 && aqing.relation === "朋友", "新登场 NPC 应自动加入");

    // 传入 affection: null 时不应清空已有好感度
    app.parseAndApplyState('偶遇阿青。\n[STATE: {"success": true, "npcUpdates": [{"name": "阿青", "affection": null, "notes": "一起去坊市"}]}]', "找阿青");
    var aqing2 = app.getGameState().npcs.find(function (n) { return n.name === "阿青"; });
    assert.strictEqual(aqing2.affection, 62, "affection 为 null 时应保留旧好感度");
    assert.strictEqual(aqing2.notes, "一起去坊市");
  })();

  // 3. 任务系统：初始任务、新增、更新完成状态
  (function testQuestMergeAndCompletion() {
    app.clearMemoryStore();
    var all = app.loadWorldbooks();
    var xianxia = all.find(function (w) { return w.id === "wb_xianxia"; });
    app.setGameState(app.createDefaultGameState(xianxia), xianxia);

    assert(app.getGameState().quests.length >= 1, "内置世界书应支持初始任务");

    // 完成已有任务 + 新增支线任务
    app.parseAndApplyState([
      "你顺利完成灵田浇灌，又接到采买药种的新托付。",
      '[STATE: {"success": true, "quests": [{"title": "照料外门药园灵田", "status": "已完成", "progress": "灵草长势喜人，已获执事认可"}, {"title": "采购青玉露药种", "type": "支线", "status": "进行中", "progress": "前往青云山脚坊市打听"}]}]'
    ].join("\n"), "交差");

    var quests = app.getGameState().quests;
    var mainQ = quests.find(function (q) { return q.title === "照料外门药园灵田"; });
    var sideQ = quests.find(function (q) { return q.title === "采购青玉露药种"; });
    assert.strictEqual(mainQ.status, "已完成", "完成的任务状态应更新为已完成");
    assert.strictEqual(sideQ.status, "进行中", "新任务应加入并处于进行中");
    assert.strictEqual(sideQ.type, "支线");
  })();

  // 4. 地图地点自动收集与更新
  (function testMapLocationsMerge() {
    app.clearMemoryStore();
    var all = app.loadWorldbooks();
    var fantasy = all.find(function (w) { return w.id === "wb_fantasy"; });
    app.setGameState(app.createDefaultGameState(fantasy), fantasy);

    var locs1 = app.getGameState().locations;
    assert(locs1.some(function (l) { return l.name === "银槲镇·琥珀酒馆"; }), "初始地点应自动收入地图");

    app.parseAndApplyState([
      "你离开酒馆，沿着石板路来到银槲镇委托公会大厅。",
      '[STATE: {"success": true, "location": "银槲镇·冒险者公会", "locations": [{"name": "银槲镇·冒险者公会", "desc": "木墙挂满魔物悬赏的石砌大厅", "connections": ["银槲镇·琥珀酒馆", "银狼谷"]}]}]'
    ].join("\n"), "前往冒险者公会");

    var afterLocs = app.getGameState().locations;
    var guild = afterLocs.find(function (l) { return l.name === "银槲镇·冒险者公会"; });
    assert(guild, "新地点应自动加入地图列表");
    assert.strictEqual(app.getGameState().location, "银槲镇·冒险者公会");
    assert.strictEqual(guild.desc, "木墙挂满魔物悬赏的石砌大厅");
    assert(guild.connections.indexOf("银狼谷") !== -1);
  })();

  // 5. suggestions 行动建议解析与缺失/null 兜底
  (function testSuggestionsParseAndRetention() {
    app.clearMemoryStore();
    var all = app.loadWorldbooks();
    var campus = all.find(function (w) { return w.id === "wb_campus"; });
    app.setGameState(app.createDefaultGameState(campus), campus);

    // 初始 suggestions 为空数组，UI 会用 book.quickActions 兜底
    assert.strictEqual(app.getGameState().suggestions.length, 0);

    app.parseAndApplyState([
      "苏晚晴微笑接过柠檬茶。",
      '[STATE: {"success": true, "suggestions": ["问她短片分镜还差哪几场", "约她先去梧桐道散步", "检查相机电池与存储卡"]}]'
    ].join("\n"), "递上柠檬茶");
    assert.strictEqual(app.getGameState().suggestions.length, 3);
    assert.strictEqual(app.getGameState().suggestions[0], "问她短片分镜还差哪几场");

    // 下一回合 [STATE] 未给 suggestions 或给 null，保留旧建议
    app.parseAndApplyState('她轻轻点头。\n[STATE: {"success": true, "suggestions": null}]', "点头");
    assert.strictEqual(app.getGameState().suggestions.length, 3, "suggestions 为 null 时应保留上一回合建议");
  })();

  // 6. OOC 识别（开关与各种前缀）、禁止当作合成、不推进时间、消息标注场外指令
  (function testOocParsingMessagesAndNoTimeAdvance() {
    assert.strictEqual(app.parseOocInput("（OOC）请把语气写得轻松一点").isOoc, true);
    assert.strictEqual(app.parseOocInput("(OOC) 跳过战斗细节").isOoc, true);
    assert.strictEqual(app.parseOocInput("OOC: 下一步让NPC温和些").isOoc, true);
    assert.strictEqual(app.parseOocInput("OOC：改为傍晚氛围").isOoc, true);
    assert.strictEqual(app.parseOocInput("普通输入", true).isOoc, true, "OOC 开关开启时普通文本也识别为 OOC");
    assert.strictEqual(app.parseOocInput("打开抽屉合成两部手机", false).isOoc, false);
    assert.strictEqual(app.isSynthesisCommand("OOC: 把两部手机合成的过程写细一点"), false, "OOC 不能被当成合成指令");

    var oocMsgs = app.buildStoryMessages([], "OOC: 请不要让苏晚晴离开，改为留在社团室聊电影", null);
    var lastContent = oocMsgs[oocMsgs.length - 1].content;
    assert(lastContent.indexOf("场外指令") !== -1, "OOC 消息发给模型时必须标明场外指令");
    assert.strictEqual(lastContent.indexOf("【玩家本回合行动】"), -1, "OOC 消息不应标注为剧中行动");

    // OOC 回合不推进游戏内时间（即便模型误填了 timeAdvance）
    app.clearMemoryStore();
    var synth = app.createBuiltinWorldbook();
    app.setGameState(app.createDefaultGameState(synth), synth);
    var dayBefore = app.getGameState().clock.day;
    var slotBefore = app.getGameState().clock.slotIndex;
    app.parseAndApplyState('已按您的场外指示调整。\n[STATE: {"success": true, "timeAdvance": "2天"}]', "OOC: 请补充一下刚才店里的细节", { isOoc: true });
    assert.strictEqual(app.getGameState().clock.day, dayBefore, "非跳时间 OOC 不应推进游戏内天数");
    assert.strictEqual(app.getGameState().clock.slotIndex, slotBefore, "非跳时间 OOC 不应推进时段");
  })();

  // 7. 世界书词条 loreEntries：关键词命中才注入、未命中不注入、SillyTavern 导入保留 keys
  (function testLorebookKeywordInjectionAndImport() {
    app.clearMemoryStore();
    var stImportJson = JSON.stringify({
      name: "黑礁港酒馆",
      description: "海盗与走私客聚集的港口。",
      entries: {
        "0": {
          uid: 0,
          comment: "红胡子暗号",
          key: ["红胡子", "港口暗号"],
          content: "在黑礁港敲三下橡木门并说出“咸鱼不翻身”即可进入地下货仓。",
          disable: false
        },
        "1": {
          uid: 1,
          comment: "沉船宝藏",
          key: ["沉船湾", "海图"],
          content: "沉船湾每逢涨潮前两小时会露出通往礁石洞窟的石阶。",
          disable: false
        }
      }
    });

    var importedList = app.parseImportedWorldbookJson(stImportJson, "酒馆");
    assert.strictEqual(importedList.length, 1);
    var importedWb = importedList[0];
    assert.strictEqual(importedWb.loreEntries.length, 2, "导入 SillyTavern 时应保留结构化词条");
    assert.deepStrictEqual(importedWb.loreEntries[0].keys, ["红胡子", "港口暗号"], "应完整保留 SillyTavern 条目的关键词 keys");

    // 独立验证词条按关键词触发注入（未命中时不注入、命中时才注入）
    var loreWb = Object.assign({}, app.createDefaultWorldbookTemplate(), {
      id: "wb_lore_test",
      name: "黑礁港酒馆",
      worldSetting: "海盗与走私客聚集的港口。",
      loreEntries: importedWb.loreEntries
    });
    var st = app.createDefaultGameState(loreWb);
    st.history = [{ role: "user", text: "我在吧台边喝朗姆酒" }];

    // 未命中关键词 -> 不注入
    var sysMiss = app.buildSystemInstruction(loreWb, st, { recentHistory: st.history, userText: "继续喝酒看海" });
    assert.strictEqual(sysMiss.indexOf("咸鱼不翻身"), -1, "未命中关键词的词条不应注入提示词");
    assert.strictEqual(sysMiss.indexOf("【触发的世界词条】"), -1);

    // 命中“红胡子” -> 仅注入对应词条，不注入未命中的“沉船湾”
    var sysHit = app.buildSystemInstruction(loreWb, st, { recentHistory: st.history, userText: "打听红胡子的地下货仓" });
    assert(sysHit.indexOf("【触发的世界词条】") !== -1);
    assert(sysHit.indexOf("咸鱼不翻身") !== -1, "命中关键词的词条必须注入提示词");
    assert.strictEqual(sysHit.indexOf("涨潮前两小时"), -1, "未命中关键词的另一条词条不应注入");
  })();

  // 8. 旧版存档（v1.5.0 及更早）迁移兼容 + 缺失 [STATE]/类型错误不覆盖新字段
  (function testLegacySaveMigrationAndMissingStateResilience() {
    app.clearMemoryStore();
    var v15Save = {
      worldbookId: "wb_modern_synth",
      turn: 4,
      location: "东京·秋叶原",
      stats: { energy: 85, money: 4500 },
      backpack: [{ name: "旧智能手机", count: 1 }],
      npcs: ["佐藤健太（隔壁五金铺老板 · 友善）"],
      memories: [{ id: "m1", category: "世界动态", pinned: true, text: "旧记忆" }],
      history: [{ role: "user", text: "去秋叶原" }, { role: "ai", text: "你到达秋叶原。" }],
      scene: { time: "第2天 下午", place: "东京·秋叶原", present: ["佐藤健太"], playerDoing: "淘零件", pending: [], lastPlayerAction: "去秋叶原" }
    };

    var migrated = app.mergeGameState(v15Save, app.createBuiltinWorldbook());
    assert.strictEqual(migrated.clock.day, 2, "旧存档应根据 scene.time 迁移出天数");
    assert.strictEqual(migrated.clock.timeOfDay, "下午", "旧存档应根据 scene.time 迁移出时段");
    assert.strictEqual(typeof migrated.npcs[0], "object", "旧字符串 NPC 应迁移为结构化对象");
    assert.strictEqual(migrated.npcs[0].name, "佐藤健太");
    assert(Array.isArray(migrated.quests), "旧存档应补齐 quests 数组");
    assert(migrated.locations.some(function (l) { return l.name === "东京·秋叶原"; }), "旧存档应将当前地点迁入 locations");
    assert(Array.isArray(migrated.suggestions), "旧存档应补齐 suggestions 数组");

    // 回复缺少 [STATE] 时，clock / npcs / quests / locations / suggestions 全部保持不变
    app.setGameState(migrated, app.createBuiltinWorldbook());
    app.getGameState().suggestions = ["问摊主有没有旧电容"];
    app.parseAndApplyState("秋叶原街头霓虹闪烁，行人来去匆匆。", "随便逛逛");
    assert.strictEqual(app.getGameState().clock.day, 2);
    assert.strictEqual(app.getGameState().clock.timeOfDay, "下午");
    assert.strictEqual(app.getGameState().suggestions[0], "问摊主有没有旧电容");

    // 新增字段类型错误或为 null 时不报错、不清空
    app.parseAndApplyState('一切平静。\n[STATE: {"success": true, "timeAdvance": null, "npcUpdates": "bad", "quests": 123, "locations": null, "suggestions": {}}]', "等待");
    assert.strictEqual(app.getGameState().clock.day, 2);
    assert.strictEqual(app.getGameState().npcs[0].name, "佐藤健太");
    assert.strictEqual(app.getGameState().suggestions[0], "问摊主有没有旧电容");

    // 系统提示包含全部新增字段说明与示例
    var sysPrompt = app.buildSystemInstruction();
    ["timeAdvance", "npcUpdates", "quests", "locations", "suggestions", "必须附上 [STATE"].forEach(function (kw) {
      assert(sysPrompt.indexOf(kw) !== -1, "系统提示应包含：" + kw);
    });
  })();

  console.log("全部 8 项世界模拟（时间/NPC/任务/地图/建议/OOC/词条/兼容）自检通过！（v" + app.APP_VERSION + "）");
}

runSimulationTests();
