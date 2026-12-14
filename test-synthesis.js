"use strict";

var assert = require("assert");
var app = require("./app.js");

function findItem(backpack, name) {
  return backpack.find(function (i) { return i.name === name; });
}

// 1. 模拟默认背包合成「旧智能手机 + 老式充电宝」（AI 返回结构化 JSON consumed/gained）
(function testStructuredJsonSynthesis() {
  var state = app.createDefaultGameState();
  app.setGameState(state);

  var userCmd = "【发动终极万物合成】将背包中的 [旧智能手机 + 老式充电宝] 进行跨界融合！";
  var aiReply = [
    "淡金色光幕骤然合拢，旧手机的主板与充电宝电芯发生跃迁重组。",
    "[SYNTHESIS]",
    "产物名称：【量子快充终端】",
    "品阶：尖端黑科技",
    "核心效果：永久无线供能与量子加密通讯",
    "暴击特性：永不断电",
    "[/SYNTHESIS]",
    '[STATE: {"success": true, "moneyDelta": 0, "energyDelta": -5, "shockDelta": 2, "consumed": ["旧智能手机", "老式充电宝"], "gained": ["量子快充终端"], "memory": "成功合成量子快充终端"}]'
  ].join("\n");

  var display = app.parseAndApplyState(aiReply, userCmd);
  var after = app.getGameState();

  assert.strictEqual(display.indexOf("[STATE"), -1, "展示文本应剔除 [STATE] 块");
  assert.strictEqual(findItem(after.backpack, "旧智能手机").count, 1, "旧智能手机应从 x2 扣减为 x1");
  assert.strictEqual(findItem(after.backpack, "老式充电宝"), undefined, "老式充电宝应从背包移除");
  assert.strictEqual(findItem(after.backpack, "量子快充终端").count, 1, "合成产物应加入背包");
  assert.strictEqual(after.stats.energy, 95, "充能应按 energyDelta 更新");
  assert.strictEqual(after.stats.shock, 2, "震动度应按 shockDelta 更新");
})();

// 2. 材料各只有 1 个时，合成「旧智能手机 + 老式充电宝」后两者均应彻底移除
(function testSingleCountBothRemoved() {
  var state = app.createDefaultGameState();
  state.backpack = [
    { name: "旧智能手机", count: 1 },
    { name: "老式充电宝", count: 1 },
    { name: "智能手环", count: 1 }
  ];
  app.setGameState(state);

  var userCmd = "【发动终极万物合成】将背包中的 [旧智能手机 + 老式充电宝] 进行跨界融合！";
  var aiReply = [
    "[SYNTHESIS]",
    "产物名称：【高能电磁手机】",
    "品阶：尖端黑科技",
    "核心效果：随身电磁脉冲发射",
    "暴击特性：瞬间瘫痪电子锁",
    "[/SYNTHESIS]",
    '[STATE: {"success": true, "energyDelta": -5, "consumed": ["旧智能手机", "老式充电宝"], "gained": ["高能电磁手机"]}]'
  ].join("\n");

  app.parseAndApplyState(aiReply, userCmd);
  var after = app.getGameState();

  assert.strictEqual(findItem(after.backpack, "旧智能手机"), undefined, "旧智能手机 x1 应彻底移除");
  assert.strictEqual(findItem(after.backpack, "老式充电宝"), undefined, "老式充电宝 x1 应彻底移除");
  assert.strictEqual(findItem(after.backpack, "智能手环").count, 1, "无关物品不应被误删");
  assert.strictEqual(findItem(after.backpack, "高能电磁手机").count, 1, "产物应加入背包");
})();

// 3. AI 未返回 consumed / removeItem=无 时，回退根据合成指令扣除材料并提取 [SYNTHESIS] 产物
(function testFallbackFromUserCommand() {
  var state = app.createDefaultGameState();
  state.backpack = [
    { name: "旧智能手机", count: 1 },
    { name: "老式充电宝", count: 1 }
  ];
  app.setGameState(state);

  var userCmd = "【发动终极万物合成】将背包中的 [旧智能手机 + 老式充电宝] 进行跨界融合！";
  var aiReply = [
    "光幕轰鸣，两种旧设备化作纯粹的流光融为一体。",
    "[SYNTHESIS]",
    "产物名称：【聚变续航终端】",
    "品阶：跨时代造物",
    "核心效果：十年免充电运行",
    "暴击特性：信号穿透地壳",
    "[/SYNTHESIS]",
    "[STATE: moneyDelta=0, energyDelta=-5, shockDelta=0, addItem=无, removeItem=无, memory=合成聚变续航终端]"
  ].join("\n");

  app.parseAndApplyState(aiReply, userCmd);
  var after = app.getGameState();

  assert.strictEqual(findItem(after.backpack, "旧智能手机"), undefined, "回退匹配应扣除旧智能手机");
  assert.strictEqual(findItem(after.backpack, "老式充电宝"), undefined, "回退匹配应扣除老式充电宝");
  assert.strictEqual(findItem(after.backpack, "聚变续航终端").count, 1, "应从 [SYNTHESIS] 产物名称补充加入产物");
})();

// 4. 容错匹配：空格、全半角、方括号【】[]、“+”分隔，且不误删其他物品
(function testFuzzyToleranceAndSafety() {
  var state = app.createDefaultGameState();
  state.backpack = [
    { name: "旧智能手机", count: 1 },
    { name: "老式充电宝", count: 1 },
    { name: "报废电路板与铜线", count: 1 },
    { name: "手机保护壳", count: 1 }
  ];
  app.setGameState(state);

  var aiReply = [
    "[SYNTHESIS]",
    "产物名称：【全能终端】",
    "品阶：凡物改良",
    "核心效果：集成供电",
    "暴击特性：防摔防水",
    "[/SYNTHESIS]",
    "[STATE: energyDelta=-5, removeItem=【旧智 能手机】 ＋ ［老式充电宝］, addItem=【全能终端】]"
  ].join("\n");

  app.parseAndApplyState(aiReply, "合成一下");
  var after = app.getGameState();

  assert.strictEqual(findItem(after.backpack, "旧智能手机"), undefined, "容错匹配应移除旧智能手机");
  assert.strictEqual(findItem(after.backpack, "老式充电宝"), undefined, "容错匹配应移除老式充电宝");
  assert.strictEqual(findItem(after.backpack, "报废电路板与铜线").count, 1, "未使用的带“与”字物品不应被误删");
  assert.strictEqual(findItem(after.backpack, "手机保护壳").count, 1, "包含“手机”的无关物品不应被误删");
  assert.strictEqual(findItem(after.backpack, "全能终端").count, 1, "产物名应自动剥离【】并加入背包");
})();

// 5. 快捷指令“两部旧智能手机”在 AI 未返回 consumed 时应扣除 2 份
(function testTwoPhonesChipFallback() {
  var state = app.createDefaultGameState();
  app.setGameState(state);

  var userCmd = "将桌上的两部旧智能手机放入合成光幕，发动终极合成！";
  var aiReply = [
    "[SYNTHESIS]",
    "产物名称：【双核量子手机】",
    "品阶：尖端黑科技",
    "核心效果：算力翻倍",
    "暴击特性：自带卫星直连",
    "[/SYNTHESIS]",
    "[STATE: energyDelta=-5, addItem=双核量子手机]"
  ].join("\n");

  app.parseAndApplyState(aiReply, userCmd);
  var after = app.getGameState();

  assert.strictEqual(findItem(after.backpack, "旧智能手机"), undefined, "两部旧智能手机应全部扣完移除");
  assert.strictEqual(findItem(after.backpack, "老式充电宝").count, 1, "未参与合成的老式充电宝应保留");
  assert.strictEqual(findItem(after.backpack, "双核量子手机").count, 1, "产物应加入背包");
})();

// 6. 合成失败时不扣材料、不加产物
(function testFailedSynthesisDoesNotConsume() {
  var state = app.createDefaultGameState();
  app.setGameState(state);

  var userCmd = "【发动终极万物合成】将背包中的 [旧智能手机 + 老式充电宝] 进行跨界融合！";
  var aiReply = [
    "由于能量波动异常，本次合成中断失败，材料完好无损地退回背包。",
    '[STATE: {"success": false, "energyDelta": 0, "consumed": ["旧智能手机", "老式充电宝"], "gained": ["废品"]}]'
  ].join("\n");

  app.parseAndApplyState(aiReply, userCmd);
  var after = app.getGameState();

  assert.strictEqual(findItem(after.backpack, "旧智能手机").count, 2, "合成失败时旧智能手机不应被扣除");
  assert.strictEqual(findItem(after.backpack, "老式充电宝").count, 1, "合成失败时老式充电宝不应被扣除");
  assert.strictEqual(findItem(after.backpack, "废品"), undefined, "合成失败时不应加入产物");
})();

// 7. 旧存档兼容测试
(function testLegacySaveCompatibility() {
  var legacySave = {
    turn: 5,
    location: "东京·秋叶原",
    stats: { money: 12000 },
    backpack: [
      { name: "【旧智能手机】", count: "2" },
      { name: "神秘电路板" },
      "铜线",
      null
    ],
    memories: [{ text: "旧记忆" }],
    settings: { engine: "flash", customKey: "secret-should-strip" }
  };

  var merged = app.mergeGameState(legacySave);
  assert.strictEqual(merged.turn, 5);
  assert.strictEqual(merged.stats.energy, 100, "缺失的 stats 字段应补齐默认值");
  assert.strictEqual(merged.settings.customKey, undefined, "不应保留 customKey");
  assert.strictEqual(findItem(merged.backpack, "旧智能手机").count, 2);
  assert.strictEqual(findItem(merged.backpack, "神秘电路板").count, 1);
  assert.strictEqual(findItem(merged.backpack, "铜线").count, 1);

  // 空背包旧存档不应被默认物品覆盖
  var emptyBpSave = app.mergeGameState({ backpack: [] });
  assert.strictEqual(emptyBpSave.backpack.length, 0);
})();

// 8. 完整世界书流程：创建世界书 → 开局 → 动态系统提示与合成扣料 → 返回大厅 → 切换世界书 → 存档互不影响
(function testWorldbookLifecycleAndSaveIsolation() {
  app.clearMemoryStore();
  app.loadWorldbooks();

  // 创建自定义修仙世界书
  var xianxiaWb = app.saveWorldbookData({
    name: "太初问道：功法复制录",
    summary: "废柴外门弟子觉醒功法复制与万物融合系统",
    tags: ["修仙", "复制流"],
    playerIdentity: "外门杂役",
    location: "青云宗柴房",
    worldSetting: "灵气复苏的沧澜修仙界，宗门林立。",
    coreRules: "主角可将两部残卷与灵石融合，必定推演出完整无瑕的功法。",
    narrativePrompt: "仙侠古典韵味，节奏明快。",
    openingText: "清晨的青云宗外门雾气缭绕，你盯着手里的残破玉简与劣质灵石……",
    initialItems: [
      { name: "残破功法玉简", count: 1 },
      { name: "劣质灵石", count: 2 }
    ],
    statFields: [
      { key: "realm", label: "境界", type: "text", initialValue: "凡人" },
      { key: "hp", label: "生命", type: "number", initialValue: 100, min: 0, max: 100 },
      { key: "lingqi", label: "灵力", type: "number", initialValue: 100, min: 0, max: 100 }
    ]
  });

  // 1) 进入自定义世界书开局
  var xianxiaState = app.enterWorldbook(xianxiaWb.id);
  assert.strictEqual(xianxiaState.worldbookId, xianxiaWb.id);
  assert.strictEqual(xianxiaState.location, "青云宗柴房");
  assert.strictEqual(xianxiaState.stats.realm, "凡人");
  assert.strictEqual(findItem(xianxiaState.backpack, "残破功法玉简").count, 1);

  // 验证系统提示动态拼接自当前世界书
  var sysPrompt = app.buildSystemInstruction();
  assert(sysPrompt.indexOf("太初问道：功法复制录") !== -1, "系统提示应包含当前世界书名称");
  assert(sysPrompt.indexOf("沧澜修仙界") !== -1, "系统提示应包含当前世界背景");
  assert(sysPrompt.indexOf("hp(生命)=100/100") !== -1, "系统提示应包含动态状态字段");

  // 2) 在自定义世界书中执行合成并保存
  var xianxiaReply = [
    "金光掠过，残卷与灵石瞬间融汇为完整剑诀。",
    "[SYNTHESIS]",
    "产物名称：【青云基础剑诀】",
    "品阶：凡品改良",
    "核心效果：引气入剑，剑气斩石",
    "暴击特性：无视经脉堵塞",
    "[/SYNTHESIS]",
    '[STATE: {"success": true, "statDeltas": {"hp": -5, "lingqi": -15}, "statSets": {"realm": "炼气一层"}, "consumed": ["残破功法玉简", "劣质灵石"], "gained": ["青云基础剑诀"], "memory": "成功推演青云基础剑诀并踏入炼气一层"}]'
  ].join("\n");

  app.parseAndApplyState(xianxiaReply, "【发动终极万物合成】将背包中的 [残破功法玉简 + 劣质灵石] 进行跨界融合！");
  app.getGameState().turn += 1;
  app.persistAutoSave();

  var afterXianxia = app.getGameState();
  assert.strictEqual(findItem(afterXianxia.backpack, "残破功法玉简"), undefined, "自定义世界书合成应移除残破功法玉简");
  assert.strictEqual(findItem(afterXianxia.backpack, "劣质灵石").count, 1, "劣质灵石应扣减为 x1");
  assert.strictEqual(findItem(afterXianxia.backpack, "青云基础剑诀").count, 1, "青云基础剑诀应加入背包");
  assert.strictEqual(afterXianxia.stats.hp, 95);
  assert.strictEqual(afterXianxia.stats.lingqi, 85);
  assert.strictEqual(afterXianxia.stats.realm, "炼气一层");

  // 3) 返回大厅
  assert.strictEqual(app.returnToLobby(), true);

  // 4) 切换到内置世界书，确认进度/背包/状态完全独立、互不污染
  var modernState = app.enterWorldbook(app.BUILTIN_WORLDBOOK_ID);
  assert.strictEqual(modernState.worldbookId, app.BUILTIN_WORLDBOOK_ID);
  assert.strictEqual(modernState.turn, 1);
  assert.strictEqual(modernState.location, "东京·台东区·浅草桥");
  assert.strictEqual(findItem(modernState.backpack, "旧智能手机").count, 2);
  assert.strictEqual(findItem(modernState.backpack, "老式充电宝").count, 1);
  assert.strictEqual(findItem(modernState.backpack, "青云基础剑诀"), undefined, "其他世界书产物不应出现在内置世界书");

  // 在内置世界书中合成「旧智能手机 + 老式充电宝」并保存
  app.parseAndApplyState(
    '[SYNTHESIS]\n产物名称：【量子充电宝】\n[/SYNTHESIS]\n[STATE: {"success": true, "statDeltas": {"energy": -5}, "consumed": ["旧智能手机", "老式充电宝"], "gained": ["量子充电宝"]}]',
    "合成 [旧智能手机 + 老式充电宝]"
  );
  app.getGameState().turn += 1;
  app.persistAutoSave();

  // 5) 切回自定义世界书，验证两边存档互不影响
  var reloadedXianxia = app.enterWorldbook(xianxiaWb.id);
  assert.strictEqual(reloadedXianxia.turn, 2);
  assert.strictEqual(reloadedXianxia.stats.realm, "炼气一层");
  assert.strictEqual(findItem(reloadedXianxia.backpack, "青云基础剑诀").count, 1);
  assert.strictEqual(findItem(reloadedXianxia.backpack, "量子充电宝"), undefined);
})();

// 9. 旧版本存档自动迁移归入内置世界书，不丢失
(function testLegacySaveMigrationToBuiltin() {
  app.clearMemoryStore();
  app.loadWorldbooks();
  app.safeStore.set("synth_earth_autosave", JSON.stringify({
    turn: 7,
    location: "东京·秋叶原",
    stats: { role: "极客青年", perm: "Lv.2", energy: 80, maxEnergy: 100, money: 9900, shock: 15 },
    backpack: [{ name: "超导手机", count: 1 }],
    memories: [{ id: "m_old", category: "核心造物", pinned: true, text: "合成了超导手机" }],
    history: [{ role: "user", text: "测试" }]
  }));
  app.safeStore.set("synth_earth_slot_1", JSON.stringify({
    turn: 4,
    location: "浅草桥",
    stats: { money: 6600 },
    backpack: [{ name: "旧智能手机", count: 1 }],
    memories: []
  }));

  var migrated = app.migrateLegacySavesIfNeeded();
  assert.strictEqual(migrated, true, "应迁移旧版本自动存档与手动存档槽");

  var loadedModern = app.enterWorldbook(app.BUILTIN_WORLDBOOK_ID);
  assert.strictEqual(loadedModern.turn, 7);
  assert.strictEqual(loadedModern.location, "东京·秋叶原");
  assert.strictEqual(loadedModern.stats.money, 9900);
  assert.strictEqual(findItem(loadedModern.backpack, "超导手机").count, 1);
  assert(Boolean(app.safeStore.get(app.getWorldbookSlotKey(app.BUILTIN_WORLDBOOK_ID, 1))), "槽位1应迁移到内置世界书下");
})();

// 10. 复制、删除世界书与 SillyTavern 酒馆 JSON 导入兼容
(function testDuplicateDeleteAndSillyTavernImport() {
  app.clearMemoryStore();
  app.loadWorldbooks();

  // SillyTavern 纯世界书 (entries 对象)
  var stLoreJson = JSON.stringify({
    name: "赛博夜之城档案",
    entries: {
      "0": { uid: 0, key: ["夜之城", "义体"], comment: "城市背景", content: "2077年霓虹闪烁的超级都市，企业巨头掌控一切。", order: 1 },
      "1": { uid: 1, key: ["禁用条目"], content: "不应被导入", disable: true },
      "2": { uid: 2, key: ["黑客"], comment: "网络潜行", content: "所有接入仓都受制于黑墙协议。", order: 2 }
    }
  });
  var importedLore = app.parseImportedWorldbookJson(stLoreJson, "st_lore");
  assert.strictEqual(importedLore.length, 1);
  assert.strictEqual(importedLore[0].name, "赛博夜之城档案");
  assert(importedLore[0].worldSetting.indexOf("2077年霓虹闪烁") !== -1, "entries content 应合并进世界背景");
  assert(importedLore[0].worldSetting.indexOf("不应被导入") === -1, "已禁用的条目不应合并");

  // SillyTavern V2 角色卡 JSON
  var stCardV2 = JSON.stringify({
    spec: "chara_card_v2",
    data: {
      name: "艾琳·星际领航员",
      description: "银河边缘的走私飞船船长",
      scenario: "飞船引擎在陨石带熄火",
      first_mes: "警报灯在驾驶舱里闪烁，艾琳拍了拍控制台。",
      system_prompt: "保持硬核太空歌剧氛围",
      tags: ["太空", "科幻"],
      character_book: {
        entries: [{ key: ["曲速引擎"], content: "需要反物质晶核才能启动。", enabled: true }]
      }
    }
  });
  var importedCard = app.parseImportedWorldbookJson(stCardV2);
  assert.strictEqual(importedCard[0].name, "艾琳·星际领航员");
  assert(importedCard[0].openingText.indexOf("警报灯") !== -1);
  assert(importedCard[0].worldSetting.indexOf("反物质晶核") !== -1);
  assert.strictEqual(importedCard[0].coreRules, "保持硬核太空歌剧氛围");

  // 非法 JSON 错误中文提示
  assert.throws(function () {
    app.parseImportedWorldbookJson("{bad json");
  }, /JSON 格式解析失败/);

  // 复制与删除
  var savedWb = app.saveWorldbookData(importedLore[0]);
  var dupWb = app.duplicateWorldbook(savedWb.id);
  assert(dupWb.name.indexOf("副本") !== -1);
  assert.strictEqual(app.deleteWorldbookById(dupWb.id), true);
  assert.strictEqual(app.getWorldbooks().some(function (w) { return w.id === dupWb.id; }), false);
})();

console.log("全部 10 项世界书与合成自检测试通过！（当前版本 v" + app.APP_VERSION + "）");
