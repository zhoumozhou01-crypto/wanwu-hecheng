"use strict";

var assert = require("assert");
var fs = require("fs");
var path = require("path");
var app = require("./app.js");

function runWorldTests() {
  // 1. 内置世界数量为 6（万物合成 + 5 个新世界），字段完整且均有竖版 3:4 无字无外链 SVG 封面
  (function testSixBuiltinWorldsAndCovers() {
    assert.strictEqual(app.APP_VERSION, "1.15.0");

    app.clearMemoryStore();
    var all = app.createAllBuiltinWorldbooks();
    assert.strictEqual(all.length, 6, "内置世界总数必须为 6");
    assert.deepStrictEqual(
      all.map(function (w) { return w.id; }),
      ["wb_modern_synth", "wb_xianxia", "wb_fantasy", "wb_cyberpunk", "wb_campus", "wb_apocalypse"]
    );

    all.forEach(function (wb) {
      assert(wb.builtin === true, wb.id + " 应标记 builtin=true");
      assert(wb.name && wb.name.trim(), wb.id + " 必须有名称");
      assert(wb.summary && wb.summary.trim(), wb.id + " 必须有简介");
      assert(Array.isArray(wb.tags) && wb.tags.length >= 2, wb.id + " 必须有标签");
      assert(wb.playerIdentity && wb.playerIdentity.trim(), wb.id + " 必须有主角身份");
      assert(wb.location && wb.location.trim(), wb.id + " 必须有初始地点");
      assert(wb.worldSetting && wb.worldSetting.trim(), wb.id + " 必须有世界背景");
      assert(wb.coreRules && wb.coreRules.trim(), wb.id + " 必须有核心规则");
      assert(wb.narrativePrompt && wb.narrativePrompt.trim(), wb.id + " 必须有叙事要求");
      assert(wb.openingText && wb.openingText.trim(), wb.id + " 必须有开场白");
      assert(Array.isArray(wb.initialItems) && wb.initialItems.length >= 2, wb.id + " 必须有初始物品");
      assert(Array.isArray(wb.initialNpcs) && wb.initialNpcs.length >= 1, wb.id + " 必须有初始人物");
      assert(Array.isArray(wb.statFields) && wb.statFields.length >= 4, wb.id + " 必须有状态字段");
      assert(Array.isArray(wb.quickActions) && wb.quickActions.length >= 2, wb.id + " 必须有快捷行动");
      assert(Array.isArray(wb.initialMemories) && wb.initialMemories.length >= 1, wb.id + " 必须有初始记忆");
      assert(wb.modules && typeof wb.modules.synthesis === "boolean", wb.id + " 必须声明 modules.synthesis");

      var coverUrl = app.getWorldbookCoverUrl(wb);
      assert.strictEqual(
        coverUrl,
        "assets/covers/" + wb.id + ".webp?v=" + app.APP_VERSION,
        wb.id + " 封面路径应使用相对路径且带版本号防缓存"
      );
      assert.strictEqual(coverUrl.charAt(0) === "/", false, wb.id + " 封面路径不能以 / 开头（需兼容子路径）");
      assert.strictEqual(/^https?:\/\//i.test(coverUrl), false, wb.id + " 封面路径不能是外链");
      var coverDiskPath = path.join(__dirname, "assets", "covers", wb.id + ".webp");
      assert.strictEqual(fs.existsSync(coverDiskPath), true, wb.id + " 对应的 webp 封面文件必须存在：" + coverDiskPath);

      var svg = app.getWorldbookCoverSvg(wb);
      assert(svg.indexOf("<svg") !== -1, wb.id + " 必须拥有内联 SVG 兜底封面");
      assert(svg.indexOf('viewBox="0 0 300 400"') !== -1, wb.id + " SVG 兜底封面应为 3:4 竖版比例");
      assert.strictEqual(/<text\b/i.test(svg), false, wb.id + " SVG 封面不得包含文字");
      assert.strictEqual(/<image\b|xlink:href|src\s*=|url\(/i.test(svg.replace(/url\(#[^)]+\)/gi, "")), false, wb.id + " SVG 封面不得引用外部图片链接");
    });

    // 确保 site/assets/covers 只包含 6 张 webp 封面，无多余源脚本或压缩包
    var coverFiles = fs.readdirSync(path.join(__dirname, "assets", "covers")).sort();
    assert.deepStrictEqual(
      coverFiles,
      [
        "wb_apocalypse.webp",
        "wb_campus.webp",
        "wb_cyberpunk.webp",
        "wb_fantasy.webp",
        "wb_modern_synth.webp",
        "wb_xianxia.webp"
      ],
      "assets/covers 下应只包含 6 张内置世界封面"
    );

    // 校园恋爱世界必须明确全部角色为成年人、不得出现未成年角色
    var campus = all.find(function (w) { return w.id === "wb_campus"; });
    assert(campus.worldSetting.indexOf("年满18") !== -1 || campus.coreRules.indexOf("成年") !== -1);
    assert(campus.coreRules.indexOf("未成年") !== -1, "校园恋爱世界核心规则应严禁未成年角色");

    // 自建无封面世界书不返回 webp 路径，使用默认渐变 SVG 封面；带有本地/data封面时保留、外链拒绝
    assert.strictEqual(app.getWorldbookCoverUrl({ id: "wb_custom_1", name: "星际商路行纪" }), "");
    assert.strictEqual(
      app.getWorldbookCoverUrl({ id: "wb_custom_2", coverUrl: "data:image/webp;base64,UklGRg==" }),
      "data:image/webp;base64,UklGRg=="
    );
    assert.strictEqual(
      app.getWorldbookCoverUrl({ id: "wb_custom_3", coverUrl: "https://evil.example.com/a.jpg" }),
      ""
    );
    var customSvg = app.getWorldbookCoverSvg({ id: "wb_custom_1", name: "星际商路行纪" });
    assert(customSvg.indexOf("<svg") !== -1);
    assert(customSvg.indexOf('viewBox="0 0 300 400"') !== -1);
    assert.strictEqual(/<text\b/i.test(customSvg), false);
    assert.strictEqual(/<image\b|xlink:href|src\s*=|url\(/i.test(customSvg.replace(/url\(#[^)]+\)/gi, "")), false);
  })();

  // 2. loadWorldbooks / 升级兼容 / restoreBuiltinWorldbook 恢复全部内置世界
  (function testLoadUpgradeAndRestoreAllBuiltins() {
    app.clearMemoryStore();
    var loaded = app.loadWorldbooks();
    assert.strictEqual(loaded.length, 6, "首次加载应初始化全部 6 个内置世界");

    // 模拟旧版用户存档里只有 wb_modern_synth 和 1 个自建世界，升级时应保留现有条目并补全 5 个新世界
    app.clearMemoryStore();
    var legacyCustomName = "我的旧版定制世界";
    app.safeStore.set("synth_earth_worldbooks", JSON.stringify([
      { id: "wb_modern_synth", name: "现代地球：终极万物合成", worldSetting: "自定义保留背景" },
      { id: "wb_legacy_1", name: legacyCustomName, worldSetting: "旧自定义设定", openingText: "开局" }
    ]));
    var upgraded = app.loadWorldbooks();
    assert.strictEqual(upgraded.length, 7, "升级后应保留旧有 2 部并补全新增的 5 部内置世界");
    assert.strictEqual(upgraded[0].worldSetting, "自定义保留背景", "升级不应覆盖用户已有万物合成世界");
    assert.strictEqual(app.isSynthesisEnabledForWorldbook(upgraded[1]), true, "无 modules 字段的旧自定义世界应保持启用合成");

    // 删除其中两个内置世界后，restoreBuiltinWorldbook 应一次性恢复全部缺失的内置世界
    app.deleteWorldbookById("wb_xianxia");
    app.deleteWorldbookById("wb_apocalypse");
    assert.strictEqual(app.getWorldbooks().length, 5);
    var restoredCount = app.restoreBuiltinWorldbook();
    assert.strictEqual(restoredCount, 2, "应恢复被删除的 2 个内置世界");
    assert.strictEqual(app.getWorldbooks().length, 7);
  })();

  // 3. 合成模块仅在万物合成启用；非合成世界系统指令不含 [SYNTHESIS]，全部世界包含「必须附上 [STATE」
  (function testSynthesisModuleAndSystemInstructions() {
    app.clearMemoryStore();
    var all = app.loadWorldbooks();

    var synthWorld = all.find(function (w) { return w.id === "wb_modern_synth"; });
    assert.strictEqual(app.isSynthesisEnabledForWorldbook(synthWorld), true, "万物合成世界应开启合成模块");
    var synthState = app.createDefaultGameState(synthWorld);
    var synthSys = app.buildSystemInstruction(synthWorld, synthState);
    assert(synthSys.indexOf("[SYNTHESIS]") !== -1, "万物合成世界系统指令应保留 [SYNTHESIS] 格式");
    assert(synthSys.indexOf("必须附上 [STATE") !== -1, "万物合成世界系统指令必须明确要求附上 [STATE");

    // 新建默认模板关闭合成
    var newTpl = app.createDefaultWorldbookTemplate();
    assert.strictEqual(newTpl.modules.synthesis, false, "新建自定义世界模板默认应关闭合成模块");

    // 5 个非合成内置世界均关闭合成且系统指令不含 [SYNTHESIS] / 合成要求，且都有「必须附上 [STATE」
    ["wb_xianxia", "wb_fantasy", "wb_cyberpunk", "wb_campus", "wb_apocalypse"].forEach(function (id) {
      var wb = all.find(function (w) { return w.id === id; });
      assert.strictEqual(app.isSynthesisEnabledForWorldbook(wb), false, id + " 应关闭合成模块");
      var st = app.createDefaultGameState(wb);
      var sys = app.buildSystemInstruction(wb, st);
      assert.strictEqual(sys.indexOf("[SYNTHESIS]"), -1, id + " 非合成世界系统指令不得要求输出 [SYNTHESIS]");
      assert.strictEqual(sys.indexOf("产物名称：【xxx】"), -1, id + " 不得出现产物造物卡片模板");
      assert.strictEqual(sys.indexOf("跨界合成暴击"), -1);
      assert(sys.indexOf("必须附上 [STATE") !== -1, id + " 系统指令必须明确要求附上 [STATE");
      assert(sys.indexOf("【剧情连贯铁律（最高优先级）】") !== -1, id + " 应保留剧情连贯铁律");
    });
  })();

  // 4. 回复缺少 [STATE] 时保留上一回合场景、数值、地点与背包，不误判合成扣物品，也不当成拒绝
  (function testMissingStatePreservesAllAndNotRefusal() {
    app.clearMemoryStore();
    var all = app.loadWorldbooks();
    var synthWb = all.find(function (w) { return w.id === "wb_modern_synth"; });
    var st = app.createDefaultGameState(synthWb);
    st.location = "浅草桥五金铺门口";
    st.stats.energy = 77;
    st.stats.money = 3200;
    st.backpack = [
      { name: "旧智能手机", count: 2 },
      { name: "老式充电宝", count: 1 }
    ];
    st.scene = {
      time: "第2天 黄昏",
      place: "浅草桥五金铺门口",
      present: ["佐藤健太"],
      playerDoing: "站在屋檐下避雨",
      pending: ["询问铜线价格"],
      lastPlayerAction: "敲门打招呼"
    };
    st.storySummary = "前情摘要内容保留不动。";
    app.setGameState(st, synthWb);

    var replyWithoutState = "细雨顺着五金铺门口的塑料雨棚滑落，佐藤老板探出头朝你摆了摆手，示意你先进屋喝口热茶再聊。";
    assert.strictEqual(app.detectRefusal(replyWithoutState), false, "缺少 [STATE] 的正常剧情回复不应被当成拒绝");

    // 即使回复极短但没有拒答话术，也不应判为拒绝
    assert.strictEqual(app.detectRefusal("他笑了笑，顺手递给你一杯刚泡好的热麦茶。"), false, "正常短剧情缺少 [STATE] 不应误判为拒绝");

    // 即使玩家输入包含“合成”字眼、回复里没有 [STATE]，也绝不能扣除材料或变更状态
    var display = app.parseAndApplyState(replyWithoutState, "【发动终极万物合成】将背包中的 [旧智能手机 + 老式充电宝] 进行跨界融合！");
    assert.strictEqual(display, replyWithoutState);

    var after = app.getGameState();
    assert.strictEqual(after.location, "浅草桥五金铺门口", "缺少 [STATE] 时地点必须保持不变");
    assert.strictEqual(after.stats.energy, 77, "缺少 [STATE] 时数值必须保持不变");
    assert.strictEqual(after.stats.money, 3200, "缺少 [STATE] 时资金数值必须保持不变");
    assert.strictEqual(after.backpack.find(function (i) { return i.name === "旧智能手机"; }).count, 2, "缺少 [STATE] 时不能扣除背包物品");
    assert.strictEqual(after.backpack.find(function (i) { return i.name === "老式充电宝"; }).count, 1, "缺少 [STATE] 时不能扣除背包物品");
    assert.strictEqual(after.scene.time, "第2天 黄昏", "缺少 [STATE] 时 scene.time 必须保持不变");
    assert.deepStrictEqual(after.scene.present, ["佐藤健太"], "缺少 [STATE] 时 scene.present 必须保持不变");
    assert.strictEqual(after.scene.lastPlayerAction, "敲门打招呼", "缺少 [STATE] 时上一回合行动记录应原样保留");
    assert.strictEqual(after.storySummary, "前情摘要内容保留不动。");
  })();

  // 5. 主题配置默认暗色，支持切换浅色/暗色并持久化
  (function testThemeDefaultDarkAndPersistence() {
    app.clearMemoryStore();
    app.loadApiConfig();
    assert.strictEqual(app.getApiConfig().theme, "dark", "默认主题应为暗色（夜航书卷）");

    app.setThemeMode("light");
    assert.strictEqual(app.getApiConfig().theme, "light");
    app.loadApiConfig();
    assert.strictEqual(app.getApiConfig().theme, "light", "浅色主题偏好应本地保存");

    app.setThemeMode("dark");
    app.loadApiConfig();
    assert.strictEqual(app.getApiConfig().theme, "dark");
  })();

  console.log("全部 5 项新世界书库、封面、模块化合成与缺失 [STATE] 兜底自检通过！（v" + app.APP_VERSION + "）");
}

runWorldTests();
