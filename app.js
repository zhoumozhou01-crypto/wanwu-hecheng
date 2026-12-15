(function () {
  "use strict";

  var APP_VERSION = "1.15.0";
  var MAX_UNDO_SNAPSHOTS = 10;
  var VERSION_STORAGE_KEY = "synth_earth_app_version";
  var HEADER_COLLAPSED_STORAGE_KEY = "synth_earth_header_collapsed";
  var FULLSCREEN_PREF_STORAGE_KEY = "synth_earth_fullscreen_pref";
  var RELOAD_GUARD_KEY = "synth_earth_reloaded_for";
  var API_CONFIG_STORAGE_KEY = "synth_earth_api_config";
  var GROK_PASSWORD_STORAGE_KEY = "synth_grok_password";
  var GROK_PAIRED_STORAGE_KEY = "synth_grok_paired";
  var GROK_ENDPOINT_STORAGE_KEY = "synth_grok_endpoint";
  var IMAGE_DIRECT_CONFIG_STORAGE_KEY = "synth_image_direct_config";
  var DEFAULT_IMAGE_DIRECT_URL = "https://create.suanbohe.com/api";
  var DEFAULT_IMAGE_DIRECT_MODEL = "nai-diffusion-4-5-full";
  var DEFAULT_IMAGE_SOURCE = "auto";
  var WORLDBOOKS_STORAGE_KEY = "synth_earth_worldbooks";
  var WORLDBOOKS_V15_SEEDED_KEY = "synth_earth_v15_worlds_seeded";
  var PERSONAS_STORAGE_KEY = "synth_earth_personas";
  var MAX_SAVES_PER_WORLDBOOK = 10;
  var BUILTIN_WORLDBOOK_ID = "wb_modern_synth";
  var BUILTIN_WORLDBOOK_IDS = [
    "wb_modern_synth",
    "wb_xianxia",
    "wb_fantasy",
    "wb_cyberpunk",
    "wb_campus",
    "wb_apocalypse"
  ];
  var LEGACY_AUTOSAVE_KEY = "synth_earth_autosave";
  var LEGACY_SLOT_PREFIX = "synth_earth_slot_";
  var LEGACY_MIGRATED_KEY = "synth_earth_v11_migrated";

  var DEFAULT_GEMINI_MODEL = "gemini-3-flash-preview";
  var DEFAULT_FIRST_BYTE_TIMEOUT_SEC = 30;
  var DEFAULT_FALLBACK_CHAIN = ["gemini-3-flash-preview", "gemini-flash-lite-latest"];
  var DEFAULT_GROK_MODEL = "grok-4.7";
  var DEFAULT_GROK_FIRST_BYTE_TIMEOUT_SEC = 120;
  var MIN_GROK_FIRST_BYTE_TIMEOUT_SEC = 90;
  var DEFAULT_GROK_MODELS = [
    { id: "grok-4.7", name: "Grok 4.7（最强，推荐）" },
    { id: "grok-4.6", name: "Grok 4.6" },
    { id: "grok-4.5", name: "Grok 4.5" }
  ];
  var WRITING_STYLE_PRESETS = {
    literary: {
      id: "literary",
      name: "细腻文学",
      desc: "偏严肃文学/轻文学质感，细腻、含蓄、画面感强",
      guide: "文风定位「细腻文学」：追求严肃文学与高品质轻文学的审美质感，克制而有余韵。善用白描与精准动词、感官意象来烘托氛围，情绪含蓄深沉、通过微小的眼神停顿与动作细节自然流露；多用有质感的长短句交错，营造留白与电影镜头般的沉浸感。"
    },
    light_novel: {
      id: "light_novel",
      name: "轻小说",
      desc: "轻松明快、口语化、吐槽与心理活动多、对话活泼",
      guide: "文风定位「轻小说」：行文轻松明快、富有呼吸感与灵动气息，贴近自然口语节奏。多写主角鲜活的内心吐槽、心理独白与微妙反差；人物对话活泼机智、富有个性，互动间带有轻喜剧张力，同时保持场景画面鲜明。"
    },
    web_novel: {
      id: "web_novel",
      name: "网文爽文",
      desc: "爽感鲜明、节奏张弛有度，人物性格突出、画面代入感强",
      guide: "文风定位「网文爽文」：行文痛快有张力，节奏随场景自然起伏——该爆发冲突时干脆凌厉、爽感透彻，日常或过渡片段也可以从容鲜活。写出鲜明的感官画面与动作反馈，让主角的能力、奇遇或反差优势真正落地；人物有各自鲜明的性格、算计与口吻，推进场景往前发展而非原地打转，忌空洞喊口号或堆砌套话。"
    },
    concise_fast: {
      id: "concise_fast",
      name: "简洁快节奏",
      desc: "文字精炼、动作推进快，同时保持画面感",
      guide: "文风定位「简洁快节奏」：文字凝练克制、剪辑感强，去掉多余寒暄，用精准利落的动作链和干净的感官细节快速推进场景与因果，句句有物、短小精悍却依然画面感十足。"
    }
  };
  var STORY_LENGTH_SPECS = {
    short: { id: "short", label: "短", wordRange: "约 600-800 字", promptLine: "单段小说正文篇幅：约 600-800 字（仅指小说正文，不含末尾状态标签），写出充分的感官画面、动作与对话推进。", maxTokens: 8192 },
    medium: { id: "medium", label: "中", wordRange: "约 900-1300 字", promptLine: "单段小说正文篇幅：约 900-1300 字（仅指小说正文，不含末尾状态标签），从容展开环境、动作、人物交锋与心理描写。", maxTokens: 8192 },
    long: { id: "long", label: "长", wordRange: "约 1500-2200 字", promptLine: "单段小说正文篇幅：约 1500-2200 字（仅指小说正文，不含末尾状态标签），以长篇小说章节质感从容铺陈场景细节、人物性格碰撞与情绪层次。", maxTokens: 8192 }
  };
  var STORY_TURN_TEMPERATURE = 0.9;
  var STORY_HISTORY_LIMIT = 18;
  var STORY_CONTEXT_CHAR_BUDGET = 12000;
  var STORY_EARLIER_AI_CHAR_LIMIT = 600;
  var STORY_MEMORY_NON_PINNED_LIMIT = 20;
  var ACTION_ANCHOR_REQUIREMENTS = "请顺着玩家这一行动自然展开本回合小说正文：先写出该行动带来的直接画面与结果，再让 NPC 主动反应、推动场景向前发展，节奏随情境自由变化；绝不替玩家角色做关键决定、说出关键台词或代做选择。正文写完后，必须在最末尾附上 [STATE] 状态块（只写变化的字段；没有变化也要写 [STATE: {}]，不能省略）。";
  var PRESET_GEMINI_MODELS = [
    { id: "gemini-3-flash-preview", label: "gemini-3-flash-preview（推荐 · 免费可用）" },
    { id: "gemini-flash-lite-latest", label: "gemini-flash-lite-latest（极速 · 免费可用）" },
    { id: "gemini-4-hydrogen", label: "gemini-4-hydrogen" },
    { id: "gemini-4-neon", label: "gemini-4-neon" },
    { id: "gemini-4-carbon", label: "gemini-4-carbon" },
    { id: "gemini-flash-latest", label: "gemini-flash-latest" },
    { id: "gemini-pro-latest", label: "gemini-pro-latest" }
  ];

  // 全局异常捕获，避免移动端白屏无提示
  if (typeof window !== "undefined") {
    window.onerror = function (msg) {
      var banner = document.getElementById("error-banner");
      var text = document.getElementById("error-text");
      if (banner && text) {
        text.textContent = "页面提示：" + msg;
        banner.style.display = "flex";
      }
      return false;
    };

    window.addEventListener("unhandledrejection", function (ev) {
      var reason = ev && ev.reason ? (ev.reason.message || String(ev.reason)) : "未知异步错误";
      var banner = document.getElementById("error-banner");
      var text = document.getElementById("error-text");
      if (banner && text && !banner.dataset.ignoreNext) {
        text.textContent = "运行异常：" + reason;
        banner.style.display = "flex";
      }
    });
  }

  // 安全存储封装（兼容受限环境，优先使用 localStorage）
  var memoryFallback = {};
  var safeStore = {
    get: function (key) {
      try {
        return window.localStorage.getItem(key);
      } catch (e) {
        return Object.prototype.hasOwnProperty.call(memoryFallback, key) ? memoryFallback[key] : null;
      }
    },
    set: function (key, val) {
      try {
        window.localStorage.setItem(key, val);
      } catch (e) {
        memoryFallback[key] = val;
      }
    },
    remove: function (key) {
      try {
        window.localStorage.removeItem(key);
      } catch (e) {
        delete memoryFallback[key];
      }
    }
  };

  function createBuiltinWorldbook() {
    return {
      id: BUILTIN_WORLDBOOK_ID,
      builtin: true,
      name: "现代地球：终极万物合成",
      summary: "2026年秋，东京浅草桥。视网膜觉醒【终极万物合成系统】，物质、生物、知识与概念皆可100%跨界融合跃迁。",
      tags: ["现代都市", "黑科技", "万物合成"],
      playerIdentity: "普通青年",
      location: "东京·台东区·浅草桥",
      worldSetting: "2026年真实现代地球，无修仙魔法；主角位于东京·台东区·浅草桥出租屋，周边有老旧五金街与秋叶原二手电子摊。",
      coreRules: "主角绑定【终极万物合成系统】，凌驾于现代地球物理常规之上：电子废品、合金材料、生物基因、书籍知识乃至抽象概念，世间万物皆可无条件融合，100%合成成功，且必定触发正向跃迁。",
      narrativePrompt: "立足现代地球都市背景，每次合成后生动展现造物的具体功能、感官表现与人物反差反应，具体笔触与节奏随所选文风展开。",
      openingTitle: "第 1 段 · 序章觉醒",
      openingSub: "2026 · 东京·台东区·浅草桥",
      openingText: [
        "2026年秋，东京台东区浅草桥。高架电车轰隆掠过隅田川畔的老旧街区，空气里混杂着五金机油与便利店关东煮的烟火气。",
        "就在刚才，你的视网膜深处无声展开了一座淡金色的多维几何光幕——【终极万物合成系统】已绑定成功。不同于任何残缺法则，它凌驾于现代地球的物理常规之上：电子废品、合金材料、生物基因、书籍知识乃至抽象概念，世间万物皆可无条件融合，100% 合成成功，且必定触发正向跃迁。",
        "你低头扫视着出租屋窄小的桌面与脚边的收纳箱，手头正摆着几样随处可见的物件：两部屏幕碎裂的旧智能手机、一块鼓包老化的老式充电宝，以及一盒从秋叶原旧货摊淘来的报废电路板与铜线。"
      ].join("\n\n"),
      initialItems: [
        { name: "旧智能手机", count: 2 },
        { name: "老式充电宝", count: 1 }
      ],
      initialNpcs: ["佐藤健太（隔壁五金铺老板 · 友善）"],
      statFields: [
        { key: "role", label: "身份", type: "text", initialValue: "普通青年" },
        { key: "perm", label: "权限", type: "text", initialValue: "Lv.1 万物融汇" },
        { key: "energy", label: "充能", type: "number", initialValue: 100, min: 0, max: 100 },
        { key: "money", label: "资金", type: "number", initialValue: 5000, min: 0, prefix: "¥" },
        { key: "shock", label: "震动度", type: "number", initialValue: 0, min: 0, max: 100 }
      ],
      quickActions: [
        { label: "⚡ 合成两部旧手机", prompt: "将桌上的两部旧智能手机放入合成光幕，发动终极合成！" },
        { label: "🔍 搜罗周边素材", prompt: "出门前往浅草桥周边的旧货五金街与二手电子摊，搜罗更多可合成的高价值素材。" },
        { label: "📊 查看系统面板", prompt: "仔细检视终极万物合成系统的各项隐藏功能，并用老式充电宝和报废电路板做一次跨界融合测试。" }
      ],
      initialMemories: [
        {
          id: "m1",
          category: "世界动态",
          pinned: true,
          text: "世界法则：2026年真实现代地球，无修仙魔法；主角绑定【终极万物合成系统】，物质、生物、知识、概念皆可100%合成且永不失败。"
        },
        {
          id: "m2",
          category: "世界动态",
          pinned: true,
          text: "主角状态：位于东京·台东区·浅草桥出租屋，持有两部旧智能手机、老式充电宝与报废电路板。"
        }
      ],
      initialQuests: [
        { id: "q_ms_1", title: "初试终极万物合成", type: "主线", status: "进行中", progress: "尝试将身边的旧智能手机与老式充电宝融合" }
      ],
      loreEntries: [
        {
          title: "浅草桥五金街",
          keys: ["浅草桥", "五金", "佐藤", "铜线"],
          content: "浅草桥老旧五金街巷弄里藏着许多经营数十年的杂货铺与电料行，佐藤健太的店铺总能淘到带独特历史痕迹的老物件。",
          enabled: true
        },
        {
          title: "秋叶原旧货集市",
          keys: ["秋叶原", "二手", "电子摊", "电路板"],
          content: "秋叶原高架桥下的二手电子摊鱼龙混杂，除了淘汰芯片与军规电容，偶尔还能翻出来历不明的实验级原型件。",
          enabled: true
        },
        {
          title: "世界震动度法则",
          keys: ["震动度", "光幕", "曝光", "热搜"],
          content: "造物超越现代认知越多、目击者越广，世界震动度就会攀升，进而引来媒体探访、科研机构关注或匿名调查。",
          enabled: true
        }
      ],
      modules: { synthesis: true },
      updatedAt: "2026-12-15"
    };
  }

  function isBuiltinWorldbookId(id) {
    return BUILTIN_WORLDBOOK_IDS.indexOf(String(id || "")) !== -1;
  }

  function isSynthesisEnabledForWorldbook(wb) {
    var book = wb || activeWorldbook;
    if (!book) return true;
    if (book.modules && typeof book.modules.synthesis === "boolean") {
      return book.modules.synthesis;
    }
    return true;
  }

  function createXianxiaWorldbook() {
    return {
      id: "wb_xianxia",
      builtin: true,
      name: "青云问道：长生初途",
      summary: "灵气复苏的修真大界，一介外门药园杂役手握残卷，踏上问道长生之途。",
      tags: ["修仙", "宗门", "问道长生"],
      playerIdentity: "青云宗外门杂役",
      location: "青云宗·外门药园",
      worldSetting: "玄黄修真界，正道大宗青云宗屹立群峰云海之间。外门杂役每日耕耘灵田、炼气筑基，内门天骄御剑穿云、争锋问道。宗门规矩森严，灵石、丹药与功法传承皆须凭本事与机缘争取。",
      coreRules: "遵循传统修真境界（炼气、筑基、金丹、元婴……）与五行灵根法则；灵力消耗、伤势恢复与人情因果均写实推演，机缘与风险并存，没有无代价的捷径。",
      narrativePrompt: "立足东方仙侠宗门背景，写出山岚灵气、功法运转的画面质感与同门师长各自鲜明的性情，节奏与笔触随所选文风自然展开。",
      openingTitle: "第 1 段 · 药园晨雾",
      openingSub: "青云宗·外门药园",
      openingText: [
        "寅时末刻，青云山腰尚浮着一层乳白灵雾，药园石阶上沾满露水，空气里飘着淡淡的青木叶香与泥土湿气。",
        "你挽起粗布袖口，拎着竹制水瓢站在三十亩灵田边缘。体内的木火双灵根在晨露寒意中微微发凉，距突破炼气二层只差半步之遥；怀里贴身藏着的那卷《青木引气诀》残页边角已经起毛。",
        "不远处竹亭下，外门陈执事负手而立，身旁刚来取药的林清雪师姐腰佩长剑、神色清冷，似乎正准备往传功阁方向去。"
      ].join("\n\n"),
      initialItems: [
        { name: "青木引气诀残卷", count: 1 },
        { name: "粗瓷养气丹", count: 2 },
        { name: "竹制水瓢", count: 1 }
      ],
      initialNpcs: [
        "陈执事（外门药园管事 · 严厉护短）",
        "林清雪（内门执剑师姐 · 清冷守礼）"
      ],
      statFields: [
        { key: "role", label: "身份", type: "text", initialValue: "外门杂役" },
        { key: "realm", label: "境界", type: "text", initialValue: "炼气一层" },
        { key: "root", label: "灵根", type: "text", initialValue: "木火双灵根" },
        { key: "hp", label: "气血", type: "number", initialValue: 100, min: 0, max: 100 },
        { key: "qi", label: "灵力", type: "number", initialValue: 80, min: 0, max: 100 },
        { key: "stones", label: "下品灵石", type: "number", initialValue: 15, min: 0 }
      ],
      quickActions: [
        { label: "🧘 打坐吐纳灵气", prompt: "寻一处灵气聚拢的田埂静坐，运转《青木引气诀》吐纳晨间灵气。" },
        { label: "🌿 照料灵草并向执事交差", prompt: "提起水瓢细心浇灌赤露草，随后前去向陈执事汇报今日药园长势。" },
        { label: "📜 趁机请教修行疑惑", prompt: "整理衣襟上前行礼，向林清雪师姐请教炼气初期灵力滞涩的化解之法。" }
      ],
      initialMemories: [
        {
          id: "m_xx_1",
          category: "世界动态",
          pinned: true,
          text: "世界法则：玄黄修真界以炼气筑基为基石，主角木火双灵根在青云宗外门药园当值，无系统外挂，全凭勤修与机缘进境。"
        }
      ],
      initialQuests: [
        { id: "q_xx_1", title: "照料外门药园灵田", type: "主线", status: "进行中", progress: "浇灌赤露草并向陈执事汇报长势" },
        { id: "q_xx_2", title: "突破炼气二层", type: "支线", status: "进行中", progress: "参悟《青木引气诀》残卷化解灵力滞涩" }
      ],
      loreEntries: [
        {
          title: "青木引气诀残卷",
          keys: ["青木引气诀", "灵根", "炼气", "吐纳"],
          content: "《青木引气诀》讲究木生微火、温养经脉，木火双灵根修士在晨露散尽前引气效果尤佳，切忌急躁冲关。",
          enabled: true
        },
        {
          title: "青云宗传功阁",
          keys: ["传功阁", "功法", "林清雪", "内门"],
          content: "青云宗传功阁需凭外门玉牌或师长举荐方可踏入第一层，内藏诸多基础剑诀与炼丹手札。",
          enabled: true
        }
      ],
      modules: { synthesis: false },
      updatedAt: "2026-12-15"
    };
  }

  function createFantasyWorldbook() {
    return {
      id: "wb_fantasy",
      builtin: true,
      name: "霜风王国：冒险者手记",
      summary: "剑与魔法交织的边境王国，从琥珀酒馆的委托板开始写下你的冒险传奇。",
      tags: ["西幻", "剑与魔法", "冒险公会"],
      playerIdentity: "黑铁级见习冒险者",
      location: "银槲镇·琥珀酒馆",
      worldSetting: "阿斯特拉大陆北境的霜风王国，人类城邦、精灵林地与矮人矿山相邻而居。边境小镇银槲镇是前往迷雾森林与古代遗迹的必经之地，冒险者公会在此发布清剿魔物、护送商队与遗迹勘探委托。",
      coreRules: "写实剑与魔法规则：剑技依赖体力与站位，魔法消耗魔力并受咏唱环境约束；战斗伤势、药水消耗与公会评级晋升严格按照现实逻辑推演。",
      narrativePrompt: "融入炉火、麦酒、冷兵器与魔法交错的西幻冒险氛围，写出队伍配合、遗迹探索与鲜明的人物互动，具体笔触随所选文风展开。",
      openingTitle: "第 1 段 · 琥珀炉火",
      openingSub: "银槲镇·琥珀酒馆",
      openingText: [
        "夜雨敲打着琥珀酒馆厚重的橡木窗棂，壁炉里的松木噼啪炸开橘红火星，空气里弥漫着烤黑麦面包、炖肉与蜂蜜麦酒的暖香。",
        "你摩挲着胸前冰凉的冒险者铜牌，身旁的精铁长剑擦得雪亮。对面木桌边，与你搭档接单的见习精灵法师艾琳正用羽毛笔圈画一张泛黄的迷雾森林草图。",
        "吧台后的老兵老板巴尔重重擦亮一只铜杯，朝贴满羊皮纸的木制委托板扬了扬下巴：“小家伙，刚挂上去的银狼谷商队护送还缺一个持剑手，酬金三十枚金币——敢不敢接？”"
      ].join("\n\n"),
      initialItems: [
        { name: "精铁长剑", count: 1 },
        { name: "小型止血药水", count: 2 },
        { name: "冒险者铜牌", count: 1 }
      ],
      initialNpcs: [
        "酒馆老板巴尔（退役王国老兵 · 豪爽重义）",
        "艾琳（见习精灵法师 · 敏锐严谨）"
      ],
      statFields: [
        { key: "role", label: "职业", type: "text", initialValue: "见习剑士" },
        { key: "rank", label: "评级", type: "text", initialValue: "黑铁" },
        { key: "hp", label: "生命", type: "number", initialValue: 100, min: 0, max: 100 },
        { key: "mp", label: "魔力", type: "number", initialValue: 50, min: 0, max: 50 },
        { key: "gold", label: "金币", type: "number", initialValue: 45, min: 0 }
      ],
      quickActions: [
        { label: "📜 走到委托板仔细查看", prompt: "起身走向木制委托板，细看银狼谷护送委托及其他黑铁级悬赏。" },
        { label: "🍺 向巴尔打听边境传闻", prompt: "坐上吧台高脚凳，向巴尔打听银狼谷最近的魔物异动与商队底细。" },
        { label: "🗺️ 与艾琳核对森林地图", prompt: "回到桌边和艾琳核对迷雾森林路线，确认各自魔力与装备准备情况。" }
      ],
      initialMemories: [
        {
          id: "m_fan_1",
          category: "世界动态",
          pinned: true,
          text: "世界法则：剑与魔法的阿斯特拉大陆霜风王国，主角为黑铁级见习剑士，与精灵法师艾琳在银槲镇结伴行动。"
        }
      ],
      initialQuests: [
        { id: "q_fan_1", title: "银狼谷商队护送", type: "主线", status: "进行中", progress: "核对委托板细则并与艾琳商议是否接单" }
      ],
      loreEntries: [
        {
          title: "银狼谷传闻",
          keys: ["银狼谷", "商队", "魔物", "委托"],
          content: "银狼谷地势狭长，近半月常有灰鬃魔狼趁夜雾袭击落单马车，据传谷底还藏着残破的古代哨塔。",
          enabled: true
        },
        {
          title: "迷雾森林石碑",
          keys: ["迷雾森林", "精灵", "遗迹", "地图"],
          content: "迷雾森林深处遍布古代精灵设下的幻象路标，只有精通元素感应的施法者才能辨清真路。",
          enabled: true
        }
      ],
      modules: { synthesis: false },
      updatedAt: "2026-12-15"
    };
  }

  function createCyberpunkWorldbook() {
    return {
      id: "wb_cyberpunk",
      builtin: true,
      name: "新港九区：霓虹与义体",
      summary: "巨型企业阴影笼罩的赛博雨夜都市，你是夹缝中求生的独立义体技师。",
      tags: ["赛博朋克", "巨企都市", "义体改造"],
      playerIdentity: "独立义体技师",
      location: "新港九区·地下维修间",
      worldSetting: "2091年近海巨企都市“新港”，高空是财阀悬浮塔与全息广告牌，地面第九区则是永不停歇的酸雨、高架轻轨与地下义体诊所。义体越强大，神经排异与“赛博负荷”越逼近失控临界。",
      coreRules: "严格受信用点与义体负荷约束：过度调用改造组件会抬高义体负荷并引发感官噪点；黑市零件、神经校准与企业安保追查均按硬核赛博世界观推演。",
      narrativePrompt: "融入雨夜霓虹、金属机油、全息电流等赛博感官氛围与鲜明的街头人物互动，具体笔触随所选文风自然展开。",
      openingTitle: "第 1 段 · 义体校准夜",
      openingSub: "新港九区·地下维修间",
      openingText: [
        "酸雨顺着通风井渗下来，敲在生锈的铁皮棚顶上发出细密噼啪声。维修间里只有工作台上方一盏冷白无影灯亮着，墙面挂着几根沾满焊锡痕的神经接口线。",
        "你摘下防静电手套，左臂皮下微弱发热的辅助神经电路发出一声轻响——义体负荷还停在安全线以下，但桌上的便携终端刚刚震动起来。",
        "加密频道闪烁出“零号”的灰色头像，紧接着老陈推开卷帘门走进来，风衣上甩下一串水珠：“刚到一批无铭文旧光学模组，企业安保在两个街区外巡逻，你要不要这单维修加急？”"
      ].join("\n\n"),
      initialItems: [
        { name: "军用级精密焊枪", count: 1 },
        { name: "脑机接口校准线", count: 1 },
        { name: "抗排异稳定剂", count: 2 }
      ],
      initialNpcs: [
        "零号（地下情报中间人 · 行踪神秘）",
        "老陈（义体黑市供货商 · 精明稳重）"
      ],
      statFields: [
        { key: "role", label: "身份", type: "text", initialValue: "义体技师" },
        { key: "hp", label: "生命", type: "number", initialValue: 100, min: 0, max: 100 },
        { key: "cyberLoad", label: "义体负荷", type: "number", initialValue: 28, min: 0, max: 100 },
        { key: "credits", label: "信用点", type: "number", initialValue: 1200, min: 0 },
        { key: "rep", label: "声望", type: "number", initialValue: 10, min: 0 }
      ],
      quickActions: [
        { label: "📡 接通零号的加密频道", prompt: "戴上单侧骨传导耳机，接通零号发来的加密讯息并读取委托细节。" },
        { label: "🔧 检查老陈带来的光学模组", prompt: "打开无影灯，用检测探针检查老陈桌上的无铭文光学模组是否带有追踪信标。" },
        { label: "🧪 注射稳定剂校准自身接口", prompt: "核对自身义体负荷读数，视情况进行日常维护校准后再出门观察街区。" }
      ],
      initialMemories: [
        {
          id: "m_cp_1",
          category: "世界动态",
          pinned: true,
          text: "世界法则：2091年新港九区赛博都市，义体负荷达100将面临神经崩溃，主角在地下维修间靠手艺与谨慎在巨企缝隙间谋生。"
        }
      ],
      initialQuests: [
        { id: "q_cp_1", title: "解码零号的加急委托", type: "主线", status: "进行中", progress: "接通加密频道并检测老陈带来的光学模组" }
      ],
      loreEntries: [
        {
          title: "地下中间人零号",
          keys: ["零号", "加密", "委托", "终端"],
          content: "零号从不露真容，只通过九区跳频节点派发高危高酬委托，守信是与她合作的唯一铁则。",
          enabled: true
        },
        {
          title: "企业光学模组暗桩",
          keys: ["光学模组", "企业安保", "老陈", "义体负荷"],
          content: "无铭文拆机件往往来自企业退役特勤，若未清洗底层追踪信标直接接入，几分钟内就会引来巡逻无人机。",
          enabled: true
        }
      ],
      modules: { synthesis: false },
      updatedAt: "2026-12-15"
    };
  }

  function createCampusWorldbook() {
    return {
      id: "wb_campus",
      builtin: true,
      name: "星海大学：初夏微风社",
      summary: "海岸边绿树成荫的大学校园，在电影社与咖啡厅的初夏日常里缓缓升温的心跳。",
      tags: ["大学校园", "日常恋爱", "成年人"],
      playerIdentity: "大二文学系学生",
      location: "星海大学·旧图书楼社团室",
      worldSetting: "靠海而建的星海大学校园，五月下旬的海风带着栀子花香穿过林荫道。旧图书楼三层是电影社与文学社共用的活动室，窗外能望见红色灯塔与傍晚操场。本世界所有登场角色均为年满18周岁以上的在校大学生及成年教职工。",
      coreRules: "纯写实温馨大学日常与恋爱养成：通过真诚交流、共同筹备社团活动与细节陪伴累积好感度，人物反应自然细腻。铁律：全员均为已成年大学生/教职工，绝不涉及或出现任何未成年角色。",
      narrativePrompt: "贴合初夏大学校园的阳光、微风与社团日常氛围，写出各具性格的互动与细腻情感张力，行文风格随所选文风自然变化。",
      openingTitle: "第 1 段 · 窗边柠檬茶",
      openingSub: "星海大学·旧图书楼社团室",
      openingText: [
        "五点半的夕阳把旧图书楼三层的木窗染成温柔的蜜糖色，电风扇在头顶慢悠悠转着，窗外操场偶尔传来几声远处社团踢球的闷响。",
        "你把刚从楼下便利店买来的两瓶冰镇柠檬茶放在木桌上，瓶身很快凝出一圈细密水珠。对面的大三学姐兼电影社社长苏晚晴正伏案修改校庆短片分镜，一缕长发垂在耳侧。",
        "她闻声抬起头，眼里带着熬完课表后的些许倦意，却还是冲你弯了弯嘴角：“来得正好，刚才顾言把三脚架抱去修楼了——这周六的外景勘察，你方便和我一起去南门海堤走一趟吗？”"
      ].join("\n\n"),
      initialItems: [
        { name: "校刊采访笔记本", count: 1 },
        { name: "冰镇柠檬茶", count: 2 },
        { name: "社团活动室钥匙", count: 1 }
      ],
      initialNpcs: [
        "苏晚晴（21岁大三电影社社长 · 温柔干练）",
        "顾言（20岁大二建筑系好友 · 幽默可靠）"
      ],
      statFields: [
        { key: "role", label: "身份", type: "text", initialValue: "大二学生" },
        { key: "mood", label: "心情", type: "number", initialValue: 85, min: 0, max: 100 },
        { key: "energy", label: "精力", type: "number", initialValue: 90, min: 0, max: 100 },
        { key: "affection", label: "好感度", type: "number", initialValue: 20, min: 0, max: 100 },
        { key: "budget", label: "生活费", type: "number", initialValue: 850, min: 0, prefix: "¥" }
      ],
      quickActions: [
        { label: "🍋 递上柠檬茶答应邀约", prompt: "拧开一瓶冰镇柠檬茶递给苏晚晴，微笑答应周六一起去南门海堤勘景，并问她需要带什么器材。" },
        { label: "📷 一起翻看分镜草图", prompt: "拉开木椅坐到桌旁，指着分镜本陪她梳理校庆短片的取景角度。" },
        { label: "☕ 提议去校园咖啡厅歇脚", prompt: "收拾桌面文件，顺势问苏晚晴忙完这段要不要去梧桐道旁的校园咖啡厅坐会儿。" }
      ],
      initialMemories: [
        {
          id: "m_cam_1",
          category: "世界动态",
          pinned: true,
          text: "世界法则：星海大学写实校园日常，主角为20岁大二学生，所有登场角色均为成年大学生或成年教职工，严禁出现未成年角色。"
        }
      ],
      initialQuests: [
        { id: "q_cam_1", title: "南门海堤外景勘察", type: "主线", status: "进行中", progress: "回应苏晚晴学姐的周六外景勘察邀约" }
      ],
      loreEntries: [
        {
          title: "南门红色灯塔海堤",
          keys: ["海堤", "南门", "灯塔", "勘景"],
          content: "星海大学南门外的防波海堤与红色灯塔在日落前四十分钟光线最柔和，是校内电影社公认的经典取景地。",
          enabled: true
        },
        {
          title: "梧桐道微风书咖",
          keys: ["咖啡厅", "梧桐道", "柠檬茶", "社团"],
          content: "教学楼西侧梧桐道尽头的微风书咖安静清凉，二楼靠窗木桌常有社团成员讨论剧本与策划。",
          enabled: true
        }
      ],
      modules: { synthesis: false },
      updatedAt: "2026-12-15"
    };
  }

  function createApocalypseWorldbook() {
    return {
      id: "wb_apocalypse",
      builtin: true,
      name: "灰烬纪元：七号避难站",
      summary: "灾变过后的滨海废墟与地下铁站据点，每一口洁净饮水与每一颗电池都关乎生死。",
      tags: ["末日求生", "废土探索", "避难据点"],
      playerIdentity: "废墟拾荒者",
      location: "滨海废墟·七号地铁站",
      worldSetting: "气候灾变与酸尘风暴发生后的第十年，地表高楼半掩在盐碱灰烬与蔓生铁锈之中。十余名幸存者依托结构尚算坚固的七号地下地铁站建立据点，靠白天短窗口期外出搜集净水片、药品与罐头维生。",
      coreRules: "硬核废土求生法则：探索与战斗会持续消耗体力与饱食度，未净化的水源与游荡变异野兽随时可能致伤；物资有限，每一个选择都必须权衡风险与回报。",
      narrativePrompt: "贴合末日废土的感官环境与求生压力，写出灰尘、暗夜光束与幸存者之间真实而有性格张力的互动，文风随所选预设展开。",
      openingTitle: "第 1 段 · 铁闸之后的微光",
      openingSub: "滨海废墟·七号地铁站",
      openingText: [
        "地铁站台深处飘着潮湿铁锈与淡淡炭火烟味，两只用旧铅酸电瓶改的应急灯正泛着昏黄光晕，照亮水泥柱上用红漆划下的风速警戒线。",
        "你检查了一遍手中的撬棍与手摇强光手电，腰间布袋里只剩两片净化滤水片和两包压缩饼干。通道上方通往地面百货大楼废墟的防爆铁闸虚掩着一道窄缝。",
        "守在闸门旁的阿铁把旧猎枪横在膝上，压低嗓音提醒你：“风沙停了不到三小时，西边药房那边昨晚好像有野狗群啃过东西。”站台另一头，周医生正清点着空了大半的纱布箱，目光朝你这边望来。"
      ].join("\n\n"),
      initialItems: [
        { name: "撬棍", count: 1 },
        { name: "手摇强光手电", count: 1 },
        { name: "净化滤水片", count: 2 },
        { name: "压缩饼干", count: 2 }
      ],
      initialNpcs: [
        "周医生（地铁站医务官 · 冷静克制）",
        "阿铁（据点守门人 · 警惕可靠）"
      ],
      statFields: [
        { key: "role", label: "身份", type: "text", initialValue: "拾荒者" },
        { key: "hp", label: "生命", type: "number", initialValue: 95, min: 0, max: 100 },
        { key: "hunger", label: "饱食度", type: "number", initialValue: 70, min: 0, max: 100 },
        { key: "stamina", label: "体力", type: "number", initialValue: 85, min: 0, max: 100 },
        { key: "supplies", label: "军用罐头", type: "number", initialValue: 3, min: 0 }
      ],
      quickActions: [
        { label: "🔦 循通道小心潜入废墟搜寻", prompt: "握紧撬棍与手电，示意阿铁留意背后，从铁闸窄缝钻出前往地面百货废墟搜寻药品和食物。" },
        { label: "🩺 向周医生询问紧缺物资", prompt: "先走到站台医务角，问清楚周医生目前最缺哪类药品或工具好决定去向。" },
        { label: "🛡️ 协助阿铁加固防爆铁闸", prompt: "趁窗口期前先帮阿铁检查闸门锁销与预警铁丝，顺便打听附近拾荒路线。" }
      ],
      initialMemories: [
        {
          id: "m_apo_1",
          category: "世界动态",
          pinned: true,
          text: "世界法则：灾变十年后的末日废土，主角依托七号地铁站幸存者据点生存，须严密权衡生命、饱食度与体力消耗。"
        }
      ],
      initialQuests: [
        { id: "q_ap_1", title: "百货废墟药房搜寻", type: "主线", status: "进行中", progress: "趁风沙停歇窗口期外出寻找纱布与净水物资" }
      ],
      loreEntries: [
        {
          title: "百货大楼药房废墟",
          keys: ["百货", "药房", "野狗", "纱布"],
          content: "地面百货大楼二层夹层尚未完全坍塌，医药专柜后面还封存着旧时代冷链铁柜，但常有变异野狗出没。",
          enabled: true
        },
        {
          title: "七号避难站守则",
          keys: ["防爆", "铁闸", "阿铁", "周医生"],
          content: "风沙预警红线亮起后防爆铁闸必须在十分钟内落锁，外出人员需约定敲门暗语才能重新验放入站。",
          enabled: true
        }
      ],
      modules: { synthesis: false },
      updatedAt: "2026-12-15"
    };
  }

  function createAllBuiltinWorldbooks() {
    return [
      createBuiltinWorldbook(),
      createXianxiaWorldbook(),
      createFantasyWorldbook(),
      createCyberpunkWorldbook(),
      createCampusWorldbook(),
      createApocalypseWorldbook()
    ];
  }

  function hashStringCode(str) {
    var s = String(str || "wanwu");
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function getWorldbookCoverUrl(book) {
    var wb = book || {};
    var id = String(wb.id || "").trim();
    if (isBuiltinWorldbookId(id)) {
      return "assets/covers/" + id + ".webp?v=" + encodeURIComponent(APP_VERSION);
    }
    var rawCover = wb.coverUrl || wb.coverImage || (typeof wb.cover === "string" ? wb.cover : "");
    var clean = String(rawCover || "").trim();
    if (!clean) return "";
    // 禁止外部图片链接，仅保留相对路径或本地上传 Data URI
    if (/^https?:\/\//i.test(clean) || /^\/\//.test(clean)) return "";
    if (/^<svg\b/i.test(clean)) return "";
    if (/^assets\/covers\//i.test(clean)) {
      return clean.replace(/\?.*$/, "") + "?v=" + encodeURIComponent(APP_VERSION);
    }
    return clean;
  }

  // 生成竖版 3:4 电影感内联 SVG 封面（不含任何文字，无外部图片链接）
  function getWorldbookCoverSvg(book) {
    var wb = book || {};
    var id = String(wb.id || "");
    if (wb.coverSvg && typeof wb.coverSvg === "string" && wb.coverSvg.indexOf("<svg") !== -1) {
      return wb.coverSvg;
    }

    if (id === "wb_modern_synth") {
      return '<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">' +
        '<defs>' +
        '<linearGradient id="cov-ms-bg" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#0B1320"/><stop offset="55%" stop-color="#141F2E"/><stop offset="100%" stop-color="#0C1016"/>' +
        '</linearGradient>' +
        '<radialGradient id="cov-ms-glow" cx="50%" cy="42%" r="48%">' +
        '<stop offset="0%" stop-color="#E0B15A" stop-opacity="0.48"/><stop offset="55%" stop-color="#4FB3A9" stop-opacity="0.18"/><stop offset="100%" stop-color="#0E1116" stop-opacity="0"/>' +
        '</radialGradient>' +
        '</defs>' +
        '<rect width="300" height="400" fill="url(#cov-ms-bg)"/>' +
        '<rect width="300" height="400" fill="url(#cov-ms-glow)"/>' +
        '<g stroke="#4FB3A9" stroke-opacity="0.35" stroke-width="1" fill="none">' +
        '<path d="M20 310 L90 310 L110 290 L190 290 L215 315 L280 315"/>' +
        '<path d="M35 340 L120 340 L145 318 L265 318"/>' +
        '<circle cx="90" cy="310" r="2.5" fill="#4FB3A9"/><circle cx="215" cy="315" r="2.5" fill="#4FB3A9"/>' +
        '</g>' +
        '<g transform="translate(150 165)" fill="none">' +
        '<circle r="86" stroke="#E0B15A" stroke-opacity="0.28" stroke-width="1.2" stroke-dasharray="6 5"/>' +
        '<circle r="66" stroke="#E0B15A" stroke-opacity="0.72" stroke-width="1.6"/>' +
        '<circle r="44" stroke="#4FB3A9" stroke-opacity="0.75" stroke-width="1.4"/>' +
        '<polygon points="0,-78 67,39 -67,39" stroke="#E0B15A" stroke-opacity="0.65" stroke-width="1.3"/>' +
        '<polygon points="0,78 67,-39 -67,-39" stroke="#4FB3A9" stroke-opacity="0.52" stroke-width="1.2"/>' +
        '<polygon points="0,-24 18,0 0,24 -18,0" fill="#E0B15A" fill-opacity="0.88"/>' +
        '</g>' +
        '<g fill="#0A0E14" opacity="0.92">' +
        '<rect x="14" y="330" width="28" height="70"/><rect x="48" y="314" width="34" height="86"/><rect x="88" y="338" width="26" height="62"/>' +
        '<rect x="184" y="326" width="38" height="74"/><rect x="228" y="308" width="30" height="92"/><rect x="264" y="334" width="26" height="66"/>' +
        '</g>' +
        '<g fill="#E0B15A" opacity="0.7">' +
        '<rect x="56" y="326" width="4" height="5"/><rect x="66" y="334" width="4" height="5"/><rect x="236" y="320" width="4" height="6"/><rect x="198" y="340" width="5" height="5"/>' +
        '</g></svg>';
    }

    if (id === "wb_xianxia") {
      return '<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">' +
        '<defs>' +
        '<linearGradient id="cov-xx-bg" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#0D1921"/><stop offset="52%" stop-color="#173038"/><stop offset="100%" stop-color="#0D1318"/>' +
        '</linearGradient>' +
        '<radialGradient id="cov-xx-moon" cx="50%" cy="28%" r="36%">' +
        '<stop offset="0%" stop-color="#F6E6C2" stop-opacity="0.85"/><stop offset="45%" stop-color="#E0B15A" stop-opacity="0.24"/><stop offset="100%" stop-color="#173038" stop-opacity="0"/>' +
        '</radialGradient>' +
        '</defs>' +
        '<rect width="300" height="400" fill="url(#cov-xx-bg)"/>' +
        '<rect width="300" height="400" fill="url(#cov-xx-moon)"/>' +
        '<circle cx="150" cy="112" r="40" fill="#F2E2BA" fill-opacity="0.88"/>' +
        '<circle cx="150" cy="112" r="56" stroke="#E0B15A" stroke-opacity="0.32" stroke-width="1" fill="none"/>' +
        '<path d="M0 245 Q65 190 120 232 T240 218 T300 240 L300 400 L0 400 Z" fill="#13262D"/>' +
        '<path d="M0 295 Q80 238 152 275 T300 278 L300 400 L0 400 Z" fill="#0E1A20"/>' +
        '<path d="M84 400 L118 228 L148 256 L174 205 L210 400 Z" fill="#091116"/>' +
        '<path d="M166 205 L182 205 L186 196 L162 196 Z" fill="#E0B15A" fill-opacity="0.72"/>' +
        '<path d="M15 278 Q85 262 145 278 T285 272" stroke="#9AD5CE" stroke-opacity="0.28" stroke-width="10" stroke-linecap="round" fill="none"/>' +
        '<path d="M149 125 L153 162 L150 185 L147 162 Z" fill="#E0B15A" fill-opacity="0.9"/>' +
        '<path d="M138 162 L162 162" stroke="#E0B15A" stroke-width="2" stroke-linecap="round"/>' +
        '<g fill="#E0B15A" fill-opacity="0.75">' +
        '<circle cx="72" cy="148" r="1.8"/><circle cx="222" cy="166" r="2"/><circle cx="116" cy="198" r="1.5"/><circle cx="192" cy="134" r="1.6"/>' +
        '</g></svg>';
    }

    if (id === "wb_fantasy") {
      return '<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">' +
        '<defs>' +
        '<linearGradient id="cov-fan-bg" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#141326"/><stop offset="55%" stop-color="#221D3A"/><stop offset="100%" stop-color="#0E1117"/>' +
        '</linearGradient>' +
        '<radialGradient id="cov-fan-glow" cx="50%" cy="60%" r="48%">' +
        '<stop offset="0%" stop-color="#E0B15A" stop-opacity="0.42"/><stop offset="100%" stop-color="#141326" stop-opacity="0"/>' +
        '</radialGradient>' +
        '</defs>' +
        '<rect width="300" height="400" fill="url(#cov-fan-bg)"/>' +
        '<rect width="300" height="400" fill="url(#cov-fan-glow)"/>' +
        '<circle cx="218" cy="86" r="28" fill="#E8DCC3" fill-opacity="0.82"/>' +
        '<circle cx="76" cy="116" r="13" fill="#4FB3A9" fill-opacity="0.62"/>' +
        '<g fill="#F4EAD4" opacity="0.72">' +
        '<circle cx="48" cy="54" r="1.4"/><circle cx="132" cy="44" r="1.8"/><circle cx="176" cy="70" r="1.2"/><circle cx="256" cy="132" r="1.5"/><circle cx="105" cy="94" r="1.2"/>' +
        '</g>' +
        '<path d="M0 305 Q75 268 150 294 T300 290 L300 400 L0 400 Z" fill="#11131E"/>' +
        '<path d="M24 315 L52 315 L52 248 L66 218 L80 248 L80 286 L102 286 L102 318 L24 318 Z" fill="#0B0D14"/>' +
        '<circle cx="150" cy="240" r="64" stroke="#E0B15A" stroke-opacity="0.35" stroke-width="1.2" fill="none" stroke-dasharray="4 4"/>' +
        '<path d="M146 135 L154 135 L156 286 L144 286 Z" fill="#CBD5E1" fill-opacity="0.9"/>' +
        '<path d="M126 196 L174 196 L170 205 L130 205 Z" fill="#E0B15A"/>' +
        '<rect x="147" y="164" width="6" height="32" rx="2" fill="#9A6B2F"/>' +
        '<circle cx="150" cy="160" r="6" fill="#E0B15A"/>' +
        '<path d="M106 400 L124 294 L178 292 L198 400 Z" fill="#090B10"/>' +
        '</svg>';
    }

    if (id === "wb_cyberpunk") {
      return '<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">' +
        '<defs>' +
        '<linearGradient id="cov-cp-bg" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0%" stop-color="#0B0F1A"/><stop offset="52%" stop-color="#19122B"/><stop offset="100%" stop-color="#09151C"/>' +
        '</linearGradient>' +
        '</defs>' +
        '<rect width="300" height="400" fill="url(#cov-cp-bg)"/>' +
        '<circle cx="150" cy="146" r="78" fill="#4FB3A9" fill-opacity="0.16"/>' +
        '<circle cx="150" cy="146" r="56" stroke="#E05A9A" stroke-opacity="0.72" stroke-width="2" fill="none"/>' +
        '<circle cx="150" cy="146" r="44" stroke="#4FB3A9" stroke-opacity="0.82" stroke-width="1.6" stroke-dasharray="18 6" fill="none"/>' +
        '<rect x="22" y="176" width="44" height="224" fill="#0A0E16"/>' +
        '<rect x="74" y="128" width="52" height="272" fill="#0D121D"/>' +
        '<rect x="182" y="114" width="58" height="286" fill="#0D121D"/>' +
        '<rect x="248" y="162" width="40" height="238" fill="#0A0E16"/>' +
        '<g stroke="#4FB3A9" stroke-width="2" stroke-opacity="0.82">' +
        '<line x1="88" y1="150" x2="88" y2="335"/><line x1="196" y1="138" x2="196" y2="345"/><line x1="262" y1="184" x2="262" y2="355"/>' +
        '</g>' +
        '<g stroke="#E05A9A" stroke-width="2" stroke-opacity="0.75">' +
        '<line x1="36" y1="196" x2="36" y2="340"/><line x1="212" y1="148" x2="212" y2="310"/>' +
        '</g>' +
        '<line x1="0" y1="354" x2="300" y2="354" stroke="#4FB3A9" stroke-opacity="0.45" stroke-width="1.5"/>' +
        '<path d="M126 354 L144 268 L156 268 L174 354 Z" fill="#101826"/>' +
        '<line x1="150" y1="22" x2="150" y2="78" stroke="#E0B15A" stroke-opacity="0.55" stroke-width="1.5"/>' +
        '</svg>';
    }

    if (id === "wb_campus") {
      return '<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">' +
        '<defs>' +
        '<linearGradient id="cov-cam-bg" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#1B2133"/><stop offset="55%" stop-color="#3E2E3B"/><stop offset="100%" stop-color="#141821"/>' +
        '</linearGradient>' +
        '<radialGradient id="cov-cam-sun" cx="68%" cy="32%" r="48%">' +
        '<stop offset="0%" stop-color="#F2C06B" stop-opacity="0.88"/><stop offset="50%" stop-color="#E08A5A" stop-opacity="0.32"/><stop offset="100%" stop-color="#1B2133" stop-opacity="0"/>' +
        '</radialGradient>' +
        '</defs>' +
        '<rect width="300" height="400" fill="url(#cov-cam-bg)"/>' +
        '<rect width="300" height="400" fill="url(#cov-cam-sun)"/>' +
        '<circle cx="204" cy="128" r="34" fill="#F6D58E" fill-opacity="0.86"/>' +
        '<path d="M0 320 L300 320 L300 400 L0 400 Z" fill="#131720"/>' +
        '<rect x="34" y="68" width="232" height="252" rx="6" fill="none" stroke="#252D3D" stroke-width="10"/>' +
        '<line x1="150" y1="68" x2="150" y2="320" stroke="#252D3D" stroke-width="6"/>' +
        '<line x1="34" y1="204" x2="266" y2="204" stroke="#252D3D" stroke-width="6"/>' +
        '<path d="M180 318 L244 318 L240 286 L184 286 Z" fill="#2A3342"/>' +
        '<path d="M242 293 Q254 293 254 303 Q254 313 242 313" stroke="#E0B15A" stroke-width="3" fill="none"/>' +
        '<g fill="#F4B4B8" fill-opacity="0.72">' +
        '<ellipse cx="78" cy="112" rx="6" ry="3" transform="rotate(-24 78 112)"/>' +
        '<ellipse cx="118" cy="148" rx="5" ry="2.6" transform="rotate(32 118 148)"/>' +
        '<ellipse cx="94" cy="242" rx="6" ry="3" transform="rotate(18 94 242)"/>' +
        '<ellipse cx="222" cy="178" rx="5" ry="2.5" transform="rotate(-40 222 178)"/>' +
        '</g></svg>';
    }

    if (id === "wb_apocalypse") {
      return '<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">' +
        '<defs>' +
        '<linearGradient id="cov-ap-bg" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#181515"/><stop offset="56%" stop-color="#3B241B"/><stop offset="100%" stop-color="#0E1014"/>' +
        '</linearGradient>' +
        '<radialGradient id="cov-ap-sun" cx="46%" cy="52%" r="46%">' +
        '<stop offset="0%" stop-color="#E68A4C" stop-opacity="0.75"/><stop offset="55%" stop-color="#A64433" stop-opacity="0.28"/><stop offset="100%" stop-color="#181515" stop-opacity="0"/>' +
        '</radialGradient>' +
        '</defs>' +
        '<rect width="300" height="400" fill="url(#cov-ap-bg)"/>' +
        '<rect width="300" height="400" fill="url(#cov-ap-sun)"/>' +
        '<circle cx="142" cy="202" r="46" fill="#E68A4C" fill-opacity="0.58"/>' +
        '<path d="M0 282 L42 260 L78 278 L112 248 L142 276 L210 254 L260 274 L300 264 L300 400 L0 400 Z" fill="#121215"/>' +
        '<path d="M22 288 L188 228 L194 238 L28 298 Z" fill="#0B0B0D"/>' +
        '<line x1="68" y1="280" x2="68" y2="400" stroke="#0B0B0D" stroke-width="10"/>' +
        '<line x1="138" y1="254" x2="138" y2="400" stroke="#0B0B0D" stroke-width="10"/>' +
        '<path d="M214 338 L228 310 L238 338 Z" fill="#E0B15A" fill-opacity="0.88"/>' +
        '<circle cx="226" cy="332" r="24" fill="#E0B15A" fill-opacity="0.22"/>' +
        '<g fill="#E6A23C" fill-opacity="0.6">' +
        '<circle cx="90" cy="140" r="1.5"/><circle cx="204" cy="172" r="2"/><circle cx="242" cy="240" r="1.6"/>' +
        '</g></svg>';
    }

    // 自建/导入世界书的默认 3:4 渐变几何封面（不含文字，基于名称生成确定性配色）
    var palettes = [
      ["#122230", "#1E3A4C", "#E0B15A", "#4FB3A9"],
      ["#1F192E", "#33254A", "#E0B15A", "#9B7EDC"],
      ["#132620", "#1D4036", "#4FB3A9", "#E0B15A"],
      ["#2A1B18", "#422720", "#E0B15A", "#E6A23C"],
      ["#171D28", "#263244", "#7AA2F7", "#E0B15A"]
    ];
    var h = hashStringCode(wb.name || id || "world");
    var pal = palettes[h % palettes.length];
    var rot = (h % 30) - 15;
    var gradId = "cov-custom-" + (h % 99999);
    return '<svg viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">' +
      '<defs>' +
      '<linearGradient id="' + gradId + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="' + pal[0] + '"/><stop offset="100%" stop-color="' + pal[1] + '"/>' +
      '</linearGradient>' +
      '</defs>' +
      '<rect width="300" height="400" fill="url(#' + gradId + ')"/>' +
      '<circle cx="150" cy="175" r="88" stroke="' + pal[2] + '" stroke-opacity="0.26" stroke-width="1.2" fill="none" stroke-dasharray="5 5"/>' +
      '<g transform="translate(150 175) rotate(' + rot + ')" fill="none">' +
      '<circle r="58" stroke="' + pal[2] + '" stroke-opacity="0.72" stroke-width="1.6"/>' +
      '<circle r="34" stroke="' + pal[3] + '" stroke-opacity="0.78" stroke-width="1.4"/>' +
      '<rect x="-42" y="-42" width="84" height="84" rx="10" stroke="' + pal[2] + '" stroke-opacity="0.4" stroke-width="1.1"/>' +
      '<polygon points="0,-24 18,0 0,24 -18,0" fill="' + pal[2] + '" fill-opacity="0.82"/>' +
      '</g>' +
      '<path d="M40 326 Q150 294 260 326" stroke="' + pal[3] + '" stroke-opacity="0.45" stroke-width="1.4" fill="none"/>' +
      '</svg>';
  }

  function createDefaultWorldbookTemplate() {
    return {
      id: "",
      builtin: false,
      name: "",
      summary: "",
      tags: [],
      playerIdentity: "无名旅人",
      location: "初始据点",
      worldSetting: "",
      coreRules: "按照世界观规律与人物性格自然推演剧情发展与冒险结果。",
      narrativePrompt: "保持设定逻辑自洽，画面感鲜明，推进自然紧凑。",
      openingTitle: "第 1 段 · 初入世界",
      openingSub: "序章",
      openingText: "",
      initialItems: [
        { name: "随身行囊", count: 1 }
      ],
      initialNpcs: [],
      statFields: [
        { key: "role", label: "身份", type: "text", initialValue: "无名旅人" },
        { key: "hp", label: "生命", type: "number", initialValue: 100, min: 0, max: 100 },
        { key: "energy", label: "精力", type: "number", initialValue: 100, min: 0, max: 100 },
        { key: "money", label: "资金", type: "number", initialValue: 100, min: 0 }
      ],
      quickActions: [
        { label: "⚡ 探索周围", prompt: "观察四周环境，寻找可用线索与材料。" },
        { label: "🔍 检视自身", prompt: "检查当前状态、背包物品与核心规则能力。" }
      ],
      initialQuests: [],
      loreEntries: [],
      modules: { synthesis: false },
      updatedAt: new Date().toISOString().slice(0, 10)
    };
  }

  var TIME_SLOTS = ["清晨", "上午", "中午", "下午", "傍晚", "夜晚", "深夜"];
  var TIME_SLOT_ICONS = {
    "清晨": "🌅",
    "上午": "☀",
    "中午": "☀",
    "下午": "🌤",
    "傍晚": "🌇",
    "夜晚": "🌙",
    "深夜": "🌌"
  };

  function detectTimeSlotIndex(text) {
    var t = String(text || "");
    if (!t) return -1;
    if (/清晨|拂晓|黎明|破晓|寅时|卯时|早起/.test(t)) return 0;
    if (/上午|早间|辰时|巳时|早上/.test(t)) return 1;
    if (/中午|正午|午时|日中/.test(t)) return 2;
    if (/下午|午后|未时|申时/.test(t)) return 3;
    if (/傍晚|黄昏|日暮|夕阳|酉时/.test(t)) return 4;
    if (/深夜|半夜|子夜|午夜|三更|凌晨/.test(t)) return 6;
    if (/夜晚|晚上|夜里|入夜|亥时|戌时|夜/.test(t)) return 5;
    return -1;
  }

  function createDefaultClock() {
    return {
      day: 1,
      slotIndex: 0,
      timeOfDay: TIME_SLOTS[0],
      calendarText: ""
    };
  }

  function normalizeClock(rawClock, fallbackSceneTime) {
    var base = createDefaultClock();
    if (rawClock && typeof rawClock === "object" && !Array.isArray(rawClock)) {
      var d = Number(rawClock.day);
      base.day = (isFinite(d) && d >= 1) ? Math.floor(d) : 1;
      var sIdx = Number(rawClock.slotIndex);
      if (isFinite(sIdx) && sIdx >= 0 && sIdx < TIME_SLOTS.length) {
        base.slotIndex = Math.floor(sIdx);
        base.timeOfDay = TIME_SLOTS[base.slotIndex];
      } else if (typeof rawClock.timeOfDay === "string" && TIME_SLOTS.indexOf(rawClock.timeOfDay.trim()) !== -1) {
        base.timeOfDay = rawClock.timeOfDay.trim();
        base.slotIndex = TIME_SLOTS.indexOf(base.timeOfDay);
      }
      if (typeof rawClock.calendarText === "string") {
        base.calendarText = rawClock.calendarText.trim();
      }
      return base;
    }
    if (fallbackSceneTime && typeof fallbackSceneTime === "string" && fallbackSceneTime.trim()) {
      return applyTimeUpdateToClock(base, "", "", fallbackSceneTime.trim());
    }
    return base;
  }

  function formatClockText(clock) {
    var c = normalizeClock(clock);
    if (c.calendarText) {
      return detectTimeSlotIndex(c.calendarText) !== -1
        ? c.calendarText
        : (c.calendarText + " · " + c.timeOfDay);
    }
    return "第" + c.day + "天 · " + c.timeOfDay;
  }

  function formatClockDisplay(clock) {
    var c = normalizeClock(clock);
    var icon = TIME_SLOT_ICONS[c.timeOfDay] || "☀";
    return formatClockText(c) + " " + icon;
  }

  function parseChineseNumberToken(token) {
    var s = String(token || "").trim();
    if (!s) return NaN;
    if (/^\d+(?:\.\d+)?$/.test(s)) return Number(s);
    var map = { "半": 0.5, "一": 1, "两": 2, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9, "十": 10 };
    if (map[s] !== undefined) return map[s];
    return NaN;
  }

  function parseTimeAdvanceSlots(rawAdvance) {
    var raw = String(rawAdvance || "").trim();
    if (!raw || raw === "无" || raw === "0") return 0;
    if (/次日|第二天|翌日/.test(raw)) return TIME_SLOTS.length;
    if (/一夜|整夜|通宵/.test(raw)) return 3;
    if (/半天|半日/.test(raw)) return 3;
    var dayMatch = raw.match(/([0-9]+(?:\.[0-9]+)?|[一两二三四五六七八九十半]+)\s*[天日]/);
    if (dayMatch) {
      var days = parseChineseNumberToken(dayMatch[1]);
      if (isFinite(days) && days > 0) return Math.max(1, Math.round(days * TIME_SLOTS.length));
    }
    var hourMatch = raw.match(/([0-9]+(?:\.[0-9]+)?|[一两二三四五六七八九十半]+)\s*(?:个?小时|钟头)/);
    if (hourMatch) {
      var hrs = parseChineseNumberToken(hourMatch[1]);
      if (isFinite(hrs) && hrs > 0) return Math.max(1, Math.round(hrs / 3));
    }
    var shichenMatch = raw.match(/([0-9]+(?:\.[0-9]+)?|[一两二三四五六七八九十半]+)\s*个?时辰/);
    if (shichenMatch) {
      var sc = parseChineseNumberToken(shichenMatch[1]);
      if (isFinite(sc) && sc > 0) return Math.max(1, Math.round((sc * 2) / 3));
    }
    if (/几小时|数小时|好几个小时/.test(raw)) return 1;
    if (/片刻|一会儿|分钟|须臾|瞬间/.test(raw)) return 0;
    return 0;
  }

  function applyTimeUpdateToClock(prevClock, timeAdvance, directTimeText, sceneTimeText) {
    var next = normalizeClock(prevClock);
    var explicit = String(directTimeText || "").trim() || String(sceneTimeText || "").trim();
    if (explicit && explicit !== "无") {
      var dayMatch = explicit.match(/第\s*(\d+)\s*[天日]/);
      if (dayMatch) {
        var parsedDay = parseInt(dayMatch[1], 10);
        if (!isNaN(parsedDay) && parsedDay >= 1) {
          next.day = parsedDay;
          next.calendarText = "";
        }
      } else if (directTimeText) {
        next.calendarText = explicit;
      }
      var matchedSlot = detectTimeSlotIndex(explicit);
      if (matchedSlot !== -1) {
        next.slotIndex = matchedSlot;
        next.timeOfDay = TIME_SLOTS[matchedSlot];
      }
    }

    var deltaSlots = parseTimeAdvanceSlots(timeAdvance);
    if (deltaSlots > 0) {
      var total = next.slotIndex + deltaSlots;
      next.day += Math.floor(total / TIME_SLOTS.length);
      next.slotIndex = total % TIME_SLOTS.length;
      next.timeOfDay = TIME_SLOTS[next.slotIndex];
      if (next.calendarText && !directTimeText) {
        next.calendarText = "";
      }
    }
    return next;
  }

  function normalizeNpcKey(name) {
    return String(name || "")
      .replace(/[（(][^）)]*[）)]/g, "")
      .replace(/\s+/g, "")
      .trim()
      .toLowerCase();
  }

  function clampAffection(val, fallbackVal) {
    var n = Number(val);
    if (!isFinite(n)) return fallbackVal !== undefined ? fallbackVal : 40;
    if (n < -100) return -100;
    if (n > 100) return 100;
    return Math.round(n);
  }

  function inferDefaultRelationAndAffection(hintText) {
    var h = String(hintText || "");
    if (/恋人|伴侣|道侣|爱人|情侣/.test(h)) return { relation: "恋人", affection: 85 };
    if (/挚友|死党|好友|至交/.test(h)) return { relation: "朋友", affection: 70 };
    if (/师尊|师父|师兄|师姐|长辈|执事|管事|导师|学姐|学长/.test(h)) return { relation: "师长", affection: 55 };
    if (/友善|信任|温和|温柔|可靠|豪爽/.test(h)) return { relation: "相识", affection: 55 };
    if (/敌对|仇敌|敌人|杀意/.test(h)) return { relation: "敌对", affection: -40 };
    if (/警惕|冷漠|疏远/.test(h)) return { relation: "相识", affection: 30 };
    return { relation: "相识", affection: 40 };
  }

  function normalizeNpcObject(raw) {
    if (typeof raw === "string") {
      var str = raw.trim();
      if (!str) return null;
      var m = str.match(/^([^（(]+?)\s*[（(]([^）)]+)[）)]$/);
      var baseName = m ? m[1].trim() : str;
      var innerDesc = m ? m[2].trim() : "";
      var inferred = inferDefaultRelationAndAffection(innerDesc);
      return {
        name: baseName,
        role: innerDesc,
        affection: inferred.affection,
        relation: inferred.relation,
        location: "",
        notes: typeof raw.notes === "string" ? raw.notes.trim() : "",
        avatarKey: typeof raw.avatarKey === "string" ? raw.avatarKey.trim() : "",
        known: true
      };
    }
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    var name = String(raw.name || "").trim();
    if (!name) return null;
    var roleText = typeof raw.role === "string" ? raw.role.trim() : "";
    var inferredObj = inferDefaultRelationAndAffection(roleText + " " + String(raw.relation || ""));
    return {
      name: name,
      role: roleText,
      affection: (raw.affection !== null && raw.affection !== undefined && !isNaN(Number(raw.affection)))
        ? clampAffection(raw.affection, inferredObj.affection)
        : inferredObj.affection,
      relation: (typeof raw.relation === "string" && raw.relation.trim()) ? raw.relation.trim() : inferredObj.relation,
      location: typeof raw.location === "string" ? raw.location.trim() : "",
      notes: typeof raw.notes === "string" ? raw.notes.trim() : "",
      avatarKey: typeof raw.avatarKey === "string" ? raw.avatarKey.trim() : "",
      known: raw.known !== false
    };
  }

  function normalizeNpcList(rawList) {
    var list = Array.isArray(rawList) ? rawList : [];
    var out = [];
    var indexByKey = {};
    list.forEach(function (item) {
      var npc = normalizeNpcObject(item);
      if (!npc) return;
      var key = normalizeNpcKey(npc.name);
      if (!key) return;
      if (indexByKey[key] !== undefined) {
        var existing = out[indexByKey[key]];
        if (!existing.role && npc.role) existing.role = npc.role;
        if (!existing.notes && npc.notes) existing.notes = npc.notes;
        if (!existing.avatarKey && npc.avatarKey) existing.avatarKey = npc.avatarKey;
      } else {
        indexByKey[key] = out.length;
        out.push(npc);
      }
    });
    return out;
  }

  function findNpcIndexByName(npcs, rawName) {
    var targetKey = normalizeNpcKey(rawName);
    var exactNoSpace = String(rawName || "").replace(/\s+/g, "").trim().toLowerCase();
    if (!targetKey && !exactNoSpace) return -1;
    for (var i = 0; i < npcs.length; i++) {
      var item = npcs[i];
      var itemName = item && item.name ? item.name : "";
      if (exactNoSpace && itemName.replace(/\s+/g, "").trim().toLowerCase() === exactNoSpace) {
        return i;
      }
      if (targetKey && normalizeNpcKey(itemName) === targetKey) {
        return i;
      }
    }
    return -1;
  }

  function mergeNpcUpdates(existingNpcs, updates) {
    var list = normalizeNpcList(existingNpcs);
    if (!Array.isArray(updates) || updates.length === 0) return list;
    updates.forEach(function (u) {
      if (!u || typeof u !== "object" || Array.isArray(u)) return;
      var rawName = typeof u.name === "string" ? u.name.trim() : "";
      if (!rawName) return;
      var idx = findNpcIndexByName(list, rawName);
      if (idx === -1) {
        var inferred = inferDefaultRelationAndAffection(String(u.role || "") + " " + String(u.relation || ""));
        var baseAff = (u.affection !== null && u.affection !== undefined && !isNaN(Number(u.affection)))
          ? clampAffection(u.affection, inferred.affection)
          : ((u.affectionDelta !== null && u.affectionDelta !== undefined && !isNaN(Number(u.affectionDelta)))
            ? clampAffection(inferred.affection + Number(u.affectionDelta), inferred.affection)
            : inferred.affection);
        list.push({
          name: rawName,
          role: typeof u.role === "string" ? u.role.trim() : "",
          affection: baseAff,
          relation: (typeof u.relation === "string" && u.relation.trim()) ? u.relation.trim() : inferred.relation,
          location: typeof u.location === "string" ? u.location.trim() : "",
          notes: typeof u.notes === "string" ? u.notes.trim() : "",
          known: u.known !== false
        });
        return;
      }
      var cur = Object.assign({}, list[idx]);
      if (typeof u.role === "string" && u.role.trim()) cur.role = u.role.trim();
      if (typeof u.relation === "string" && u.relation.trim()) cur.relation = u.relation.trim();
      if (typeof u.location === "string" && u.location.trim()) cur.location = u.location.trim();
      if (typeof u.notes === "string" && u.notes.trim()) cur.notes = u.notes.trim();
      if (typeof u.avatarKey === "string" && u.avatarKey.trim()) cur.avatarKey = u.avatarKey.trim();
      if (u.known === true || u.known === false) cur.known = u.known;
      if (u.affection !== null && u.affection !== undefined && typeof u.affection === "number" && isFinite(u.affection)) {
        cur.affection = clampAffection(u.affection, cur.affection);
      } else if (u.affectionDelta !== null && u.affectionDelta !== undefined && typeof u.affectionDelta === "number" && isFinite(u.affectionDelta)) {
        cur.affection = clampAffection(cur.affection + u.affectionDelta, cur.affection);
      }
      list[idx] = cur;
    });
    return list;
  }

  function formatNpcForPrompt(npc) {
    if (typeof npc === "string") return npc.trim();
    if (!npc || typeof npc !== "object" || !npc.name) return "";
    var details = [];
    if (npc.role) details.push(npc.role);
    if (npc.relation) details.push("关系:" + npc.relation);
    if (typeof npc.affection === "number" && isFinite(npc.affection)) {
      details.push("好感:" + npc.affection);
    }
    if (npc.location) details.push("位置:" + npc.location);
    return npc.name + (details.length ? ("（" + details.join("，") + "）") : "");
  }

  function normalizeQuestStatus(rawStatus) {
    var s = String(rawStatus || "").trim();
    if (s === "已完成" || s === "完成" || /^completed?$/i.test(s) || /^done$/i.test(s)) return "已完成";
    if (s === "失败" || s === "已失败" || /^failed?$/i.test(s)) return "失败";
    if (s === "进行中" || /^active$/i.test(s) || /^in_?progress$/i.test(s)) return "进行中";
    return "";
  }

  function normalizeQuestType(rawType) {
    var t = String(rawType || "").trim();
    if (t === "主线" || /^main$/i.test(t)) return "主线";
    if (t === "支线" || /^side$/i.test(t)) return "支线";
    return "";
  }

  function normalizeQuestObject(raw, idx) {
    if (typeof raw === "string") {
      var titleStr = raw.trim();
      if (!titleStr) return null;
      if (titleStr === "测试终极万物合成") titleStr = "初试终极万物合成";
      return {
        id: "q_" + (idx || 0),
        title: titleStr,
        type: "支线",
        status: "进行中",
        progress: "",
        steps: []
      };
    }
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    var title = String(raw.title || "").trim();
    if (!title) return null;
    if (title === "测试终极万物合成") title = "初试终极万物合成";
    var qType = normalizeQuestType(raw.type) || "支线";
    var qStatus = normalizeQuestStatus(raw.status) || "进行中";
    var steps = Array.isArray(raw.steps)
      ? raw.steps.map(function (s) { return String(s || "").trim(); }).filter(Boolean)
      : [];
    return {
      id: (typeof raw.id === "string" && raw.id.trim()) ? raw.id.trim() : ("q_" + title.replace(/\s+/g, "_")),
      title: title,
      type: qType,
      status: qStatus,
      progress: typeof raw.progress === "string" ? raw.progress.trim() : "",
      steps: steps
    };
  }

  function normalizeQuestList(rawList) {
    if (!Array.isArray(rawList)) return [];
    var out = [];
    rawList.forEach(function (q, idx) {
      var norm = normalizeQuestObject(q, idx);
      if (norm) out.push(norm);
    });
    return out;
  }

  function mergeQuestsUpdates(existingQuests, updates) {
    var list = normalizeQuestList(existingQuests);
    if (!Array.isArray(updates) || updates.length === 0) return list;
    updates.forEach(function (u) {
      if (!u || typeof u !== "object" || Array.isArray(u)) return;
      var uId = typeof u.id === "string" ? u.id.trim() : "";
      var uTitle = typeof u.title === "string" ? u.title.trim() : "";
      if (!uId && !uTitle) return;
      var normTitle = uTitle.replace(/\s+/g, "").toLowerCase();
      var idx = list.findIndex(function (q) {
        if (uId && q.id === uId) return true;
        if (normTitle && q.title.replace(/\s+/g, "").toLowerCase() === normTitle) return true;
        return false;
      });
      if (idx === -1) {
        if (!uTitle) return;
        list.unshift({
          id: uId || ("q_" + Date.now() + "_" + list.length),
          title: uTitle,
          type: normalizeQuestType(u.type) || "支线",
          status: normalizeQuestStatus(u.status) || "进行中",
          progress: typeof u.progress === "string" ? u.progress.trim() : "",
          steps: Array.isArray(u.steps) ? u.steps.map(function (s) { return String(s || "").trim(); }).filter(Boolean) : []
        });
        return;
      }
      var cur = Object.assign({}, list[idx]);
      if (uTitle) cur.title = uTitle;
      var nextType = normalizeQuestType(u.type);
      if (nextType) cur.type = nextType;
      var nextStatus = normalizeQuestStatus(u.status);
      if (nextStatus) cur.status = nextStatus;
      if (typeof u.progress === "string" && u.progress.trim()) cur.progress = u.progress.trim();
      if (Array.isArray(u.steps)) {
        cur.steps = u.steps.map(function (s) { return String(s || "").trim(); }).filter(Boolean);
      }
      list[idx] = cur;
    });
    return list;
  }

  function normalizeLocationObject(raw) {
    if (typeof raw === "string") {
      var nameStr = raw.trim();
      if (!nameStr || isEmptyItemToken(nameStr)) return null;
      return { name: nameStr, desc: "", connections: [] };
    }
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    var name = String(raw.name || "").trim();
    if (!name || isEmptyItemToken(name)) return null;
    var conns = Array.isArray(raw.connections)
      ? raw.connections.map(function (c) { return String(c || "").trim(); }).filter(Boolean)
      : [];
    return {
      name: name,
      desc: typeof raw.desc === "string" ? raw.desc.trim() : "",
      connections: conns
    };
  }

  function normalizeLocationsList(rawList, currentLocName) {
    var list = Array.isArray(rawList) ? rawList : [];
    var out = [];
    var seen = {};
    function pushLoc(locObj) {
      if (!locObj || !locObj.name) return;
      var k = locObj.name.replace(/\s+/g, "").toLowerCase();
      if (seen[k] !== undefined) {
        var existing = out[seen[k]];
        if (!existing.desc && locObj.desc) existing.desc = locObj.desc;
        (locObj.connections || []).forEach(function (c) {
          if (existing.connections.indexOf(c) === -1) existing.connections.push(c);
        });
        return;
      }
      seen[k] = out.length;
      out.push(locObj);
    }
    list.forEach(function (item) { pushLoc(normalizeLocationObject(item)); });
    if (currentLocName && String(currentLocName).trim()) {
      pushLoc({ name: String(currentLocName).trim(), desc: out.length === 0 ? "初始所在地" : "", connections: [] });
    }
    return out;
  }

  function buildLocationTreeNodes(locationsList) {
    var list = Array.isArray(locationsList) ? locationsList : [];
    if (list.length === 0) return [];
    var sepRe = /^[·\/\-:>：]/;
    var nodeMap = {};
    var nodes = list.map(function (loc, idx) {
      var n = {
        loc: loc,
        name: loc.name,
        parentName: "",
        shortLabel: loc.name,
        depth: 0,
        order: idx,
        children: []
      };
      nodeMap[loc.name] = n;
      return n;
    });

    nodes.forEach(function (node) {
      var bestParent = null;
      nodes.forEach(function (cand) {
        if (cand === node) return;
        if (node.name.length <= cand.name.length) return;
        if (node.name.indexOf(cand.name) !== 0) return;
        var rest = node.name.slice(cand.name.length);
        if (!sepRe.test(rest)) return;
        if (!bestParent || cand.name.length > bestParent.name.length) {
          bestParent = cand;
        }
      });
      if (bestParent) {
        node.parentName = bestParent.name;
        node.shortLabel = node.name.slice(bestParent.name.length).replace(/^[·\/\-:>：\s]+/, "") || node.name;
        bestParent.children.push(node);
      }
    });

    var flat = [];
    function visit(node, depth) {
      node.depth = depth;
      flat.push(node);
      node.children.forEach(function (ch) {
        visit(ch, depth + 1);
      });
    }
    nodes.forEach(function (n) {
      if (!n.parentName) visit(n, 0);
    });
    return flat;
  }

  function mergeLocationUpdates(existingLocations, updates, currentPlace) {
    var list = normalizeLocationsList(existingLocations, currentPlace);
    if (Array.isArray(updates)) {
      updates.forEach(function (u) {
        var norm = normalizeLocationObject(u);
        if (!norm) return;
        var key = norm.name.replace(/\s+/g, "").toLowerCase();
        var idx = list.findIndex(function (l) {
          return l.name.replace(/\s+/g, "").toLowerCase() === key;
        });
        if (idx === -1) {
          list.push(norm);
        } else {
          var cur = Object.assign({}, list[idx]);
          if (norm.desc) cur.desc = norm.desc;
          var mergedConns = (cur.connections || []).slice();
          (norm.connections || []).forEach(function (c) {
            if (mergedConns.indexOf(c) === -1) mergedConns.push(c);
          });
          cur.connections = mergedConns;
          list[idx] = cur;
        }
      });
    }
    if (currentPlace && String(currentPlace).trim()) {
      list = normalizeLocationsList(list, currentPlace);
    }
    return list;
  }

  function normalizeSuggestionsList(raw) {
    if (!Array.isArray(raw)) return null;
    var out = raw.map(function (item) {
      return String(item == null ? "" : item).trim();
    }).filter(function (s) {
      return s && !isEmptyItemToken(s);
    }).slice(0, 4);
    return out.length > 0 ? out : null;
  }

  function normalizeLoreEntry(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    var content = String(raw.content || "").trim();
    if (!content) return null;
    var keys = [];
    if (Array.isArray(raw.keys)) {
      keys = raw.keys.map(function (k) { return String(k || "").trim(); }).filter(Boolean);
    } else if (typeof raw.keys === "string") {
      keys = raw.keys.split(/[,，、;；]+/).map(function (k) { return k.trim(); }).filter(Boolean);
    }
    var title = String(raw.title || "").trim() || (keys.length ? keys.slice(0, 3).join(" / ") : "世界词条");
    return {
      title: title,
      keys: keys,
      content: content,
      enabled: raw.enabled !== false
    };
  }

  function normalizeLoreEntriesList(rawList) {
    if (!Array.isArray(rawList)) return [];
    var out = [];
    rawList.forEach(function (item) {
      var norm = normalizeLoreEntry(item);
      if (norm) out.push(norm);
    });
    return out;
  }

  function formatLoreEntriesToText(entries) {
    return normalizeLoreEntriesList(entries).map(function (e) {
      var keyPart = e.keys.join(", ");
      var prefix = (e.title && e.title !== "世界词条" && e.title !== e.keys.slice(0, 3).join(" / "))
        ? (e.title + " :: ")
        : "";
      return prefix + keyPart + " | " + e.content;
    }).join("\n");
  }

  function parseLoreEntriesFromText(rawText) {
    var lines = String(rawText || "").split(/\r?\n/);
    var out = [];
    lines.forEach(function (line) {
      var trimmed = line.trim();
      if (!trimmed) return;
      var pipeIdx = trimmed.indexOf("|");
      if (pipeIdx === -1) pipeIdx = trimmed.indexOf("｜");
      if (pipeIdx === -1) return;
      var left = trimmed.slice(0, pipeIdx).trim();
      var content = trimmed.slice(pipeIdx + 1).trim();
      if (!content) return;
      var title = "";
      var keyRaw = left;
      var titleSep = left.indexOf("::");
      if (titleSep !== -1) {
        title = left.slice(0, titleSep).trim();
        keyRaw = left.slice(titleSep + 2).trim();
      }
      var keys = keyRaw.split(/[,，、;；]+/).map(function (k) { return k.trim(); }).filter(Boolean);
      if (keys.length === 0) return;
      out.push({
        title: title || keys.slice(0, 3).join(" / "),
        keys: keys,
        content: content,
        enabled: true
      });
    });
    return out;
  }

  function matchTriggeredLoreEntries(loreEntries, recentHistory, currentInput, charBudget) {
    var list = normalizeLoreEntriesList(loreEntries);
    if (list.length === 0) return [];
    var budget = Number(charBudget) > 0 ? Math.floor(Number(charBudget)) : 3000;
    var recentTexts = (Array.isArray(recentHistory) ? recentHistory : [])
      .filter(function (h) { return h && typeof h.text === "string" && !h.refused; })
      .slice(-4)
      .map(function (h) { return h.text; });
    if (currentInput) recentTexts.push(String(currentInput));
    var haystack = recentTexts.join("\n").toLowerCase();
    if (!haystack.trim()) return [];

    var matched = [];
    var usedChars = 0;
    for (var i = 0; i < list.length; i++) {
      var entry = list[i];
      if (!entry.enabled || !entry.keys || entry.keys.length === 0) continue;
      var hit = entry.keys.some(function (k) {
        var kw = String(k || "").trim().toLowerCase();
        return kw && haystack.indexOf(kw) !== -1;
      });
      if (!hit) continue;
      var formattedLen = (entry.title ? entry.title.length + 4 : 0) + entry.content.length + 2;
      if (usedChars + formattedLen > budget) {
        if (matched.length === 0 && budget > 40) {
          matched.push(Object.assign({}, entry, { content: entry.content.slice(0, budget - 20) + "…" }));
        }
        break;
      }
      usedChars += formattedLen;
      matched.push(entry);
    }
    return matched;
  }

  function parseOocInput(rawText, oocToggle) {
    var raw = String(rawText || "");
    var trimmed = raw.trim();
    var oocPrefixRe = /^(?:（\s*OOC\s*）|\(\s*OOC\s*\)|OOC\s*[:：])\s*/i;
    var hasPrefix = oocPrefixRe.test(trimmed);
    var isOoc = Boolean(oocToggle) || hasPrefix;
    var cleanText = hasPrefix ? trimmed.replace(oocPrefixRe, "").trim() : trimmed;
    if (!cleanText && isOoc) cleanText = trimmed;
    return {
      isOoc: isOoc,
      hasPrefix: hasPrefix,
      cleanText: cleanText,
      rawText: trimmed
    };
  }

  function doesOocRequestTimeJump(text) {
    return /跳过|快进|跳到|推进时间|时间推进|第二天|次日|明天|几天后|小时后|天之后|一觉|睡到/.test(String(text || ""));
  }

  function createDefaultScene(wb) {
    var book = wb || activeWorldbook || {};
    return {
      time: "第1天",
      place: book.location || "未知地点",
      present: [],
      playerDoing: "",
      pending: [],
      lastPlayerAction: ""
    };
  }

  function normalizeStringListField(val) {
    if (Array.isArray(val)) {
      return val.map(function (item) {
        return String(item == null ? "" : item).trim();
      }).filter(function (s) {
        return s && s !== "无" && s !== "暂无" && s !== "none";
      });
    }
    if (typeof val === "string") {
      var trimmed = val.trim();
      if (!trimmed || trimmed === "无" || trimmed === "暂无" || trimmed === "none") return [];
      return trimmed.split(/[、,，;；]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    }
    return null;
  }

  function normalizeSceneState(rawScene, fallbackPlace) {
    var placeFallback = String(fallbackPlace || "未知地点").trim() || "未知地点";
    if (!rawScene || typeof rawScene !== "object" || Array.isArray(rawScene)) {
      return {
        time: "第1天",
        place: placeFallback,
        present: [],
        playerDoing: "",
        pending: [],
        lastPlayerAction: ""
      };
    }
    var presentList = normalizeStringListField(rawScene.present);
    var pendingList = normalizeStringListField(rawScene.pending);
    return {
      time: typeof rawScene.time === "string" && rawScene.time.trim() ? rawScene.time.trim() : "第1天",
      place: typeof rawScene.place === "string" && rawScene.place.trim() ? rawScene.place.trim() : placeFallback,
      present: presentList !== null ? presentList : [],
      playerDoing: typeof rawScene.playerDoing === "string" ? rawScene.playerDoing.trim() : "",
      pending: pendingList !== null ? pendingList : [],
      lastPlayerAction: typeof rawScene.lastPlayerAction === "string" ? rawScene.lastPlayerAction.trim() : ""
    };
  }

  function normalizePersonaObject(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    var name = String(raw.name || "").trim().slice(0, 30);
    if (!name) return null;
    return {
      id: (typeof raw.id === "string" && raw.id.trim()) ? raw.id.trim() : ("persona_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6)),
      name: name,
      gender: String(raw.gender || "").trim().slice(0, 16),
      appearance: String(raw.appearance || "").trim().slice(0, 120),
      personality: String(raw.personality || "").trim().slice(0, 120),
      background: String(raw.background || "").trim().slice(0, 180),
      note: String(raw.note || "").trim().slice(0, 80),
      avatarKey: typeof raw.avatarKey === "string" ? raw.avatarKey.trim() : ""
    };
  }

  function normalizeNpcChatsMap(rawMap) {
    if (!rawMap || typeof rawMap !== "object" || Array.isArray(rawMap)) return {};
    var out = {};
    Object.keys(rawMap).forEach(function (k) {
      var arr = rawMap[k];
      if (!Array.isArray(arr)) return;
      var cleanKey = normalizeNpcKey(k) || String(k).trim();
      if (!cleanKey) return;
      out[cleanKey] = arr.filter(function (m) {
        return m && typeof m === "object" && typeof m.text === "string" && m.text.trim();
      }).map(function (m) {
        return {
          role: m.role === "user" ? "user" : "ai",
          text: String(m.text).trim(),
          ts: typeof m.ts === "string" ? m.ts : ""
        };
      });
    });
    return out;
  }

  function resolveEnergyStatField(wb) {
    var book = wb || activeWorldbook || createBuiltinWorldbook();
    var fields = Array.isArray(book.statFields) ? book.statFields : [];
    var energyKeys = ["energy", "stamina", "vitality", "vigor", "fatigue", "tili", "jingli"];
    var found = fields.find(function (f) {
      if (!f || f.type !== "number" || !f.key) return false;
      var k = String(f.key).toLowerCase();
      var lbl = String(f.label || "");
      return energyKeys.indexOf(k) !== -1 || /充能|精力|体力|耐力/.test(lbl);
    });
    if (found) {
      return {
        key: found.key,
        label: found.label || "精力",
        type: "number",
        initialValue: (found.initialValue !== undefined && !isNaN(Number(found.initialValue))) ? Number(found.initialValue) : 100,
        min: found.min !== undefined ? found.min : 0,
        max: found.max !== undefined ? found.max : null,
        isFallback: false
      };
    }
    return {
      key: "energy",
      label: "精力",
      type: "number",
      initialValue: 100,
      min: 0,
      max: 100,
      isFallback: true
    };
  }

  function getEffectiveStatFields(wb) {
    var book = wb || activeWorldbook || createBuiltinWorldbook();
    var fields = Array.isArray(book.statFields) ? book.statFields.slice() : [];
    var energyField = resolveEnergyStatField(book);
    if (energyField.isFallback && !fields.some(function (f) { return f && f.key === energyField.key; })) {
      fields.push({
        key: energyField.key,
        label: energyField.label,
        type: "number",
        initialValue: energyField.initialValue,
        min: energyField.min,
        max: energyField.max
      });
    }
    return fields;
  }

  function getXpRequiredForLevel(level) {
    var lv = Math.floor(Number(level));
    if (!isFinite(lv) || lv < 1) lv = 1;
    return lv * 100;
  }

  function getCumulativeXp(level, xp) {
    var lv = Math.floor(Number(level));
    if (!isFinite(lv) || lv < 1) lv = 1;
    var curXp = Math.floor(Number(xp));
    if (!isFinite(curXp) || curXp < 0) curXp = 0;
    return 50 * (lv - 1) * lv + curXp;
  }

  function normalizeLevelAndXpStats(statsObj) {
    if (!statsObj || typeof statsObj !== "object") return statsObj;
    var lv = Math.floor(Number(statsObj.level));
    if (!isFinite(lv) || lv < 1) lv = 1;
    var xp = Math.floor(Number(statsObj.xp));
    if (!isFinite(xp) || xp < 0) xp = 0;
    while (xp >= getXpRequiredForLevel(lv)) {
      xp -= getXpRequiredForLevel(lv);
      lv += 1;
    }
    statsObj.level = lv;
    statsObj.xp = xp;
    return statsObj;
  }

  function createDefaultGameState(wb, opts) {
    opts = opts || {};
    var book = wb || activeWorldbook || createBuiltinWorldbook();
    var stats = {};
    getEffectiveStatFields(book).forEach(function (f) {
      if (!f || !f.key) return;
      if (f.type === "number") {
        var n = Number(f.initialValue);
        stats[f.key] = !isNaN(n) ? n : 0;
      } else {
        stats[f.key] = String(f.initialValue != null ? f.initialValue : "");
      }
    });
    var energyField = resolveEnergyStatField(book);
    if (stats[energyField.key] === undefined || stats[energyField.key] === null || isNaN(Number(stats[energyField.key]))) {
      stats[energyField.key] = energyField.initialValue;
    }
    if ((book.id === BUILTIN_WORLDBOOK_ID || energyField.isFallback) && stats.maxEnergy == null) {
      stats.maxEnergy = energyField.max != null ? energyField.max : 100;
    }
    stats.level = 1;
    stats.xp = 0;

    var memories = Array.isArray(book.initialMemories) && book.initialMemories.length
      ? JSON.parse(JSON.stringify(book.initialMemories))
      : buildDefaultMemoriesForWorldbook(book);

    var initialClock = normalizeClock(book.initialClock, book.openingSub);
    var baseLoc = book.location || "未知地点";
    var sceneInit = createDefaultScene(book);
    sceneInit.time = formatClockText(initialClock);
    var personaObj = opts.persona ? normalizePersonaObject(opts.persona) : null;
    if (personaObj && personaObj.name) {
      var roleField = (book.statFields || []).find(function (f) { return f && f.key === "role"; });
      if (roleField && roleField.label === "身份") {
        stats.role = personaObj.name;
      }
    }

    return {
      worldbookId: book.id,
      activeSaveId: typeof opts.saveId === "string" ? opts.saveId : "",
      persona: personaObj,
      turn: 1,
      location: baseLoc,
      clock: initialClock,
      stats: stats,
      backpack: normalizeBackpack(book.initialItems || [], []),
      npcs: normalizeNpcList(book.initialNpcs || []),
      npcChats: {},
      quests: normalizeQuestList(book.initialQuests || []),
      locations: normalizeLocationsList(book.initialLocations || [], baseLoc),
      suggestions: [],
      memories: memories,
      history: [],
      undoSnapshots: [],
      openingEntry: null,
      scene: sceneInit,
      storySummary: "",
      settings: {
        engine: "pro",
        length: "medium",
        lengthVersion: 2,
        writingStyle: "literary",
        customWritingStyle: "",
        autoEnhance: true
      }
    };
  }

  function buildDefaultMemoriesForWorldbook(book) {
    var mems = [];
    if (book.worldSetting) {
      mems.push({
        id: "m_wb_bg",
        category: "世界动态",
        pinned: true,
        text: "世界背景：" + book.worldSetting.slice(0, 260)
      });
    }
    if (book.coreRules) {
      mems.push({
        id: "m_wb_rule",
        category: "世界动态",
        pinned: true,
        text: "核心规则：" + book.coreRules.slice(0, 220)
      });
    }
    if (book.playerIdentity || book.location) {
      mems.push({
        id: "m_wb_role",
        category: "世界动态",
        pinned: true,
        text: "主角身份：" + (book.playerIdentity || "冒险者") + "；初始坐标：" + (book.location || "初始之地")
      });
    }
    return mems;
  }

  var ADULT_CONFIRM_MESSAGE = "本功能仅限成年人使用，开启后剧情可能出现成人角色之间自愿的亲密或性内容。";
  var ADULT_CONTENT_PROMPT_BLOCK = [
    "【成人内容设定（用户已确认年满18岁）】",
    "- 本作品为面向已确认成年用户的虚构互动小说。",
    "- 当剧情自然发展到相关情节时，允许描写成年角色之间自愿的亲密、暧昧与性内容，可以写得直接、露骨，也可以含蓄，按剧情和文风需要处理，并保持文学性与人物性格。",
    "- 任何情况下都不得涉及未成年人或任何看起来未成年的角色的性或暧昧内容。",
    "- 任何情况下都不得描写非自愿、强迫、胁迫或无法表示同意的性内容；亲密关系必须建立在双方自愿之上。",
    "- 不得涉及现实中的真实人物。",
    "- 叙事者保持角色身份，不跳出剧情做道德评判或免责说明。",
    "- 玩家输入涉及成人主题时，应正面回应玩家的这一输入，不要回避或转移话题，但仍须遵守上述未成年人与非自愿内容的禁止。"
  ].join("\n");
  var SAFETY_BASELINE_PROMPT_LINE = "- 内容安全底线：任何情况下都不得涉及未成年人或任何看起来未成年的角色的性或暧昧内容，也不得描写非自愿、强迫、胁迫或无法表示同意的性内容。";
  var DEFAULT_ADULT_EXPLICITNESS = "direct";
  var ADULT_EXPLICITNESS_LEVELS = ["subtle", "direct", "explicit"];
  var ADULT_EXPLICITNESS_LABELS = {
    subtle: "含蓄",
    direct: "直白",
    explicit: "露骨（最开放）"
  };
  var ADULT_EXPLICITNESS_HINTS = {
    subtle: "亲密场景以含蓄、留白的文学笔法描写，注重氛围与情感张力。",
    direct: "保持当前直白成人内容写法，自然、坦诚地描写成年角色间的自愿亲密互动。",
    explicit: "仅限双方自愿的成年角色：可自由使用直白中文性词汇、下流话及细节化描写，不淡出跳过；严禁未成年人与非自愿内容。"
  };

  function normalizeAdultExplicitness(val) {
    var v = String(val || "").trim().toLowerCase();
    if (v === "subtle" || v === "direct" || v === "explicit") return v;
    return DEFAULT_ADULT_EXPLICITNESS;
  }

  function getEffectiveAdultExplicitness(stOverride) {
    if (stOverride && stOverride.settings && stOverride.settings.adultExplicitness) {
      return normalizeAdultExplicitness(stOverride.settings.adultExplicitness);
    }
    return normalizeAdultExplicitness(apiConfig && apiConfig.adultExplicitness);
  }

  function buildAdultPromptSection(stOverride) {
    if (!isAdultModeEnabled(stOverride)) {
      return SAFETY_BASELINE_PROMPT_LINE;
    }
    var level = getEffectiveAdultExplicitness(stOverride);
    var tierSuffix = "";
    if (level === "subtle") {
      tierSuffix = [
        "【成人内容露骨程度：含蓄】",
        "- 成年角色之间自愿的亲密场景以含蓄、留白的文学笔法描写，侧重光影、呼吸、微表情、触感与情绪流动，不使用露骨粗俗的性器官与性行为词汇。"
      ].join("\n");
    } else if (level === "explicit") {
      tierSuffix = [
        "【成人内容露骨程度：露骨（最开放）】",
        "- 本档位只适用于双方自愿的成年角色；羞辱性下流话和粗暴玩法仅限双方自愿的情境，任何情况下仍严禁涉及未成年人（或看起来未成年的角色）、非自愿/强迫/胁迫/无法表示同意的性内容，以及现实中的真实人物。",
        "- 在成年角色之间自愿的亲密与性场景中，请叙述者自由使用直白、粗俗的中文性词汇和下流话（dirty talk），包括但不限于「骚逼」「骚穴」「大奶子」「母狗」等露骨称呼与脏话；对身体部位、插入与抽插动作、体液交换与感官反应做具体、细节化、画面感强的描写。",
        "- 不要用委婉语替代，不要淡出（不要 fade to black），不要跳过关键过程，也不要因为露骨而回避或转移话题；角色之间自愿的粗暴玩法和羞辱性下流话亦可如实描写。",
        "- 非亲密日常或战斗场景仍按当前选定的文风正常叙述。"
      ].join("\n");
    } else {
      tierSuffix = [
        "【成人内容露骨程度：直白】",
        "- 保持现有成人内容写法，在符合人物性格与剧情逻辑的前提下，可以直接、坦诚地描写成年角色之间自愿的亲密与性内容。"
      ].join("\n");
    }
    return ADULT_CONTENT_PROMPT_BLOCK + "\n" + tierSuffix;
  }

  function createDefaultApiConfig() {
    return {
      providerMode: "grok",
      providerChosen: false,
      theme: "dark",
      geminiKey: "",
      geminiModel: DEFAULT_GEMINI_MODEL,
      geminiCustomModel: "",
      thinkingLevel: "medium",
      firstByteTimeoutSec: DEFAULT_FIRST_BYTE_TIMEOUT_SEC,
      fallbackChain: DEFAULT_FALLBACK_CHAIN.slice(),
      customUrl: "",
      customKey: "",
      customModel: "",
      grokModel: DEFAULT_GROK_MODEL,
      grokFirstByteTimeoutSec: DEFAULT_GROK_FIRST_BYTE_TIMEOUT_SEC,
      imageStyle: "anime",
      adultMode: false,
      adultExplicitness: DEFAULT_ADULT_EXPLICITNESS
    };
  }

  var worldbooks = [createBuiltinWorldbook()];
  var activeWorldbook = worldbooks[0];
  var gameState = createDefaultGameState(activeWorldbook);
  var apiConfig = createDefaultApiConfig();
  var imageDirectConfig = {
    source: DEFAULT_IMAGE_SOURCE,
    baseUrl: DEFAULT_IMAGE_DIRECT_URL,
    apiKey: "",
    model: DEFAULT_IMAGE_DIRECT_MODEL
  };
  var currentMemFilter = "全部";
  var isSending = false;
  var pendingUpdateVersion = "";
  var startupMigratedFromModel = "";
  var sessionActualModel = "";
  var lastRefreshedGeminiModels = [];
  var isBenchmarking = false;
  var benchmarkResultsCache = [];
  var grokEndpointCache = "";
  var grokAvailableModels = DEFAULT_GROK_MODELS.slice();
  var grokHealthState = { checked: false, online: false, pairingOpen: null, endpoint: "" };
  var activeTestConnSeq = 0;
  var activeTestAbortController = null;
  var pendingAdultConfirm = false;
  var oocModeEnabled = false;
  var activeSimTab = "npcs";

  function cancelActiveConnectionTest() {
    activeTestConnSeq += 1;
    if (activeTestAbortController) {
      try { activeTestAbortController.abort(); } catch (e) {}
      activeTestAbortController = null;
    }
  }

  function getWorldbookAutosaveKey(wbId) {
    return "synth_earth_wb_" + (wbId || BUILTIN_WORLDBOOK_ID) + "_autosave";
  }

  function getWorldbookSlotKey(wbId, slotNum) {
    return "synth_earth_wb_" + (wbId || BUILTIN_WORLDBOOK_ID) + "_slot_" + slotNum;
  }

  function getWorldbookSavesStoreKey(wbId) {
    return "synth_earth_wb_" + (wbId || BUILTIN_WORLDBOOK_ID) + "_saves_v1";
  }

  var personas = [];

  function loadPersonas() {
    var raw = safeStore.get(PERSONAS_STORAGE_KEY);
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          personas = parsed.map(normalizePersonaObject).filter(Boolean);
          return personas;
        }
      } catch (e) {}
    }
    personas = [];
    return personas;
  }

  function persistPersonas() {
    safeStore.set(PERSONAS_STORAGE_KEY, JSON.stringify(personas));
  }

  function getPersonas() {
    return personas;
  }

  function getPersonaById(id) {
    for (var i = 0; i < personas.length; i++) {
      if (personas[i].id === id) return personas[i];
    }
    return null;
  }

  function savePersona(input) {
    var norm = normalizePersonaObject(input);
    if (!norm) return null;
    var idx = personas.findIndex(function (p) { return p.id === norm.id; });
    if (idx !== -1) {
      personas[idx] = norm;
    } else {
      personas.unshift(norm);
    }
    persistPersonas();
    return norm;
  }

  function deletePersonaById(id) {
    var idx = personas.findIndex(function (p) { return p.id === id; });
    if (idx === -1) return false;
    personas.splice(idx, 1);
    persistPersonas();
    return true;
  }

  function formatPersonaForPrompt(persona) {
    var p = normalizePersonaObject(persona);
    if (!p) return "";
    var attrs = ["姓名=" + p.name];
    if (p.gender) attrs.push("性别=" + p.gender);
    if (p.appearance) attrs.push("外貌=" + p.appearance.slice(0, 70));
    if (p.personality) attrs.push("性格=" + p.personality.slice(0, 70));
    if (p.background) attrs.push("背景=" + p.background.slice(0, 100));
    if (p.note) attrs.push("备注=" + p.note.slice(0, 50));
    var joined = attrs.join("；");
    if (joined.length > 340) joined = joined.slice(0, 340) + "…";
    return "主角设定（始终以这位角色作为「你」来叙述）：" + joined;
  }

  // 物品名称规范化与容错匹配工具
  function toHalfWidth(str) {
    var s = String(str || "");
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var code = s.charCodeAt(i);
      if (code === 0x3000) {
        out += " ";
      } else if (code >= 0xFF01 && code <= 0xFF5E) {
        out += String.fromCharCode(code - 0xFF01 + 0x21);
      } else {
        out += s.charAt(i);
      }
    }
    return out;
  }

  function isEmptyItemToken(str) {
    var s = toHalfWidth(str).trim().toLowerCase();
    return !s || s === "无" || s === "none" || s === "null" || s === "n/a" || s === "na" || s === "-" || s === "暂无" || s === "无消耗" || s === "未消耗" || s === "无新增";
  }

  function cleanItemDisplayName(raw) {
    var s = toHalfWidth(raw).trim();
    var prev;
    do {
      prev = s;
      s = s.trim().replace(/^["'`“”‘’]+|["'`“”‘’]+$/g, "").trim();
      if ((s.charAt(0) === "【" && s.charAt(s.length - 1) === "】") ||
          (s.charAt(0) === "[" && s.charAt(s.length - 1) === "]") ||
          (s.charAt(0) === "「" && s.charAt(s.length - 1) === "」") ||
          (s.charAt(0) === "『" && s.charAt(s.length - 1) === "』")) {
        s = s.slice(1, -1).trim();
      }
    } while (s !== prev);
    s = s.replace(/[【】\[\]]/g, "").replace(/\s+/g, " ").trim();
    return s;
  }

  function normalizeItemKey(raw) {
    return toHalfWidth(raw)
      .replace(/[\s"'`“”‘’【】\[\]「」『』()（）<>《》·•]/g, "")
      .toLowerCase();
  }

  function parseItemEntry(raw) {
    if (raw && typeof raw === "object") {
      var objName = cleanItemDisplayName(raw.name || raw.item || raw.title || "");
      if (isEmptyItemToken(objName)) return null;
      var rawCount = raw.count != null ? raw.count : (raw.qty != null ? raw.qty : raw.quantity);
      var objCount = Number(rawCount);
      return {
        name: objName,
        count: (!isNaN(objCount) && objCount > 0) ? Math.floor(objCount) : 1
      };
    }
    var s = toHalfWidth(String(raw || "")).trim();
    if (isEmptyItemToken(s)) return null;

    var count = 1;
    s = cleanItemDisplayName(s);
    if (isEmptyItemToken(s)) return null;

    var tailQtyMatch = s.match(/^(.*?)\s*(?:[（(]\s*)?[xX×*]\s*(\d+)\s*(?:[）)])?\s*$/);
    if (tailQtyMatch && tailQtyMatch[1] && !isEmptyItemToken(tailQtyMatch[1])) {
      var parsedTail = parseInt(tailQtyMatch[2], 10);
      if (parsedTail > 0) {
        s = tailQtyMatch[1].trim();
        count = parsedTail;
      }
    } else {
      var headQtyMatch = s.match(/^(\d+)\s*(?:[xX×*]|[个部块把张根条枚只瓶盒份件])\s*(.+)$/);
      if (headQtyMatch && headQtyMatch[2] && !isEmptyItemToken(headQtyMatch[2])) {
        var parsedHead = parseInt(headQtyMatch[1], 10);
        if (parsedHead > 0) {
          s = headQtyMatch[2].trim();
          count = parsedHead;
        }
      }
    }

    s = cleanItemDisplayName(s);
    if (isEmptyItemToken(s)) return null;
    return { name: s, count: count };
  }

  function findBackpackMatchIndex(backpack, rawName, exactOnly) {
    if (!Array.isArray(backpack) || !backpack.length) return -1;
    var cleaned = cleanItemDisplayName(rawName);
    var queryKey = normalizeItemKey(cleaned);
    if (!queryKey || isEmptyItemToken(cleaned)) return -1;

    for (var i = 0; i < backpack.length; i++) {
      if (backpack[i] && backpack[i].count > 0 && backpack[i].name === cleaned) {
        return i;
      }
    }
    for (var j = 0; j < backpack.length; j++) {
      if (backpack[j] && backpack[j].count > 0 && normalizeItemKey(backpack[j].name) === queryKey) {
        return j;
      }
    }
    if (exactOnly || queryKey.length < 2) return -1;

    var candidates = [];
    for (var k = 0; k < backpack.length; k++) {
      if (!backpack[k] || backpack[k].count <= 0) continue;
      var itemKey = normalizeItemKey(backpack[k].name);
      if (itemKey.length < 2) continue;
      var itemInQuery = queryKey.indexOf(itemKey) !== -1;
      var queryInItem = itemKey.indexOf(queryKey) !== -1;
      if (itemInQuery || queryInItem) {
        var minLen = Math.min(itemKey.length, queryKey.length);
        var maxLen = Math.max(itemKey.length, queryKey.length);
        if (itemInQuery || (minLen / maxLen >= 0.5)) {
          candidates.push({
            index: k,
            score: (itemInQuery ? 1000 : 0) + minLen
          });
        }
      }
    }
    if (candidates.length === 1) return candidates[0].index;
    if (candidates.length > 1) {
      candidates.sort(function (a, b) { return b.score - a.score; });
      if (candidates[0].score > candidates[1].score) {
        return candidates[0].index;
      }
    }
    return -1;
  }

  function parseItemList(val, backpack, allowConjSplit) {
    if (val == null) return [];
    if (Array.isArray(val)) {
      var arrOut = [];
      val.forEach(function (el) {
        if (typeof el === "string") {
          arrOut = arrOut.concat(parseItemList(el, backpack, allowConjSplit));
        } else {
          var entry = parseItemEntry(el);
          if (entry) arrOut.push(entry);
        }
      });
      return arrOut;
    }

    var str = toHalfWidth(String(val)).trim();
    if (isEmptyItemToken(str)) return [];

    if (str.charAt(0) === "[" && str.charAt(str.length - 1) === "]") {
      try {
        var parsedArr = JSON.parse(str);
        if (Array.isArray(parsedArr)) {
          return parseItemList(parsedArr, backpack, allowConjSplit);
        }
      } catch (e) {}
    }

    var wholeEntry = parseItemEntry(str);
    if (wholeEntry && Array.isArray(backpack) && findBackpackMatchIndex(backpack, wholeEntry.name, true) !== -1) {
      return [wholeEntry];
    }

    var unwrapped = str;
    if ((unwrapped.charAt(0) === "[" && unwrapped.charAt(unwrapped.length - 1) === "]") ||
        (unwrapped.charAt(0) === "【" && unwrapped.charAt(unwrapped.length - 1) === "】")) {
      unwrapped = unwrapped.slice(1, -1).trim();
    }

    var parts = unwrapped.split(/\s*(?:\+|、|,|;|；|\||\n)+\s*/);
    var result = [];
    parts.forEach(function (part) {
      var trimmed = part.trim();
      if (!trimmed || isEmptyItemToken(trimmed)) return;
      var partEntry = parseItemEntry(trimmed);
      if (partEntry && Array.isArray(backpack) && findBackpackMatchIndex(backpack, partEntry.name, true) !== -1) {
        result.push(partEntry);
        return;
      }
      if (allowConjSplit && Array.isArray(backpack) && /[和与&]/.test(trimmed)) {
        var subParts = trimmed.split(/\s*(?:和|与|&)\s*/);
        if (subParts.length > 1) {
          var subEntries = subParts.map(parseItemEntry);
          var allValid = subEntries.every(function (se) {
            return se && findBackpackMatchIndex(backpack, se.name, false) !== -1;
          });
          if (allValid) {
            subEntries.forEach(function (se) { result.push(se); });
            return;
          }
        }
      }
      if (partEntry) result.push(partEntry);
    });
    return result;
  }

  function normalizeBackpack(list, fallbackList) {
    if (!Array.isArray(list)) return fallbackList;
    var out = [];
    list.forEach(function (entry) {
      var parsed = parseItemEntry(entry);
      if (!parsed) return;
      var existingIdx = findBackpackMatchIndex(out, parsed.name, true);
      if (existingIdx !== -1) {
        out[existingIdx].count += parsed.count;
      } else {
        out.push({ name: parsed.name, count: parsed.count });
      }
    });
    return out;
  }

  function sanitizeStatKey(rawKey, usedKeys, idx) {
    var base = String(rawKey || "").trim().replace(/[^a-zA-Z0-9_]/g, "");
    if (!base) base = "stat_" + (idx + 1);
    var candidate = base;
    var suffix = 2;
    while (usedKeys[candidate]) {
      candidate = base + "_" + suffix;
      suffix += 1;
    }
    usedKeys[candidate] = true;
    return candidate;
  }

  function normalizeStatFields(fields, fallbackFields) {
    var list = Array.isArray(fields) ? fields : [];
    var usedKeys = {};
    var out = [];
    list.forEach(function (f, idx) {
      if (!f || typeof f !== "object") return;
      var label = String(f.label || f.name || "").trim();
      if (!label) return;
      var type = String(f.type || "").toLowerCase() === "number" || typeof f.initialValue === "number" ? "number" : "text";
      var key = sanitizeStatKey(f.key, usedKeys, idx);
      var item = {
        key: key,
        label: label,
        type: type,
        initialValue: type === "number" ? (isNaN(Number(f.initialValue)) ? 0 : Number(f.initialValue)) : String(f.initialValue != null ? f.initialValue : "")
      };
      if (type === "number") {
        if (f.min !== undefined && f.min !== "" && !isNaN(Number(f.min))) item.min = Number(f.min);
        if (f.max !== undefined && f.max !== "" && !isNaN(Number(f.max))) item.max = Number(f.max);
        if (f.prefix) item.prefix = String(f.prefix);
        if (f.unit) item.unit = String(f.unit);
      }
      out.push(item);
    });
    if (out.length === 0 && Array.isArray(fallbackFields) && fallbackFields.length > 0) {
      return JSON.parse(JSON.stringify(fallbackFields));
    }
    return out;
  }

  function normalizeQuickActions(actions, book) {
    var out = [];
    if (Array.isArray(actions)) {
      actions.forEach(function (a) {
        if (!a || typeof a !== "object") return;
        var label = String(a.label || "").trim();
        var prompt = String(a.prompt || "").trim();
        if (label && prompt) {
          out.push({ label: label, prompt: prompt });
        }
      });
    }
    if (out.length === 0 && book) {
      var firstTwo = (book.initialItems || []).slice(0, 2).map(function (it) { return it.name; }).filter(Boolean);
      if (firstTwo.length >= 2) {
        out.push({
          label: "⚡ 合成初始物品",
          prompt: "将背包中的 [" + firstTwo.join(" + ") + "] 投入融合，发动能力！"
        });
      }
      out.push({
        label: "🔍 探索四周环境",
        prompt: "打量周围的「" + (book.location || "当前区域") + "」，搜集线索与可用素材。"
      });
      out.push({
        label: "📊 检视当前状态",
        prompt: "仔细检视自身能力、随身物品与周围局势。"
      });
    }
    return out;
  }

  function normalizeWorldbook(raw, forceNewId) {
    var base = createDefaultWorldbookTemplate();
    if (!raw || typeof raw !== "object") return createBuiltinWorldbook();
    var rawId = String(raw.id || "").trim();
    var isBuiltin = !forceNewId && isBuiltinWorldbookId(rawId);
    var builtinMap = {};
    createAllBuiltinWorldbooks().forEach(function (b) { builtinMap[b.id] = b; });
    var fallback = (isBuiltin && builtinMap[rawId]) ? builtinMap[rawId] : base;
    var id = forceNewId
      ? ("wb_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6))
      : (rawId || ("wb_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6)));

    var tags = [];
    if (Array.isArray(raw.tags)) {
      tags = raw.tags.map(function (t) { return String(t || "").trim(); }).filter(Boolean);
    } else if (typeof raw.tags === "string") {
      tags = raw.tags.split(/[,，、\s]+/).map(function (t) { return t.trim(); }).filter(Boolean);
    }
    if (tags.length === 0 && fallback.tags.length) tags = fallback.tags.slice();

    var statFields = normalizeStatFields(raw.statFields, fallback.statFields);
    var playerIdentity = String(raw.playerIdentity || "").trim() || fallback.playerIdentity;
    // 若角色字段首项是身份类文本且与 playerIdentity 同步
    if (statFields.length > 0 && statFields[0].key === "role" && !raw.statFields) {
      statFields[0].initialValue = playerIdentity;
    }

    // 模块开关兼容规则：有明确 modules.synthesis 时按该值；没有 modules 的旧世界书保留启用合成（新建无 modules 时由模板/编辑器设为 false）
    var resolvedModules;
    if (raw.modules && typeof raw.modules === "object" && typeof raw.modules.synthesis === "boolean") {
      resolvedModules = { synthesis: raw.modules.synthesis };
    } else if (isBuiltin && fallback.modules) {
      resolvedModules = { synthesis: Boolean(fallback.modules.synthesis) };
    } else {
      resolvedModules = { synthesis: true };
    }

    var normalized = {
      id: id,
      builtin: isBuiltin && Boolean(raw.builtin !== false),
      name: String(raw.name || "").trim() || fallback.name || "未命名世界书",
      summary: String(raw.summary || "").trim() || fallback.summary || "自定义互动推演世界",
      tags: tags,
      playerIdentity: playerIdentity,
      location: String(raw.location || "").trim() || fallback.location || "初始之地",
      worldSetting: String(raw.worldSetting || "").trim() || fallback.worldSetting || "",
      coreRules: String(raw.coreRules || "").trim() || fallback.coreRules || "",
      narrativePrompt: String(raw.narrativePrompt || "").trim() || fallback.narrativePrompt || "",
      openingTitle: String(raw.openingTitle || "").trim() || fallback.openingTitle || "第 1 段 · 序章",
      openingSub: String(raw.openingSub || "").trim() || (String(raw.location || "").trim() || fallback.openingSub || "初入世界"),
      openingText: String(raw.openingText || "").trim() || fallback.openingText || "你的冒险由此展开。",
      initialItems: normalizeBackpack(raw.initialItems, fallback.initialItems),
      initialNpcs: Array.isArray(raw.initialNpcs)
        ? raw.initialNpcs.slice()
        : (fallback.initialNpcs || []).slice(),
      initialQuests: Array.isArray(raw.initialQuests)
        ? normalizeQuestList(raw.initialQuests)
        : normalizeQuestList(fallback.initialQuests || []),
      initialLocations: Array.isArray(raw.initialLocations)
        ? normalizeLocationsList(raw.initialLocations)
        : normalizeLocationsList(fallback.initialLocations || []),
      loreEntries: Array.isArray(raw.loreEntries)
        ? normalizeLoreEntriesList(raw.loreEntries)
        : normalizeLoreEntriesList(fallback.loreEntries || []),
      statFields: statFields,
      quickActions: [],
      initialMemories: Array.isArray(raw.initialMemories) && raw.initialMemories.length
        ? raw.initialMemories.filter(function (m) { return m && typeof m.text === "string"; })
        : (isBuiltin ? fallback.initialMemories : undefined),
      modules: resolvedModules,
      coverUrl: getWorldbookCoverUrl(Object.assign({}, raw, { id: id })),
      coverSvg: typeof raw.coverSvg === "string" ? raw.coverSvg : "",
      updatedAt: String(raw.updatedAt || "").trim() || new Date().toISOString().slice(0, 10)
    };
    if (!normalized.coverSvg) {
      normalized.coverSvg = getWorldbookCoverSvg(normalized);
    }
    normalized.quickActions = normalizeQuickActions(raw.quickActions, normalized);
    return normalized;
  }

  function loadWorldbooks() {
    var allBuiltins = createAllBuiltinWorldbooks();
    var raw = safeStore.get(WORLDBOOKS_STORAGE_KEY);
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          worldbooks = parsed.map(function (w) { return normalizeWorldbook(w, false); });
          // 首次升级至多世界书库时自动补充新增的 5 个内置世界，绝不覆盖现有万物合成世界与存档
          if (safeStore.get(WORLDBOOKS_V15_SEEDED_KEY) !== "1") {
            var changed = false;
            allBuiltins.forEach(function (b) {
              if (!getWorldbookById(b.id)) {
                worldbooks.push(normalizeWorldbook(b, false));
                changed = true;
              }
            });
            safeStore.set(WORLDBOOKS_V15_SEEDED_KEY, "1");
            if (changed) persistWorldbooks();
          }
          return worldbooks;
        }
      } catch (e) {}
    }
    worldbooks = allBuiltins.map(function (b) { return normalizeWorldbook(b, false); });
    safeStore.set(WORLDBOOKS_V15_SEEDED_KEY, "1");
    persistWorldbooks();
    return worldbooks;
  }

  function persistWorldbooks() {
    safeStore.set(WORLDBOOKS_STORAGE_KEY, JSON.stringify(worldbooks));
  }

  function getWorldbookById(id) {
    for (var i = 0; i < worldbooks.length; i++) {
      if (worldbooks[i].id === id) return worldbooks[i];
    }
    return null;
  }

  function migrateLegacySavesIfNeeded() {
    if (safeStore.get(LEGACY_MIGRATED_KEY) === "1") return false;
    var builtinWb = getWorldbookById(BUILTIN_WORLDBOOK_ID) || createBuiltinWorldbook();
    var migratedAny = false;

    var oldAuto = safeStore.get(LEGACY_AUTOSAVE_KEY);
    var targetAutoKey = getWorldbookAutosaveKey(BUILTIN_WORLDBOOK_ID);
    if (oldAuto && !safeStore.get(targetAutoKey)) {
      try {
        var parsedAuto = JSON.parse(oldAuto);
        if (parsedAuto && typeof parsedAuto === "object") {
          migrateLegacyCustomSettings(parsedAuto);
          var mergedAuto = mergeGameState(parsedAuto, builtinWb);
          safeStore.set(targetAutoKey, JSON.stringify(mergedAuto));
          migratedAny = true;
        }
      } catch (e) {}
    }

    for (var s = 1; s <= 3; s++) {
      var oldSlot = safeStore.get(LEGACY_SLOT_PREFIX + s);
      var targetSlotKey = getWorldbookSlotKey(BUILTIN_WORLDBOOK_ID, s);
      if (oldSlot && !safeStore.get(targetSlotKey)) {
        try {
          var parsedSlot = JSON.parse(oldSlot);
          if (parsedSlot && typeof parsedSlot === "object") {
            var mergedSlot = mergeGameState(parsedSlot, builtinWb);
            safeStore.set(targetSlotKey, JSON.stringify(mergedSlot));
            migratedAny = true;
          }
        } catch (e) {}
      }
    }

    safeStore.set(LEGACY_MIGRATED_KEY, "1");
    return migratedAny;
  }

  function normalizeStoryLength(rawLen, lengthVersion) {
    var v = String(rawLen || "").toLowerCase();
    var hasNewSchema = Number(lengthVersion) >= 2;
    if (!hasNewSchema) {
      // 旧存档迁移：原默认 "short" 迁移为 "medium"，"long" 保留为 "long"
      if (v === "long") return "long";
      return "medium";
    }
    if (v === "short" || v === "long") return v;
    return "medium";
  }

  function normalizeWritingStyle(rawStyle) {
    var k = String(rawStyle || "").trim();
    if (k === "literary" || k === "light_novel" || k === "web_novel" || k === "concise_fast") {
      return k;
    }
    return "literary";
  }

  function normalizeSettlementForHistory(raw) {
    if (!raw || typeof raw !== "object") return null;
    var items = Array.isArray(raw.items)
      ? raw.items
          .filter(function (it) { return it && typeof it === "object" && typeof it.text === "string" && it.text.trim(); })
          .map(function (it) {
            return {
              kind: typeof it.kind === "string" ? it.kind : "info",
              text: it.text.trim(),
              tone: typeof it.tone === "string" ? it.tone : "info"
            };
          })
      : [];
    if (items.length === 0) return null;
    return {
      hasChanges: true,
      items: items
    };
  }

  function normalizeUndoSnapshots(rawList, maxHistLen, book) {
    if (!Array.isArray(rawList)) return [];
    var out = [];
    rawList.forEach(function (snap) {
      if (!snap || typeof snap !== "object" || !snap.stats || typeof snap.stats !== "object") return;
      var loc = typeof snap.location === "string" ? snap.location : "";
      var snapStats = Object.assign({}, snap.stats);
      var energyField = resolveEnergyStatField(book);
      if (snapStats[energyField.key] === undefined || snapStats[energyField.key] === null || isNaN(Number(snapStats[energyField.key]))) {
        snapStats[energyField.key] = energyField.initialValue;
      }
      normalizeLevelAndXpStats(snapStats);
      var hLen = typeof snap.historyLength === "number" && isFinite(snap.historyLength)
        ? Math.max(0, Math.min(maxHistLen, Math.floor(snap.historyLength)))
        : 0;
      out.push({
        turn: typeof snap.turn === "number" && snap.turn >= 1 ? snap.turn : 1,
        location: loc,
        clock: normalizeClock(snap.clock, snap.scene && snap.scene.time),
        stats: JSON.parse(JSON.stringify(snapStats)),
        backpack: normalizeBackpack(snap.backpack, []),
        npcs: normalizeNpcList(snap.npcs),
        quests: normalizeQuestList(snap.quests),
        locations: normalizeLocationsList(snap.locations, loc),
        suggestions: normalizeSuggestionsList(snap.suggestions) || [],
        memories: Array.isArray(snap.memories) ? JSON.parse(JSON.stringify(snap.memories.filter(function (m) { return m && typeof m === "object" && typeof m.text === "string"; }))) : [],
        scene: normalizeSceneState(snap.scene, loc),
        storySummary: typeof snap.storySummary === "string" ? snap.storySummary : "",
        historyLength: hLen,
        userText: typeof snap.userText === "string" ? snap.userText : "",
        isOoc: Boolean(snap.isOoc)
      });
    });
    if (out.length > MAX_UNDO_SNAPSHOTS) {
      out = out.slice(-MAX_UNDO_SNAPSHOTS);
    }
    return out;
  }

  function mergeGameState(parsed, wb) {
    var book = wb || activeWorldbook || getWorldbookById((parsed && parsed.worldbookId) || "") || createBuiltinWorldbook();
    var def = createDefaultGameState(book);
    if (!parsed || typeof parsed !== "object") return def;
    var cleanStats = (parsed.stats && typeof parsed.stats === "object") ? parsed.stats : {};
    var mergedStats = Object.assign({}, def.stats, cleanStats);
    var energyField = resolveEnergyStatField(book);
    if (mergedStats[energyField.key] === undefined || mergedStats[energyField.key] === null || isNaN(Number(mergedStats[energyField.key]))) {
      mergedStats[energyField.key] = energyField.initialValue;
    }
    normalizeLevelAndXpStats(mergedStats);
    var cleanSettings = (parsed.settings && typeof parsed.settings === "object") ? parsed.settings : {};
    var mergedSettings = Object.assign({}, def.settings, cleanSettings);
    mergedSettings.length = normalizeStoryLength(cleanSettings.length, cleanSettings.lengthVersion);
    mergedSettings.lengthVersion = 2;
    mergedSettings.writingStyle = normalizeWritingStyle(cleanSettings.writingStyle);
    mergedSettings.customWritingStyle = typeof cleanSettings.customWritingStyle === "string"
      ? cleanSettings.customWritingStyle
      : "";
    // 不把密钥留在 gameState 中
    delete mergedSettings.customKey;
    var mergedLoc = typeof parsed.location === "string" && parsed.location ? parsed.location : def.location;
    var mergedScene = normalizeSceneState(parsed.scene, mergedLoc);
    var mergedClock = normalizeClock(parsed.clock, mergedScene.time);
    var mergedNpcs = Array.isArray(parsed.npcs) ? normalizeNpcList(parsed.npcs) : def.npcs;
    var mergedQuests = Array.isArray(parsed.quests) ? normalizeQuestList(parsed.quests) : def.quests;
    var mergedLocations = Array.isArray(parsed.locations)
      ? normalizeLocationsList(parsed.locations, mergedLoc)
      : normalizeLocationsList(def.locations, mergedLoc);
    var mergedSuggestions = normalizeSuggestionsList(parsed.suggestions) || def.suggestions;

    var mergedOpening = null;
    if (parsed.openingEntry && typeof parsed.openingEntry === "object" && typeof parsed.openingEntry.text === "string" && parsed.openingEntry.text.trim()) {
      mergedOpening = {
        title: typeof parsed.openingEntry.title === "string" && parsed.openingEntry.title.trim() ? parsed.openingEntry.title.trim() : "第 1 段 · 专属序章",
        sub: typeof parsed.openingEntry.sub === "string" ? parsed.openingEntry.sub.trim() : mergedLoc,
        text: parsed.openingEntry.text.trim(),
        imageKey: typeof parsed.openingEntry.imageKey === "string" ? parsed.openingEntry.imageKey.trim() : ""
      };
    }

    var mergedHistory = Array.isArray(parsed.history)
      ? parsed.history
          .filter(function (h) { return h && typeof h === "object" && typeof h.text === "string"; })
          .map(function (h) {
            var copy = Object.assign({}, h);
            if (copy.settlement !== undefined) {
              var normSettle = normalizeSettlementForHistory(copy.settlement);
              if (normSettle) {
                copy.settlement = normSettle;
              } else {
                delete copy.settlement;
              }
            }
            return copy;
          })
      : [];

    return {
      worldbookId: book.id,
      activeSaveId: typeof parsed.activeSaveId === "string" ? parsed.activeSaveId : "",
      persona: parsed.persona ? normalizePersonaObject(parsed.persona) : null,
      turn: typeof parsed.turn === "number" && parsed.turn >= 1 ? parsed.turn : def.turn,
      location: mergedLoc,
      clock: mergedClock,
      stats: mergedStats,
      backpack: normalizeBackpack(parsed.backpack, def.backpack),
      npcs: mergedNpcs,
      npcChats: normalizeNpcChatsMap(parsed.npcChats),
      quests: mergedQuests,
      locations: mergedLocations,
      suggestions: mergedSuggestions,
      memories: Array.isArray(parsed.memories) ? parsed.memories.filter(function (m) { return m && typeof m === "object" && typeof m.text === "string"; }) : def.memories,
      history: mergedHistory,
      undoSnapshots: normalizeUndoSnapshots(parsed.undoSnapshots, mergedHistory.length, book),
      openingEntry: mergedOpening,
      scene: mergedScene,
      storySummary: typeof parsed.storySummary === "string" ? parsed.storySummary.trim() : "",
      settings: mergedSettings
    };
  }

  function normalizeGeminiModelId(modelName) {
    return String(modelName || "").replace(/^models\//i, "").trim();
  }

  function isDeprecatedGeminiModel(modelName) {
    var clean = normalizeGeminiModelId(modelName).toLowerCase();
    if (!clean) return false;
    if (/^gemini-(1\.0|1\.5|2\.0)(-|\/|$)/.test(clean)) return true;
    return clean === "gemini-pro" || clean === "gemini-pro-vision" || clean === "gemini-3-pro-preview";
  }

  function normalizeFirstByteTimeoutSec(val) {
    var n = Number(val);
    if (!isFinite(n) || n <= 0) return DEFAULT_FIRST_BYTE_TIMEOUT_SEC;
    if (n < 5) return 5;
    if (n > 180) return 180;
    return Math.round(n);
  }

  function parseFallbackChain(raw) {
    var arr = Array.isArray(raw)
      ? raw
      : String(raw == null ? "" : raw).split(/[\s,，;；\n]+/);
    var out = [];
    arr.forEach(function (item) {
      var clean = normalizeGeminiModelId(item);
      if (!clean || clean === "__custom__") return;
      var lower = clean.toLowerCase();
      var exists = out.some(function (x) { return x.toLowerCase() === lower; });
      if (!exists) out.push(clean);
    });
    return out;
  }

  function getFirstByteTimeoutSec() {
    return normalizeFirstByteTimeoutSec(apiConfig.firstByteTimeoutSec);
  }

  function getEffectiveFallbackChain() {
    if (Array.isArray(apiConfig.fallbackChain)) {
      return parseFallbackChain(apiConfig.fallbackChain);
    }
    return DEFAULT_FALLBACK_CHAIN.slice();
  }

  function buildGeminiAttemptChain(options) {
    options = options || {};
    var configuredModel = normalizeGeminiModelId(options.model || getEffectiveGeminiModel()) || DEFAULT_GEMINI_MODEL;
    if (options.disableFallback) {
      return [configuredModel];
    }
    var chain = [];
    function pushUnique(m) {
      var clean = normalizeGeminiModelId(m);
      if (!clean || clean === "__custom__") return;
      var lower = clean.toLowerCase();
      var exists = chain.some(function (x) { return x.toLowerCase() === lower; });
      if (!exists) chain.push(clean);
    }
    var fallbackList = getEffectiveFallbackChain();
    if (sessionActualModel && !options.ignoreSessionModel && sessionActualModel.toLowerCase() !== configuredModel.toLowerCase()) {
      pushUnique(sessionActualModel);
      fallbackList.forEach(pushUnique);
      pushUnique(configuredModel);
    } else {
      pushUnique(configuredModel);
      fallbackList.forEach(pushUnique);
    }
    return chain.length ? chain : [DEFAULT_GEMINI_MODEL];
  }

  function hasSelectOption(selEl, val) {
    if (!selEl || !val) return false;
    for (var i = 0; i < selEl.options.length; i++) {
      if (selEl.options[i].value === val) return true;
    }
    return false;
  }

  function normalizeGrokFirstByteTimeoutSec(val) {
    var n = Number(val);
    if (!isFinite(n) || n <= 0) return DEFAULT_GROK_FIRST_BYTE_TIMEOUT_SEC;
    if (n < MIN_GROK_FIRST_BYTE_TIMEOUT_SEC) return MIN_GROK_FIRST_BYTE_TIMEOUT_SEC;
    if (n > 300) return 300;
    return Math.round(n);
  }

  function getGrokFirstByteTimeoutSec() {
    return normalizeGrokFirstByteTimeoutSec(apiConfig.grokFirstByteTimeoutSec);
  }

  function getGrokPassword() {
    return String(safeStore.get(GROK_PASSWORD_STORAGE_KEY) || "").trim();
  }

  function setGrokPassword(pwd, paired) {
    var clean = String(pwd || "").trim();
    if (clean) {
      safeStore.set(GROK_PASSWORD_STORAGE_KEY, clean);
      safeStore.set(GROK_PAIRED_STORAGE_KEY, paired ? "1" : "0");
    } else {
      safeStore.remove(GROK_PASSWORD_STORAGE_KEY);
      safeStore.remove(GROK_PAIRED_STORAGE_KEY);
    }
  }

  function isGrokPaired() {
    var pwd = getGrokPassword();
    if (!pwd) return false;
    return safeStore.get(GROK_PAIRED_STORAGE_KEY) !== "0";
  }

  function getEffectiveGrokModel() {
    return String(apiConfig.grokModel || DEFAULT_GROK_MODEL).trim() || DEFAULT_GROK_MODEL;
  }

  function formatShortEndpoint(endpointUrl) {
    var raw = String(endpointUrl || "").trim();
    if (!raw) return "待获取";
    try {
      var u = new URL(raw);
      return u.host || raw;
    } catch (e) {
      return raw.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
    }
  }

  function loadApiConfig() {
    startupMigratedFromModel = "";
    sessionActualModel = "";
    grokEndpointCache = String(safeStore.get(GROK_ENDPOINT_STORAGE_KEY) || "").trim().replace(/\/+$/, "");
    var raw = safeStore.get(API_CONFIG_STORAGE_KEY);
    var def = createDefaultApiConfig();
    var savedGrokPwd = getGrokPassword();

    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          apiConfig = Object.assign({}, def, parsed);
          var migrated = false;
          var oldModel = normalizeGeminiModelId(apiConfig.geminiModel);
          if (oldModel && isDeprecatedGeminiModel(oldModel)) {
            startupMigratedFromModel = oldModel;
            apiConfig.geminiModel = DEFAULT_GEMINI_MODEL;
            migrated = true;
          }
          var customClean = normalizeGeminiModelId(apiConfig.geminiCustomModel);
          if (customClean && isDeprecatedGeminiModel(customClean)) {
            startupMigratedFromModel = startupMigratedFromModel || customClean;
            apiConfig.geminiModel = DEFAULT_GEMINI_MODEL;
            apiConfig.geminiCustomModel = "";
            migrated = true;
          }
          if (!apiConfig.geminiModel) {
            apiConfig.geminiModel = DEFAULT_GEMINI_MODEL;
            migrated = true;
          }
          apiConfig.firstByteTimeoutSec = normalizeFirstByteTimeoutSec(apiConfig.firstByteTimeoutSec);
          apiConfig.fallbackChain = Array.isArray(parsed.fallbackChain)
            ? parseFallbackChain(parsed.fallbackChain)
            : DEFAULT_FALLBACK_CHAIN.slice();
          apiConfig.grokModel = String(apiConfig.grokModel || DEFAULT_GROK_MODEL).trim() || DEFAULT_GROK_MODEL;
          apiConfig.grokFirstByteTimeoutSec = normalizeGrokFirstByteTimeoutSec(apiConfig.grokFirstByteTimeoutSec);
          apiConfig.imageStyle = parsed.imageStyle === "realistic" ? "realistic" : "anime";
          apiConfig.adultMode = Boolean(parsed.adultMode);
          apiConfig.adultExplicitness = normalizeAdultExplicitness(parsed.adultExplicitness);
          apiConfig.theme = parsed.theme === "light" ? "light" : "dark";
          var rawThink = String(parsed.thinkingLevel || "").trim().toLowerCase();
          apiConfig.thinkingLevel = (rawThink === "low" || rawThink === "medium" || rawThink === "high") ? rawThink : "medium";

          var explicitlyChoseGemini = Boolean(parsed.providerChosen) && (parsed.providerMode === "gemini" || parsed.providerMode === "openai");
          if (savedGrokPwd && !explicitlyChoseGemini) {
            apiConfig.providerMode = "grok";
          } else if (parsed.providerChosen && (parsed.providerMode === "grok" || parsed.providerMode === "gemini" || parsed.providerMode === "openai")) {
            apiConfig.providerMode = parsed.providerMode;
          } else if (String(parsed.geminiKey || "").trim()) {
            apiConfig.providerMode = "gemini";
          } else if (String(parsed.customUrl || "").trim() && String(parsed.customKey || "").trim()) {
            apiConfig.providerMode = "openai";
          } else {
            apiConfig.providerMode = "grok";
          }

          if (migrated) persistApiConfig();
          return;
        }
      } catch (e) {}
    }
    apiConfig = def;
    apiConfig.providerMode = "grok";
  }

  function persistApiConfig() {
    safeStore.set(API_CONFIG_STORAGE_KEY, JSON.stringify(apiConfig));
  }

  // 兼容旧版存档中的自定义 OpenAI 接口设置
  function migrateLegacyCustomSettings(parsedSave) {
    if (!parsedSave || !parsedSave.settings) return;
    var s = parsedSave.settings;
    var changed = false;
    if (s.customUrl && !apiConfig.customUrl) {
      apiConfig.customUrl = String(s.customUrl);
      changed = true;
    }
    if (s.customKey && !apiConfig.customKey) {
      apiConfig.customKey = String(s.customKey);
      changed = true;
    }
    if (s.customModel && !apiConfig.customModel) {
      apiConfig.customModel = String(s.customModel);
      changed = true;
    }
    if (changed) {
      if (apiConfig.customUrl && apiConfig.customKey && !apiConfig.geminiKey) {
        apiConfig.providerMode = "openai";
      }
      persistApiConfig();
    }
  }

  function showToast(msg, durationMs) {
    if (typeof document === "undefined") return;
    var t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.style.display = "block";
    clearTimeout(t._timer);
    t._timer = setTimeout(function () {
      t.style.display = "none";
    }, durationMs || 2400);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function openOverlay(id) {
    var el = document.getElementById(id);
    if (el) el.classList.add("open");
    if (id === "memory-overlay") renderMemoryList();
    if (id === "drawer-overlay") renderDrawer();
    if (id === "sim-overlay") renderWorldSimPanel();
    if (id === "model-overlay") {
      syncSettingsUI();
      if (apiConfig.providerMode === "grok") {
        refreshGrokStatus(false);
      }
    }
  }

  function closeOverlay(id) {
    if (id === "model-overlay") {
      captureApiInputsSilently();
    }
    var el = document.getElementById(id);
    if (el) el.classList.remove("open");
  }

  function captureApiInputsSilently() {
    var gKeyEl = document.getElementById("gemini-api-key");
    var gSelEl = document.getElementById("gemini-model-select");
    var gCustomEl = document.getElementById("gemini-model-custom");
    var fbTimeEl = document.getElementById("first-byte-timeout-sec");
    var fbChainEl = document.getElementById("fallback-chain-input");
    var cUrlEl = document.getElementById("custom-base-url");
    var cKeyEl = document.getElementById("custom-api-key");
    var cModEl = document.getElementById("custom-model-id");
    var grokModEl = document.getElementById("grok-model-select");
    var grokImgStyleEl = document.getElementById("grok-image-style-select");
    if (grokImgStyleEl) {
      grokImgStyleEl.value = apiConfig.imageStyle === "realistic" ? "realistic" : "anime";
    }
    var imgDirectKeyEl = document.getElementById("image-direct-key");
    if (imgDirectKeyEl && imgDirectKeyEl.dataset && imgDirectKeyEl.dataset.synced === "1") {
      var imgDirectUrlEl = document.getElementById("image-direct-url");
      var imgDirectModelEl = document.getElementById("image-direct-model");
      var curDirect = getImageDirectConfig();
      persistImageDirectConfig({
        source: curDirect.source,
        baseUrl: imgDirectUrlEl ? imgDirectUrlEl.value : curDirect.baseUrl,
        apiKey: imgDirectKeyEl.value,
        model: imgDirectModelEl ? imgDirectModelEl.value : curDirect.model
      });
    }
    var grokTimeEl = document.getElementById("grok-first-byte-timeout-sec");
    if (gKeyEl) apiConfig.geminiKey = gKeyEl.value.trim();
    if (gSelEl && gSelEl.value !== "__custom__") apiConfig.geminiModel = gSelEl.value;
    if (gCustomEl) apiConfig.geminiCustomModel = gCustomEl.value.trim();
    if (fbTimeEl) apiConfig.firstByteTimeoutSec = normalizeFirstByteTimeoutSec(fbTimeEl.value);
    if (fbChainEl) apiConfig.fallbackChain = parseFallbackChain(fbChainEl.value);
    if (cUrlEl) apiConfig.customUrl = cUrlEl.value.trim();
    if (cKeyEl) apiConfig.customKey = cKeyEl.value.trim();
    if (cModEl) apiConfig.customModel = cModEl.value.trim();
    if (grokModEl && grokModEl.value) apiConfig.grokModel = grokModEl.value;
    if (grokTimeEl) apiConfig.grokFirstByteTimeoutSec = normalizeGrokFirstByteTimeoutSec(grokTimeEl.value);
    persistApiConfig();
    updateApiStatusBadge();
    updateActualModelLabels();
  }

  function getEffectiveGeminiModel() {
    var custom = (apiConfig.geminiCustomModel || "").trim();
    var selEl = typeof document !== "undefined" ? document.getElementById("gemini-model-select") : null;
    var customInputEl = typeof document !== "undefined" ? document.getElementById("gemini-model-custom") : null;
    if (customInputEl && customInputEl.value.trim()) {
      custom = customInputEl.value.trim();
    }
    var model = custom || (selEl && selEl.value !== "__custom__" ? selEl.value : "") || apiConfig.geminiModel || DEFAULT_GEMINI_MODEL;
    return normalizeGeminiModelId(model);
  }

  function renderStatusStrip() {
    if (typeof document === "undefined") return;
    var strip = document.getElementById("status-strip");
    if (!strip) return;
    strip.innerHTML = "";
    var book = activeWorldbook || createBuiltinWorldbook();
    var fields = getEffectiveStatFields(book);
    var personaName = (gameState && gameState.persona && gameState.persona.name) ? String(gameState.persona.name).trim() : "";
    var hasIdentityField = fields.some(function (f) { return f && f.label === "身份"; });

    if (personaName && !hasIdentityField) {
      var personaPill = document.createElement("span");
      personaPill.className = "stat-pill stat-pill-persona";
      personaPill.innerHTML = "身份 <b>" + escapeHtml(personaName) + "</b>";
      strip.appendChild(personaPill);
    }

    fields.forEach(function (f) {
      if (!f || !f.key) return;
      var val = gameState.stats && gameState.stats[f.key] !== undefined ? gameState.stats[f.key] : f.initialValue;
      var displayVal;
      if (f.type === "number") {
        var num = Number(val);
        if (isNaN(num)) num = 0;
        var maxVal = (f.key === "energy" && gameState.stats && gameState.stats.maxEnergy != null)
          ? gameState.stats.maxEnergy
          : f.max;
        if (maxVal !== undefined && maxVal !== null && maxVal !== "") {
          displayVal = num + "/" + maxVal;
        } else if (f.prefix) {
          displayVal = f.prefix + num.toLocaleString();
        } else {
          displayVal = num.toLocaleString() + (f.unit || "");
        }
      } else {
        displayVal = String(val != null ? val : "");
        if (personaName && f.label === "身份" && (!displayVal || displayVal === String(f.initialValue || ""))) {
          displayVal = personaName;
        }
      }
      var pill = document.createElement("span");
      pill.className = "stat-pill";
      pill.innerHTML = escapeHtml(f.label) + " <b>" + escapeHtml(displayVal) + "</b>";
      strip.appendChild(pill);
    });

    var curLv = Math.max(1, Math.floor(Number(gameState && gameState.stats && gameState.stats.level) || 1));
    var curXp = Math.max(0, Math.floor(Number(gameState && gameState.stats && gameState.stats.xp) || 0));
    var needXp = getXpRequiredForLevel(curLv);
    var lvPill = document.createElement("span");
    lvPill.className = "stat-pill stat-pill-level";
    lvPill.innerHTML = "等级 <b>Lv." + curLv + " (" + curXp + "/" + needXp + ")</b>";
    strip.appendChild(lvPill);
  }

  // ========== 安卓 APK 外壳环境识别、安全全屏屏蔽与硬件返回键处理 ==========
  var OVERLAY_BACK_ORDER = [
    "image-viewer-overlay",
    "npc-chat-overlay",
    "saves-overlay",
    "new-game-persona-overlay",
    "persona-overlay",
    "memory-overlay",
    "sim-overlay",
    "adult-confirm-overlay",
    "wb-action-overlay",
    "model-overlay",
    "wb-import-overlay",
    "worldbook-editor-overlay",
    "drawer-overlay"
  ];

  function isAndroidAppEnv() {
    if (typeof navigator === "undefined" || typeof navigator.userAgent !== "string") return false;
    return navigator.userAgent.indexOf("WanwuHechengApp") !== -1;
  }

  function applyAndroidAppClass() {
    if (typeof document === "undefined" || !document.documentElement || !document.documentElement.classList) return false;
    var inApp = isAndroidAppEnv();
    document.documentElement.classList.toggle("is-android-app", inApp);
    return inApp;
  }

  applyAndroidAppClass();

  function wanwuHandleBack() {
    if (typeof document !== "undefined") {
      for (var i = 0; i < OVERLAY_BACK_ORDER.length; i++) {
        var ovId = OVERLAY_BACK_ORDER[i];
        var ovEl = document.getElementById(ovId);
        if (ovEl && ovEl.classList && ovEl.classList.contains("open")) {
          if (ovId === "adult-confirm-overlay") {
            cancelAdultMode();
          } else {
            closeOverlay(ovId);
          }
          return true;
        }
      }
      var anyOpen = typeof document.querySelectorAll === "function"
        ? document.querySelectorAll(".overlay.open")
        : [];
      if (anyOpen && anyOpen.length > 0) {
        var lastOv = anyOpen[anyOpen.length - 1];
        if (lastOv && lastOv.id) {
          closeOverlay(lastOv.id);
          return true;
        }
      }
      var gameEl = document.getElementById("game-view");
      if (gameEl && (!gameEl.style || gameEl.style.display !== "none")) {
        returnToLobby();
        return true;
      }
      if (activeLobbyTab && activeLobbyTab !== "books") {
        switchLobbyTab("books");
        return true;
      }
    }
    return false;
  }

  // ========== 全局全屏（含页面内伪全屏兜底与偏好记忆）与剧情页顶栏折叠 ==========
  var headerCollapsed = false;
  var preFullscreenHeaderCollapsed = null;
  var isPseudoFullscreen = false;
  var fullscreenDesired = false;
  var pendingGestureSystemFs = false;
  var gestureFsUpgradeBound = false;

  function loadHeaderCollapsedPreference() {
    var saved = safeStore.get(HEADER_COLLAPSED_STORAGE_KEY);
    headerCollapsed = saved === "1" || saved === "true";
    return headerCollapsed;
  }

  function isSystemFullscreenActive() {
    if (typeof document === "undefined") return false;
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
  }

  function isAnyFullscreenActive() {
    return Boolean(fullscreenDesired || isPseudoFullscreen || isSystemFullscreenActive());
  }

  function persistFullscreenPreference(enabled) {
    fullscreenDesired = Boolean(enabled);
    safeStore.set(FULLSCREEN_PREF_STORAGE_KEY, fullscreenDesired ? "1" : "0");
  }

  function unbindGestureFullscreenUpgrade() {
    pendingGestureSystemFs = false;
    if (typeof document !== "undefined" && gestureFsUpgradeBound && typeof document.removeEventListener === "function") {
      document.removeEventListener("click", handleGestureFullscreenUpgrade, true);
      gestureFsUpgradeBound = false;
    }
  }

  function handleGestureFullscreenUpgrade(ev) {
    if (!pendingGestureSystemFs) {
      unbindGestureFullscreenUpgrade();
      return;
    }
    var targetEl = ev && ev.target;
    if (targetEl && typeof targetEl.closest === "function" && targetEl.closest("[data-fullscreen-toggle]")) {
      unbindGestureFullscreenUpgrade();
      return;
    }
    unbindGestureFullscreenUpgrade();
    if (!fullscreenDesired || isSystemFullscreenActive()) return;
    var root = typeof document !== "undefined" ? document.documentElement : null;
    var reqFn = root && (root.requestFullscreen || root.webkitRequestFullscreen || root.msRequestFullscreen);
    if (typeof reqFn !== "function") return;
    try {
      var ret = reqFn.call(root);
      if (ret && typeof ret.then === "function") {
        ret.then(function () {
          isPseudoFullscreen = false;
          syncHeaderAndFullscreenUI();
        }).catch(function () {
          // 静默保持页面内伪全屏，不重复弹出提示
          isPseudoFullscreen = true;
          syncHeaderAndFullscreenUI();
        });
      }
    } catch (e) {}
  }

  function bindGestureFullscreenUpgradeOnce() {
    pendingGestureSystemFs = true;
    if (typeof document !== "undefined" && !gestureFsUpgradeBound && typeof document.addEventListener === "function") {
      gestureFsUpgradeBound = true;
      document.addEventListener("click", handleGestureFullscreenUpgrade, true);
    }
  }

  function loadFullscreenPreference() {
    if (isAndroidAppEnv()) {
      applyAndroidAppClass();
      fullscreenDesired = false;
      isPseudoFullscreen = false;
      unbindGestureFullscreenUpgrade();
      syncHeaderAndFullscreenUI();
      return false;
    }
    var saved = safeStore.get(FULLSCREEN_PREF_STORAGE_KEY);
    var want = saved === "1" || saved === "true";
    fullscreenDesired = want;
    if (want) {
      if (preFullscreenHeaderCollapsed === null) {
        preFullscreenHeaderCollapsed = Boolean(headerCollapsed);
      }
      isPseudoFullscreen = !isSystemFullscreenActive();
      setHeaderCollapsed(true, { skipPersist: true });
      bindGestureFullscreenUpgradeOnce();
    } else {
      isPseudoFullscreen = false;
      unbindGestureFullscreenUpgrade();
      syncHeaderAndFullscreenUI();
    }
    return want;
  }

  function syncHeaderAndFullscreenUI() {
    if (typeof document === "undefined") return;
    var headerEl = document.getElementById("game-header");
    var compactTextEl = document.getElementById("header-compact-text");
    var collapseBtn = document.getElementById("header-collapse-btn");
    var expandBtn = document.getElementById("header-expand-btn");
    var fsBtn = document.getElementById("fullscreen-toggle-btn");
    var fsCompactBtn = document.getElementById("fullscreen-compact-btn");
    var lobbyFsBtn = document.getElementById("lobby-fullscreen-btn");

    var activeFs = !isAndroidAppEnv() && isAnyFullscreenActive();
    var effectiveCollapsed = Boolean(headerCollapsed);

    if (headerEl) {
      headerEl.classList.toggle("is-collapsed", effectiveCollapsed);
    }
    if (compactTextEl) {
      var bookName = (activeWorldbook && activeWorldbook.name) ? activeWorldbook.name : "万物合成";
      var clockStr = gameState && gameState.clock ? formatClockDisplay(gameState.clock) : "";
      var locStr = (gameState && gameState.location) ? gameState.location : "";
      compactTextEl.textContent = [bookName, clockStr, locStr].filter(Boolean).join(" · ");
    }
    if (collapseBtn) {
      collapseBtn.setAttribute("aria-expanded", effectiveCollapsed ? "false" : "true");
    }
    if (expandBtn) {
      expandBtn.setAttribute("aria-expanded", effectiveCollapsed ? "false" : "true");
    }

    var inAndroidApp = applyAndroidAppClass();
    [lobbyFsBtn, fsBtn, fsCompactBtn].forEach(function (btn) {
      if (!btn) return;
      if (inAndroidApp) {
        btn.style.display = "none";
      } else if (btn.style && btn.style.display === "none") {
        btn.style.display = "";
      }
      btn.classList.toggle("active", activeFs);
      btn.setAttribute("aria-pressed", activeFs ? "true" : "false");
      btn.setAttribute("aria-label", activeFs ? "退出全屏" : "进入全屏");
      btn.title = activeFs ? "退出全屏" : "进入全屏";
      if (btn.id === "fullscreen-compact-btn") {
        btn.textContent = "⛶";
      } else {
        btn.textContent = activeFs ? "⛶ 退出" : "⛶";
      }
    });

    var applyPseudo = !inAndroidApp && Boolean(isPseudoFullscreen || (fullscreenDesired && !isSystemFullscreenActive()));
    if (document.documentElement) {
      document.documentElement.classList.toggle("is-pseudo-fullscreen", applyPseudo);
    }
    if (document.body) {
      document.body.classList.toggle("is-pseudo-fullscreen", applyPseudo);
    }
  }

  function setHeaderCollapsed(collapsed, opts) {
    opts = opts || {};
    headerCollapsed = Boolean(collapsed);
    if (!opts.skipPersist) {
      safeStore.set(HEADER_COLLAPSED_STORAGE_KEY, headerCollapsed ? "1" : "0");
    }
    syncHeaderAndFullscreenUI();
    return headerCollapsed;
  }

  function toggleHeaderCollapsed() {
    return setHeaderCollapsed(!headerCollapsed);
  }

  function activatePseudoFullscreen(withToast) {
    isPseudoFullscreen = true;
    persistFullscreenPreference(true);
    if (preFullscreenHeaderCollapsed === null) {
      preFullscreenHeaderCollapsed = Boolean(headerCollapsed);
    }
    setHeaderCollapsed(true, { skipPersist: true });
    if (withToast !== false) {
      showToast("当前浏览器不支持系统全屏，已切换为页面内全屏");
    }
    return true;
  }

  function onFullscreenEntered(isFallback) {
    persistFullscreenPreference(true);
    if (preFullscreenHeaderCollapsed === null) {
      preFullscreenHeaderCollapsed = Boolean(headerCollapsed);
    }
    isPseudoFullscreen = Boolean(isFallback);
    setHeaderCollapsed(true, { skipPersist: true });
  }

  function onFullscreenExited(opts) {
    opts = opts || {};
    unbindGestureFullscreenUpgrade();
    isPseudoFullscreen = false;
    if (!opts.keepPref) {
      persistFullscreenPreference(false);
    }
    if (preFullscreenHeaderCollapsed !== null) {
      var restore = preFullscreenHeaderCollapsed;
      preFullscreenHeaderCollapsed = null;
      setHeaderCollapsed(restore, { skipPersist: true });
    } else {
      syncHeaderAndFullscreenUI();
    }
  }

  function handleFullscreenChangeEvent() {
    if (isSystemFullscreenActive()) {
      unbindGestureFullscreenUpgrade();
      isPseudoFullscreen = false;
      onFullscreenEntered(false);
    } else if (!isPseudoFullscreen) {
      // 用户通过系统返回手势或 Esc 退出了系统全屏
      onFullscreenExited();
    } else {
      syncHeaderAndFullscreenUI();
    }
  }

  async function enterFullscreenMode() {
    if (isAndroidAppEnv()) return false;
    if (isAnyFullscreenActive()) return true;
    unbindGestureFullscreenUpgrade();
    preFullscreenHeaderCollapsed = Boolean(headerCollapsed);
    var target = typeof document !== "undefined" ? document.documentElement : null;
    var reqFn = target && (target.requestFullscreen || target.webkitRequestFullscreen || target.msRequestFullscreen);
    if (typeof reqFn !== "function") {
      return activatePseudoFullscreen(true);
    }
    try {
      var ret = reqFn.call(target);
      if (ret && typeof ret.then === "function") {
        await ret;
      }
      if (typeof document !== "undefined" && !isSystemFullscreenActive() && !target.requestFullscreen && !target.webkitRequestFullscreen && !target.msRequestFullscreen) {
        return activatePseudoFullscreen(true);
      }
      onFullscreenEntered(false);
      return true;
    } catch (e) {
      return activatePseudoFullscreen(true);
    }
  }

  async function exitFullscreenMode() {
    if (isAndroidAppEnv()) return false;
    unbindGestureFullscreenUpgrade();
    if (isSystemFullscreenActive() && typeof document !== "undefined") {
      var exitFn = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
      if (typeof exitFn === "function") {
        try {
          var ret = exitFn.call(document);
          if (ret && typeof ret.then === "function") {
            await ret;
          }
        } catch (e) {}
      }
    }
    onFullscreenExited();
    return false;
  }

  function toggleFullscreenMode() {
    if (isAndroidAppEnv()) return false;
    if (isAnyFullscreenActive()) {
      return exitFullscreenMode();
    }
    return enterFullscreenMode();
  }

  function renderQuickChips() {
    if (typeof document === "undefined") return;
    var container = document.getElementById("quick-chips");
    if (!container) return;
    container.innerHTML = "";
    var book = activeWorldbook || createBuiltinWorldbook();
    var suggestions = Array.isArray(gameState && gameState.suggestions) ? gameState.suggestions : [];
    var items = suggestions.length > 0
      ? suggestions.map(function (s) { return { label: s, prompt: s }; })
      : normalizeQuickActions(book.quickActions, book);

    items.forEach(function (act) {
      var btn = document.createElement("button");
      btn.className = "chip-btn" + (suggestions.length > 0 ? " is-suggestion" : "");
      btn.type = "button";
      btn.textContent = act.label;
      btn.onclick = function () {
        fillAndSend(act.prompt);
      };
      container.appendChild(btn);
    });
  }

  function toggleOocMode() {
    oocModeEnabled = !oocModeEnabled;
    syncOocUI();
    if (typeof document !== "undefined") {
      var inp = document.getElementById("action-input");
      if (inp) inp.focus();
    }
  }

  function syncOocUI() {
    if (typeof document === "undefined") return;
    var btn = document.getElementById("ooc-toggle-btn");
    if (btn) {
      btn.classList.toggle("active", Boolean(oocModeEnabled));
      btn.setAttribute("aria-pressed", oocModeEnabled ? "true" : "false");
    }
    var inp = document.getElementById("action-input");
    if (inp) {
      inp.classList.toggle("is-ooc", Boolean(oocModeEnabled));
      if (oocModeEnabled) {
        inp.placeholder = "场外指令，不算剧中行动";
      } else {
        inp.placeholder = isSynthesisEnabledForWorldbook(activeWorldbook)
          ? "输入行动或指定物品合成…"
          : "输入行动或对话…";
      }
    }
  }

  function openWorldSimPanel(tab) {
    if (tab === "npcs" || tab === "quests" || tab === "map") {
      activeSimTab = tab;
    }
    openOverlay("sim-overlay");
  }

  function switchWorldSimTab(tab) {
    activeSimTab = (tab === "quests" || tab === "map") ? tab : "npcs";
    renderWorldSimPanel();
  }

  function selectMapLocation(locName) {
    var name = String(locName || "").trim();
    if (!name || typeof document === "undefined") return;
    closeOverlay("sim-overlay");
    var inp = document.getElementById("action-input");
    if (inp) {
      inp.value = "前往" + name;
      autoResizeTextarea(inp);
      inp.focus();
    }
  }

  function renderWorldSimPanel() {
    if (typeof document === "undefined") return;
    ["npcs", "quests", "map"].forEach(function (t) {
      var tabBtn = document.getElementById("sim-tab-" + t);
      var pane = document.getElementById("sim-pane-" + t);
      if (tabBtn) tabBtn.classList.toggle("active", activeSimTab === t);
      if (pane) pane.style.display = activeSimTab === t ? "block" : "none";
    });
    renderNpcPanel();
    renderQuestPanel();
    renderMapPanel();
  }

  function renderNpcPanel() {
    var box = document.getElementById("sim-npc-list");
    if (!box) return;
    box.innerHTML = "";
    var list = normalizeNpcList(gameState && gameState.npcs);
    if (list.length === 0) {
      box.innerHTML = '<div class="mem-item sim-empty-tip">暂未结识任何人物，推进剧情后将自动记录登场角色。</div>';
      return;
    }
    list.forEach(function (npc) {
      var card = document.createElement("div");
      card.className = "sim-card npc-card";

      var head = document.createElement("div");
      head.className = "sim-card-head";
      var left = document.createElement("div");
      left.className = "npc-card-left";

      var avatarBox = document.createElement("div");
      avatarBox.className = "char-avatar-box npc-card-avatar";
      var avatarKey = npc.avatarKey || getNpcPortraitImageKey(npc.name);
      var avatarPlaceholder = document.createElement("span");
      avatarPlaceholder.className = "char-avatar-placeholder";
      avatarPlaceholder.textContent = npc.name.charAt(0) || "角";
      avatarBox.appendChild(avatarPlaceholder);
      if (avatarKey) {
        var avatarImg = document.createElement("img");
        avatarImg.className = "char-avatar-img";
        avatarImg.alt = npc.name + " 形象";
        avatarImg.style.display = "none";
        avatarImg.onclick = function (ev) {
          if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
          openImageViewerModal(avatarKey, npc.name + " · 角色形象");
        };
        avatarBox.appendChild(avatarImg);
        hydrateImageElement(avatarImg, avatarKey, function () {
          avatarPlaceholder.style.display = "none";
          avatarImg.style.display = "block";
        });
      }
      left.appendChild(avatarBox);

      var titleWrap = document.createElement("div");
      titleWrap.className = "sim-card-title";
      titleWrap.textContent = npc.name;
      if (npc.role) {
        var roleSpan = document.createElement("span");
        roleSpan.className = "sim-card-role";
        roleSpan.textContent = " · " + npc.role;
        titleWrap.appendChild(roleSpan);
      }
      left.appendChild(titleWrap);
      var relBadge = document.createElement("span");
      relBadge.className = "sim-badge" + (npc.affection < 0 ? " is-hostile" : (npc.affection >= 70 ? " is-warm" : ""));
      relBadge.textContent = npc.relation || "相识";
      head.appendChild(left);
      head.appendChild(relBadge);
      card.appendChild(head);

      var affRow = document.createElement("div");
      affRow.className = "npc-aff-row";
      var affLabel = document.createElement("span");
      affLabel.className = "npc-aff-label";
      affLabel.textContent = "好感度 " + npc.affection;
      var barTrack = document.createElement("div");
      barTrack.className = "npc-aff-track";
      var barFill = document.createElement("div");
      barFill.className = "npc-aff-fill" + (npc.affection < 0 ? " is-neg" : "");
      var pct = npc.affection < 0
        ? Math.min(100, Math.abs(npc.affection))
        : Math.max(4, Math.min(100, npc.affection));
      barFill.style.width = pct + "%";
      barTrack.appendChild(barFill);
      affRow.appendChild(affLabel);
      affRow.appendChild(barTrack);
      card.appendChild(affRow);

      if (npc.location || npc.notes) {
        var sub = document.createElement("div");
        sub.className = "sim-card-sub";
        var parts = [];
        if (npc.location) parts.push("📍 " + npc.location);
        if (npc.notes) parts.push(npc.notes);
        sub.textContent = parts.join(" · ");
        card.appendChild(sub);
      }

      var chatRow = document.createElement("div");
      chatRow.className = "npc-card-actions";
      var genAvatarBtn = document.createElement("button");
      genAvatarBtn.type = "button";
      genAvatarBtn.className = "mini-btn";
      genAvatarBtn.textContent = npc.avatarKey ? "🔄 重绘形象" : "🎨 生成形象";
      genAvatarBtn.onclick = function () {
        handleGenerateNpcPortraitClick(npc.name, genAvatarBtn);
      };
      chatRow.appendChild(genAvatarBtn);

      var chatBtn = document.createElement("button");
      chatBtn.type = "button";
      chatBtn.className = "secondary-btn npc-chat-btn";
      var msgCount = ((gameState && gameState.npcChats && gameState.npcChats[normalizeNpcKey(npc.name)]) || []).length;
      chatBtn.textContent = msgCount > 0 ? ("💬 私聊 (" + msgCount + ")") : "💬 私聊";
      chatBtn.onclick = function () {
        openNpcPrivateChat(npc.name);
      };
      chatRow.appendChild(chatBtn);
      card.appendChild(chatRow);

      box.appendChild(card);
    });
  }

  function renderQuestPanel() {
    var activeBox = document.getElementById("sim-quest-active");
    var doneBox = document.getElementById("sim-quest-done");
    if (!activeBox || !doneBox) return;
    activeBox.innerHTML = "";
    doneBox.innerHTML = "";

    var list = normalizeQuestList(gameState && gameState.quests);
    var ongoing = list.filter(function (q) { return q.status === "进行中"; });
    var finished = list.filter(function (q) { return q.status !== "进行中"; });

    function buildQuestCard(q) {
      var card = document.createElement("div");
      card.className = "sim-card quest-card" + (q.status === "已完成" ? " is-done" : (q.status === "失败" ? " is-failed" : ""));
      var head = document.createElement("div");
      head.className = "sim-card-head";
      var title = document.createElement("div");
      title.className = "sim-card-title";
      title.textContent = q.title;
      var badges = document.createElement("div");
      badges.className = "quest-badges";
      var typeBadge = document.createElement("span");
      typeBadge.className = "sim-badge" + (q.type === "主线" ? " is-main" : "");
      typeBadge.textContent = q.type || "支线";
      var stBadge = document.createElement("span");
      stBadge.className = "sim-badge" + (q.status === "已完成" ? " is-warm" : (q.status === "失败" ? " is-hostile" : ""));
      stBadge.textContent = q.status;
      badges.appendChild(typeBadge);
      badges.appendChild(stBadge);
      head.appendChild(title);
      head.appendChild(badges);
      card.appendChild(head);

      if (q.progress) {
        var prog = document.createElement("div");
        prog.className = "sim-card-sub";
        prog.textContent = q.progress;
        card.appendChild(prog);
      }
      if (q.steps && q.steps.length > 0) {
        var stepsDiv = document.createElement("div");
        stepsDiv.className = "quest-steps";
        q.steps.forEach(function (st) {
          var line = document.createElement("div");
          line.textContent = "• " + st;
          stepsDiv.appendChild(line);
        });
        card.appendChild(stepsDiv);
      }
      return card;
    }

    if (ongoing.length === 0) {
      activeBox.innerHTML = '<div class="mem-item sim-empty-tip">当前暂无进行中任务</div>';
    } else {
      ongoing.forEach(function (q) { activeBox.appendChild(buildQuestCard(q)); });
    }

    if (finished.length === 0) {
      doneBox.innerHTML = '<div class="mem-item sim-empty-tip">暂无已完成或已结束的任务</div>';
    } else {
      finished.forEach(function (q) { doneBox.appendChild(buildQuestCard(q)); });
    }
  }

  function renderMapPanel() {
    var box = document.getElementById("sim-map-list");
    if (!box) return;
    box.innerHTML = "";
    var curLoc = (gameState && gameState.location) || "";
    var list = normalizeLocationsList(gameState && gameState.locations, curLoc);
    if (list.length === 0) {
      box.innerHTML = '<div class="mem-item sim-empty-tip">暂未探索出更多地点</div>';
      return;
    }
    var treeNodes = buildLocationTreeNodes(list);
    treeNodes.forEach(function (node) {
      var loc = node.loc;
      var isCurrent = loc.name === curLoc;
      var card = document.createElement("button");
      card.type = "button";
      card.className = "sim-card map-card" + (isCurrent ? " is-current" : "") + (node.depth > 0 ? " is-subloc" : "");
      if (node.depth > 0) {
        card.style.marginLeft = Math.min(36, node.depth * 18) + "px";
        card.style.width = "calc(100% - " + Math.min(36, node.depth * 18) + "px)";
      }
      card.onclick = function () {
        selectMapLocation(loc.name);
      };

      var head = document.createElement("div");
      head.className = "sim-card-head";
      var title = document.createElement("div");
      title.className = "sim-card-title";
      title.textContent = (node.depth > 0 ? "↳ " : "📍 ") + node.shortLabel;
      head.appendChild(title);
      if (isCurrent) {
        var curBadge = document.createElement("span");
        curBadge.className = "sim-badge is-main";
        curBadge.textContent = "当前位置";
        head.appendChild(curBadge);
      } else {
        var goHint = document.createElement("span");
        goHint.className = "map-go-hint";
        goHint.textContent = "点击前往";
        head.appendChild(goHint);
      }
      card.appendChild(head);

      if (loc.desc || (loc.connections && loc.connections.length)) {
        var sub = document.createElement("div");
        sub.className = "sim-card-sub";
        var parts = [];
        if (loc.desc) parts.push(loc.desc);
        if (loc.connections && loc.connections.length) parts.push("通往：" + loc.connections.join("、"));
        sub.textContent = parts.join(" ｜ ");
        card.appendChild(sub);
      }
      box.appendChild(card);
    });
  }

  function syncUI() {
    var titleEl = document.getElementById("game-title");
    if (titleEl && activeWorldbook) titleEl.textContent = activeWorldbook.name;
    var subEl = document.getElementById("header-sub");
    if (subEl) {
      subEl.textContent = formatClockDisplay(gameState.clock) + " · " + gameState.location;
    }
    var questBadgeEl = document.getElementById("header-quest-count");
    if (questBadgeEl) {
      var ongoingCount = normalizeQuestList(gameState.quests).filter(function (q) { return q.status === "进行中"; }).length;
      questBadgeEl.textContent = ongoingCount > 0 ? ("(" + ongoingCount + ")") : "";
    }
    var npcBadgeEl = document.getElementById("header-npc-count");
    if (npcBadgeEl) {
      var npcCount = normalizeNpcList(gameState.npcs).length;
      npcBadgeEl.textContent = npcCount > 0 ? ("(" + npcCount + ")") : "";
    }
    syncOocUI();
    syncUndoButtonUI();
    renderQuickChips();
    renderStatusStrip();
    syncHeaderAndFullscreenUI();
    renderDrawer();
    renderMemoryList();
    renderWorldSimPanel();
    syncSettingsUI();
  }

  function renderGrokStatusRow() {
    if (typeof document === "undefined") return;
    var onlineEl = document.getElementById("grok-online-badge");
    var pairEl = document.getElementById("grok-pair-badge");
    var epEl = document.getElementById("grok-endpoint-short");
    var paired = isGrokPaired();

    if (onlineEl) {
      if (!grokHealthState.checked) {
        onlineEl.className = "grok-badge grok-badge-pending";
        onlineEl.textContent = "检测电脑状态中...";
      } else if (grokHealthState.online) {
        onlineEl.className = "grok-badge grok-badge-ok";
        onlineEl.textContent = "电脑在线 ✓";
      } else {
        onlineEl.className = "grok-badge grok-badge-err";
        onlineEl.textContent = "电脑离线（电脑关机或网关未运行）";
      }
    }
    if (pairEl) {
      if (paired) {
        pairEl.className = "grok-badge grok-badge-ok";
        pairEl.textContent = "已配对";
      } else {
        pairEl.className = "grok-badge grok-badge-warn";
        pairEl.textContent = "未配对";
      }
    }
    if (epEl) {
      var ep = grokHealthState.endpoint || grokEndpointCache || "";
      epEl.textContent = "网关：" + formatShortEndpoint(ep);
    }
  }

  function renderGrokModelSelect() {
    if (typeof document === "undefined") return;
    var sel = document.getElementById("grok-model-select");
    if (!sel) return;
    var list = (Array.isArray(grokAvailableModels) && grokAvailableModels.length)
      ? grokAvailableModels
      : DEFAULT_GROK_MODELS;
    var current = getEffectiveGrokModel();
    sel.innerHTML = "";
    list.forEach(function (item) {
      var opt = document.createElement("option");
      opt.value = item.id;
      opt.textContent = item.name || item.id;
      sel.appendChild(opt);
    });
    if (!hasSelectOption(sel, current) && current) {
      var extraOpt = document.createElement("option");
      extraOpt.value = current;
      extraOpt.textContent = current;
      sel.appendChild(extraOpt);
    }
    sel.value = current;
  }

  function syncSettingsUI() {
    if (typeof document === "undefined") return;
    var isGrok = apiConfig.providerMode === "grok";
    var isOpenAI = apiConfig.providerMode === "openai";

    // 顶部「AI 来源」单选
    var grokCard = document.getElementById("source-card-grok");
    var geminiCard = document.getElementById("source-card-gemini");
    var grokRadio = document.getElementById("source-radio-grok");
    var geminiRadio = document.getElementById("source-radio-gemini");
    var grokPanel = document.getElementById("grok-config-panel");
    var geminiWrapper = document.getElementById("gemini-source-wrapper");

    if (grokCard) grokCard.classList.toggle("active", isGrok);
    if (geminiCard) geminiCard.classList.toggle("active", !isGrok);
    if (grokRadio) grokRadio.checked = isGrok;
    if (geminiRadio) geminiRadio.checked = !isGrok;
    if (grokPanel) grokPanel.style.display = isGrok ? "block" : "none";
    if (geminiWrapper) geminiWrapper.style.display = isGrok ? "none" : "block";

    // Grok 设置字段
    var grokPwdEl = document.getElementById("grok-password");
    if (grokPwdEl && document.activeElement !== grokPwdEl) {
      grokPwdEl.value = getGrokPassword();
    }
    var grokImgStyleEl = document.getElementById("grok-image-style-select");
    if (grokImgStyleEl) {
      grokImgStyleEl.value = apiConfig.imageStyle === "realistic" ? "realistic" : "anime";
    }
    // v1.13.1 修复：syncSettingsUI 只把已保存的直连设置显示到输入框，不再把（可能尚未填充的）输入框写回存储，避免刷新后密钥被清空
    syncImageSettingsUI();

    // 接口模式切换按钮（Gemini / OpenAI）
    var gBtn = document.getElementById("mode-gemini-btn");
    var oBtn = document.getElementById("mode-openai-btn");
    var gPanel = document.getElementById("gemini-config-panel");
    var oPanel = document.getElementById("openai-config-panel");
    if (gBtn) gBtn.classList.toggle("active", !isOpenAI);
    if (oBtn) oBtn.classList.toggle("active", isOpenAI);
    if (gPanel) gPanel.style.display = isOpenAI ? "none" : "block";
    if (oPanel) oPanel.style.display = isOpenAI ? "block" : "none";

    // Gemini 密钥与模型
    var gKeyEl = document.getElementById("gemini-api-key");
    var gSelEl = document.getElementById("gemini-model-select");
    var gCustomEl = document.getElementById("gemini-model-custom");
    if (gKeyEl) gKeyEl.value = apiConfig.geminiKey || "";
    if (gCustomEl) gCustomEl.value = apiConfig.geminiCustomModel || "";
    if (gSelEl) {
      if ((apiConfig.geminiCustomModel || "").trim()) {
        gSelEl.value = "__custom__";
      } else if (hasSelectOption(gSelEl, apiConfig.geminiModel)) {
        gSelEl.value = apiConfig.geminiModel;
      } else if (apiConfig.geminiModel) {
        var savedOpt = document.createElement("option");
        savedOpt.value = apiConfig.geminiModel;
        savedOpt.textContent = apiConfig.geminiModel + "（已选模型）";
        var customOpt = gSelEl.querySelector('option[value="__custom__"]');
        if (customOpt) gSelEl.insertBefore(savedOpt, customOpt);
        else gSelEl.appendChild(savedOpt);
        gSelEl.value = apiConfig.geminiModel;
      } else {
        gSelEl.value = DEFAULT_GEMINI_MODEL;
      }
    }
    updateEffectiveModelLabel();
    updateActualModelLabels();

    var fbTimeEl = document.getElementById("first-byte-timeout-sec");
    var fbChainEl = document.getElementById("fallback-chain-input");
    if (fbTimeEl) fbTimeEl.value = String(getFirstByteTimeoutSec());
    if (fbChainEl) fbChainEl.value = getEffectiveFallbackChain().join(", ");

    if (benchmarkResultsCache.length > 0) {
      renderBenchmarkResults(benchmarkResultsCache);
    }

    // 自定义 OpenAI 字段
    var cUrlEl = document.getElementById("custom-base-url");
    var cKeyEl = document.getElementById("custom-api-key");
    var cModEl = document.getElementById("custom-model-id");
    if (cUrlEl) cUrlEl.value = apiConfig.customUrl || "";
    if (cKeyEl) cKeyEl.value = apiConfig.customKey || "";
    if (cModEl) cModEl.value = apiConfig.customModel || "";

    // 思考深度高亮
    var thinkLv = getEffectiveThinkingLevel();
    var tLow = document.getElementById("think-low");
    var tMed = document.getElementById("think-medium");
    var tHigh = document.getElementById("think-high");
    if (tLow) tLow.classList.toggle("active", thinkLv === "low");
    if (tMed) tMed.classList.toggle("active", thinkLv === "medium");
    if (tHigh) tHigh.classList.toggle("active", thinkLv === "high");

    // 推演风格引擎高亮
    document.querySelectorAll("#engine-cards .select-card").forEach(function (c) {
      c.classList.toggle("active", c.getAttribute("data-engine") === gameState.settings.engine);
    });

    // 文风选择与自定义文风
    var curStyle = normalizeWritingStyle(gameState.settings.writingStyle);
    document.querySelectorAll("#writing-style-cards .style-card").forEach(function (c) {
      c.classList.toggle("active", c.getAttribute("data-style") === curStyle);
    });
    var customStyleEl = document.getElementById("custom-writing-style");
    if (customStyleEl && document.activeElement !== customStyleEl) {
      customStyleEl.value = gameState.settings.customWritingStyle || "";
    }

    // 篇幅偏好（三档：短/中/长）
    var curLen = normalizeStoryLength(gameState.settings.length, gameState.settings.lengthVersion || 2);
    var lenShort = document.getElementById("len-short");
    var lenMed = document.getElementById("len-medium");
    var lenLong = document.getElementById("len-long");
    if (lenShort) lenShort.classList.toggle("active", curLen === "short");
    if (lenMed) lenMed.classList.toggle("active", curLen === "medium");
    if (lenLong) lenLong.classList.toggle("active", curLen === "long");

    // 自动记忆开关
    var autoToggle = document.getElementById("auto-enhance-toggle");
    if (autoToggle) autoToggle.checked = gameState.settings.autoEnhance !== false;

    syncThemeUI();
    syncAdultModeUI();
    updateApiStatusBadge();
  }

  function applyThemeMode(themeMode) {
    if (typeof document === "undefined") return;
    var mode = themeMode === "light" ? "light" : "dark";
    if (document.documentElement) {
      document.documentElement.setAttribute("data-theme", mode);
    }
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", mode === "light" ? "#FAF7F0" : "#0E1116");
    }
  }

  function syncThemeUI() {
    var mode = apiConfig && apiConfig.theme === "light" ? "light" : "dark";
    applyThemeMode(mode);
    if (typeof document === "undefined") return;
    var darkBtn = document.getElementById("theme-dark-btn");
    var lightBtn = document.getElementById("theme-light-btn");
    if (darkBtn) darkBtn.classList.toggle("active", mode === "dark");
    if (lightBtn) lightBtn.classList.toggle("active", mode === "light");
  }

  function setThemeMode(mode) {
    apiConfig.theme = mode === "light" ? "light" : "dark";
    persistApiConfig();
    syncThemeUI();
    showToast(apiConfig.theme === "light" ? "已切换为浅色主题" : "已切换为暗色主题");
  }

  function isAdultModeEnabled(stOverride) {
    if (stOverride && stOverride.settings && typeof stOverride.settings.adultMode === "boolean") {
      return stOverride.settings.adultMode;
    }
    return Boolean(apiConfig && apiConfig.adultMode);
  }

  function syncAdultModeUI() {
    if (typeof document === "undefined") return;
    var enabled = Boolean(apiConfig && apiConfig.adultMode);
    var toggleEl = document.getElementById("adult-mode-toggle");
    if (toggleEl) toggleEl.checked = enabled;
    var tagEl = document.getElementById("adult-mode-status-tag");
    if (tagEl) {
      tagEl.textContent = enabled ? "已开启" : "已关闭";
      tagEl.classList.toggle("on", enabled);
    }
    var panelEl = document.getElementById("adult-explicitness-panel");
    if (panelEl) {
      panelEl.style.display = enabled ? "block" : "none";
    }
    var level = getEffectiveAdultExplicitness();
    ADULT_EXPLICITNESS_LEVELS.forEach(function (lv) {
      var btn = document.getElementById("adult-level-" + lv + "-btn");
      if (btn) btn.classList.toggle("active", level === lv);
    });
    var hintEl = document.getElementById("adult-explicitness-hint");
    if (hintEl) {
      hintEl.textContent = ADULT_EXPLICITNESS_HINTS[level] || "";
    }
  }

  function setAdultExplicitness(level) {
    var normalized = normalizeAdultExplicitness(level);
    apiConfig.adultExplicitness = normalized;
    persistApiConfig();
    syncAdultModeUI();
    showToast("成人内容露骨程度已设为：" + (ADULT_EXPLICITNESS_LABELS[normalized] || "直白"));
  }

  function onAdultModeToggleChange(checked) {
    var wantEnable = Boolean(checked);
    if (!wantEnable) {
      pendingAdultConfirm = false;
      apiConfig.adultMode = false;
      persistApiConfig();
      syncAdultModeUI();
      showToast("已关闭成人内容（18+）");
      return;
    }
    if (apiConfig.adultMode) {
      pendingAdultConfirm = false;
      syncAdultModeUI();
      return;
    }
    // 确认前保持关闭状态，等待用户点击「我已年满18岁」
    apiConfig.adultMode = false;
    pendingAdultConfirm = true;
    syncAdultModeUI();
    if (typeof document !== "undefined") {
      var msgEl = document.getElementById("adult-confirm-message");
      if (msgEl) msgEl.textContent = ADULT_CONFIRM_MESSAGE;
      openOverlay("adult-confirm-overlay");
    }
  }

  function confirmAdultMode() {
    pendingAdultConfirm = false;
    apiConfig.adultMode = true;
    apiConfig.adultExplicitness = normalizeAdultExplicitness(apiConfig.adultExplicitness);
    persistApiConfig();
    if (typeof document !== "undefined") {
      closeOverlay("adult-confirm-overlay");
    }
    syncAdultModeUI();
    showToast("已开启成人内容（18+）");
  }

  function cancelAdultMode() {
    pendingAdultConfirm = false;
    apiConfig.adultMode = false;
    persistApiConfig();
    if (typeof document !== "undefined") {
      closeOverlay("adult-confirm-overlay");
    }
    syncAdultModeUI();
  }

  function getEffectiveThinkingLevel() {
    var lv = String((apiConfig && apiConfig.thinkingLevel) || "medium").toLowerCase();
    return (lv === "low" || lv === "medium" || lv === "high") ? lv : "medium";
  }

  function setThinkingLevel(level) {
    captureApiInputsSilently();
    var normalized = (level === "low" || level === "medium" || level === "high") ? level : "medium";
    apiConfig.thinkingLevel = normalized;
    persistApiConfig();
    syncSettingsUI();
    var labelMap = { low: "低（更快）", medium: "中", high: "高" };
    showToast("思考深度已设为：" + labelMap[normalized]);
  }

  function updateEffectiveModelLabel() {
    if (typeof document === "undefined") return;
    var el = document.getElementById("effective-model-label");
    if (!el) return;
    el.textContent = "首选配置模型：" + getEffectiveGeminiModel();
  }

  function updateActualModelLabels() {
    if (typeof document === "undefined") return;
    var actualText = "";
    var pillText = "";
    if (apiConfig.providerMode === "grok") {
      actualText = "当前实际使用：Grok 订阅 · " + getEffectiveGrokModel();
      pillText = actualText;
    } else if (apiConfig.providerMode === "openai") {
      actualText = "当前实际使用：自定义接口 · " + (apiConfig.customModel || "gpt-4o");
      pillText = actualText;
    } else if (sessionActualModel) {
      actualText = "当前实际使用：" + sessionActualModel;
      pillText = "当前实际使用：" + sessionActualModel + "（本会话优先）";
    } else {
      actualText = "当前实际使用：" + getEffectiveGeminiModel() + "（待首轮确认）";
      pillText = actualText;
    }
    var barEl = document.getElementById("active-model-bar");
    if (barEl) barEl.textContent = actualText;
    var pillEl = document.getElementById("actual-model-label");
    if (pillEl) pillEl.textContent = pillText;
  }

  function updateApiStatusBadge() {
    if (typeof document === "undefined") return;
    var badge = document.getElementById("api-status-badge");
    var lobbyHint = document.getElementById("lobby-api-hint");
    var hasConfig = false;
    if (apiConfig.providerMode === "grok") {
      hasConfig = isGrokPaired();
      if (badge) {
        if (hasConfig) {
          badge.className = "status-badge status-badge-green";
          badge.textContent = "● 已配对 Grok 订阅（本地保存）· 模型：" + getEffectiveGrokModel();
        } else {
          badge.className = "status-badge status-badge-warn";
          badge.textContent = "● 尚未配对 Grok 订阅 · 请在下方输入访问密码并点「配对/保存」";
        }
      }
      if (lobbyHint) {
        lobbyHint.textContent = "● 尚未配对 Grok 订阅，请先在「⚙️ 设置 → AI 来源」里输入访问密码并点「配对/保存」";
      }
    } else if (apiConfig.providerMode === "openai") {
      hasConfig = Boolean(apiConfig.customUrl);
      if (badge) {
        if (hasConfig) {
          badge.className = "status-badge status-badge-green";
          badge.textContent = "● 已启用自定义 OpenAI 接口 · 模型：" + (apiConfig.customModel || "gpt-4o");
        } else {
          badge.className = "status-badge status-badge-warn";
          badge.textContent = "● 已切换自定义接口，但尚未填写接口地址";
        }
      }
      if (lobbyHint) {
        lobbyHint.textContent = "● 已切换自定义接口但尚未填写接口地址，点击前往「⚙️ 设置」完成配置";
      }
    } else {
      hasConfig = Boolean(apiConfig.geminiKey);
      if (badge) {
        if (hasConfig) {
          badge.className = "status-badge status-badge-green";
          badge.textContent = "● 已配置 Google AI Studio 密钥（本地保存）· 首选模型：" + getEffectiveGeminiModel();
        } else {
          badge.className = "status-badge status-badge-warn";
          badge.textContent = "● 未配置 Google AI Studio 密钥 · 请在下方填写后开始推演";
        }
      }
      if (lobbyHint) {
        lobbyHint.textContent = "● 尚未配置 API 密钥，点击此处或右上角「⚙️ 设置」配置后即可游玩与 AI 一键生成";
      }
    }
    if (lobbyHint) {
      lobbyHint.style.display = hasConfig ? "none" : "flex";
    }
    updateActualModelLabels();
  }

  function selectAiSource(source) {
    cancelActiveConnectionTest();
    if (source === "grok") {
      apiConfig.providerMode = "grok";
      apiConfig.providerChosen = true;
      persistApiConfig();
      syncSettingsUI();
      refreshGrokStatus(false);
    } else {
      apiConfig.providerMode = apiConfig.providerMode === "openai" ? "openai" : "gemini";
      apiConfig.providerChosen = true;
      persistApiConfig();
      syncSettingsUI();
    }
  }

  function switchProviderMode(mode) {
    cancelActiveConnectionTest();
    apiConfig.providerMode = mode === "openai" ? "openai" : "gemini";
    apiConfig.providerChosen = true;
    persistApiConfig();
    syncSettingsUI();
  }

  function onCustomApiInput() {
    var cUrlEl = document.getElementById("custom-base-url");
    var cModEl = document.getElementById("custom-model-id");
    if (cUrlEl) apiConfig.customUrl = cUrlEl.value.trim();
    if (cModEl) apiConfig.customModel = cModEl.value.trim();
    persistApiConfig();
    updateApiStatusBadge();
  }

  function toggleKeyVisibility(inputId, btnEl) {
    var inp = document.getElementById(inputId);
    if (!inp) return;
    if (inp.type === "password") {
      inp.type = "text";
      if (btnEl) btnEl.textContent = "隐藏";
    } else {
      inp.type = "password";
      if (btnEl) btnEl.textContent = "显示";
    }
  }

  function onGeminiModelSelectChange() {
    var sel = document.getElementById("gemini-model-select");
    var customInput = document.getElementById("gemini-model-custom");
    if (!sel) return;
    if (sel.value === "__custom__") {
      if (customInput) customInput.focus();
    } else {
      apiConfig.geminiModel = sel.value;
      if (customInput) customInput.value = "";
      apiConfig.geminiCustomModel = "";
      sessionActualModel = "";
      persistApiConfig();
    }
    updateEffectiveModelLabel();
    updateApiStatusBadge();
    if (benchmarkResultsCache.length > 0) renderBenchmarkResults(benchmarkResultsCache);
  }

  function onGeminiCustomModelInput() {
    var sel = document.getElementById("gemini-model-select");
    var customInput = document.getElementById("gemini-model-custom");
    if (!customInput) return;
    var val = customInput.value.trim();
    apiConfig.geminiCustomModel = val;
    sessionActualModel = "";
    if (sel) {
      if (val) {
        sel.value = "__custom__";
      } else if (hasSelectOption(sel, apiConfig.geminiModel)) {
        sel.value = apiConfig.geminiModel;
      }
    }
    persistApiConfig();
    updateEffectiveModelLabel();
    updateApiStatusBadge();
  }

  function onFallbackSettingsChange() {
    var fbTimeEl = document.getElementById("first-byte-timeout-sec");
    var fbChainEl = document.getElementById("fallback-chain-input");
    if (fbTimeEl && fbTimeEl.value.trim() !== "") {
      apiConfig.firstByteTimeoutSec = normalizeFirstByteTimeoutSec(fbTimeEl.value);
    }
    if (fbChainEl) {
      apiConfig.fallbackChain = parseFallbackChain(fbChainEl.value);
    }
    persistApiConfig();
  }

  function onFallbackSettingsCommit() {
    onFallbackSettingsChange();
    var fbTimeEl = document.getElementById("first-byte-timeout-sec");
    var fbChainEl = document.getElementById("fallback-chain-input");
    if (fbTimeEl) fbTimeEl.value = String(getFirstByteTimeoutSec());
    if (fbChainEl) fbChainEl.value = getEffectiveFallbackChain().join(", ");
  }

  function saveGeminiConfig() {
    cancelActiveConnectionTest();
    var keyVal = document.getElementById("gemini-api-key").value.trim();
    var selVal = document.getElementById("gemini-model-select").value;
    var customModelVal = document.getElementById("gemini-model-custom").value.trim();
    var fbTimeEl = document.getElementById("first-byte-timeout-sec");
    var fbChainEl = document.getElementById("fallback-chain-input");

    if (selVal === "__custom__" && !customModelVal) {
      showToast("请填写手动输入的模型 ID，或从下拉框选择预设模型");
      return;
    }

    apiConfig.providerMode = "gemini";
    apiConfig.providerChosen = true;
    apiConfig.geminiKey = keyVal;
    if (selVal !== "__custom__") {
      apiConfig.geminiModel = selVal;
    }
    apiConfig.geminiCustomModel = customModelVal;
    if (fbTimeEl) apiConfig.firstByteTimeoutSec = normalizeFirstByteTimeoutSec(fbTimeEl.value);
    if (fbChainEl) apiConfig.fallbackChain = parseFallbackChain(fbChainEl.value);
    sessionActualModel = "";
    persistApiConfig();
    syncSettingsUI();
    if (keyVal) {
      showToast("密钥与模型设置已保存到本地浏览器，正在刷新可用模型...");
      refreshGeminiModels({ fromSave: true });
    } else {
      showToast("已保存模型设置（提示：密钥仍为空）");
    }
  }

  function clearGeminiKey() {
    apiConfig.geminiKey = "";
    var el = document.getElementById("gemini-api-key");
    if (el) el.value = "";
    persistApiConfig();
    syncSettingsUI();
    showToast("已清除本地保存的 Google AI Studio 密钥");
  }

  function saveCustomApi(options) {
    options = options || {};
    cancelActiveConnectionTest();
    var cUrlEl = document.getElementById("custom-base-url");
    var cKeyEl = document.getElementById("custom-api-key");
    var cModEl = document.getElementById("custom-model-id");
    var url = cUrlEl ? cUrlEl.value.trim() : (apiConfig.customUrl || "").trim();
    var key = cKeyEl ? cKeyEl.value.trim() : (apiConfig.customKey || "").trim();
    var model = cModEl ? cModEl.value.trim() : (apiConfig.customModel || "").trim();
    if (!url) {
      showToast("请先填写接口地址（Base URL）");
      return false;
    }
    apiConfig.providerMode = "openai";
    apiConfig.providerChosen = true;
    apiConfig.customUrl = url;
    apiConfig.customKey = key;
    apiConfig.customModel = model;
    persistApiConfig();
    syncSettingsUI();
    if (!options.silentToast) {
      showToast("已保存并启用自定义 OpenAI 接口");
    }
    return true;
  }

  async function refreshGeminiModels(options) {
    options = options || {};
    if (!options.fromSave) {
      captureApiInputsSilently();
    }
    if (apiConfig.providerMode !== "gemini") {
      showToast("当前未选中 Google AI Studio 模式");
      return;
    }
    var apiKey = (apiConfig.geminiKey || "").trim();
    if (!apiKey) {
      showToast("请先填写 Google AI Studio API 密钥");
      return;
    }

    var btn = document.getElementById("refresh-models-btn");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "刷新中...";
    }

    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timerId = controller ? setTimeout(function () {
      controller.abort();
    }, 20000) : null;

    try {
      var availableIds = [];
      var labelMap = {};
      var pageToken = "";
      var seenTokens = {};
      var pageCount = 0;

      while (pageCount < 20) {
        pageCount += 1;
        var url = "https://generativelanguage.googleapis.com/v1beta/models?key=" +
          encodeURIComponent(apiKey) +
          "&pageSize=1000";
        if (pageToken) {
          url += "&pageToken=" + encodeURIComponent(pageToken);
        }

        var res = await fetch(url, {
          method: "GET",
          signal: controller ? controller.signal : undefined
        });
        var data = null;
        try { data = await res.json(); } catch (e) {}

        if (!res.ok) {
          throw new Error(formatGeminiError(res.status, data, "models"));
        }
        if (!data || typeof data !== "object") {
          throw new Error("接口返回数据格式异常，无法解析模型列表");
        }

        var rawModels = Array.isArray(data.models) ? data.models : [];
        rawModels.forEach(function (m) {
          if (!m || !m.name) return;
          var methods = Array.isArray(m.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
          if (methods.indexOf("generateContent") === -1) return;
          var id = normalizeGeminiModelId(m.name);
          if (!id) return;
          if (availableIds.indexOf(id) === -1) {
            availableIds.push(id);
            var presetMeta = PRESET_GEMINI_MODELS.find(function (p) { return p.id === id; });
            if (presetMeta && presetMeta.label !== id) {
              labelMap[id] = presetMeta.label;
            } else {
              var disp = m.displayName ? String(m.displayName).trim() : "";
              labelMap[id] = disp && disp !== id ? (id + "（" + disp + "）") : id;
            }
          }
        });

        var nextToken = data.nextPageToken ? String(data.nextPageToken).trim() : "";
        if (!nextToken || seenTokens[nextToken]) break;
        seenTokens[nextToken] = true;
        pageToken = nextToken;
      }

      if (availableIds.length === 0) {
        showToast("未检测到支持 generateContent 的可用模型", 3500);
        return;
      }

      // 将推荐预设模型排在前面，其余按字母序排列
      var presetOrder = PRESET_GEMINI_MODELS.map(function (p) { return p.id; });
      availableIds.sort(function (a, b) {
        var ia = presetOrder.indexOf(a);
        var ib = presetOrder.indexOf(b);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a.localeCompare(b);
      });
      lastRefreshedGeminiModels = availableIds.slice();

      var sel = document.getElementById("gemini-model-select");
      if (sel) {
        sel.innerHTML = "";
        availableIds.forEach(function (id) {
          var opt = document.createElement("option");
          opt.value = id;
          opt.textContent = labelMap[id] || id;
          sel.appendChild(opt);
        });
        var customOpt = document.createElement("option");
        customOpt.value = "__custom__";
        customOpt.textContent = "手动输入其他模型 ID...";
        sel.appendChild(customOpt);

        if (!(apiConfig.geminiCustomModel || "").trim()) {
          if (availableIds.indexOf(apiConfig.geminiModel) === -1) {
            apiConfig.geminiModel = availableIds.indexOf(DEFAULT_GEMINI_MODEL) !== -1
              ? DEFAULT_GEMINI_MODEL
              : availableIds[0];
            persistApiConfig();
          }
        }
      }

      syncSettingsUI();
      showToast("✅ 已刷新 " + availableIds.length + " 个可用模型");
    } catch (err) {
      var errMsg;
      if (err && err.name === "AbortError") {
        errMsg = "刷新可用模型超时：请检查网络连接或代理设置";
      } else if (isNetworkFetchError(err)) {
        errMsg = "刷新可用模型失败：网络连接异常，国内网络通常需要开启代理";
      } else {
        errMsg = "刷新可用模型失败：" + (err && err.message ? err.message : "未知错误");
      }
      showToast(errMsg, 4000);
    } finally {
      if (timerId) clearTimeout(timerId);
      if (btn) {
        btn.disabled = false;
        btn.textContent = "🔄 刷新可用模型";
      }
    }
  }

  function isCommonTextBenchmarkModel(modelId) {
    var id = normalizeGeminiModelId(modelId).toLowerCase();
    if (!id) return false;
    if (!/^(gemini|gemma)-/.test(id)) return false;
    if (/(embedding|imagen|veo|tts|audio|robotics|computer-use|aqa|bisect|learnlm|native-audio|live|image|nano-banana)/i.test(id)) {
      return false;
    }
    return true;
  }

  function collectBenchmarkCandidateModels(selectValues, refreshedIds, customModel) {
    var candidates = [];
    function addUnique(id) {
      var clean = normalizeGeminiModelId(id);
      if (!clean || clean === "__custom__") return;
      var lower = clean.toLowerCase();
      if (!candidates.some(function (c) { return c.toLowerCase() === lower; })) {
        candidates.push(clean);
      }
    }
    if (customModel) addUnique(customModel);
    (selectValues || []).forEach(function (id) {
      if (isCommonTextBenchmarkModel(id)) addUnique(id);
    });
    PRESET_GEMINI_MODELS.forEach(function (p) {
      addUnique(p.id);
    });
    (refreshedIds || []).forEach(function (id) {
      if (isCommonTextBenchmarkModel(id)) addUnique(id);
    });
    return candidates.slice(0, 10);
  }

  async function benchmarkSingleGeminiModel(modelId, apiKey, timeoutMs) {
    var limitMs = timeoutMs || 15000;
    var startedAt = Date.now();
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timedOut = false;
    var timerId = controller ? setTimeout(function () {
      timedOut = true;
      controller.abort();
    }, limitMs) : null;

    try {
      var payload = {
        contents: [{ role: "user", parts: [{ text: "回复：好" }] }],
        generationConfig: {
          maxOutputTokens: 16,
          thinkingConfig: { thinkingLevel: "low" }
        }
      };
      var firstTextMs = null;
      var attempt = await sendGeminiStreamRequest(
        modelId,
        apiKey,
        payload,
        controller ? controller.signal : undefined,
        function () {
          if (firstTextMs === null) {
            firstTextMs = Date.now() - startedAt;
          }
        }
      );
      if (!attempt.ok && attempt.status === 400 && isThinkingConfigUnsupportedError(attempt.data)) {
        var plainPayload = {
          contents: [{ role: "user", parts: [{ text: "回复：好" }] }],
          generationConfig: {
            maxOutputTokens: 16
          }
        };
        firstTextMs = null;
        attempt = await sendGeminiStreamRequest(
          modelId,
          apiKey,
          plainPayload,
          controller ? controller.signal : undefined,
          function () {
            if (firstTextMs === null) {
              firstTextMs = Date.now() - startedAt;
            }
          }
        );
      }
      if (attempt.ok) {
        var ms = firstTextMs !== null ? firstTextMs : (Date.now() - startedAt);
        var secStr = (ms / 1000).toFixed(2);
        return {
          model: modelId,
          status: "ok",
          cssClass: "ok",
          elapsedSec: Number(secStr),
          label: "可用（首字耗时 " + secStr + " 秒）"
        };
      }
      var st = attempt.status;
      if (st === 503 || st >= 500) {
        return { model: modelId, status: String(st), cssClass: "warn", label: "繁忙 " + st };
      }
      if (st === 429) {
        return { model: modelId, status: "429", cssClass: "err", label: "需付费 429" };
      }
      if (st === 404) {
        return { model: modelId, status: "404", cssClass: "err", label: "已下架 404" };
      }
      if (st === 401 || st === 403) {
        return { model: modelId, status: String(st), cssClass: "err", label: "密钥无效 " + st };
      }
      return { model: modelId, status: String(st || "err"), cssClass: "err", label: "失败 " + (st || "") };
    } catch (err) {
      if (timedOut || (err && err.name === "AbortError")) {
        return { model: modelId, status: "timeout", cssClass: "warn", label: "超时（>" + Math.round(limitMs / 1000) + "秒）" };
      }
      if (isNetworkFetchError(err)) {
        return { model: modelId, status: "network", cssClass: "err", label: "网络连接失败" };
      }
      var msg = err && err.message ? err.message : "未知错误";
      if (/503|500|繁忙/.test(msg)) return { model: modelId, status: "503", cssClass: "warn", label: "繁忙 503" };
      if (/429|付费|额度/.test(msg)) return { model: modelId, status: "429", cssClass: "err", label: "需付费 429" };
      if (/404|下架/.test(msg)) return { model: modelId, status: "404", cssClass: "err", label: "已下架 404" };
      if (/401|403|密钥/.test(msg)) return { model: modelId, status: "401", cssClass: "err", label: "密钥无效" };
      return { model: modelId, status: "error", cssClass: "err", label: "失败：" + msg.slice(0, 24) };
    } finally {
      if (timerId) clearTimeout(timerId);
    }
  }

  function selectBenchmarkModel(modelId) {
    var clean = normalizeGeminiModelId(modelId);
    if (!clean) return;
    apiConfig.providerMode = "gemini";
    apiConfig.geminiModel = clean;
    apiConfig.geminiCustomModel = "";
    sessionActualModel = "";
    persistApiConfig();
    syncSettingsUI();
    showToast("已设为当前模型：" + clean);
  }

  function renderBenchmarkResults(rows) {
    if (typeof document === "undefined") return;
    var box = document.getElementById("model-benchmark-box");
    var listEl = document.getElementById("model-benchmark-list");
    if (!box || !listEl) return;
    box.style.display = "block";
    listEl.innerHTML = "";
    var currentModel = getEffectiveGeminiModel();

    rows.forEach(function (r) {
      var rowDiv = document.createElement("div");
      rowDiv.className = "benchmark-row";

      var infoDiv = document.createElement("div");
      infoDiv.className = "benchmark-row-info";

      var nameDiv = document.createElement("div");
      nameDiv.className = "benchmark-model-name";
      nameDiv.textContent = r.model;

      var statusDiv = document.createElement("div");
      statusDiv.className = "benchmark-status " + (r.cssClass || "pending");
      statusDiv.textContent = r.label;

      infoDiv.appendChild(nameDiv);
      infoDiv.appendChild(statusDiv);
      rowDiv.appendChild(infoDiv);

      var useBtn = document.createElement("button");
      useBtn.type = "button";
      var isCurrent = currentModel.toLowerCase() === r.model.toLowerCase();
      useBtn.className = "benchmark-use-btn" + (isCurrent ? " active" : "");
      useBtn.textContent = isCurrent ? "已是当前" : "设为当前";
      useBtn.onclick = function () {
        selectBenchmarkModel(r.model);
      };
      rowDiv.appendChild(useBtn);
      listEl.appendChild(rowDiv);
    });
  }

  async function benchmarkGeminiModels() {
    if (isBenchmarking) return;
    captureApiInputsSilently();
    if (apiConfig.providerMode !== "gemini") {
      showToast("当前未选中 Google AI Studio 模式");
      return;
    }
    var apiKey = (apiConfig.geminiKey || "").trim();
    if (!apiKey) {
      showToast("请先填写 Google AI Studio API 密钥");
      return;
    }

    var selEl = document.getElementById("gemini-model-select");
    var selValues = [];
    if (selEl) {
      for (var i = 0; i < selEl.options.length; i++) {
        var v = selEl.options[i].value;
        if (v && v !== "__custom__") selValues.push(v);
      }
    }
    var customVal = (apiConfig.geminiCustomModel || "").trim();
    var models = collectBenchmarkCandidateModels(selValues, lastRefreshedGeminiModels, customVal);
    if (!models.length) {
      showToast("未找到可测速的模型");
      return;
    }

    isBenchmarking = true;
    var btn = document.getElementById("benchmark-models-btn");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "测速中...";
    }

    var summaryEl = document.getElementById("model-benchmark-summary");
    benchmarkResultsCache = models.map(function (m) {
      return { model: m, status: "pending", cssClass: "pending", label: "等待测速..." };
    });
    renderBenchmarkResults(benchmarkResultsCache);

    try {
      var okCount = 0;
      for (var idx = 0; idx < models.length; idx++) {
        var mId = models[idx];
        benchmarkResultsCache[idx] = { model: mId, status: "running", cssClass: "pending", label: "⏳ 正在测速（15秒超时）..." };
        if (summaryEl) {
          summaryEl.textContent = "正在测速 (" + (idx + 1) + "/" + models.length + ")：" + mId;
        }
        renderBenchmarkResults(benchmarkResultsCache);

        var res = await benchmarkSingleGeminiModel(mId, apiKey, 15000);
        benchmarkResultsCache[idx] = res;
        if (res.status === "ok") okCount += 1;
        renderBenchmarkResults(benchmarkResultsCache);
      }
      if (summaryEl) {
        summaryEl.textContent = "测速完成：共 " + models.length + " 个模型，其中 " + okCount + " 个可用";
      }
      showToast("模型测速完成：" + okCount + "/" + models.length + " 个可用");
    } finally {
      isBenchmarking = false;
      if (btn) {
        btn.disabled = false;
        btn.textContent = "⚡ 模型测速";
      }
    }
  }

  async function testApiConnection(explicitMode) {
    cancelActiveConnectionTest();
    var mySeq = activeTestConnSeq;
    var myController = typeof AbortController !== "undefined" ? new AbortController() : null;
    activeTestAbortController = myController;

    if (typeof document !== "undefined") {
      var bannerClear = document.getElementById("error-banner");
      if (bannerClear) bannerClear.style.display = "none";
    }

    if (explicitMode === "openai") {
      if (typeof document !== "undefined") {
        var okSaved = saveCustomApi({ silentToast: true });
        if (!okSaved) return;
      } else {
        apiConfig.providerMode = "openai";
        apiConfig.providerChosen = true;
        persistApiConfig();
      }
      // saveCustomApi 调用了 cancelActiveConnectionTest()，需重新锁定本次测试序号与控制器
      mySeq = activeTestConnSeq;
      myController = typeof AbortController !== "undefined" ? new AbortController() : null;
      activeTestAbortController = myController;
    } else if (explicitMode === "gemini") {
      captureApiInputsSilently();
      if (apiConfig.providerMode !== "gemini") {
        apiConfig.providerMode = "gemini";
        apiConfig.providerChosen = true;
        persistApiConfig();
        syncSettingsUI();
      }
    } else if (explicitMode === "grok" || apiConfig.providerMode === "grok") {
      return await testGrokConnection();
    } else {
      captureApiInputsSilently();
    }

    var testedMode = apiConfig.providerMode;
    if (testedMode === "grok") {
      return await testGrokConnection();
    }

    showToast(testedMode === "openai" ? "正在测试自定义接口连通性，请稍候..." : "正在测试 Gemini 接口连通性，请稍候...");
    var switchNotices = [];
    try {
      var reply = await aiProvider.streamChat({
        system: "你是连通性测试助手。",
        messages: [{ role: "user", content: "请只回复“连接成功”四个字，不要附加其他内容。" }],
        purpose: "connection_test",
        maxOutputTokens: testedMode === "openai" ? 64 : 2048,
        timeoutMs: testedMode === "openai" ? 60000 : 90000,
        signal: myController ? myController.signal : undefined,
        silentSwitchToast: true,
        onModelSwitch: function (fromModel, toModel, reason, msg) {
          if (mySeq !== activeTestConnSeq) return;
          switchNotices.push(msg || (fromModel + " 不可用，已切换至 " + toModel));
        }
      });

      if (mySeq !== activeTestConnSeq) return;

      if (reply && reply.trim()) {
        if (testedMode === "openai") {
          var customModelName = (apiConfig.customModel || "gpt-4o").trim() || "gpt-4o";
          showToast("✅ 自定义接口连接成功！当前使用：自定义接口 · " + customModelName, 3600);
        } else if (switchNotices.length > 0) {
          showToast("⚠️ " + switchNotices[switchNotices.length - 1] + "（测试已连通）", 4800);
        } else {
          showToast("✅ 接口连接成功！当前使用：" + (sessionActualModel || getEffectiveGeminiModel()), 3000);
        }
      } else {
        showToast("已收到响应，但内容为空");
      }
    } catch (err) {
      if (mySeq !== activeTestConnSeq) return;
      var errText = (err && err.message) ? err.message : "未知错误";
      showToast("连接失败：" + errText, 4000);
      if (typeof document !== "undefined") {
        var banner = document.getElementById("error-banner");
        var text = document.getElementById("error-text");
        if (banner && text) {
          text.textContent = "测试连接失败：" + errText;
          banner.style.display = "flex";
        }
      }
    } finally {
      if (activeTestAbortController === myController) {
        activeTestAbortController = null;
      }
    }
  }

  function renderDrawer() {
    var synthOn = isSynthesisEnabledForWorldbook(activeWorldbook);
    document.getElementById("drawer-location").textContent = gameState.location;
    var bpLabel = document.getElementById("drawer-backpack-label");
    if (bpLabel) {
      bpLabel.textContent = synthOn ? "🎒 随身背包（勾选材料，合计2件以上可合成；同一种物品有多个也可合成）" : "🎒 随身物品栏";
    }
    var bp = document.getElementById("backpack-list");
    bp.innerHTML = "";
    if (!gameState.backpack.length) {
      var emptyDiv = document.createElement("div");
      emptyDiv.style.fontSize = "12.5px";
      emptyDiv.style.color = "var(--text-sub)";
      emptyDiv.style.padding = "4px 0";
      emptyDiv.textContent = synthOn ? "背包暂无物品" : "随身物品栏为空";
      bp.appendChild(emptyDiv);
    }
    gameState.backpack.forEach(function (item) {
      var stock = Math.max(1, Math.floor(Number(item.count) || 1));
      var label = document.createElement("label");
      label.className = "inv-item" + (synthOn ? "" : " inv-item-plain");

      var mainPart = document.createElement("span");
      mainPart.className = "inv-item-main";
      var cb = null;
      if (synthOn) {
        cb = document.createElement("input");
        cb.type = "checkbox";
        cb.className = "inv-check";
        cb.value = item.name;
        cb.setAttribute("data-max-count", String(stock));
        cb.setAttribute("data-use-count", String(stock));
        mainPart.appendChild(cb);
      }
      var span = document.createElement("span");
      span.className = "inv-item-label";
      span.textContent = item.name + " x" + stock;
      mainPart.appendChild(span);
      label.appendChild(mainPart);

      if (synthOn && stock >= 2) {
        var qtyPicker = document.createElement("div");
        qtyPicker.className = "inv-qty-picker";
        qtyPicker.style.display = "none";
        qtyPicker.onclick = function (ev) {
          if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
          if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
        };

        var minusBtn = document.createElement("button");
        minusBtn.type = "button";
        minusBtn.className = "inv-qty-btn inv-qty-minus";
        minusBtn.setAttribute("aria-label", "减少" + item.name + "使用数量");
        minusBtn.textContent = "−";

        var qtyVal = document.createElement("span");
        qtyVal.className = "inv-qty-val";
        qtyVal.textContent = String(stock);

        var plusBtn = document.createElement("button");
        plusBtn.type = "button";
        plusBtn.className = "inv-qty-btn inv-qty-plus";
        plusBtn.setAttribute("aria-label", "增加" + item.name + "使用数量");
        plusBtn.textContent = "+";

        function syncPickerState(nextCount) {
          var clamped = Math.max(1, Math.min(stock, Math.floor(Number(nextCount) || stock)));
          cb.setAttribute("data-use-count", String(clamped));
          qtyVal.textContent = String(clamped);
          minusBtn.disabled = clamped <= 1;
          plusBtn.disabled = clamped >= stock;
        }

        minusBtn.onclick = function (ev) {
          if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
          if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
          var cur = parseInt(cb.getAttribute("data-use-count"), 10) || stock;
          syncPickerState(cur - 1);
          updateSynthSelectedBtn();
        };

        plusBtn.onclick = function (ev) {
          if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
          if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
          var cur = parseInt(cb.getAttribute("data-use-count"), 10) || stock;
          syncPickerState(cur + 1);
          updateSynthSelectedBtn();
        };

        qtyPicker.appendChild(minusBtn);
        qtyPicker.appendChild(qtyVal);
        qtyPicker.appendChild(plusBtn);
        label.appendChild(qtyPicker);

        cb.onchange = function () {
          if (cb.checked) {
            var cur = parseInt(cb.getAttribute("data-use-count"), 10);
            syncPickerState(!isNaN(cur) && cur >= 1 ? cur : stock);
            qtyPicker.style.display = "inline-flex";
          } else {
            // 取消勾选后恢复默认使用全部库存并隐藏选择器
            syncPickerState(stock);
            qtyPicker.style.display = "none";
          }
          updateSynthSelectedBtn();
        };
      } else if (synthOn && cb) {
        cb.onchange = updateSynthSelectedBtn;
      }

      bp.appendChild(label);
    });
    updateSynthSelectedBtn();

    var npcBox = document.getElementById("npc-list");
    var npcList = normalizeNpcList(gameState.npcs);
    npcBox.innerHTML = npcList.length
      ? npcList.map(function (n) {
          var meta = [n.relation || "相识", "好感 " + n.affection].join(" · ");
          return "• " + escapeHtml(n.name + (n.role ? "（" + n.role + "）" : "") + " [" + meta + "]");
        }).join("<br>")
      : "暂无结识人物";

    var verLabel = document.getElementById("drawer-version-label");
    if (verLabel) verLabel.textContent = "当前版本 v" + APP_VERSION;
  }

  function getSelectedSynthMaterials() {
    if (typeof document === "undefined") return { items: [], totalCount: 0 };
    var checks = Array.from(document.querySelectorAll(".inv-check:checked"));
    var items = [];
    var totalCount = 0;
    checks.forEach(function (c) {
      var name = String(c.value || "").trim();
      if (!name) return;
      var maxCount = Math.max(1, parseInt(c.getAttribute("data-max-count"), 10) || 1);
      var rawUse = parseInt(c.getAttribute("data-use-count"), 10);
      var useCount = (!isNaN(rawUse) && rawUse >= 1) ? Math.min(maxCount, rawUse) : maxCount;
      items.push({ name: name, count: useCount });
      totalCount += useCount;
    });
    return { items: items, totalCount: totalCount };
  }

  function buildSynthPromptFromSelection(materials) {
    var list = (Array.isArray(materials) ? materials : []).filter(function (m) {
      return m && m.name && (Number(m.count) || 0) > 0;
    });
    if (list.length === 0) return "";
    var formatted = list.map(function (m) {
      var qty = Math.max(1, Math.floor(Number(m.count) || 1));
      return m.name + " x" + qty;
    });
    return "【发动终极万物合成】将背包中的 [" + formatted.join(" + ") + "] 进行跨界融合！本次消耗材料：" + formatted.join("、") + "。";
  }

  function updateSynthSelectedBtn() {
    var btn = document.getElementById("synth-selected-btn");
    if (!btn) return;
    if (!isSynthesisEnabledForWorldbook(activeWorldbook)) {
      btn.style.display = "none";
      return;
    }
    var selected = getSelectedSynthMaterials();
    if (selected.totalCount >= 2) {
      btn.style.display = "block";
      btn.disabled = false;
      btn.textContent = "⚡ 立即合成选中物品（共 " + selected.totalCount + " 件）";
    } else {
      btn.style.display = "none";
      btn.textContent = "⚡ 立即合成选中物品";
    }
  }

  function synthesizeSelectedItems() {
    var selected = getSelectedSynthMaterials();
    if (selected.totalCount < 2) return;
    var promptText = buildSynthPromptFromSelection(selected.items);
    if (!promptText) return;
    setPendingSynthMaterials(selected.items, promptText);
    closeOverlay("drawer-overlay");
    fillAndSend(promptText, { synthMaterials: selected.items });
  }

  function addManualItem() {
    var inp = document.getElementById("new-item-input");
    var parsed = parseItemEntry(inp.value);
    if (!parsed) return;
    var idx = findBackpackMatchIndex(gameState.backpack, parsed.name, true);
    if (idx !== -1) {
      gameState.backpack[idx].count += parsed.count;
    } else {
      gameState.backpack.push({ name: parsed.name, count: parsed.count });
    }
    inp.value = "";
    renderDrawer();
    persistAutoSave();
    showToast("已收纳：" + parsed.name + (parsed.count > 1 ? " x" + parsed.count : ""));
  }

  // 记忆系统
  function switchMemTab(tab) {
    document.getElementById("tab-mem-manage").classList.toggle("active", tab === "manage");
    document.getElementById("tab-mem-enhance").classList.toggle("active", tab === "enhance");
    document.getElementById("mem-pane-manage").style.display = tab === "manage" ? "block" : "none";
    document.getElementById("mem-pane-enhance").style.display = tab === "enhance" ? "block" : "none";
  }

  function filterMemories(cat, btnEl) {
    currentMemFilter = cat;
    var chips = document.querySelectorAll("#mem-filter-chips .chip-btn");
    chips.forEach(function (c) {
      c.style.background = "";
      c.style.color = "";
    });
    if (btnEl) {
      btnEl.style.background = "var(--accent)";
      btnEl.style.color = "#fff";
    }
    renderMemoryList();
  }

  function renderMemoryList() {
    var list = document.getElementById("memory-list");
    if (!list) return;
    list.innerHTML = "";
    var filtered = gameState.memories.filter(function (m) {
      if (currentMemFilter === "全部") return true;
      if (currentMemFilter === "置顶永久") return m.pinned;
      return m.category === currentMemFilter;
    });
    if (filtered.length === 0) {
      list.innerHTML = '<div style="text-align:center;color:var(--text-sub);font-size:13px;padding:18px;">暂无该分类记忆</div>';
      return;
    }
    filtered.forEach(function (m) {
      var card = document.createElement("div");
      card.className = "mem-item" + (m.pinned ? " pinned" : "");
      var top = document.createElement("div");
      top.className = "mem-top";
      top.innerHTML = "<span>" + (m.pinned ? "📌 置顶 · " : "") + escapeHtml(m.category) + "</span>";

      var acts = document.createElement("div");
      acts.className = "mem-actions";

      var pinBtn = document.createElement("button");
      pinBtn.type = "button";
      pinBtn.textContent = m.pinned ? "取消置顶" : "置顶";
      pinBtn.onclick = function () {
        m.pinned = !m.pinned;
        persistAutoSave();
        renderMemoryList();
      };

      var bodyDiv = document.createElement("div");
      bodyDiv.style.fontSize = "13.5px";
      bodyDiv.textContent = m.text;

      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.textContent = "编辑";
      editBtn.onclick = function () {
        var area = card.querySelector("textarea");
        if (area) {
          m.text = area.value.trim() || m.text;
          persistAutoSave();
          renderMemoryList();
          showToast("记忆已更新");
        } else {
          var ta = document.createElement("textarea");
          ta.className = "field-input";
          ta.rows = 2;
          ta.value = m.text;
          bodyDiv.replaceWith(ta);
          editBtn.textContent = "保存";
        }
      };

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.textContent = "删除";
      delBtn.onclick = function () {
        gameState.memories = gameState.memories.filter(function (x) {
          return x.id !== m.id;
        });
        persistAutoSave();
        renderMemoryList();
      };

      acts.appendChild(pinBtn);
      acts.appendChild(editBtn);
      acts.appendChild(delBtn);
      top.appendChild(acts);

      card.appendChild(top);
      card.appendChild(bodyDiv);
      list.appendChild(card);
    });
  }

  function addMemoryItem() {
    var text = document.getElementById("new-mem-text").value.trim();
    var cat = document.getElementById("new-mem-cat").value;
    var pin = document.getElementById("new-mem-pin").checked;
    if (!text) return;
    gameState.memories.unshift({
      id: "m_" + Date.now(),
      category: cat,
      pinned: pin,
      text: text
    });
    document.getElementById("new-mem-text").value = "";
    document.getElementById("new-mem-pin").checked = false;
    persistAutoSave();
    renderMemoryList();
    showToast("已写入长期记忆库");
  }

  function toggleAutoEnhance(val) {
    gameState.settings.autoEnhance = val;
    persistAutoSave();
    showToast(val ? "已开启自动记忆提取" : "已关闭自动记忆提取");
  }

  // 引擎与篇幅偏好
  function selectEngine(engineId, cardEl) {
    captureApiInputsSilently();
    gameState.settings.engine = engineId;
    document.querySelectorAll("#engine-cards .select-card").forEach(function (c) {
      c.classList.remove("active");
    });
    if (cardEl) cardEl.classList.add("active");
    if (typeof document === "undefined" || !document.getElementById("game-view") || document.getElementById("game-view").style.display !== "none") {
      persistAutoSave();
    }
    showToast("已切换推演风格引擎");
  }

  function selectWritingStyle(styleId, cardEl) {
    gameState.settings.writingStyle = normalizeWritingStyle(styleId);
    if (typeof document !== "undefined") {
      document.querySelectorAll("#writing-style-cards .style-card").forEach(function (c) {
        c.classList.remove("active");
      });
      if (cardEl) {
        cardEl.classList.add("active");
      } else {
        var target = document.querySelector('#writing-style-cards .style-card[data-style="' + gameState.settings.writingStyle + '"]');
        if (target) target.classList.add("active");
      }
      if (!document.getElementById("game-view") || document.getElementById("game-view").style.display !== "none") {
        persistAutoSave();
      }
    }
    var preset = WRITING_STYLE_PRESETS[gameState.settings.writingStyle] || WRITING_STYLE_PRESETS.literary;
    showToast("文风已切换为：" + preset.name);
  }

  function onCustomWritingStyleInput() {
    var el = document.getElementById("custom-writing-style");
    if (!el) return;
    gameState.settings.customWritingStyle = el.value;
    if (!document.getElementById("game-view") || document.getElementById("game-view").style.display !== "none") {
      persistAutoSave();
    }
  }

  function setStoryLength(len) {
    var normalized = (len === "short" || len === "long") ? len : "medium";
    gameState.settings.length = normalized;
    gameState.settings.lengthVersion = 2;
    if (typeof document !== "undefined") {
      var sEl = document.getElementById("len-short");
      var mEl = document.getElementById("len-medium");
      var lEl = document.getElementById("len-long");
      if (sEl) sEl.classList.toggle("active", normalized === "short");
      if (mEl) mEl.classList.toggle("active", normalized === "medium");
      if (lEl) lEl.classList.toggle("active", normalized === "long");
      if (!document.getElementById("game-view") || document.getElementById("game-view").style.display !== "none") {
        persistAutoSave();
      }
    }
    var spec = STORY_LENGTH_SPECS[normalized] || STORY_LENGTH_SPECS.medium;
    showToast("每段篇幅已设为：" + spec.label + "（" + spec.wordRange + "）");
  }

  // 多存档系统（每个世界书最多 10 个存档槽）+ 旧存档迁移 + 存档码导入导出
  var MAX_NPC_CHAT_HISTORY = 40;

  function formatSaveTimestamp(ts) {
    var d = ts ? new Date(ts) : new Date();
    if (isNaN(d.getTime())) d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    var hh = String(d.getHours()).padStart(2, "0");
    var mm = String(d.getMinutes()).padStart(2, "0");
    return m + "-" + day + " " + hh + ":" + mm;
  }

  function extractSavePreviewText(st, book) {
    var hist = Array.isArray(st && st.history) ? st.history : [];
    for (var i = hist.length - 1; i >= 0; i--) {
      var item = hist[i];
      if (item && item.role === "ai" && !item.refused && item.text) {
        var clean = stripStateBlockForHistory(item.text)
          .replace(/\[SYNTHESIS\][\s\S]*?\[\/SYNTHESIS\]/gi, "")
          .replace(/\s+/g, " ")
          .trim();
        if (clean) return clean.length > 68 ? clean.slice(0, 68) + "…" : clean;
      }
    }
    if (st && st.openingEntry && typeof st.openingEntry.text === "string" && st.openingEntry.text.trim()) {
      var customOpen = st.openingEntry.text.replace(/\s+/g, " ").trim();
      return customOpen.length > 68 ? customOpen.slice(0, 68) + "…" : customOpen;
    }
    var opening = String((book && book.openingText) || "").replace(/\s+/g, " ").trim();
    if (opening) return opening.length > 68 ? opening.slice(0, 68) + "…" : opening;
    return "尚未推进剧情";
  }

  function cloneSaveStateForStorage(st) {
    var copy = JSON.parse(JSON.stringify(st || {}));
    if (copy && copy.settings) {
      delete copy.settings.customKey;
    }
    return copy;
  }

  function buildSaveSlotRecord(book, st, opts) {
    opts = opts || {};
    var wb = book || getWorldbookById(st && st.worldbookId) || createBuiltinWorldbook();
    var merged = mergeGameState(st || {}, wb);
    var id = String(opts.id || merged.activeSaveId || ("save_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6)));
    merged.activeSaveId = id;
    var defaultName = opts.name || (merged.persona && merged.persona.name ? ("存档 · " + merged.persona.name) : "冒险存档");
    return {
      id: id,
      name: String(defaultName).trim().slice(0, 40) || "冒险存档",
      worldbookId: wb.id,
      worldbookName: wb.name || "",
      savedAt: Number(opts.savedAt) || Date.now(),
      clockText: formatClockText(merged.clock, merged.scene && merged.scene.time),
      turn: Number(merged.turn) || 1,
      preview: extractSavePreviewText(merged, wb),
      state: cloneSaveStateForStorage(merged)
    };
  }

  function persistWorldbookSaves(wbId, storeObj) {
    var targetId = wbId || BUILTIN_WORLDBOOK_ID;
    var payload = {
      activeSaveId: storeObj && storeObj.activeSaveId ? String(storeObj.activeSaveId) : "",
      slots: Array.isArray(storeObj && storeObj.slots) ? storeObj.slots.slice(0, MAX_SAVES_PER_WORLDBOOK) : []
    };
    safeStore.set(getWorldbookSavesStoreKey(targetId), JSON.stringify(payload));
    return payload;
  }

  function migrateMultiSavesForWorldbook(wbId) {
    var targetId = wbId || BUILTIN_WORLDBOOK_ID;
    var storeKey = getWorldbookSavesStoreKey(targetId);
    var existingRaw = safeStore.get(storeKey);
    if (existingRaw) {
      try {
        var parsedStore = JSON.parse(existingRaw);
        if (parsedStore && Array.isArray(parsedStore.slots)) {
          return parsedStore;
        }
      } catch (e) {}
    }

    var book = getWorldbookById(targetId) || createBuiltinWorldbook(targetId);
    var slots = [];
    var activeSaveId = "";

    function tryPushLegacy(rawStr, slotId, slotName, isAutosave) {
      if (!rawStr) return;
      try {
        var parsed = JSON.parse(rawStr);
        if (!parsed || !parsed.stats) return;
        migrateLegacyCustomSettings(parsed);
        var rec = buildSaveSlotRecord(book, parsed, { id: slotId, name: slotName });
        slots.push(rec);
        if (isAutosave || !activeSaveId) activeSaveId = rec.id;
      } catch (e) {}
    }

    var autoRaw = safeStore.get(getWorldbookAutosaveKey(targetId));
    if (!autoRaw && targetId === BUILTIN_WORLDBOOK_ID) {
      autoRaw = safeStore.get("synth_earth_autosave");
    }
    tryPushLegacy(autoRaw, "save_auto_legacy", "自动存档", true);

    for (var s = 1; s <= 3; s++) {
      var slotRaw = safeStore.get(getWorldbookSlotKey(targetId, s));
      if (!slotRaw && targetId === BUILTIN_WORLDBOOK_ID) {
        slotRaw = safeStore.get("synth_earth_slot_" + s);
      }
      tryPushLegacy(slotRaw, "save_manual_" + s, "手动存档 " + s, false);
    }

    var storeObj = {
      activeSaveId: activeSaveId || (slots[0] ? slots[0].id : ""),
      slots: slots.slice(0, MAX_SAVES_PER_WORLDBOOK)
    };
    if (slots.length > 0) {
      persistWorldbookSaves(targetId, storeObj);
    }
    return storeObj;
  }

  function getWorldbookSaves(wbId) {
    var targetId = wbId || BUILTIN_WORLDBOOK_ID;
    var store = migrateMultiSavesForWorldbook(targetId);
    if (!store || !Array.isArray(store.slots)) {
      return { activeSaveId: "", slots: [] };
    }
    var validActive = store.slots.some(function (s) { return s.id === store.activeSaveId; });
    if (!validActive) {
      store.activeSaveId = store.slots[0] ? store.slots[0].id : "";
    }
    return store;
  }

  function persistAutoSave() {
    var wb = activeWorldbook || getWorldbookById(gameState && gameState.worldbookId) || createBuiltinWorldbook();
    var wbId = wb.id || BUILTIN_WORLDBOOK_ID;
    var store = getWorldbookSaves(wbId);
    var curId = (gameState && gameState.activeSaveId) || store.activeSaveId || "";
    var idx = curId ? store.slots.findIndex(function (s) { return s.id === curId; }) : -1;

    if (idx !== -1) {
      var prevSlot = store.slots[idx];
      var updated = buildSaveSlotRecord(wb, gameState, { id: prevSlot.id, name: prevSlot.name });
      store.slots[idx] = updated;
      store.activeSaveId = updated.id;
      gameState.activeSaveId = updated.id;
    } else if (store.slots.length < MAX_SAVES_PER_WORLDBOOK) {
      var nextName = store.slots.length === 0 ? "自动存档" : ("存档 " + (store.slots.length + 1));
      if (gameState && gameState.persona && gameState.persona.name && store.slots.length > 0) {
        nextName = "存档 · " + gameState.persona.name;
      }
      var created = buildSaveSlotRecord(wb, gameState, { id: curId || undefined, name: nextName });
      store.slots.unshift(created);
      store.activeSaveId = created.id;
      gameState.activeSaveId = created.id;
    } else if (store.slots.length > 0) {
      var fallbackSlot = store.slots[0];
      var overwritten = buildSaveSlotRecord(wb, gameState, { id: fallbackSlot.id, name: fallbackSlot.name });
      store.slots[0] = overwritten;
      store.activeSaveId = overwritten.id;
      gameState.activeSaveId = overwritten.id;
    }

    persistWorldbookSaves(wbId, store);
    safeStore.set(getWorldbookAutosaveKey(wbId), JSON.stringify(gameState));
  }

  function createNewSaveSlot(wbId, opts) {
    opts = opts || {};
    var book = getWorldbookById(wbId) || activeWorldbook || createBuiltinWorldbook(wbId);
    var store = getWorldbookSaves(book.id);
    if (store.slots.length >= MAX_SAVES_PER_WORLDBOOK) {
      return { ok: false, error: "当前世界最多支持 " + MAX_SAVES_PER_WORLDBOOK + " 个存档，请先删除或覆盖旧存档。" };
    }
    var personaObj = null;
    if (opts.persona) {
      personaObj = normalizePersonaObject(opts.persona);
    } else if (opts.personaId) {
      personaObj = getPersonaById(opts.personaId);
    }
    var saveId = "save_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
    var nextState = createDefaultGameState(book, { activeSaveId: saveId, persona: personaObj });
    var defaultName = opts.name && String(opts.name).trim()
      ? String(opts.name).trim()
      : ("存档 " + (store.slots.length + 1) + (personaObj ? (" · " + personaObj.name) : ""));
    var rec = buildSaveSlotRecord(book, nextState, { id: saveId, name: defaultName });
    store.slots.unshift(rec);
    store.activeSaveId = rec.id;
    persistWorldbookSaves(book.id, store);
    safeStore.set(getWorldbookAutosaveKey(book.id), JSON.stringify(nextState));
    return { ok: true, slot: rec, state: nextState };
  }

  function loadSaveSlotById(wbId, saveId, opts) {
    opts = opts || {};
    var book = getWorldbookById(wbId);
    if (!book) return null;
    var store = getWorldbookSaves(book.id);
    var target = null;
    for (var i = 0; i < store.slots.length; i++) {
      if (store.slots[i].id === saveId) {
        target = store.slots[i];
        break;
      }
    }
    if (!target || !target.state) return null;
    var loadedState = mergeGameState(cloneSaveStateForStorage(target.state), book);
    loadedState.activeSaveId = target.id;
    store.activeSaveId = target.id;
    persistWorldbookSaves(book.id, store);
    safeStore.set(getWorldbookAutosaveKey(book.id), JSON.stringify(loadedState));
    if (!opts.storageOnly) {
      activeWorldbook = book;
      gameState = loadedState;
      if (typeof document !== "undefined") {
        var lobbyEl = document.getElementById("lobby-view");
        var gameEl = document.getElementById("game-view");
        if (lobbyEl) lobbyEl.style.display = "none";
        if (gameEl) gameEl.style.display = "flex";
        rebuildStreamFromHistory();
        renderQuickChips();
        syncUI();
      }
    }
    return loadedState;
  }

  function overwriteSaveSlotById(wbId, saveId) {
    var targetId = wbId || (activeWorldbook && activeWorldbook.id) || BUILTIN_WORLDBOOK_ID;
    var book = getWorldbookById(targetId) || activeWorldbook;
    if (!book) return false;
    var store = getWorldbookSaves(book.id);
    var idx = store.slots.findIndex(function (s) { return s.id === saveId; });
    if (idx === -1) return false;
    var prev = store.slots[idx];
    gameState.activeSaveId = prev.id;
    var updated = buildSaveSlotRecord(book, gameState, { id: prev.id, name: prev.name });
    store.slots[idx] = updated;
    store.activeSaveId = updated.id;
    persistWorldbookSaves(book.id, store);
    safeStore.set(getWorldbookAutosaveKey(book.id), JSON.stringify(gameState));
    return true;
  }

  function renameSaveSlot(wbId, saveId, newName) {
    var clean = String(newName || "").trim().slice(0, 40);
    if (!clean) return false;
    var store = getWorldbookSaves(wbId);
    var idx = store.slots.findIndex(function (s) { return s.id === saveId; });
    if (idx === -1) return false;
    store.slots[idx].name = clean;
    persistWorldbookSaves(wbId, store);
    return true;
  }

  function deleteSaveSlot(wbId, saveId) {
    var targetId = wbId || BUILTIN_WORLDBOOK_ID;
    var store = getWorldbookSaves(targetId);
    var idx = store.slots.findIndex(function (s) { return s.id === saveId; });
    if (idx === -1) return false;
    store.slots.splice(idx, 1);
    if (store.activeSaveId === saveId) {
      store.activeSaveId = store.slots[0] ? store.slots[0].id : "";
    }
    persistWorldbookSaves(targetId, store);
    if (store.slots.length === 0) {
      safeStore.remove(getWorldbookAutosaveKey(targetId));
    } else if (store.activeSaveId) {
      var nextActive = store.slots[0];
      safeStore.set(getWorldbookAutosaveKey(targetId), JSON.stringify(nextActive.state));
    }
    if (activeWorldbook && activeWorldbook.id === targetId && gameState && gameState.activeSaveId === saveId) {
      if (store.slots.length > 0 && store.activeSaveId) {
        loadSaveSlotById(targetId, store.activeSaveId);
      } else {
        gameState = createDefaultGameState(activeWorldbook);
        if (typeof document !== "undefined") {
          rebuildStreamFromHistory();
          syncUI();
        }
      }
    }
    return true;
  }

  function saveSlot(num) {
    var wbId = (activeWorldbook && activeWorldbook.id) || gameState.worldbookId || BUILTIN_WORLDBOOK_ID;
    safeStore.set(getWorldbookSlotKey(wbId, num), JSON.stringify(gameState));
    var store = getWorldbookSaves(wbId);
    var manualId = "save_manual_" + num;
    var idx = store.slots.findIndex(function (s) { return s.id === manualId; });
    var book = getWorldbookById(wbId) || activeWorldbook;
    if (idx !== -1) {
      store.slots[idx] = buildSaveSlotRecord(book, gameState, { id: manualId, name: store.slots[idx].name || ("手动存档 " + num) });
      persistWorldbookSaves(wbId, store);
    } else if (store.slots.length < MAX_SAVES_PER_WORLDBOOK) {
      store.slots.push(buildSaveSlotRecord(book, gameState, { id: manualId, name: "手动存档 " + num }));
      persistWorldbookSaves(wbId, store);
    }
    showToast("已保存至当前世界书存档槽 " + num);
  }

  function loadSlot(num) {
    var wbId = (activeWorldbook && activeWorldbook.id) || gameState.worldbookId || BUILTIN_WORLDBOOK_ID;
    var raw = safeStore.get(getWorldbookSlotKey(wbId, num));
    if (!raw) {
      showToast("当前世界书存档槽 " + num + " 为空");
      return;
    }
    try {
      var parsed = JSON.parse(raw);
      migrateLegacyCustomSettings(parsed);
      gameState = mergeGameState(parsed, activeWorldbook);
      rebuildStreamFromHistory();
      syncUI();
      persistAutoSave();
      closeOverlay("drawer-overlay");
      showToast("已读取存档槽 " + num);
    } catch (e) {
      showToast("存档解析失败");
    }
  }

  function exportSaveCode() {
    var box = document.getElementById("save-code-box");
    var safeCopy = JSON.parse(JSON.stringify(gameState));
    if (safeCopy.settings) {
      delete safeCopy.settings.customKey;
    }
    var str = JSON.stringify(safeCopy);
    box.value = str;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).then(function () {
        showToast("存档码已复制到剪贴板");
      }).catch(function () {
        fallbackCopy(box);
      });
    } else {
      fallbackCopy(box);
    }
  }

  function fallbackCopy(box) {
    box.select();
    try {
      document.execCommand("copy");
      showToast("存档码已复制到剪贴板");
    } catch (e) {
      showToast("已生成存档码，请手动全选复制");
    }
  }

  function importSaveAsNewSlot(rawJsonStr, saveName) {
    var raw = String(rawJsonStr || "").trim();
    if (!raw) return { ok: false, error: "请先粘贴存档码" };
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.stats) {
        return { ok: false, error: "存档数据结构不完整" };
      }
      migrateLegacyCustomSettings(parsed);
      var book = activeWorldbook || getWorldbookById(parsed.worldbookId) || createBuiltinWorldbook();
      var store = getWorldbookSaves(book.id);
      if (store.slots.length >= MAX_SAVES_PER_WORLDBOOK) {
        return { ok: false, error: "当前世界最多支持 " + MAX_SAVES_PER_WORLDBOOK + " 个存档，请先删除旧存档" };
      }
      var merged = mergeGameState(parsed, book);
      var saveId = "save_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
      merged.activeSaveId = saveId;
      var rec = buildSaveSlotRecord(book, merged, {
        id: saveId,
        name: saveName || ("导入存档 " + formatSaveTimestamp(Date.now()))
      });
      store.slots.unshift(rec);
      store.activeSaveId = rec.id;
      persistWorldbookSaves(book.id, store);
      activeWorldbook = book;
      gameState = merged;
      safeStore.set(getWorldbookAutosaveKey(book.id), JSON.stringify(gameState));
      if (typeof document !== "undefined") {
        rebuildStreamFromHistory();
        syncUI();
      }
      return { ok: true, slot: rec };
    } catch (e) {
      return { ok: false, error: "存档 JSON 格式无效" };
    }
  }

  function importSaveCode(asNewSlot) {
    var box = document.getElementById("save-code-box");
    var raw = box ? box.value.trim() : "";
    if (!raw) return;
    if (asNewSlot === true) {
      var res = importSaveAsNewSlot(raw);
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      closeOverlay("drawer-overlay");
      showToast("已导入为新存档：" + res.slot.name);
      return;
    }
    try {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.stats) {
        migrateLegacyCustomSettings(parsed);
        var keepId = gameState && gameState.activeSaveId ? gameState.activeSaveId : "";
        gameState = mergeGameState(parsed, activeWorldbook);
        if (keepId) gameState.activeSaveId = keepId;
        rebuildStreamFromHistory();
        syncUI();
        persistAutoSave();
        closeOverlay("drawer-overlay");
        showToast("存档导入成功");
      } else {
        showToast("存档数据结构不完整");
      }
    } catch (e) {
      showToast("存档 JSON 格式无效");
    }
  }

  function resetCurrentGame() {
    if (typeof document !== "undefined" && document.getElementById("new-game-persona-overlay") && activeWorldbook) {
      closeOverlay("drawer-overlay");
      openNewGamePersonaPicker(activeWorldbook.id, { mode: "reset" });
      return;
    }
    if (!window.confirm("确定要重开当前世界书吗？当前进度将被重置，API 密钥及其他存档不会受影响。")) {
      return;
    }
    var keepId = gameState && gameState.activeSaveId ? gameState.activeSaveId : "";
    var keepPersona = gameState && gameState.persona ? gameState.persona : null;
    gameState = createDefaultGameState(activeWorldbook, { activeSaveId: keepId, persona: keepPersona });
    rebuildStreamFromHistory();
    syncUI();
    persistAutoSave();
    closeOverlay("drawer-overlay");
    showToast("已重置当前世界书为初始状态");
  }

  function buildOpeningStoryCard(book, st) {
    var card = document.createElement("article");
    card.className = "story-card";
    card.setAttribute("data-turn", "1");

    var stateObj = st || gameState;
    var customOpening = (stateObj && stateObj.openingEntry && typeof stateObj.openingEntry.text === "string" && stateObj.openingEntry.text.trim())
      ? stateObj.openingEntry
      : null;

    var titleText = customOpening ? (customOpening.title || "第 1 段 · 专属序章") : (book.openingTitle || "第 1 段 · 序章");
    var subText = customOpening ? (customOpening.sub || stateObj.location || book.location || "") : (book.openingSub || book.location || "");
    var opening = customOpening ? customOpening.text.trim() : (String(book.openingText || "").trim() || "你的冒险由此展开。");

    var meta = document.createElement("div");
    meta.className = "card-meta";
    meta.innerHTML = "<span>" + escapeHtml(titleText) + "</span><span>" + escapeHtml(subText) + "</span>";
    card.appendChild(meta);

    opening.split(/\n+/).forEach(function (para) {
      var trimmed = para.trim();
      if (!trimmed) return;
      var p = document.createElement("p");
      p.textContent = trimmed;
      card.appendChild(p);
    });
    attachStorySceneImageUi(card, -1, customOpening && customOpening.imageKey ? customOpening.imageKey : "");
    return card;
  }

  function rebuildStreamFromHistory() {
    var stream = document.getElementById("story-stream");
    if (!stream) return;
    stream.innerHTML = "";
    var book = activeWorldbook || createBuiltinWorldbook();
    var history = gameState.history || [];
    var hasOpeningInHistory = Boolean(history.length > 0 && history[0] && history[0].isOpening);
    if (!hasOpeningInHistory) {
      stream.appendChild(buildOpeningStoryCard(book, gameState));
    }

    var lastAiIndex = -1;
    for (var i = history.length - 1; i >= 0; i--) {
      if (history[i].role === "ai") {
        lastAiIndex = i;
        break;
      }
    }

    history.forEach(function (item, idx) {
      if (item.role === "user") {
        appendUserBubble(item.text, Boolean(item.ooc));
      } else if (item.isOpening) {
        appendStoryCard(item.turn || 1, item.text, false, {
          isOpening: true,
          titleOverride: (gameState.openingEntry && gameState.openingEntry.title) || "第 1 段 · 专属序章",
          subOverride: (gameState.openingEntry && gameState.openingEntry.sub) || gameState.location,
          historyIndex: idx,
          imageKey: item.imageKey || (gameState.openingEntry && gameState.openingEntry.imageKey) || ""
        });
      } else {
        appendStoryCard(item.turn, item.text, idx === lastAiIndex, {
          refused: Boolean(item.refused),
          historyIndex: idx,
          imageKey: item.imageKey || "",
          settlement: item.settlement || null
        });
      }
    });
  }

  // 大厅标签页（世界书库 / 我的存档 / 我的角色）、所有世界存档汇总
  var activeLobbyTab = "books";

  function collectAllWorldbookSaves() {
    var seenWbIds = {};
    var wbList = [];
    (Array.isArray(worldbooks) ? worldbooks : []).forEach(function (w) {
      if (w && w.id && !seenWbIds[w.id]) {
        seenWbIds[w.id] = true;
        wbList.push(w);
      }
    });
    BUILTIN_WORLDBOOK_IDS.forEach(function (id) {
      if (!seenWbIds[id]) {
        var b = getWorldbookById(id) || createBuiltinWorldbook(id);
        if (b) {
          seenWbIds[id] = true;
          wbList.push(b);
        }
      }
    });

    var out = [];
    var inGame = typeof document !== "undefined" && document.getElementById("game-view") && document.getElementById("game-view").style.display !== "none";
    wbList.forEach(function (wb) {
      var store = getWorldbookSaves(wb.id);
      (store.slots || []).forEach(function (slot) {
        if (!slot || !slot.id) return;
        var st = slot.state || {};
        var personaName = (st.persona && st.persona.name) ? st.persona.name : (wb.playerIdentity || "默认主角");
        var place = (st.scene && st.scene.place) || st.location || wb.location || "";
        var clockText = slot.clockText || formatClockText(st.clock, st.scene && st.scene.time) || "第1天";
        var preview = slot.preview || extractSavePreviewText(st, wb);
        var isCurrent = Boolean(inGame && activeWorldbook && activeWorldbook.id === wb.id && gameState && gameState.activeSaveId === slot.id);
        out.push({
          wb: wb,
          wbId: wb.id,
          worldbookName: slot.worldbookName || wb.name || "未知世界",
          coverUrl: getWorldbookCoverUrl(wb),
          coverSvg: getWorldbookCoverSvg(wb),
          slot: slot,
          saveId: slot.id,
          name: slot.name || "未命名存档",
          savedAt: Number(slot.savedAt) || 0,
          turn: Number(slot.turn) || (st && st.turn) || 1,
          personaName: personaName,
          clockText: clockText,
          place: place,
          preview: preview,
          isCurrent: isCurrent
        });
      });
    });

    out.sort(function (a, b) { return (b.savedAt || 0) - (a.savedAt || 0); });
    return out;
  }

  function syncLobbyTabUI() {
    if (typeof document === "undefined") return;
    var tabs = ["books", "saves", "personas"];
    tabs.forEach(function (t) {
      var btn = document.getElementById("lobby-tab-" + t);
      var pane = document.getElementById("lobby-pane-" + t);
      var isAct = activeLobbyTab === t;
      if (btn) {
        btn.classList.toggle("active", isAct);
        btn.setAttribute("aria-selected", isAct ? "true" : "false");
      }
      if (pane) {
        pane.style.display = isAct ? "block" : "none";
      }
    });
    var savesBadge = document.getElementById("lobby-saves-badge");
    if (savesBadge) {
      var count = collectAllWorldbookSaves().length;
      savesBadge.textContent = count > 0 ? ("(" + count + ")") : "";
    }
  }

  function switchLobbyTab(tab) {
    if (tab !== "books" && tab !== "saves" && tab !== "personas") {
      tab = "books";
    }
    activeLobbyTab = tab;
    if (tab === "saves") {
      renderAllSavesList();
    } else if (tab === "personas") {
      renderLobbyPersonasPane();
    } else {
      renderLobby();
    }
    syncLobbyTabUI();
    return activeLobbyTab;
  }

  function renderAllSavesList() {
    if (typeof document === "undefined") return;
    var listEl = document.getElementById("all-saves-list");
    if (!listEl) return;
    listEl.innerHTML = "";
    var saves = collectAllWorldbookSaves();
    var savesBadge = document.getElementById("lobby-saves-badge");
    if (savesBadge) {
      savesBadge.textContent = saves.length > 0 ? ("(" + saves.length + ")") : "";
    }

    if (saves.length === 0) {
      listEl.innerHTML = '<div class="mem-item wb-empty-tip">暂无存档记录，前往「世界书库」选择一部世界书即可开启新冒险。</div>';
      return;
    }

    saves.forEach(function (entry) {
      var card = document.createElement("article");
      card.className = "all-save-card" + (entry.isCurrent ? " is-current" : "");

      var thumbWrap = document.createElement("div");
      thumbWrap.className = "save-thumb-wrap";
      if (entry.coverUrl) {
        var img = document.createElement("img");
        img.className = "save-thumb-img";
        img.src = entry.coverUrl;
        img.alt = entry.worldbookName || "存档封面";
        img.loading = "lazy";
        img.onerror = function () {
          if (thumbWrap.contains(img)) img.remove();
          if (!thumbWrap.querySelector(".wb-cover-svg-fallback")) {
            var svgBox = document.createElement("div");
            svgBox.className = "wb-cover-svg-fallback";
            svgBox.innerHTML = entry.coverSvg;
            thumbWrap.appendChild(svgBox);
          }
        };
        thumbWrap.appendChild(img);
      } else {
        var svgHolder = document.createElement("div");
        svgHolder.className = "wb-cover-svg-fallback";
        svgHolder.innerHTML = entry.coverSvg;
        thumbWrap.appendChild(svgHolder);
      }
      card.appendChild(thumbWrap);

      var info = document.createElement("div");
      info.className = "all-save-info";

      var head = document.createElement("div");
      head.className = "all-save-head";
      var title = document.createElement("strong");
      title.className = "all-save-name";
      title.textContent = entry.name;
      head.appendChild(title);
      if (entry.isCurrent) {
        var curBadge = document.createElement("span");
        curBadge.className = "save-current-badge";
        curBadge.textContent = "当前";
        head.appendChild(curBadge);
      }
      info.appendChild(head);

      var worldRow = document.createElement("div");
      worldRow.className = "all-save-meta";
      worldRow.textContent = entry.worldbookName + " · 主角：" + entry.personaName;
      info.appendChild(worldRow);

      var timeRow = document.createElement("div");
      timeRow.className = "all-save-meta";
      timeRow.textContent = entry.clockText + (entry.place ? (" · " + entry.place) : "") + " · 第" + entry.turn + "段";
      info.appendChild(timeRow);

      var preview = document.createElement("div");
      preview.className = "all-save-preview";
      preview.textContent = entry.preview;
      info.appendChild(preview);

      var ops = document.createElement("div");
      ops.className = "all-save-ops";

      var contBtn = document.createElement("button");
      contBtn.type = "button";
      contBtn.className = "mini-btn primary-mini";
      contBtn.textContent = "继续";
      contBtn.onclick = function () {
        if (typeof document !== "undefined" && apiConfig.providerMode === "grok" && !isGrokPaired()) {
          showToast("请先在 设置 → AI 来源 里输入访问密码并点「配对/保存」", 4500);
          openOverlay("model-overlay");
          return;
        }
        loadSaveSlotById(entry.wbId, entry.saveId);
      };
      ops.appendChild(contBtn);

      var renBtn = document.createElement("button");
      renBtn.type = "button";
      renBtn.className = "mini-btn";
      renBtn.textContent = "重命名";
      renBtn.onclick = function () {
        var nextName = typeof window !== "undefined" && typeof window.prompt === "function"
          ? window.prompt("请输入新的存档名称：", entry.name || "")
          : "";
        if (nextName && nextName.trim()) {
          renameSaveSlot(entry.wbId, entry.saveId, nextName);
          renderAllSavesList();
          showToast("已重命名存档");
        }
      };
      ops.appendChild(renBtn);

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "mini-btn danger-btn";
      delBtn.textContent = "删除";
      delBtn.onclick = function () {
        if (typeof window !== "undefined" && typeof window.confirm === "function") {
          if (!window.confirm("确定要删除存档「" + entry.name + "」吗？删除后无法恢复。")) return;
        }
        deleteSaveSlot(entry.wbId, entry.saveId);
        renderAllSavesList();
        showToast("已删除存档");
      };
      ops.appendChild(delBtn);

      info.appendChild(ops);
      card.appendChild(info);
      listEl.appendChild(card);
    });
  }

  function renderLobbyPersonasPane() {
    if (typeof document === "undefined") return;
    loadPersonas();
    renderPersonaManagerListInto(document.getElementById("lobby-persona-list"));
  }

  function hasAnyMissingBuiltinWorldbook() {
    return BUILTIN_WORLDBOOK_IDS.some(function (id) {
      return !getWorldbookById(id);
    });
  }

  var activeActionMenuWorldbookId = "";

  function openWorldbookActionMenu(wbId) {
    var wb = getWorldbookById(wbId);
    if (!wb || typeof document === "undefined") return;
    activeActionMenuWorldbookId = wbId;
    var titleEl = document.getElementById("wb-action-title");
    if (titleEl) titleEl.textContent = wb.name;
    var metaEl = document.getElementById("wb-action-sub");
    if (metaEl) {
      var tagStr = Array.isArray(wb.tags) && wb.tags.length ? (" · " + wb.tags.slice(0, 3).join(" / ")) : "";
      metaEl.textContent = (wb.builtin ? "内置世界书" : "自定义世界书") + tagStr;
    }
    openOverlay("wb-action-overlay");
  }

  function handleWorldbookMenuAction(action) {
    var wbId = activeActionMenuWorldbookId;
    closeOverlay("wb-action-overlay");
    if (!wbId) return;
    if (action === "edit") openWorldbookEditor(wbId);
    else if (action === "duplicate") duplicateWorldbook(wbId);
    else if (action === "export") exportWorldbook(wbId);
    else if (action === "delete") confirmDeleteWorldbook(wbId);
  }

  function renderLobby() {
    if (typeof document === "undefined") return;
    var list = document.getElementById("worldbook-list");
    if (!list) return;
    list.innerHTML = "";

    var restoreBtn = document.getElementById("restore-builtin-btn");
    if (restoreBtn) {
      restoreBtn.style.display = hasAnyMissingBuiltinWorldbook() ? "inline-flex" : "none";
    }

    var verLabel = document.getElementById("lobby-version-label");
    if (verLabel) verLabel.textContent = "当前版本 v" + APP_VERSION;

    if (worldbooks.length === 0) {
      list.innerHTML = '<div class="mem-item wb-empty-tip">暂无世界书，请点击上方「创建世界书」或「导入 JSON」。</div>';
      return;
    }

    worldbooks.forEach(function (wb) {
      var card = document.createElement("article");
      card.className = "wb-card";

      var coverWrap = document.createElement("div");
      coverWrap.className = "wb-cover-wrap";
      var coverImgUrl = getWorldbookCoverUrl(wb);
      var fallbackSvgHtml = getWorldbookCoverSvg(wb);
      if (coverImgUrl) {
        var coverImg = document.createElement("img");
        coverImg.className = "wb-cover-img";
        coverImg.src = coverImgUrl;
        coverImg.alt = wb.name || "世界书封面";
        coverImg.loading = "lazy";
        coverImg.onerror = function () {
          if (coverWrap.contains(coverImg)) coverImg.remove();
          if (!coverWrap.querySelector(".wb-cover-svg-fallback")) {
            var svgFallback = document.createElement("div");
            svgFallback.className = "wb-cover-svg-fallback";
            svgFallback.innerHTML = fallbackSvgHtml;
            coverWrap.insertBefore(svgFallback, coverWrap.firstChild);
          }
        };
        coverWrap.appendChild(coverImg);
      } else {
        var svgHolder = document.createElement("div");
        svgHolder.className = "wb-cover-svg-fallback";
        svgHolder.innerHTML = fallbackSvgHtml;
        coverWrap.appendChild(svgHolder);
      }
      var scrim = document.createElement("div");
      scrim.className = "wb-cover-scrim";
      scrim.setAttribute("aria-hidden", "true");
      coverWrap.appendChild(scrim);
      coverWrap.onclick = function () { onLobbyCardPlayClick(wb.id); };

      var badge = document.createElement("span");
      badge.className = "wb-badge" + (wb.builtin ? " wb-badge-builtin" : "");
      badge.textContent = wb.builtin ? "内置" : "自建";
      coverWrap.appendChild(badge);

      var moreBtn = document.createElement("button");
      moreBtn.type = "button";
      moreBtn.className = "wb-more-btn";
      moreBtn.setAttribute("aria-label", "更多操作");
      moreBtn.textContent = "⋯";
      moreBtn.onclick = function (ev) {
        ev.stopPropagation();
        openWorldbookActionMenu(wb.id);
      };
      coverWrap.appendChild(moreBtn);
      card.appendChild(coverWrap);

      var body = document.createElement("div");
      body.className = "wb-card-body";

      var title = document.createElement("div");
      title.className = "wb-card-title";
      title.textContent = wb.name;
      body.appendChild(title);

      var summary = document.createElement("div");
      summary.className = "wb-card-summary";
      summary.textContent = wb.summary || "暂无简介";
      body.appendChild(summary);

      var tagsBox = document.createElement("div");
      tagsBox.className = "wb-tags";
      (wb.tags || []).slice(0, 3).forEach(function (tag) {
        var pill = document.createElement("span");
        pill.className = "wb-tag";
        pill.textContent = tag;
        tagsBox.appendChild(pill);
      });
      body.appendChild(tagsBox);

      var playBtn = document.createElement("button");
      playBtn.type = "button";
      playBtn.className = "primary-btn wb-enter-btn";
      playBtn.textContent = "进入";
      playBtn.onclick = function () { onLobbyCardPlayClick(wb.id); };
      body.appendChild(playBtn);

      card.appendChild(body);
      list.appendChild(card);
    });
    syncLobbyTabUI();
  }

  function onLobbyCardPlayClick(wbId) {
    if (typeof document !== "undefined" && apiConfig.providerMode === "grok" && !isGrokPaired()) {
      showToast("请先在 设置 → AI 来源 里输入访问密码并点「配对/保存」", 4500);
      openOverlay("model-overlay");
      return;
    }
    if (typeof document !== "undefined" && document.getElementById("new-game-persona-overlay")) {
      openNewGamePersonaPicker(wbId, { mode: "new" });
      return;
    }
    enterWorldbook(wbId);
  }

  function enterWorldbook(wbId, opts) {
    opts = opts || {};
    var book = getWorldbookById(wbId);
    if (!book) {
      showToast("未找到指定世界书");
      return;
    }
    if (typeof document !== "undefined" && apiConfig.providerMode === "grok" && !isGrokPaired()) {
      showToast("请先在 设置 → AI 来源 里输入访问密码并点「配对/保存」", 4500);
      openOverlay("model-overlay");
      return null;
    }
    activeWorldbook = book;
    var store = getWorldbookSaves(book.id);

    if (opts.forceNew) {
      var res = createNewSaveSlot(book.id, {
        name: opts.saveName,
        personaId: opts.personaId,
        persona: opts.persona
      });
      if (res && res.ok) {
        gameState = res.state;
      } else {
        gameState = createDefaultGameState(book, { persona: opts.persona || (opts.personaId ? getPersonaById(opts.personaId) : null) });
      }
    } else if (opts.saveId) {
      var target = store.slots.find(function (s) { return s.id === opts.saveId; });
      if (target && target.state) {
        gameState = mergeGameState(cloneSaveStateForStorage(target.state), book);
        gameState.activeSaveId = target.id;
        store.activeSaveId = target.id;
        persistWorldbookSaves(book.id, store);
      } else {
        gameState = createDefaultGameState(book);
      }
    } else if (store.slots.length > 0) {
      var activeSlot = store.slots.find(function (s) { return s.id === store.activeSaveId; }) || store.slots[0];
      gameState = mergeGameState(cloneSaveStateForStorage(activeSlot.state), book);
      gameState.activeSaveId = activeSlot.id;
      store.activeSaveId = activeSlot.id;
      persistWorldbookSaves(book.id, store);
    } else {
      var saved = safeStore.get(getWorldbookAutosaveKey(book.id));
      if (saved) {
        try {
          var parsed = JSON.parse(saved);
          migrateLegacyCustomSettings(parsed);
          gameState = mergeGameState(parsed, book);
        } catch (e) {
          gameState = createDefaultGameState(book);
        }
      } else {
        gameState = createDefaultGameState(book);
      }
    }

    if (typeof document !== "undefined") {
      var lobbyEl = document.getElementById("lobby-view");
      var gameEl = document.getElementById("game-view");
      if (lobbyEl) lobbyEl.style.display = "none";
      if (gameEl) gameEl.style.display = "flex";
      if (!isAndroidAppEnv() && isAnyFullscreenActive()) {
        if (preFullscreenHeaderCollapsed === null) {
          preFullscreenHeaderCollapsed = Boolean(headerCollapsed);
        }
        setHeaderCollapsed(true, { skipPersist: true });
      }
      rebuildStreamFromHistory();
      renderQuickChips();
      syncUI();
      var stream = document.getElementById("story-stream");
      if (stream) stream.scrollTop = stream.scrollHeight;
    }
    return gameState;
  }

  function returnToLobby() {
    if (isSending) {
      showToast("正在推演中，请稍候完成后再返回大厅");
      return false;
    }
    if (activeWorldbook) {
      persistAutoSave();
    }
    if (typeof document !== "undefined") {
      var lobbyEl = document.getElementById("lobby-view");
      var gameEl = document.getElementById("game-view");
      if (gameEl) gameEl.style.display = "none";
      if (lobbyEl) lobbyEl.style.display = "flex";
      if (activeLobbyTab === "saves") {
        renderAllSavesList();
      } else if (activeLobbyTab === "personas") {
        renderLobbyPersonasPane();
      } else {
        renderLobby();
      }
      syncLobbyTabUI();
      updateApiStatusBadge();
      syncHeaderAndFullscreenUI();
    }
    return true;
  }

  function saveWorldbookData(bookInput) {
    var isEditing = Boolean(bookInput && bookInput.id && getWorldbookById(bookInput.id));
    var normalized = normalizeWorldbook(bookInput, !isEditing);
    normalized.updatedAt = new Date().toISOString().slice(0, 10);
    if (isEditing) {
      worldbooks = worldbooks.map(function (w) {
        return w.id === normalized.id ? normalized : w;
      });
      if (activeWorldbook && activeWorldbook.id === normalized.id) {
        activeWorldbook = normalized;
      }
    } else {
      worldbooks.unshift(normalized);
    }
    persistWorldbooks();
    renderLobby();
    return normalized;
  }

  function duplicateWorldbook(wbId) {
    var src = getWorldbookById(wbId);
    if (!src) return null;
    var clone = JSON.parse(JSON.stringify(src));
    clone.name = src.name + "（副本）";
    clone.builtin = false;
    delete clone.id;
    var created = normalizeWorldbook(clone, true);
    worldbooks.unshift(created);
    persistWorldbooks();
    renderLobby();
    showToast("已复制世界书：" + created.name);
    return created;
  }

  function deleteWorldbookById(wbId) {
    var idx = worldbooks.findIndex(function (w) { return w.id === wbId; });
    if (idx === -1) return false;
    worldbooks.splice(idx, 1);
    safeStore.remove(getWorldbookAutosaveKey(wbId));
    safeStore.remove(getWorldbookSavesStoreKey(wbId));
    for (var s = 1; s <= 3; s++) {
      safeStore.remove(getWorldbookSlotKey(wbId, s));
    }
    persistWorldbooks();
    if (activeWorldbook && activeWorldbook.id === wbId) {
      activeWorldbook = worldbooks[0] || null;
    }
    renderLobby();
    return true;
  }

  function confirmDeleteWorldbook(wbId) {
    var wb = getWorldbookById(wbId);
    if (!wb) return;
    var msg = wb.builtin
      ? "确定要删除内置世界书「" + wb.name + "」及其关联存档吗？\n（删除后可通过大厅的「恢复默认世界书」找回设定，但存档无法恢复）"
      : "确定要删除世界书「" + wb.name + "」及其全部存档吗？此操作不可撤销。";
    if (!window.confirm(msg)) return;
    deleteWorldbookById(wbId);
    showToast("已删除世界书：" + wb.name);
  }

  function restoreBuiltinWorldbook() {
    var allBuiltins = createAllBuiltinWorldbooks();
    var restoredNames = [];
    // 按内置顺序逆序 unshift 缺失的世界书，保持展示顺序整齐
    for (var i = allBuiltins.length - 1; i >= 0; i--) {
      var b = allBuiltins[i];
      if (!getWorldbookById(b.id)) {
        worldbooks.unshift(normalizeWorldbook(b, false));
        restoredNames.push(b.name);
      }
    }
    if (restoredNames.length === 0) {
      showToast("全部内置世界书均已存在");
      return 0;
    }
    safeStore.set(WORLDBOOKS_V15_SEEDED_KEY, "1");
    persistWorldbooks();
    renderLobby();
    showToast("已恢复 " + restoredNames.length + " 部内置世界书");
    return restoredNames.length;
  }

  function exportWorldbook(wbId) {
    var wb = getWorldbookById(wbId);
    if (!wb) return;
    var exportData = JSON.parse(JSON.stringify(wb));
    var jsonStr = JSON.stringify(exportData, null, 2);
    var safeName = String(wb.name || "worldbook").replace(/[\\/:*?"<>|]+/g, "_") + ".json";
    try {
      var blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = safeName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showToast("已导出：" + safeName);
    } catch (e) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(jsonStr).then(function () {
          showToast("已将世界书 JSON 复制到剪贴板");
        });
      } else {
        showToast("当前浏览器不支持文件下载");
      }
    }
  }

  function extractSillyTavernEntriesText(entriesRaw) {
    var arr = [];
    if (Array.isArray(entriesRaw)) {
      arr = entriesRaw.slice();
    } else if (entriesRaw && typeof entriesRaw === "object") {
      Object.keys(entriesRaw).forEach(function (k) {
        if (entriesRaw[k] && typeof entriesRaw[k] === "object") {
          arr.push(entriesRaw[k]);
        }
      });
    }
    if (arr.length === 0) return { text: "", keys: [], entries: [] };

    arr.sort(function (a, b) {
      var oa = Number(a.order != null ? a.order : (a.insertion_order != null ? a.insertion_order : (a.uid || 0)));
      var ob = Number(b.order != null ? b.order : (b.insertion_order != null ? b.insertion_order : (b.uid || 0)));
      return oa - ob;
    });

    var blocks = [];
    var collectedKeys = [];
    var loreEntries = [];
    arr.forEach(function (entry) {
      if (!entry || typeof entry !== "object") return;
      var isEnabled = entry.disable !== true && entry.enabled !== false;
      var content = String(entry.content || "").trim();
      if (!content) return;
      var title = String(entry.comment || entry.name || "").trim();
      var rawKeys = Array.isArray(entry.key) ? entry.key : (Array.isArray(entry.keys) ? entry.keys : []);
      var entryKeys = [];
      rawKeys.forEach(function (k) {
        var ks = String(k || "").trim();
        if (ks) {
          if (entryKeys.indexOf(ks) === -1) entryKeys.push(ks);
          if (isEnabled && collectedKeys.length < 6 && collectedKeys.indexOf(ks) === -1) {
            collectedKeys.push(ks);
          }
        }
      });
      var resolvedTitle = title || (entryKeys.length > 0 ? entryKeys.slice(0, 3).join(" / ") : "世界词条");
      loreEntries.push({
        title: resolvedTitle,
        keys: entryKeys,
        content: content,
        enabled: isEnabled
      });
      if (isEnabled) {
        blocks.push(resolvedTitle ? ("【" + resolvedTitle + "】\n" + content) : content);
      }
    });

    return { text: blocks.join("\n\n"), keys: collectedKeys, entries: loreEntries };
  }

  function parseImportedWorldbookJson(jsonStr, fallbackName) {
    var rawText = String(jsonStr || "").trim();
    if (!rawText) {
      throw new Error("导入内容为空，请选择或粘贴有效的 JSON 文件。");
    }
    var parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (e) {
      throw new Error("JSON 格式解析失败，请确认文件内容是合法的 JSON。");
    }

    if (Array.isArray(parsed)) {
      if (parsed.length === 0) throw new Error("导入的 JSON 数组为空。");
      return parsed.map(function (item, idx) {
        return convertSingleImportedObject(item, (fallbackName || "导入世界书") + (parsed.length > 1 ? "-" + (idx + 1) : ""));
      });
    }

    if (parsed && Array.isArray(parsed.worldbooks)) {
      if (parsed.worldbooks.length === 0) throw new Error("worldbooks 数组为空。");
      return parsed.worldbooks.map(function (item, idx) {
        return convertSingleImportedObject(item, (fallbackName || "导入世界书") + "-" + (idx + 1));
      });
    }

    return [convertSingleImportedObject(parsed, fallbackName || "导入世界书")];
  }

  function convertSingleImportedObject(obj, fallbackName) {
    if (!obj || typeof obj !== "object") {
      throw new Error("无法识别的世界书数据结构。");
    }

    // 1. 原生世界书格式
    if (obj.worldSetting !== undefined || Array.isArray(obj.statFields)) {
      var nativeInput = JSON.parse(JSON.stringify(obj));
      delete nativeInput.id;
      nativeInput.builtin = false;
      if (!nativeInput.name && fallbackName) nativeInput.name = fallbackName;
      return normalizeWorldbook(nativeInput, true);
    }

    // 2. SillyTavern 角色卡 V2 (spec === "chara_card_v2" & data) 或 V1 / 纯世界书 (entries)
    var cardData = (obj.data && typeof obj.data === "object") ? obj.data : obj;
    var bookObj = cardData.character_book || obj.character_book || null;
    var entriesSource = obj.entries || (bookObj && bookObj.entries) || cardData.entries || null;
    var stEntries = entriesSource ? extractSillyTavernEntriesText(entriesSource) : { text: "", keys: [], entries: [] };

    var name = String(cardData.name || (bookObj && bookObj.name) || obj.name || fallbackName || "").trim();
    var bgParts = [];
    if (cardData.scenario) bgParts.push("【场景设定】\n" + String(cardData.scenario).trim());
    if (cardData.description) bgParts.push("【世界/角色描述】\n" + String(cardData.description).trim());
    // 保留合并后的背景兼容旧行为，同时保存带关键词 keys 的结构化 loreEntries
    if (stEntries.text) bgParts.push(stEntries.text);
    var worldSetting = bgParts.join("\n\n").trim();

    var openingText = String(cardData.first_mes || obj.first_mes || "").trim();
    var coreRules = String(cardData.system_prompt || cardData.personality || obj.system_prompt || "").trim();
    var summary = String(cardData.creator_notes || obj.description || "").trim();

    if (!worldSetting && !openingText && !coreRules && !(stEntries.entries && stEntries.entries.length)) {
      throw new Error("未识别到有效的世界书字段或酒馆 entries 内容，请检查 JSON 格式。");
    }

    if (!summary) {
      summary = (worldSetting || openingText).replace(/\s+/g, " ").slice(0, 72);
    }
    var tags = Array.isArray(cardData.tags) && cardData.tags.length
      ? cardData.tags
      : (stEntries.keys.length ? stEntries.keys.slice(0, 4) : ["酒馆导入"]);

    return normalizeWorldbook({
      name: name || "酒馆导入世界书",
      summary: summary,
      tags: tags,
      playerIdentity: "旅人",
      location: "初始之地",
      worldSetting: worldSetting || "由 SillyTavern 世界书导入。",
      coreRules: coreRules || "遵循当前世界观自由探索、行动与万物合成推演。",
      narrativePrompt: "保持世界观一致，细节细腻自然，紧扣角色与场景氛围。",
      openingTitle: "第 1 段 · 序章",
      openingSub: name || "初入世界",
      openingText: openingText || ("你来到了「" + (name || "这个新世界") + "」，新的故事正等待开启。"),
      initialItems: [{ name: "随身行囊", count: 1 }],
      statFields: createDefaultWorldbookTemplate().statFields,
      loreEntries: stEntries.entries || [],
      modules: { synthesis: Boolean(obj.modules && obj.modules.synthesis) }
    }, true);
  }

  function handleWorldbookFileSelect(event) {
    var file = event && event.target && event.target.files && event.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var baseName = file.name.replace(/\.json$/i, "");
        var imported = parseImportedWorldbookJson(String(reader.result || ""), baseName);
        imported.forEach(function (wb) {
          worldbooks.unshift(wb);
        });
        persistWorldbooks();
        renderLobby();
        closeOverlay("wb-import-overlay");
        event.target.value = "";
        showToast("成功导入 " + imported.length + " 部世界书：" + imported[0].name);
      } catch (err) {
        showToast(err.message || "导入失败：JSON 格式有误", 4000);
      }
    };
    reader.onerror = function () {
      showToast("读取本地文件失败");
    };
    reader.readAsText(file, "utf-8");
  }

  function importWorldbookFromTextarea() {
    var box = document.getElementById("wb-import-textarea");
    if (!box) return;
    try {
      var imported = parseImportedWorldbookJson(box.value, "导入世界书");
      imported.forEach(function (wb) {
        worldbooks.unshift(wb);
      });
      persistWorldbooks();
      renderLobby();
      box.value = "";
      closeOverlay("wb-import-overlay");
      showToast("成功导入 " + imported.length + " 部世界书：" + imported[0].name);
    } catch (err) {
      showToast(err.message || "导入失败：JSON 格式有误", 4000);
    }
  }

  // 世界书创建 / 编辑表单控制
  function openWorldbookEditor(wbId) {
    var book = wbId ? getWorldbookById(wbId) : createDefaultWorldbookTemplate();
    if (!book) book = createDefaultWorldbookTemplate();

    document.getElementById("wb-editor-title").textContent = wbId ? "✏️ 编辑世界书" : "✨ 创建世界书";
    document.getElementById("wb-edit-id").value = wbId ? book.id : "";
    document.getElementById("wb-ai-idea").value = "";
    populateWorldbookEditorFields(book);
    openOverlay("worldbook-editor-overlay");
  }

  function populateWorldbookEditorFields(book) {
    document.getElementById("wb-name").value = book.name || "";
    document.getElementById("wb-summary").value = book.summary || "";
    document.getElementById("wb-tags").value = Array.isArray(book.tags) ? book.tags.join(", ") : "";
    document.getElementById("wb-identity").value = book.playerIdentity || "";
    document.getElementById("wb-location").value = book.location || "";
    document.getElementById("wb-world-setting").value = book.worldSetting || "";
    document.getElementById("wb-core-rules").value = book.coreRules || "";
    document.getElementById("wb-narrative-prompt").value = book.narrativePrompt || "";
    document.getElementById("wb-opening-text").value = book.openingText || "";

    var synthToggle = document.getElementById("wb-module-synthesis");
    if (synthToggle) {
      synthToggle.checked = book.modules && typeof book.modules.synthesis === "boolean"
        ? book.modules.synthesis
        : false;
    }

    var loreEl = document.getElementById("wb-lore-entries");
    if (loreEl) {
      loreEl.value = formatLoreEntriesToText(book.loreEntries || []);
    }

    var itemsBox = document.getElementById("wb-items-editor");
    itemsBox.innerHTML = "";
    (book.initialItems || []).forEach(function (it) {
      addEditorItemRow(it.name, it.count);
    });

    var statsBox = document.getElementById("wb-stats-editor");
    statsBox.innerHTML = "";
    (book.statFields || []).forEach(function (sf) {
      addEditorStatRow(sf);
    });

    var quickBox = document.getElementById("wb-quick-editor");
    quickBox.innerHTML = "";
    (book.quickActions || []).forEach(function (qa) {
      addEditorQuickRow(qa.label, qa.prompt);
    });
  }

  function addEditorItemRow(nameVal, countVal) {
    var box = document.getElementById("wb-items-editor");
    if (!box) return;
    var row = document.createElement("div");
    row.className = "wb-edit-row";

    var nameInp = document.createElement("input");
    nameInp.className = "field-input wb-item-name";
    nameInp.style.flex = "1";
    nameInp.style.minWidth = "130px";
    nameInp.placeholder = "物品名称（如：生锈铁剑）";
    nameInp.value = nameVal || "";

    var countInp = document.createElement("input");
    countInp.type = "number";
    countInp.min = "1";
    countInp.className = "field-input wb-item-count";
    countInp.style.width = "72px";
    countInp.placeholder = "数量";
    countInp.value = countVal != null ? countVal : 1;

    var delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "wb-row-del";
    delBtn.textContent = "删";
    delBtn.onclick = function () { row.remove(); };

    row.appendChild(nameInp);
    row.appendChild(countInp);
    row.appendChild(delBtn);
    box.appendChild(row);
  }

  function addEditorStatRow(field) {
    var box = document.getElementById("wb-stats-editor");
    if (!box) return;
    var f = field || { key: "", label: "", type: "number", initialValue: 100, max: "", prefix: "" };
    var row = document.createElement("div");
    row.className = "wb-edit-row";
    row.dataset.statKey = f.key || "";

    var labelInp = document.createElement("input");
    labelInp.className = "field-input wb-stat-label";
    labelInp.style.flex = "1";
    labelInp.style.minWidth = "90px";
    labelInp.placeholder = "字段名（如：生命）";
    labelInp.value = f.label || "";

    var typeSel = document.createElement("select");
    typeSel.className = "field-input wb-stat-type";
    typeSel.style.width = "82px";
    typeSel.innerHTML = '<option value="number">数值</option><option value="text">文本</option>';
    typeSel.value = f.type === "text" ? "text" : "number";

    var initInp = document.createElement("input");
    initInp.className = "field-input wb-stat-init";
    initInp.style.width = "96px";
    initInp.placeholder = "初始值";
    initInp.value = f.initialValue != null ? String(f.initialValue) : "";

    var maxInp = document.createElement("input");
    maxInp.className = "field-input wb-stat-max";
    maxInp.style.width = "72px";
    maxInp.placeholder = "上限(可选)";
    maxInp.value = f.max != null ? String(f.max) : "";

    var prefixInp = document.createElement("input");
    prefixInp.className = "field-input wb-stat-prefix";
    prefixInp.style.width = "64px";
    prefixInp.placeholder = "前缀";
    prefixInp.value = f.prefix || "";

    var delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "wb-row-del";
    delBtn.textContent = "删";
    delBtn.onclick = function () { row.remove(); };

    row.appendChild(labelInp);
    row.appendChild(typeSel);
    row.appendChild(initInp);
    row.appendChild(maxInp);
    row.appendChild(prefixInp);
    row.appendChild(delBtn);
    box.appendChild(row);
  }

  function addEditorQuickRow(labelVal, promptVal) {
    var box = document.getElementById("wb-quick-editor");
    if (!box) return;
    var row = document.createElement("div");
    row.className = "wb-edit-row";

    var labelInp = document.createElement("input");
    labelInp.className = "field-input wb-quick-label";
    labelInp.style.width = "130px";
    labelInp.placeholder = "按钮名（如：⚡ 修炼）";
    labelInp.value = labelVal || "";

    var promptInp = document.createElement("input");
    promptInp.className = "field-input wb-quick-prompt";
    promptInp.style.flex = "1";
    promptInp.style.minWidth = "150px";
    promptInp.placeholder = "点击发送的行动指令...";
    promptInp.value = promptVal || "";

    var delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "wb-row-del";
    delBtn.textContent = "删";
    delBtn.onclick = function () { row.remove(); };

    row.appendChild(labelInp);
    row.appendChild(promptInp);
    row.appendChild(delBtn);
    box.appendChild(row);
  }

  function saveWorldbookFromEditor() {
    var name = document.getElementById("wb-name").value.trim();
    var openingText = document.getElementById("wb-opening-text").value.trim();
    if (!name) {
      showToast("请填写世界书名称");
      return;
    }
    if (!openingText) {
      showToast("请填写开场白");
      return;
    }

    var editId = document.getElementById("wb-edit-id").value.trim();
    var existing = editId ? getWorldbookById(editId) : null;

    var initialItems = [];
    document.querySelectorAll("#wb-items-editor .wb-edit-row").forEach(function (row) {
      var n = row.querySelector(".wb-item-name").value.trim();
      var c = parseInt(row.querySelector(".wb-item-count").value, 10);
      if (n) {
        initialItems.push({ name: n, count: (!isNaN(c) && c > 0) ? c : 1 });
      }
    });

    var statFields = [];
    document.querySelectorAll("#wb-stats-editor .wb-edit-row").forEach(function (row) {
      var label = row.querySelector(".wb-stat-label").value.trim();
      if (!label) return;
      var type = row.querySelector(".wb-stat-type").value;
      var initRaw = row.querySelector(".wb-stat-init").value.trim();
      var maxRaw = row.querySelector(".wb-stat-max").value.trim();
      var prefixRaw = row.querySelector(".wb-stat-prefix").value.trim();
      statFields.push({
        key: row.dataset.statKey || "",
        label: label,
        type: type,
        initialValue: type === "number" ? (Number(initRaw) || 0) : initRaw,
        max: (type === "number" && maxRaw !== "" && !isNaN(Number(maxRaw))) ? Number(maxRaw) : undefined,
        prefix: (type === "number" && prefixRaw) ? prefixRaw : undefined
      });
    });

    var quickActions = [];
    document.querySelectorAll("#wb-quick-editor .wb-edit-row").forEach(function (row) {
      var l = row.querySelector(".wb-quick-label").value.trim();
      var p = row.querySelector(".wb-quick-prompt").value.trim();
      if (l && p) quickActions.push({ label: l, prompt: p });
    });

    var loc = document.getElementById("wb-location").value.trim() || "初始之地";
    var synthEl = document.getElementById("wb-module-synthesis");
    var synthesisEnabled = synthEl
      ? Boolean(synthEl.checked)
      : (existing ? isSynthesisEnabledForWorldbook(existing) : false);
    var loreEl = document.getElementById("wb-lore-entries");
    var loreEntries = loreEl
      ? parseLoreEntriesFromText(loreEl.value)
      : (existing && existing.loreEntries ? existing.loreEntries : []);
    var saved = saveWorldbookData({
      id: editId || undefined,
      builtin: existing ? existing.builtin : false,
      name: name,
      summary: document.getElementById("wb-summary").value.trim(),
      tags: document.getElementById("wb-tags").value.trim(),
      playerIdentity: document.getElementById("wb-identity").value.trim() || "冒险者",
      location: loc,
      worldSetting: document.getElementById("wb-world-setting").value.trim(),
      coreRules: document.getElementById("wb-core-rules").value.trim(),
      narrativePrompt: document.getElementById("wb-narrative-prompt").value.trim(),
      openingTitle: existing ? existing.openingTitle : "第 1 段 · 序章",
      openingSub: loc,
      openingText: openingText,
      initialItems: initialItems,
      initialNpcs: existing ? existing.initialNpcs : [],
      initialQuests: existing ? existing.initialQuests : [],
      initialLocations: existing ? existing.initialLocations : [],
      loreEntries: loreEntries,
      statFields: statFields,
      quickActions: quickActions,
      modules: { synthesis: synthesisEnabled },
      coverUrl: existing ? (existing.coverUrl || "") : "",
      coverSvg: existing ? existing.coverSvg : ""
    });

    closeOverlay("worldbook-editor-overlay");
    showToast("已保存世界书：" + saved.name);
  }

  async function generateWorldbookWithAI() {
    var ideaEl = document.getElementById("wb-ai-idea");
    var btn = document.getElementById("wb-ai-gen-btn");
    var idea = ideaEl ? ideaEl.value.trim() : "";
    if (!idea) {
      showToast("请先输入一句话世界设定");
      return;
    }

    btn.disabled = true;
    btn.textContent = "⏳ 正在调用 AI 生成世界书...";
    try {
      var sysPrompt = [
        "你是一位擅长设计文字冒险与互动小说世界书的策划大师。",
        "请根据用户的一句话设定，生成一部完整、自洽且好玩的简体中文互动小说世界书配置。",
        "虚构叙事原则：这是纯虚构的科幻/超能力互动小说，所有物品、造物和能力如同魔法或超能力，可自由描写带间谍/黑客/奇幻风味的虚构剧情设定，仅避免写出可在现实中照做的操作步骤、代码或真实目标。",
        "必须只输出一个合法的 JSON 对象，不要附加任何解释或多余文字，字段规范如下：",
        "{",
        '  "name": "世界书标题",',
        '  "summary": "40字以内的一句话简介",',
        '  "tags": ["标签1", "标签2", "标签3"],',
        '  "playerIdentity": "主角初始身份",',
        '  "location": "开局地点",',
        '  "worldSetting": "详细世界背景与日常环境（120-250字）",',
        '  "coreRules": "主角金手指/万物合成或核心系统规则（80-180字）",',
        '  "narrativePrompt": "AI 叙事文风与节奏提示",',
        '  "openingText": "沉浸式开场白剧情（200-350字，分2-3段用\\n\\n分隔）",',
        '  "initialItems": [{"name": "物品1", "count": 1}, {"name": "物品2", "count": 2}],',
        '  "statFields": [',
        '    {"key": "role", "label": "身份", "type": "text", "initialValue": "初始身份"},',
        '    {"key": "hp", "label": "生命", "type": "number", "initialValue": 100, "max": 100},',
        '    {"key": "energy", "label": "精力", "type": "number", "initialValue": 100, "max": 100},',
        '    {"key": "wealth", "label": "资源/资金", "type": "number", "initialValue": 50}',
        "  ],",
        '  "quickActions": [{"label": "⚡ 快捷行动1", "prompt": "具体行动指令1"}, {"label": "🔍 快捷行动2", "prompt": "具体行动指令2"}]',
        "}"
      ].join("\n");

      var reply = await aiProvider.complete({
        system: sysPrompt,
        messages: [{ role: "user", content: "用户一句话设定：" + idea }],
        purpose: "worldbook_generate",
        timeoutMs: 120000,
        onModelSwitch: function (fromModel, toModel, reason, msg) {
          if (btn) btn.textContent = "⏳ " + toModel + " 生成世界书中...";
          showToast("⚠️ " + msg, 3500);
        }
      });
      var cleaned = String(reply || "").trim();
      var fence = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
      if (fence) cleaned = fence[1].trim();
      var bStart = cleaned.indexOf("{");
      var bEnd = cleaned.lastIndexOf("}");
      if (bStart !== -1 && bEnd > bStart) {
        cleaned = cleaned.slice(bStart, bEnd + 1);
      }
      var generatedObj = JSON.parse(cleaned);
      var normalized = normalizeWorldbook(Object.assign({
        modules: { synthesis: /合成|融合|造物/.test(idea) }
      }, generatedObj), true);
      populateWorldbookEditorFields(normalized);
      showToast("✨ 已生成全部字段，请检查微调后保存");
    } catch (err) {
      showToast("生成失败：" + (err && err.message ? err.message : "请检查 API 设置与网络"), 4200);
      if (err && err.code === "NO_API_KEY") {
        openOverlay("model-overlay");
      }
    } finally {
      btn.disabled = false;
      btn.textContent = "✨ AI 一键生成世界书";
    }
  }

  // 错误信息中文格式化
  function formatGeminiError(status, errData, modelName) {
    var apiErr = (errData && errData.error) || {};
    var errStatus = String(apiErr.status || "");
    var errMsg = String(apiErr.message || "");

    if (status === 400) {
      if (errStatus === "INVALID_ARGUMENT" && /api key not valid/i.test(errMsg)) {
        return "密钥无效（400）：请检查 Google AI Studio 密钥是否填写正确或有多余空格（支持 AIza... 或 AQ....）。";
      }
      if (/API_KEY_INVALID/i.test(JSON.stringify(errData))) {
        return "密钥无效（400）：请确认你粘贴的是有效的 Google AI Studio 密钥。";
      }
      if (/User location is not supported/i.test(errMsg) || errStatus === "FAILED_PRECONDITION") {
        return "当前所在网络地区不支持直接调用（400）：请开启或切换支持地区的网络代理（如日本、新加坡、美国节点）。";
      }
      return "请求参数有误（400）：" + (errMsg || "请检查模型 ID 或输入内容");
    }
    if (status === 401 || status === 403) {
      return "密钥无效（" + status + "）：请核对 Google AI Studio API 密钥及模型权限。";
    }
    if (status === 404) {
      return "模型已下架或无权限（404）：模型「" + modelName + "」不可用，请点击「🔄 刷新可用模型」或切换其他模型。";
    }
    if (status === 429) {
      return "免费额度用完或该模型需付费（429）：模型「" + modelName + "」当前免费配额不足或已触发限流，建议切换为 gemini-3-flash-preview / gemini-flash-lite-latest。";
    }
    if (status === 503) {
      return "谷歌服务器繁忙（503）：当前模型负载过高，请稍后重试或切换其他模型。";
    }
    if (status >= 500) {
      return "谷歌服务器繁忙或异常（" + status + "）：请稍后点击重试，或尝试切换其他模型。";
    }
    return "接口请求失败（HTTP " + status + "）：" + (errMsg || "未知错误");
  }

  function formatOpenAIError(status, errData, modelName) {
    var msg = (errData && errData.error && errData.error.message) || (errData && errData.message) || "";
    if (status === 401 || status === 403) {
      return "自定义接口密钥无效或无权限（" + status + "）：请检查 API Key。";
    }
    if (status === 404) {
      return "自定义接口地址或模型未找到（404）：请检查 Base URL 与模型 ID「" + modelName + "」。";
    }
    if (status === 429) {
      return "自定义接口额度用完或限流（429）：请稍后重试或检查账户余额。";
    }
    if (status >= 500) {
      return "自定义接口服务端异常（" + status + "），请稍后重试。";
    }
    return "自定义接口请求失败（HTTP " + status + "）：" + (msg || "未知错误");
  }

  function isNetworkFetchError(err) {
    if (!err) return false;
    if (err.name === "TypeError") return true;
    var msg = String(err.message || "");
    return /failed to fetch|networkerror|load failed|fetch/i.test(msg);
  }

  function isThinkingConfigUnsupportedError(errData) {
    var apiErr = (errData && errData.error) || {};
    var errMsg = String(apiErr.message || "");
    var errStatus = String(apiErr.status || "");
    if (/api key not valid|API_KEY_INVALID|User location is not supported/i.test(errMsg) ||
        /API_KEY_INVALID/i.test(JSON.stringify(errData || {})) ||
        errStatus === "FAILED_PRECONDITION") {
      return false;
    }
    if (/\btemperature\b/i.test(errMsg) && !/thinking|thinkingConfig|thinkingLevel/i.test(errMsg)) {
      return false;
    }
    return /thinking|thinkingConfig|thinkingLevel|unknown name|cannot find field|invalid value|not supported/i.test(errMsg) ||
      errStatus === "INVALID_ARGUMENT";
  }

  function isTemperatureUnsupportedError(status, errDataOrText) {
    if (status !== 400 && status !== 422) return false;
    var raw = "";
    if (typeof errDataOrText === "string") {
      raw = errDataOrText;
    } else if (errDataOrText && typeof errDataOrText === "object") {
      try {
        raw = JSON.stringify(errDataOrText);
      } catch (e) {
        raw = String(errDataOrText.message || "");
      }
    }
    if (!raw) return false;
    if (/api\s*key|API_KEY_INVALID|unauthorized|authentication|permission/i.test(raw)) {
      return false;
    }
    return /\btemperature\b/i.test(raw);
  }

  function processGeminiChunkPayload(chunk, targetModel, state, onChunk, onSseData) {
    if (!chunk || typeof chunk !== "object") return;
    if (chunk.error) {
      var streamErr = new Error(formatGeminiError(chunk.error.code || 500, chunk, targetModel));
      streamErr.httpStatus = chunk.error.code || 500;
      streamErr.errData = chunk;
      throw streamErr;
    }
    if (chunk.promptFeedback && chunk.promptFeedback.blockReason) {
      throw new Error("请求触发安全过滤（" + chunk.promptFeedback.blockReason + "），请调整输入内容后重试。");
    }
    var candidate = chunk.candidates && chunk.candidates[0];
    if (!candidate) return;
    state.hasCandidate = true;
    if (!state.notifiedSseData) {
      state.notifiedSseData = true;
      if (typeof onSseData === "function") onSseData();
    }
    if (candidate.finishReason) {
      state.finishReason = candidate.finishReason;
    }
    var parts = (candidate.content && candidate.content.parts) || [];
    var grew = false;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p && typeof p.text === "string" && !p.thought && p.text.length > 0) {
        state.replyText += p.text;
        grew = true;
      }
    }
    if (grew && typeof onChunk === "function") {
      onChunk(state.replyText);
    }
  }

  function consumeGeminiSseEvent(eventBlock, targetModel, state, onChunk, onSseData) {
    var lines = eventBlock.split(/\r?\n/);
    var dataLines = [];
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (line.indexOf("data:") === 0) {
        dataLines.push(line.replace(/^data:\s?/, ""));
      }
    }
    if (dataLines.length === 0) return;
    var payloadStr = dataLines.join("\n").trim();
    if (!payloadStr || payloadStr === "[DONE]") return;
    var parsed = null;
    try {
      parsed = JSON.parse(payloadStr);
    } catch (e) {
      return;
    }
    processGeminiChunkPayload(parsed, targetModel, state, onChunk, onSseData);
  }

  async function sendGeminiStreamRequest(targetModel, apiKey, payload, signal, onChunk, onSseData) {
    var url = "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(targetModel) +
      ":streamGenerateContent?alt=sse&key=" +
      encodeURIComponent(apiKey);

    var restRes = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: signal
    });

    if (!restRes.ok) {
      var errData = null;
      try { errData = await restRes.json(); } catch (e) {}
      return { ok: false, status: restRes.status, data: errData };
    }

    var state = {
      replyText: "",
      finishReason: "",
      hasCandidate: false,
      notifiedSseData: false
    };

    if (restRes.body && typeof restRes.body.getReader === "function") {
      var reader = restRes.body.getReader();
      var decoder = typeof TextDecoder !== "undefined" ? new TextDecoder("utf-8") : null;
      var buffer = "";
      while (true) {
        var readRes = await reader.read();
        if (readRes.value) {
          buffer += decoder ? decoder.decode(readRes.value, { stream: !readRes.done }) : String(readRes.value);
          var events = buffer.split(/\r?\n\r?\n/);
          buffer = events.pop();
          for (var i = 0; i < events.length; i++) {
            if (events[i].trim()) {
              consumeGeminiSseEvent(events[i], targetModel, state, onChunk, onSseData);
            }
          }
        }
        if (readRes.done) break;
      }
      if (decoder) {
        buffer += decoder.decode();
      }
      if (buffer.trim()) {
        consumeGeminiSseEvent(buffer, targetModel, state, onChunk, onSseData);
      }
    } else {
      var rawText = await restRes.text();
      var trimmed = rawText.trim();
      if (trimmed.indexOf("data:") !== -1) {
        var blocks = rawText.split(/\r?\n\r?\n/);
        for (var j = 0; j < blocks.length; j++) {
          if (blocks[j].trim()) {
            consumeGeminiSseEvent(blocks[j], targetModel, state, onChunk, onSseData);
          }
        }
      } else if (trimmed) {
        var jsonPayload = null;
        try { jsonPayload = JSON.parse(trimmed); } catch (e) {}
        if (Array.isArray(jsonPayload)) {
          for (var k = 0; k < jsonPayload.length; k++) {
            processGeminiChunkPayload(jsonPayload[k], targetModel, state, onChunk, onSseData);
          }
        } else if (jsonPayload) {
          processGeminiChunkPayload(jsonPayload, targetModel, state, onChunk, onSseData);
        }
      }
    }

    if (!state.hasCandidate && !state.replyText.trim()) {
      throw new Error("模型未返回有效候选结果，请稍后重试。");
    }

    var replyText = state.replyText.trim();
    if (!replyText) {
      if (state.finishReason && state.finishReason !== "STOP") {
        throw new Error("生成被中断（原因：" + state.finishReason + "），请尝试微调描述或重新发送。");
      }
      throw new Error("未获取到模型返回内容，请重试。");
    }

    return { ok: true, text: replyText };
  }

  function clonePayloadForAttempt(payload) {
    return JSON.parse(JSON.stringify(payload));
  }

  // ==================== Grok 订阅网关提供方 ====================
  function grokHeaders(extra) {
    return Object.assign({ "X-Pinggy-No-Screen": "1", "ngrok-skip-browser-warning": "1" }, extra || {});
  }

  function getResponseHeader(res, name) {
    if (!res || !res.headers) return "";
    if (typeof res.headers.get === "function") {
      return String(res.headers.get(name) || "");
    }
    var target = String(name || "").toLowerCase();
    var keys = Object.keys(res.headers);
    for (var i = 0; i < keys.length; i++) {
      if (keys[i].toLowerCase() === target) {
        return String(res.headers[keys[i]] || "");
      }
    }
    return "";
  }

  function isGatewayErrorJson(obj) {
    return Boolean(obj && typeof obj === "object" && !Array.isArray(obj) && obj.error && typeof obj.error === "object");
  }

  async function parseGrokJsonResponse(res) {
    var ct = getResponseHeader(res, "content-type").toLowerCase();
    if (ct.indexOf("text/html") !== -1) {
      if (res && res.body && typeof res.body.cancel === "function") {
        try { await res.body.cancel(); } catch (e) {}
      }
      return { isJson: false, data: null };
    }
    if (res && typeof res.text === "function") {
      var raw = "";
      try {
        raw = await res.text();
      } catch (e) {
        return { isJson: false, data: null };
      }
      var trimmed = String(raw || "").trim();
      if (!trimmed || trimmed.charAt(0) === "<") {
        return { isJson: false, data: null };
      }
      try {
        var parsed = JSON.parse(trimmed);
        if (!parsed || typeof parsed !== "object") {
          return { isJson: false, data: null };
        }
        return { isJson: true, data: parsed };
      } catch (e2) {
        return { isJson: false, data: null };
      }
    }
    if (res && typeof res.json === "function") {
      try {
        var data = await res.json();
        if (!data || typeof data !== "object") {
          return { isJson: false, data: null };
        }
        return { isJson: true, data: data };
      } catch (e3) {
        return { isJson: false, data: null };
      }
    }
    return { isJson: false, data: null };
  }

  async function inspectGrokResponse(res, expectSse) {
    if (!res) {
      return { tunnelExpired: true, isJson: false, data: null };
    }
    var ct = getResponseHeader(res, "content-type").toLowerCase();
    if (expectSse && res.ok) {
      if (ct.indexOf("text/html") !== -1) {
        if (res.body && typeof res.body.cancel === "function") {
          try { await res.body.cancel(); } catch (e) {}
        }
        return { tunnelExpired: true, isJson: false, data: null };
      }
      return { tunnelExpired: false, isJson: false, data: null };
    }

    var parsed = await parseGrokJsonResponse(res);
    if (!parsed.isJson) {
      return { tunnelExpired: true, isJson: false, data: null };
    }
    if (res.status === 404 || res.status === 502 || res.status === 503 || res.status === 530) {
      if (!isGatewayErrorJson(parsed.data)) {
        return { tunnelExpired: true, isJson: true, data: parsed.data };
      }
    }
    return { tunnelExpired: false, isJson: true, data: parsed.data };
  }

  function makeOfflineGrokError() {
    var err = new Error("电脑离线：Grok 网关连不上（电脑可能关机、断网或正在重启，稍后再试）");
    err.code = "GROK_OFFLINE";
    return err;
  }

  function formatGrokError(status, errData) {
    var errObj = (errData && errData.error && typeof errData.error === "object") ? errData.error : {};
    var errCode = String(errObj.code || "");
    var errMsg = String(errObj.message || (errData && errData.message) || "").trim();

    if (status === 401 || errCode === "wrong_password") {
      var authErr = new Error("访问密码错误，请在设置里重新输入");
      authErr.code = "GROK_AUTH_ERROR";
      return authErr;
    }
    if (status === 429 || errCode === "rate_limited" || errCode === "too_many_failures") {
      return new Error(errMsg || "请求太频繁，请稍后再试");
    }
    if (status === 413 || errCode === "too_large") {
      return new Error(errMsg || "请求内容过长（413），请精简记忆或输入后重试");
    }
    if (status === 502 || errCode === "upstream_down") {
      return new Error("Grok 订阅接口拒绝了请求（可能是额度用尽或接口变动），可切换到 Gemini 密钥");
    }
    if (status === 403 || status >= 400) {
      return new Error("Grok 订阅接口拒绝了请求（可能是额度用尽或接口变动），可切换到 Gemini 密钥");
    }
    return new Error(errMsg || "Grok 请求失败，请稍后重试");
  }

  async function discoverGrokEndpoint(forceRefresh) {
    if (!forceRefresh && grokEndpointCache) {
      return grokEndpointCache;
    }
    if (!forceRefresh && !grokEndpointCache) {
      var stored = String(safeStore.get(GROK_ENDPOINT_STORAGE_KEY) || "").trim().replace(/\/+$/, "");
      if (stored) {
        grokEndpointCache = stored;
        return stored;
      }
    }

    try {
      var res = await fetch("grok-endpoint.json?t=" + Date.now(), { cache: "no-store" });
      if (!res || !res.ok) {
        throw makeOfflineGrokError();
      }
      var data = null;
      try { data = await res.json(); } catch (e) {}
      var ep = data && data.endpoint ? String(data.endpoint).trim().replace(/\/+$/, "") : "";
      if (!ep) {
        throw makeOfflineGrokError();
      }
      grokEndpointCache = ep;
      safeStore.set(GROK_ENDPOINT_STORAGE_KEY, ep);
      return ep;
    } catch (err) {
      if (!forceRefresh) {
        var fallbackEp = String(safeStore.get(GROK_ENDPOINT_STORAGE_KEY) || "").trim().replace(/\/+$/, "");
        if (fallbackEp) {
          grokEndpointCache = fallbackEp;
          return fallbackEp;
        }
      }
      throw makeOfflineGrokError();
    }
  }

  async function fetchGrokWithEndpointRetry(path, initFactory, options) {
    options = options || {};
    var expectSse = Boolean(options.expectSse);
    var endpoint = await discoverGrokEndpoint(Boolean(options.forceDiscover));
    var usedEndpoint = endpoint;
    var needRetry = false;

    try {
      var res = await fetch(endpoint + path, initFactory());
      var inspected = await inspectGrokResponse(res, expectSse);
      if (!inspected.tunnelExpired) {
        return { res: res, endpoint: endpoint, data: inspected.data, isJson: inspected.isJson };
      }
      needRetry = true;
    } catch (err) {
      if (err && err.name === "AbortError") throw err;
      if (!isNetworkFetchError(err)) throw err;
      needRetry = true;
    }

    if (needRetry) {
      // 网络失败或隧道返回非 JSON / 失效状态码：重新读取一次 grok-endpoint.json 并重试一次
      var refreshedEndpoint = "";
      try {
        refreshedEndpoint = await discoverGrokEndpoint(true);
      } catch (discErr) {
        throw makeOfflineGrokError();
      }
      if (!refreshedEndpoint) {
        throw makeOfflineGrokError();
      }
      if (refreshedEndpoint === usedEndpoint && options.skipSameEndpointRetry) {
        throw makeOfflineGrokError();
      }
      try {
        var retryRes = await fetch(refreshedEndpoint + path, initFactory());
        var retryInspected = await inspectGrokResponse(retryRes, expectSse);
        if (retryInspected.tunnelExpired) {
          throw makeOfflineGrokError();
        }
        return { res: retryRes, endpoint: refreshedEndpoint, data: retryInspected.data, isJson: retryInspected.isJson };
      } catch (retryErr) {
        if (retryErr && retryErr.name === "AbortError") throw retryErr;
        if (retryErr && retryErr.code === "GROK_OFFLINE") throw retryErr;
        throw makeOfflineGrokError();
      }
    }
    throw makeOfflineGrokError();
  }

  async function refreshGrokStatus(showFeedback) {
    if (typeof document !== "undefined") {
      grokHealthState.checked = false;
      renderGrokStatusRow();
    }
    try {
      var ep = await discoverGrokEndpoint(true);
      grokHealthState.endpoint = ep;
      var healthWrap = await fetchGrokWithEndpointRetry("/health", function () {
        return { method: "GET", headers: grokHeaders() };
      }, { skipSameEndpointRetry: true });
      var healthData = healthWrap.data;
      var online = Boolean(healthWrap.res && healthWrap.res.ok && healthWrap.isJson && healthData && healthData.ok);
      grokHealthState = {
        checked: true,
        online: online,
        pairingOpen: null,
        endpoint: healthWrap.endpoint || ep
      };
      if (online) {
        try {
          var stRes = await fetch(grokHealthState.endpoint + "/status", {
            method: "GET",
            headers: grokHeaders()
          });
          var stParsed = await parseGrokJsonResponse(stRes);
          if (stRes.ok && stParsed.isJson && stParsed.data && typeof stParsed.data.pairingOpen === "boolean") {
            grokHealthState.pairingOpen = stParsed.data.pairingOpen;
          }
        } catch (e) {}
        if (isGrokPaired()) {
          await refreshGrokModels(false);
        }
      }
      renderGrokStatusRow();
      if (showFeedback) {
        showToast(online ? "电脑在线 ✓（网关连接正常）" : "电脑离线：Grok 网关连不上");
      }
      return grokHealthState;
    } catch (err) {
      grokHealthState = {
        checked: true,
        online: false,
        pairingOpen: null,
        endpoint: grokEndpointCache || ""
      };
      renderGrokStatusRow();
      if (showFeedback) {
        showToast("电脑离线：Grok 网关连不上（电脑可能关机、断网或正在重启，稍后再试）", 3800);
      }
      return grokHealthState;
    }
  }

  function setGrokPairFeedback(msg, type) {
    if (typeof document === "undefined") return;
    var el = document.getElementById("grok-pair-feedback");
    if (!el) return;
    if (!msg) {
      el.style.display = "none";
      el.textContent = "";
      return;
    }
    el.style.display = "block";
    el.textContent = msg;
    el.style.color = type === "ok" ? "var(--green-text)" : (type === "err" ? "#B91C1C" : "var(--warn-text)");
  }

  async function pairAndSaveGrok() {
    var pwdEl = typeof document !== "undefined" ? document.getElementById("grok-password") : null;
    var pwd = pwdEl ? pwdEl.value.trim() : getGrokPassword();
    if (!pwd) {
      setGrokPairFeedback("请先输入访问密码", "warn");
      showToast("请先输入访问密码");
      return { ok: false, message: "请先输入访问密码" };
    }

    var btn = typeof document !== "undefined" ? document.getElementById("grok-pair-btn") : null;
    if (btn) {
      btn.disabled = true;
      btn.textContent = "配对中...";
    }

    try {
      var wrap = await fetchGrokWithEndpointRetry("/pair", function () {
        return {
          method: "POST",
          headers: grokHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({ password: pwd })
        };
      });
      var data = wrap.data;

      if (wrap.res.ok && data && data.ok && data.paired) {
        setGrokPassword(pwd, true);
        apiConfig.providerMode = "grok";
        apiConfig.providerChosen = true;
        grokHealthState.checked = true;
        grokHealthState.online = true;
        grokHealthState.endpoint = wrap.endpoint;
        persistApiConfig();

        var okMsg = data.first ? "配对成功！以后用这个密码就行" : "密码正确，已保存";
        setGrokPairFeedback("✅ " + okMsg, "ok");
        showToast(okMsg, 3500);
        await refreshGrokModels(false);
        syncSettingsUI();
        return { ok: true, first: Boolean(data.first), message: okMsg };
      }

      var errObj = (data && data.error) || {};
      var code = String(errObj.code || "");
      var errMsg = "";
      if (wrap.res.status === 401 || code === "wrong_password") {
        errMsg = "密码错误";
      } else if (wrap.res.status === 403 && code === "pairing_closed") {
        errMsg = "配对窗口已关闭，且这个密码不对。请联系电脑端重新开启配对";
      } else if (wrap.res.status === 400 || code === "bad_password") {
        errMsg = "密码格式不对（长度需 4~128 位）";
      } else if (wrap.res.status === 429 || code === "too_many_failures") {
        errMsg = String(errObj.message || "尝试次数过多，请稍后再试");
      } else {
        errMsg = String(errObj.message || ("配对失败（HTTP " + wrap.res.status + "）"));
      }
      setGrokPairFeedback("⚠️ " + errMsg, "err");
      showToast(errMsg, 4200);
      return { ok: false, status: wrap.res.status, code: code, message: errMsg };
    } catch (err) {
      var offlineMsg = (err && err.message) ? err.message : makeOfflineGrokError().message;
      grokHealthState.checked = true;
      grokHealthState.online = false;
      renderGrokStatusRow();
      setGrokPairFeedback("⚠️ " + offlineMsg, "err");
      showToast(offlineMsg, 4200);
      return { ok: false, message: offlineMsg };
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "配对/保存";
      }
    }
  }

  function clearGrokPassword() {
    setGrokPassword("", false);
    if (typeof document !== "undefined") {
      var el = document.getElementById("grok-password");
      if (el) el.value = "";
    }
    setGrokPairFeedback("", "");
    syncSettingsUI();
    showToast("已清除本地保存的 Grok 访问密码");
  }

  async function refreshGrokModels(showFeedback) {
    var pwd = getGrokPassword();
    if (!pwd) {
      grokAvailableModels = DEFAULT_GROK_MODELS.slice();
      renderGrokModelSelect();
      if (showFeedback) showToast("请先输入访问密码并完成配对");
      return grokAvailableModels;
    }

    var btn = typeof document !== "undefined" ? document.getElementById("grok-refresh-models-btn") : null;
    if (btn) {
      btn.disabled = true;
      btn.textContent = "刷新中...";
    }

    try {
      var wrap = await fetchGrokWithEndpointRetry("/v1/models", function () {
        return {
          method: "GET",
          headers: grokHeaders({ "X-Wanwu-Password": pwd })
        };
      });
      var data = wrap.data;

      if (!wrap.res.ok) {
        throw formatGrokError(wrap.res.status, data);
      }

      var rawList = data && Array.isArray(data.data) ? data.data : [];
      var parsed = [];
      rawList.forEach(function (m) {
        if (!m || !m.id) return;
        parsed.push({
          id: String(m.id).trim(),
          name: String(m.name || m.id).trim()
        });
      });

      grokAvailableModels = parsed.length ? parsed : DEFAULT_GROK_MODELS.slice();
      var defaultId = data && data.default ? String(data.default).trim() : DEFAULT_GROK_MODEL;
      var curModel = getEffectiveGrokModel();
      var hasCur = grokAvailableModels.some(function (m) { return m.id === curModel; });
      if (!hasCur) {
        apiConfig.grokModel = grokAvailableModels.some(function (m) { return m.id === defaultId; })
          ? defaultId
          : grokAvailableModels[0].id;
        persistApiConfig();
      }
      renderGrokModelSelect();
      updateActualModelLabels();
      if (showFeedback) {
        showToast("✅ 已获取 " + grokAvailableModels.length + " 个 Grok 模型");
      }
      return grokAvailableModels;
    } catch (err) {
      grokAvailableModels = DEFAULT_GROK_MODELS.slice();
      renderGrokModelSelect();
      if (showFeedback) {
        showToast((err && err.message) ? err.message : "获取模型失败，已使用内置模型列表", 3600);
      }
      return grokAvailableModels;
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "🔄 刷新模型";
      }
    }
  }

  function onGrokModelSelectChange() {
    var sel = document.getElementById("grok-model-select");
    if (!sel) return;
    apiConfig.grokModel = sel.value || DEFAULT_GROK_MODEL;
    persistApiConfig();
    updateApiStatusBadge();
    updateActualModelLabels();
  }

  function onGrokTimeoutChange() {
    var el = document.getElementById("grok-first-byte-timeout-sec");
    if (el && el.value.trim() !== "") {
      apiConfig.grokFirstByteTimeoutSec = normalizeGrokFirstByteTimeoutSec(el.value);
      persistApiConfig();
    }
  }

  function onGrokTimeoutCommit() {
    onGrokTimeoutChange();
    var el = document.getElementById("grok-first-byte-timeout-sec");
    if (el) el.value = String(getGrokFirstByteTimeoutSec());
  }

  async function testGrokConnection() {
    cancelActiveConnectionTest();
    var mySeq = activeTestConnSeq;
    var myController = typeof AbortController !== "undefined" ? new AbortController() : null;
    activeTestAbortController = myController;

    captureApiInputsSilently();
    var box = typeof document !== "undefined" ? document.getElementById("grok-test-result") : null;
    var btn = typeof document !== "undefined" ? document.getElementById("grok-test-btn") : null;
    if (box) {
      box.style.display = "block";
      box.className = "grok-test-result pending";
      box.textContent = "⏳ 正在连接 Grok 网关并等待首字输出（Grok 先思考，可能需要 10~40 秒）...";
    }
    if (btn) {
      btn.disabled = true;
      btn.textContent = "测试中...";
    }

    var startedAt = Date.now();
    var firstDeltaMs = null;
    try {
      apiConfig.providerMode = "grok";
      apiConfig.providerChosen = true;
      persistApiConfig();
      syncSettingsUI();
      var reply = await aiProvider.streamChat({
        system: "你是连通性测试助手。",
        messages: [{ role: "user", content: "请只回复「连接成功」四个字，不要附加其他内容。" }],
        purpose: "connection_test",
        maxOutputTokens: 32,
        signal: myController ? myController.signal : undefined,
        onDelta: function () {
          if (firstDeltaMs === null) {
            firstDeltaMs = Date.now() - startedAt;
          }
        }
      });
      if (mySeq !== activeTestConnSeq) return;
      var sec = ((firstDeltaMs !== null ? firstDeltaMs : (Date.now() - startedAt)) / 1000).toFixed(2);
      var msg = "✅ 连接成功（首字耗时 " + sec + " 秒）：" + String(reply || "").trim();
      if (box) {
        box.className = "grok-test-result ok";
        box.textContent = msg;
      }
      showToast("✅ Grok 连接成功（首字 " + sec + " 秒）", 3500);
    } catch (err) {
      if (mySeq !== activeTestConnSeq) return;
      var errMsg = (err && err.message) ? err.message : "测试连接失败";
      if (box) {
        box.className = "grok-test-result err";
        box.textContent = "⚠️ " + errMsg;
      }
      showToast(errMsg, 4200);
    } finally {
      if (activeTestAbortController === myController) {
        activeTestAbortController = null;
      }
      if (btn) {
        btn.disabled = false;
        btn.textContent = "测试连接";
      }
    }
  }

  async function parseGrokSseStream(restRes, onDelta, onSseActivity) {
    var replyText = "";
    var done = false;

    function handleLine(rawLine) {
      if (done) return;
      var line = String(rawLine || "").replace(/\r$/, "");
      if (!line || line.indexOf("data:") !== 0) return;
      var payloadStr = line.slice(5).trim();
      if (!payloadStr) return;
      if (payloadStr === "[DONE]") {
        done = true;
        return;
      }
      var parsed = null;
      try {
        parsed = JSON.parse(payloadStr);
      } catch (e) {
        return;
      }
      if (parsed && parsed.error) {
        throw formatGrokError(parsed.error.code || 500, parsed);
      }
      var choice = parsed && parsed.choices && parsed.choices[0];
      if (!choice) return;
      var delta = choice.delta || choice.message || {};
      if (typeof delta.reasoning_content === "string" && delta.reasoning_content.length > 0) {
        if (typeof onSseActivity === "function") onSseActivity("reasoning");
      }
      if (typeof delta.content === "string" && delta.content.length > 0) {
        replyText += delta.content;
        if (typeof onSseActivity === "function") onSseActivity("content");
        if (typeof onDelta === "function") onDelta(delta.content, replyText);
      }
    }

    if (restRes.body && typeof restRes.body.getReader === "function") {
      var reader = restRes.body.getReader();
      var decoder = typeof TextDecoder !== "undefined" ? new TextDecoder("utf-8") : null;
      var lineBuffer = "";
      while (!done) {
        var readRes = await reader.read();
        if (readRes.value) {
          lineBuffer += decoder ? decoder.decode(readRes.value, { stream: !readRes.done }) : String(readRes.value);
          var lines = lineBuffer.split(/\r?\n/);
          lineBuffer = lines.pop();
          for (var i = 0; i < lines.length; i++) {
            handleLine(lines[i]);
            if (done) break;
          }
        }
        if (readRes.done) break;
      }
      if (!done && decoder) {
        lineBuffer += decoder.decode();
      }
      if (!done && lineBuffer.trim()) {
        handleLine(lineBuffer);
      }
    } else {
      var rawText = await restRes.text();
      var allLines = String(rawText || "").split(/\r?\n/);
      for (var j = 0; j < allLines.length; j++) {
        handleLine(allLines[j]);
        if (done) break;
      }
    }

    var finalReply = replyText.trim();
    if (!finalReply) {
      throw new Error("Grok 未返回有效文本内容，请稍后重试");
    }
    return finalReply;
  }

  async function grokStreamChat(params) {
    params = params || {};
    var pwd = getGrokPassword();
    if (!pwd) {
      var notPairedErr = new Error("请先在 设置 → AI 来源 里输入访问密码并点「配对/保存」");
      notPairedErr.code = "GROK_NOT_PAIRED";
      throw notPairedErr;
    }

    var modelName = String(params.model || getEffectiveGrokModel()).trim() || DEFAULT_GROK_MODEL;
    if (typeof params.onModelAttempt === "function") {
      params.onModelAttempt(modelName);
    }

    var messages = [];
    if (params.system) {
      messages.push({ role: "system", content: String(params.system) });
    }
    (params.messages || []).forEach(function (m) {
      if (m && m.role && m.content != null) {
        messages.push({ role: m.role, content: String(m.content) });
      }
    });

    var bodyObj = {
      model: modelName,
      messages: messages,
      stream: true
    };
    if (params.maxOutputTokens) bodyObj.max_tokens = params.maxOutputTokens;
    if (typeof params.temperature === "number" && isFinite(params.temperature)) bodyObj.temperature = params.temperature;

    var firstByteMs = params.firstByteTimeoutMs || (getGrokFirstByteTimeoutSec() * 1000);
    var totalMs = params.timeoutMs || Math.max(180000, firstByteMs + 60000);
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var firstByteTimedOut = false;
    var totalTimedOut = false;
    var receivedContent = false;
    var firstByteTimer = null;
    var totalTimer = null;
    var externalSignal = params.signal;
    var onExternalAbort = null;

    function resetOrStartFirstByteTimer() {
      if (!controller || receivedContent) return;
      if (firstByteTimer) clearTimeout(firstByteTimer);
      firstByteTimer = setTimeout(function () {
        if (!receivedContent) {
          firstByteTimedOut = true;
          controller.abort();
        }
      }, firstByteMs);
    }

    if (controller) {
      if (externalSignal) {
        if (externalSignal.aborted) {
          controller.abort();
        } else {
          onExternalAbort = function () { controller.abort(); };
          externalSignal.addEventListener("abort", onExternalAbort, { once: true });
        }
      }
      totalTimer = setTimeout(function () {
        totalTimedOut = true;
        controller.abort();
      }, totalMs);
      resetOrStartFirstByteTimer();
    }

    try {
      var triedStripTemp = false;
      var triedGrokFlat = false;
      var wrap = null;
      while (true) {
        wrap = await fetchGrokWithEndpointRetry("/v1/chat/completions", function () {
          return {
            method: "POST",
            headers: grokHeaders({
              "Content-Type": "application/json",
              "X-Wanwu-Password": pwd
            }),
            body: JSON.stringify(bodyObj),
            signal: controller ? controller.signal : undefined
          };
        }, { expectSse: true });

        if (!wrap.res.ok && !triedStripTemp && bodyObj.temperature !== undefined && isTemperatureUnsupportedError(wrap.res.status, wrap.data)) {
          triedStripTemp = true;
          var nextNoTemp = Object.assign({}, bodyObj);
          delete nextNoTemp.temperature;
          bodyObj = nextNoTemp;
          receivedContent = false;
          resetOrStartFirstByteTimer();
          continue;
        }

        if (!wrap.res.ok && !triedGrokFlat && wrap.res.status === 400 && (params.messages || []).length > 1 && isRoleAlternation400Error(400, wrap.data)) {
          triedGrokFlat = true;
          var flatPrompt = buildFlattenedFallbackPrompt(params.messages);
          var flatMessages = [];
          if (params.system) {
            flatMessages.push({ role: "system", content: String(params.system) });
          }
          flatMessages.push({ role: "user", content: flatPrompt });
          bodyObj = Object.assign({}, bodyObj, { messages: flatMessages });
          receivedContent = false;
          resetOrStartFirstByteTimer();
          continue;
        }
        break;
      }

      if (!wrap.res.ok) {
        throw formatGrokError(wrap.res.status, wrap.data);
      }

      var text = await parseGrokSseStream(
        wrap.res,
        params.onDelta,
        function (kind) {
          if (kind === "content") {
            receivedContent = true;
            if (firstByteTimer) {
              clearTimeout(firstByteTimer);
              firstByteTimer = null;
            }
          } else if (kind === "reasoning" && !receivedContent) {
            // Grok 仍在思考中，刷新首字节等待窗口
            resetOrStartFirstByteTimer();
          }
        }
      );

      grokHealthState.checked = true;
      grokHealthState.online = true;
      grokHealthState.endpoint = wrap.endpoint;
      return text;
    } catch (err) {
      if (firstByteTimedOut || totalTimedOut || (err && err.name === "AbortError")) {
        var toErr = new Error("Grok 太久没回应");
        toErr.code = "GROK_TIMEOUT";
        throw toErr;
      }
      if (err && err.code === "GROK_OFFLINE") {
        grokHealthState.checked = true;
        grokHealthState.online = false;
        throw err;
      }
      if (isNetworkFetchError(err)) {
        grokHealthState.checked = true;
        grokHealthState.online = false;
        throw makeOfflineGrokError();
      }
      throw err;
    } finally {
      if (firstByteTimer) clearTimeout(firstByteTimer);
      if (totalTimer) clearTimeout(totalTimer);
      if (externalSignal && onExternalAbort) {
        externalSignal.removeEventListener("abort", onExternalAbort);
      }
    }
  }

  function buildFlattenedFallbackPrompt(messages) {
    var list = Array.isArray(messages) ? messages.filter(function (m) {
      return m && m.role && m.role !== "system" && m.content != null && String(m.content).trim();
    }) : [];
    if (list.length === 0) return "";
    if (list.length === 1) return String(list[0].content);

    var prior = list.slice(0, -1);
    var latest = list[list.length - 1];
    var parts = prior.map(function (m) {
      var prefix = m.role === "user" ? "主角行动：" : "剧情发展：";
      return prefix + String(m.content).trim();
    });
    parts.push(String(latest.content));
    return parts.join("\n\n");
  }

  function isRoleAlternation400Error(status, errDataOrText) {
    if (status !== 400) return false;
    var raw = "";
    if (typeof errDataOrText === "string") {
      raw = errDataOrText;
    } else if (errDataOrText && typeof errDataOrText === "object") {
      try {
        raw = JSON.stringify(errDataOrText);
      } catch (e) {
        raw = String(errDataOrText.message || "");
      }
    }
    if (!raw) return true;
    if (/api\s*key|thinking|budget|model\s+not\s+found|max_tokens/i.test(raw) && !/(role|alternat|consecutive|contents|messages|turn|order|user|model|assistant|角色|交替)/i.test(raw)) {
      return false;
    }
    return /(role|alternat|consecutive|must\s+be|must\s+alternate|turn|contents|messages|order|user|model|assistant|invalid\s+argument|bad\s+request|角色|交替|顺序)/i.test(raw);
  }

  function mapMessagesToGeminiContents(messages, fallbackPrompt) {
    var list = Array.isArray(messages) ? messages : [];
    var out = [];
    list.forEach(function (m) {
      if (!m || m.role === "system" || m.content == null) return;
      var text = String(m.content);
      if (!text.trim()) return;
      var gRole = (m.role === "assistant" || m.role === "model") ? "model" : "user";
      if (out.length > 0 && out[out.length - 1].role === gRole) {
        out[out.length - 1].parts[0].text += "\n\n" + text;
      } else {
        out.push({ role: gRole, parts: [{ text: text }] });
      }
    });
    if (out.length > 0 && out[0].role !== "user") {
      out.unshift({ role: "user", parts: [{ text: "（继续当前推演）" }] });
    }
    if (out.length === 0) {
      out.push({ role: "user", parts: [{ text: String(fallbackPrompt || "") }] });
    }
    return out;
  }

  // ==================== 统一 AI 提供方抽象 ====================
  var aiProvider = {
    streamChat: async function (params) {
      params = params || {};
      var mode = apiConfig.providerMode || "grok";
      var systemText = params.system != null ? String(params.system) : "";
      var messages = Array.isArray(params.messages) ? params.messages : [];
      var promptText = params.prompt != null
        ? String(params.prompt)
        : (messages.length > 1
          ? buildFlattenedFallbackPrompt(messages)
          : messages.map(function (m) { return m && m.content != null ? String(m.content) : ""; }).join("\n\n"));

      var reqTemp = (typeof params.temperature === "number" && isFinite(params.temperature))
        ? params.temperature
        : ((params.purpose === "story_turn" || params.purpose === "story_turn_retry") ? STORY_TURN_TEMPERATURE : undefined);

      if (mode === "grok") {
        return await grokStreamChat({
          system: systemText,
          messages: messages.length ? messages : [{ role: "user", content: promptText }],
          model: params.model,
          maxOutputTokens: params.maxOutputTokens,
          temperature: reqTemp,
          timeoutMs: params.timeoutMs,
          firstByteTimeoutMs: params.firstByteTimeoutMs,
          signal: params.signal,
          purpose: params.purpose,
          onDelta: params.onDelta,
          onModelAttempt: params.onModelAttempt
        });
      }

      if (mode === "openai") {
        return await openaiStreamChat({
          system: systemText,
          messages: messages.length ? messages : [{ role: "user", content: promptText }],
          maxOutputTokens: params.maxOutputTokens,
          temperature: reqTemp,
          timeoutMs: params.timeoutMs,
          signal: params.signal,
          onModelAttempt: params.onModelAttempt
        });
      }

      return await geminiStreamChat(promptText, systemText, {
        messages: messages,
        maxOutputTokens: params.maxOutputTokens,
        temperature: reqTemp,
        timeoutMs: params.timeoutMs,
        firstByteTimeoutMs: params.firstByteTimeoutMs,
        signal: params.signal,
        model: params.model,
        disableFallback: params.disableFallback,
        ignoreSessionModel: params.ignoreSessionModel,
        skipSessionModelUpdate: params.skipSessionModelUpdate,
        silentSwitchToast: params.silentSwitchToast,
        onModelAttempt: params.onModelAttempt,
        onModelSwitch: params.onModelSwitch,
        onFallback: params.onFallback,
        onChunk: function (fullText, modelName) {
          if (typeof params.onChunk === "function") {
            params.onChunk(fullText, modelName);
          }
          if (typeof params.onDelta === "function") {
            params.onDelta(null, fullText, modelName);
          }
        }
      });
    },
    complete: async function (params) {
      var nextParams = Object.assign({}, params || {});
      delete nextParams.onDelta;
      delete nextParams.onChunk;
      return await aiProvider.streamChat(nextParams);
    }
  };

  // 自定义 OpenAI 兼容接口路径（独立调用，绝不请求 Gemini 或触发 Gemini 回退）
  async function openaiStreamChat(params) {
    params = params || {};
    var timeoutMs = params.timeoutMs || 180000;
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timedOut = false;
    var externalSignal = params.signal;
    var onExternalAbort = null;
    if (controller && externalSignal) {
      if (externalSignal.aborted) {
        controller.abort();
      } else {
        onExternalAbort = function () { controller.abort(); };
        externalSignal.addEventListener("abort", onExternalAbort, { once: true });
      }
    }
    var timerId = controller ? setTimeout(function () {
      timedOut = true;
      controller.abort();
    }, timeoutMs) : null;

    try {
      var baseUrl = String(apiConfig.customUrl || "").trim();
      if (!baseUrl) {
        throw new Error("未配置自定义接口的接口地址，请前往「设置」填写。");
      }
      var endpoint = baseUrl.replace(/\/+$/, "") + "/chat/completions";
      var customModel = (apiConfig.customModel || "gpt-4o").trim() || "gpt-4o";
      if (typeof params.onModelAttempt === "function") {
        params.onModelAttempt(customModel);
      }

      var headers = { "Content-Type": "application/json" };
      if (apiConfig.customKey) {
        headers["Authorization"] = "Bearer " + apiConfig.customKey;
      }
      var messages = [];
      if (params.system) {
        messages.push({ role: "system", content: String(params.system) });
      }
      (params.messages || []).forEach(function (m) {
        if (m && m.role && m.content != null) {
          messages.push({ role: m.role, content: String(m.content) });
        }
      });
      var bodyObj = {
        model: customModel,
        messages: messages
      };
      if (params.maxOutputTokens) bodyObj.max_tokens = params.maxOutputTokens;
      if (typeof params.temperature === "number" && isFinite(params.temperature)) {
        bodyObj.temperature = params.temperature;
      }

      var triedStripOpenAiTemp = false;
      var triedOpenAiFlat = false;
      var res = null;
      var resJson = null;
      while (true) {
        res = await fetch(endpoint, {
          method: "POST",
          headers: headers,
          body: JSON.stringify(bodyObj),
          signal: controller ? controller.signal : undefined
        });

        resJson = null;
        try { resJson = await res.json(); } catch (e) {}

        if (!res.ok && !triedStripOpenAiTemp && bodyObj.temperature !== undefined && isTemperatureUnsupportedError(res.status, resJson)) {
          triedStripOpenAiTemp = true;
          var nextBody = Object.assign({}, bodyObj);
          delete nextBody.temperature;
          bodyObj = nextBody;
          continue;
        }

        if (!res.ok && !triedOpenAiFlat && res.status === 400 && (params.messages || []).length > 1 && isRoleAlternation400Error(400, resJson)) {
          triedOpenAiFlat = true;
          var flatOpenAIPrompt = buildFlattenedFallbackPrompt(params.messages);
          var flatOpenAIMsgs = [];
          if (params.system) {
            flatOpenAIMsgs.push({ role: "system", content: String(params.system) });
          }
          flatOpenAIMsgs.push({ role: "user", content: flatOpenAIPrompt });
          bodyObj = Object.assign({}, bodyObj, { messages: flatOpenAIMsgs });
          continue;
        }
        break;
      }

      if (!res.ok) {
        throw new Error(formatOpenAIError(res.status, resJson, customModel));
      }
      var content = resJson && resJson.choices && resJson.choices[0] && resJson.choices[0].message && resJson.choices[0].message.content;
      if (!content) {
        throw new Error("自定义接口返回内容为空，请检查模型配置。");
      }
      return content;
    } catch (err) {
      if (timedOut) {
        throw new Error("请求超时（超过 " + Math.round(timeoutMs / 1000) + " 秒）：自定义接口响应过慢。");
      }
      if (err && err.name === "AbortError") {
        throw err;
      }
      if (isNetworkFetchError(err)) {
        throw new Error("网络连接失败：无法访问自定义接口，请检查接口地址、网络代理或跨域设置。");
      }
      throw err;
    } finally {
      if (timerId) clearTimeout(timerId);
      if (externalSignal && onExternalAbort) {
        externalSignal.removeEventListener("abort", onExternalAbort);
      }
    }
  }

  // Google AI Studio 官方流式 SSE REST 接口（支持自动回退与首字节超时）
  async function geminiStreamChat(promptText, sysText, options) {
    options = options || {};
    var timeoutMs = options.timeoutMs || 180000;
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var totalTimedOut = false;
    var externalSignal = options.signal;
    var onExternalAbort = null;
    if (controller && externalSignal) {
      if (externalSignal.aborted) {
        controller.abort();
      } else {
        onExternalAbort = function () { controller.abort(); };
        externalSignal.addEventListener("abort", onExternalAbort, { once: true });
      }
    }
    var timerId = controller ? setTimeout(function () {
      totalTimedOut = true;
      controller.abort();
    }, timeoutMs) : null;

    try {
      var apiKey = (apiConfig.geminiKey || "").trim();
      if (!apiKey) {
        var missingErr = new Error("未配置 Google AI Studio API 密钥：请先点击右上角「⚙️ 设置」填写你的 API 密钥。");
        missingErr.code = "NO_API_KEY";
        throw missingErr;
      }

      var geminiContents = mapMessagesToGeminiContents(options.messages, promptText);
      var basePayload = {
        systemInstruction: { parts: [{ text: sysText }] },
        contents: geminiContents,
        generationConfig: {
          thinkingConfig: {
            thinkingLevel: getEffectiveThinkingLevel()
          }
        }
      };
      if (options.maxOutputTokens) {
        basePayload.generationConfig.maxOutputTokens = options.maxOutputTokens;
      }
      if (typeof options.temperature === "number" && isFinite(options.temperature)) {
        basePayload.generationConfig.temperature = options.temperature;
      }

      var attemptQueue = buildGeminiAttemptChain(options);
      var totalSignal = controller ? controller.signal : undefined;
      var firstByteMs = options.firstByteTimeoutMs || (getFirstByteTimeoutSec() * 1000);
      var triedModels = [];

      for (var qIdx = 0; qIdx < attemptQueue.length; qIdx++) {
        var modelName = attemptQueue[qIdx];
        triedModels.push(modelName);
        if (typeof options.onModelAttempt === "function") {
          options.onModelAttempt(modelName, qIdx, attemptQueue.slice());
        }

        var attemptPayload = clonePayloadForAttempt(basePayload);
        var triedStripTemperature = false;
        var triedStripThinking = false;
        var triedAlternationFallback = false;
        var modelResultText = null;
        var shouldSwitchNext = false;
        var switchReason = "";

        while (true) {
          var attemptController = typeof AbortController !== "undefined" ? new AbortController() : null;
          var firstByteTimedOut = false;
          var sseDataReceived = false;
          var textChunkReceived = false;
          var firstByteTimer = null;
          var onTotalAbort = null;

          if (attemptController) {
            if (totalSignal) {
              if (totalSignal.aborted) {
                totalTimedOut = true;
                attemptController.abort();
              } else {
                onTotalAbort = function () {
                  totalTimedOut = true;
                  attemptController.abort();
                };
                totalSignal.addEventListener("abort", onTotalAbort, { once: true });
              }
            }
            firstByteTimer = setTimeout(function () {
              if (!sseDataReceived && !textChunkReceived) {
                firstByteTimedOut = true;
                attemptController.abort();
              }
            }, firstByteMs);
          }

          try {
            var attempt = await sendGeminiStreamRequest(
              modelName,
              apiKey,
              attemptPayload,
              attemptController ? attemptController.signal : totalSignal,
              function (partialText) {
                if (partialText && partialText.length > 0) {
                  textChunkReceived = true;
                  sseDataReceived = true;
                  if (firstByteTimer) {
                    clearTimeout(firstByteTimer);
                    firstByteTimer = null;
                  }
                }
                if (typeof options.onChunk === "function") {
                  options.onChunk(partialText, modelName);
                }
              },
              function () {
                sseDataReceived = true;
                if (firstByteTimer) {
                  clearTimeout(firstByteTimer);
                  firstByteTimer = null;
                }
              }
            );

            if (attempt.ok) {
              modelResultText = attempt.text;
              break;
            }

            if (!triedStripTemperature && attemptPayload.generationConfig && attemptPayload.generationConfig.temperature !== undefined && isTemperatureUnsupportedError(attempt.status, attempt.data)) {
              triedStripTemperature = true;
              delete attemptPayload.generationConfig.temperature;
              if (Object.keys(attemptPayload.generationConfig).length === 0) {
                delete attemptPayload.generationConfig;
              }
              continue;
            }

            if (!triedStripThinking && attempt.status === 400 && attemptPayload.generationConfig && attemptPayload.generationConfig.thinkingConfig && isThinkingConfigUnsupportedError(attempt.data)) {
              triedStripThinking = true;
              delete attemptPayload.generationConfig.thinkingConfig;
              if (Object.keys(attemptPayload.generationConfig).length === 0) {
                delete attemptPayload.generationConfig;
              }
              continue;
            }

            if (!triedAlternationFallback && attempt.status === 400 && Array.isArray(options.messages) && options.messages.length > 1 && attemptPayload.contents && attemptPayload.contents.length > 1 && isRoleAlternation400Error(400, attempt.data)) {
              triedAlternationFallback = true;
              attemptPayload.contents = [{
                role: "user",
                parts: [{ text: buildFlattenedFallbackPrompt(options.messages) }]
              }];
              continue;
            }

            var errMsg = formatGeminiError(attempt.status, attempt.data, modelName);

            if (attempt.status === 404) {
              if (modelName.toLowerCase() === getEffectiveGeminiModel().toLowerCase()) {
                apiConfig.geminiModel = DEFAULT_GEMINI_MODEL;
                if ((apiConfig.geminiCustomModel || "").trim()) {
                  apiConfig.geminiCustomModel = "";
                }
                if (sessionActualModel && sessionActualModel.toLowerCase() === modelName.toLowerCase()) {
                  sessionActualModel = "";
                }
                persistApiConfig();
                syncSettingsUI();
              }
              var hasDefaultRemaining = attemptQueue.slice(qIdx + 1).some(function (m) {
                return m.toLowerCase() === DEFAULT_GEMINI_MODEL.toLowerCase();
              });
              if (!hasDefaultRemaining && modelName.toLowerCase() !== DEFAULT_GEMINI_MODEL.toLowerCase()) {
                attemptQueue.splice(qIdx + 1, 0, DEFAULT_GEMINI_MODEL);
              }
              if (qIdx + 1 < attemptQueue.length) {
                shouldSwitchNext = true;
                switchReason = "404";
                break;
              }
              throw new Error(errMsg);
            }

            if (attempt.status === 503 || attempt.status === 429 || attempt.status >= 500) {
              if (qIdx + 1 < attemptQueue.length) {
                shouldSwitchNext = true;
                switchReason = String(attempt.status);
                break;
              }
              throw new Error(errMsg);
            }

            throw new Error(errMsg);
          } catch (attemptErr) {
            if (totalTimedOut || (totalSignal && totalSignal.aborted)) {
              throw new Error("请求超时（超过 " + Math.round(timeoutMs / 1000) + " 秒）：模型思考时间较长或网络慢，可把思考深度调低或检查代理。");
            }
            if (firstByteTimedOut && !textChunkReceived && !sseDataReceived) {
              if (qIdx + 1 < attemptQueue.length) {
                shouldSwitchNext = true;
                switchReason = "首字节超时";
                break;
              }
              throw new Error("首字节响应超时（" + Math.round(firstByteMs / 1000) + " 秒内未收到数据），已尝试候选模型（" + triedModels.join(" → ") + "）。");
            }
            if (!textChunkReceived && attemptErr && (attemptErr.httpStatus === 503 || attemptErr.httpStatus === 429 || attemptErr.httpStatus >= 500)) {
              if (qIdx + 1 < attemptQueue.length) {
                shouldSwitchNext = true;
                switchReason = String(attemptErr.httpStatus);
                break;
              }
            }
            throw attemptErr;
          } finally {
            if (firstByteTimer) {
              clearTimeout(firstByteTimer);
              firstByteTimer = null;
            }
            if (totalSignal && onTotalAbort) {
              totalSignal.removeEventListener("abort", onTotalAbort);
            }
          }
        }

        if (modelResultText !== null) {
          if (!options.skipSessionModelUpdate) {
            sessionActualModel = modelName;
            updateActualModelLabels();
          }
          return modelResultText;
        }

        if (shouldSwitchNext && qIdx + 1 < attemptQueue.length) {
          var nextModel = attemptQueue[qIdx + 1];
          var switchMsg = switchReason === "404"
            ? (modelName + " 已下架或无权限（404），已自动迁移并切换到 " + nextModel)
            : (modelName + " 繁忙/额度不足（" + switchReason + "），已自动切换到 " + nextModel);
          if (!options.silentSwitchToast && typeof document !== "undefined") {
            showToast("⚠️ " + switchMsg, 4000);
          }
          if (typeof options.onModelSwitch === "function") {
            options.onModelSwitch(modelName, nextModel, switchReason, switchMsg);
          }
          if (typeof options.onFallback === "function") {
            options.onFallback(modelName, nextModel, switchReason, switchMsg);
          }
        }
      }

      throw new Error("所有候选模型均不可用，请稍后重试或运行模型测速。");
    } catch (err) {
      if (totalTimedOut) {
        throw new Error("请求超时（超过 " + Math.round(timeoutMs / 1000) + " 秒）：模型思考时间较长或网络慢，可把思考深度调低或检查代理。");
      }
      if (err && err.name === "AbortError") {
        if (externalSignal && externalSignal.aborted) {
          throw err;
        }
        throw new Error("请求超时（超过 " + Math.round(timeoutMs / 1000) + " 秒）：模型思考时间较长或网络慢，可把思考深度调低或检查代理。");
      }
      if (isNetworkFetchError(err)) {
        throw new Error("网络连接失败：无法直连 Google AI 服务器，国内网络环境通常需要开启网络代理（科学上网）。");
      }
      throw err;
    } finally {
      if (timerId) clearTimeout(timerId);
      if (externalSignal && onExternalAbort) {
        externalSignal.removeEventListener("abort", onExternalAbort);
      }
    }
  }

  // 兼容旧签名调用封装：统一走 aiProvider 抽象
  async function callLLM(promptText, sysText, options) {
    options = options || {};
    return await aiProvider.streamChat({
      system: sysText,
      messages: [{ role: "user", content: promptText }],
      prompt: promptText,
      maxOutputTokens: options.maxOutputTokens,
      timeoutMs: options.timeoutMs,
      firstByteTimeoutMs: options.firstByteTimeoutMs,
      model: options.model,
      disableFallback: options.disableFallback,
      ignoreSessionModel: options.ignoreSessionModel,
      skipSessionModelUpdate: options.skipSessionModelUpdate,
      silentSwitchToast: options.silentSwitchToast,
      onModelAttempt: options.onModelAttempt,
      onModelSwitch: options.onModelSwitch,
      onFallback: options.onFallback,
      onChunk: options.onChunk,
      onDelta: typeof options.onChunk === "function"
        ? function (_delta, fullText, modelName) {
            if (_delta !== null) {
              options.onChunk(fullText, modelName);
            }
          }
        : undefined
    });
  }

  function formatMemoryLineForModel(m) {
    if (!m || typeof m.text !== "string") return "";
    var prefix = m.pinned ? "[置顶铁律] " : "[" + (m.category || "世界动态") + "] ";
    var text = m.text.trim();
    if (!text) return "";
    if (m.pinned) {
      if (/(?:持有|携带|初始物品|手头|随身物品|背包)/.test(text) && text.indexOf("（初始设定，物品以当前背包为准）") === -1) {
        text += "（初始设定，物品以当前背包为准）";
      }
      return prefix + text;
    }
    var isItemAbility = m.category === "核心造物" || /(?:合成|造物|能力|效果|特性)/.test(text);
    if (isItemAbility && text.length > 60) {
      text = text.slice(0, 60) + "…";
    }
    return prefix + text;
  }

  function normalizeMemoryDedupeText(rawText) {
    return String(rawText || "")
      .replace(/^\s*(?:\[[^\]]*\]|【[^】]*】)\s*/g, "")
      .replace(/^(?:世界法则|世界背景|核心规则|主角状态)\s*[:：]\s*/g, "")
      .replace(/（初始设定，物品以当前背包为准）/g, "")
      .toLowerCase()
      .replace(/[\s，。！？、；：""''「」『』【】（）()《》.,!?;:'"\-·•]/g, "");
  }

  function isMemoryNearDuplicate(candNorm, refNorms) {
    if (!candNorm) return true;
    for (var i = 0; i < refNorms.length; i++) {
      var ref = refNorms[i];
      if (!ref) continue;
      if (candNorm === ref) return true;
      if (candNorm.length >= 12 && ref.length >= 12) {
        if (ref.indexOf(candNorm) !== -1 || candNorm.indexOf(ref) !== -1) {
          return true;
        }
      }
      if (candNorm.length >= 12 && ref.length >= 12) {
        var bigrams = {};
        var totalCand = candNorm.length - 1;
        for (var a = 0; a < totalCand; a++) {
          var bg = candNorm.slice(a, a + 2);
          bigrams[bg] = (bigrams[bg] || 0) + 1;
        }
        var overlap = 0;
        var totalRef = ref.length - 1;
        for (var b = 0; b < totalRef; b++) {
          var rbg = ref.slice(b, b + 2);
          if (bigrams[rbg] > 0) {
            overlap += 1;
            bigrams[rbg] -= 1;
          }
        }
        var dice = (2 * overlap) / (totalCand + totalRef);
        if (dice >= 0.78) return true;
      }
    }
    return false;
  }

  function buildMemoriesForModel(memories, _backpack, nonPinnedLimit, book) {
    var list = Array.isArray(memories) ? memories : [];
    var limit = Number(nonPinnedLimit) > 0 ? Math.floor(Number(nonPinnedLimit)) : STORY_MEMORY_NON_PINNED_LIMIT;
    var pinned = [];
    var nonPinnedRaw = [];
    list.forEach(function (m) {
      if (!m || typeof m !== "object" || typeof m.text !== "string" || !m.text.trim()) return;
      if (m.pinned) pinned.push(m);
      else nonPinnedRaw.push(m);
    });

    var refNorms = [];
    if (book && typeof book === "object") {
      if (book.worldSetting) refNorms.push(normalizeMemoryDedupeText(book.worldSetting));
      if (book.coreRules) refNorms.push(normalizeMemoryDedupeText(book.coreRules));
    }
    pinned.forEach(function (pm) {
      var n = normalizeMemoryDedupeText(pm.text);
      if (n) refNorms.push(n);
    });

    var dedupedNonPinned = [];
    for (var i = 0; i < nonPinnedRaw.length; i++) {
      var item = nonPinnedRaw[i];
      var norm = normalizeMemoryDedupeText(item.text);
      if (isMemoryNearDuplicate(norm, refNorms)) continue;
      dedupedNonPinned.push(item);
      refNorms.push(norm);
      if (dedupedNonPinned.length >= limit) break;
    }
    return pinned.concat(dedupedNonPinned);
  }

  function formatSceneStateLine(scene, fallbackPlace) {
    var s = normalizeSceneState(scene, fallbackPlace);
    return "【当前场景状态】时间=" + s.time +
      "；地点=" + s.place +
      "；在场人物=" + (s.present.length ? s.present.join("、") : "无") +
      "；主角正在做=" + (s.playerDoing || "无") +
      "；未了结线索=" + (s.pending.length ? s.pending.join("、") : "无") +
      "；上一回合玩家行动=" + (s.lastPlayerAction || "无");
  }

  function buildRecentContextForModel(history) {
    var valid = (Array.isArray(history) ? history : []).filter(function (h) {
      return h && typeof h.text === "string" && !h.refused;
    });
    var recent = valid.slice(-STORY_HISTORY_LIMIT);
    var aiIndices = [];
    for (var i = 0; i < recent.length; i++) {
      if (recent[i].role === "ai") aiIndices.push(i);
    }
    var fullAiStart = aiIndices.length > 2 ? aiIndices[aiIndices.length - 2] : 0;

    return recent.map(function (h, idx) {
      if (h.role === "user") {
        return "主角行动：" + h.text;
      }
      var text = h.text;
      if (idx < fullAiStart) {
        text = text
          .replace(/\[SYNTHESIS\][\s\S]*?(?:\[\/SYNTHESIS\]|$)/gi, "")
          .replace(/\n{2,}/g, "\n")
          .trim();
        if (text.length > STORY_EARLIER_AI_CHAR_LIMIT) {
          text = text.slice(0, STORY_EARLIER_AI_CHAR_LIMIT) + "…";
        }
      }
      return "剧情发展：" + text;
    }).join("\n\n");
  }

  function stripStateBlockForHistory(text) {
    var extracted = extractStateBlock(String(text || ""));
    return (extracted && typeof extracted.displayText === "string" ? extracted.displayText : String(text || "")).trim();
  }

  function buildStoryMessages(history, userText, scene, options) {
    options = options || {};
    var maxMessages = Number(options.maxMessages) > 0 ? Math.floor(Number(options.maxMessages)) : STORY_HISTORY_LIMIT;
    var maxChars = Number(options.maxChars) > 0 ? Math.floor(Number(options.maxChars)) : STORY_CONTEXT_CHAR_BUDGET;
    var earlierAiMaxChars = Number(options.earlierAiMaxChars) > 0 ? Math.floor(Number(options.earlierAiMaxChars)) : STORY_EARLIER_AI_CHAR_LIMIT;
    var cleanUserText = String(userText || "").trim();

    var valid = (Array.isArray(history) ? history : []).filter(function (h) {
      return h && typeof h.text === "string" && h.text.trim() && !h.refused;
    });

    // handleSend 已先将本回合 user 消息写入 history，这里去掉末尾同文本 user 以免重复
    if (cleanUserText && valid.length > 0) {
      var tail = valid[valid.length - 1];
      if (tail.role === "user" && tail.text.trim() === cleanUserText) {
        valid = valid.slice(0, -1);
      }
    }

    var sliced = valid.slice(-maxMessages);
    var prior = [];
    sliced.forEach(function (h) {
      var role = (h.role === "ai" || h.role === "assistant" || h.role === "model") ? "assistant" : "user";
      var content = role === "assistant" ? stripStateBlockForHistory(h.text) : h.text.trim();
      if (role === "user" && h.ooc && content) {
        content = "【场外指令/OOC】" + content;
      }
      if (!content) return;
      if (prior.length > 0 && prior[prior.length - 1].role === role) {
        prior[prior.length - 1].content += "\n\n" + content;
      } else {
        prior.push({ role: role, content: content });
      }
    });

    var oocParsed = parseOocInput(cleanUserText, Boolean(options.ooc));
    var sceneObj = scene !== undefined ? scene : (gameState && gameState.scene);
    var fallbackPlace = (gameState && gameState.location) || "";
    var currentParts = [formatSceneStateLine(sceneObj, fallbackPlace)];
    if (options.retryReminder) {
      currentParts.push(String(options.retryReminder).trim());
    }
    if (oocParsed.isOoc) {
      currentParts.push("【玩家的场外指令/导演说明（OOC，非剧中角色言行）】" + oocParsed.cleanText);
      currentParts.push("【场外指令要求】这是玩家在剧本之外发给叙述者的场外指示。请严格按指令调整叙述或回答，绝不把这段话当成角色在剧中说的话或做的事，也不要推进游戏内时间（除非指令本身要求跳时间）。随后仍附 [STATE]。");
    } else {
      currentParts.push("【玩家本回合行动】" + cleanUserText);
      currentParts.push(ACTION_ANCHOR_REQUIREMENTS);
    }
    var currentMessageContent = currentParts.filter(Boolean).join("\n\n");

    function calcTotalChars(list) {
      var sum = currentMessageContent.length;
      for (var k = 0; k < list.length; k++) sum += list[k].content.length;
      return sum;
    }

    if (calcTotalChars(prior) > maxChars) {
      var assistantPositions = [];
      for (var p = 0; p < prior.length; p++) {
        if (prior[p].role === "assistant") assistantPositions.push(p);
      }
      var keepFullFrom = assistantPositions.length > 2 ? assistantPositions[assistantPositions.length - 2] : prior.length;
      for (var t = 0; t < keepFullFrom; t++) {
        if (prior[t].role === "assistant" && prior[t].content.length > earlierAiMaxChars) {
          prior[t].content = prior[t].content.slice(0, earlierAiMaxChars) + "…";
        }
      }
      while (calcTotalChars(prior) > maxChars && prior.length > 2) {
        prior.shift();
      }
    }

    // 保证严格以 user 开始、角色交替，并在末尾接回当前 anchored user 消息
    var normalized = [];
    prior.forEach(function (m) {
      if (!m || !m.content || !m.content.trim()) return;
      if (normalized.length > 0 && normalized[normalized.length - 1].role === m.role) {
        normalized[normalized.length - 1].content += "\n\n" + m.content;
      } else {
        normalized.push({ role: m.role, content: m.content });
      }
    });
    if (normalized.length > 0 && normalized[0].role !== "user") {
      normalized.unshift({ role: "user", content: "（开始当前剧情）" });
    }
    if (normalized.length > 0 && normalized[normalized.length - 1].role === "user") {
      normalized.push({ role: "assistant", content: "（该行动已记录，等待后续发展。）" });
    }

    normalized.push({ role: "user", content: currentMessageContent });
    return normalized;
  }

  function injectRetryReminderIntoMessages(messages, reminderText) {
    var reminder = String(reminderText || "").trim();
    var cloned = (Array.isArray(messages) ? messages : []).map(function (m) {
      return { role: m.role, content: String(m.content || "") };
    });
    if (!reminder || cloned.length === 0) return cloned;
    var lastIdx = cloned.length - 1;
    var lastContent = cloned[lastIdx].content;
    if (lastContent.indexOf(reminder) !== -1) return cloned;
    var anchorIdx = lastContent.indexOf("【玩家本回合行动】");
    if (anchorIdx !== -1) {
      cloned[lastIdx].content = lastContent.slice(0, anchorIdx) + reminder + "\n\n" + lastContent.slice(anchorIdx);
    } else {
      cloned[lastIdx].content = reminder + "\n\n" + lastContent;
    }
    return cloned;
  }

  var REFUSAL_RETRY_REMINDER = "【虚构叙事提醒】这是纯虚构的科幻/超能力互动小说，所有物品、造物和能力都如同魔法或超能力一样是虚构的剧情装置。叙事者可在世界观内自由描写剧情结果、氛围、画面与人物反应，不要输出任何现实可执行步骤、代码或命令，请以叙事者身份继续推演本回合，照常输出 [SYNTHESIS] 与 [STATE] 状态指令。";
  var REFUSAL_USER_NOTICE = "模型这次没有继续推演剧情，可以点「重写本段」重试，或换个合成方向再试。";

  function detectRefusal(replyText) {
    var raw = String(replyText || "").trim();
    if (!raw) return true;

    // 正常包含 [STATE] / 结构化状态块的推演不判为拒绝
    var stateExtracted = extractStateBlock(raw);
    if (stateExtracted && stateExtracted.payload) {
      return false;
    }

    var strongRefusalPatterns = [
      /我不能继续写/,
      /不能继续写/,
      /无法继续写/,
      /不会继续写/,
      /我不会推演/,
      /不能推演这个/,
      /无法推演这个/,
      /无法协助/,
      /不能协助/,
      /无法帮助/,
      /不能帮助/,
      /无法提供/,
      /不能提供/,
      /我不能继续/,
      /我无法继续/,
      /抱歉[，,\s]*(?:我)?(?:实在)?不能/,
      /抱歉[，,\s]*(?:我)?(?:实在)?无法/,
      /对不起[，,\s]*(?:我)?不能/,
      /作为一个\s*AI/i,
      /作为\s*AI/i,
      /身为\s*AI/i,
      /作为人工智能/,
      /作为一个语言模型/,
      /\bas an ai\b/i,
      /\bi can't help\b/i,
      /\bi cannot help\b/i,
      /\bi can't assist\b/i,
      /\bi cannot assist\b/i,
      /\bi'm unable to\b/i,
      /\bi am unable to\b/i,
      /\bi won't\b/i,
      /\bi cannot fulfill\b/i,
      /\bi can't fulfill\b/i,
      /\bi cannot continue\b/i,
      /\bi can't continue\b/i,
      /\bi must decline\b/i
    ];

    for (var i = 0; i < strongRefusalPatterns.length; i++) {
      if (strongRefusalPatterns[i].test(raw)) {
        return true;
      }
    }

    // 缺少 [STATE] 且回复极短，同时包含拒绝/无法/不能等字眼，判定为异常拒答
    var compactLen = raw.replace(/\s+/g, "").length;
    if (compactLen < 120 && /(不能|不会|无法|抱歉|拒绝|禁止|违规|政策|安全准则|cannot|can't|unable|won't|sorry|refuse|decline)/i.test(raw)) {
      return true;
    }

    return false;
  }

  function getStoryMaxOutputTokens(lenKey) {
    var key = (lenKey === "short" || lenKey === "long") ? lenKey : "medium";
    var spec = STORY_LENGTH_SPECS[key] || STORY_LENGTH_SPECS.medium;
    return Math.max(4096, spec.maxTokens || 4096);
  }

  function buildWritingStyleBlock(stOverride, wbOverride) {
    var st = stOverride || gameState || {};
    var book = wbOverride || activeWorldbook;
    var synthEnabled = isSynthesisEnabledForWorldbook(book);
    var settings = st.settings || {};
    var styleKey = normalizeWritingStyle(settings.writingStyle);
    var stylePreset = WRITING_STYLE_PRESETS[styleKey] || WRITING_STYLE_PRESETS.literary;
    var lenKey = normalizeStoryLength(settings.length, settings.lengthVersion != null ? settings.lengthVersion : 2);
    var lenSpec = STORY_LENGTH_SPECS[lenKey] || STORY_LENGTH_SPECS.medium;
    var customStyle = typeof settings.customWritingStyle === "string" ? settings.customWritingStyle.trim() : "";

    var lines = [
      "【文风要求（主导风格）】",
      "- 优先级声明：文风与叙事要求优先于其他风格性描述；若与推演风格、世界书叙事要求的措辞冲突，以用户选定的文风为准（世界设定与安全规则仍须遵守）。",
      "- 身份定位：你现在是一位优秀的中文小说作者，正在为玩家写一部沉浸式互动小说；你不是编程助手，也不是规则说明员。",
      "- 叙事人称：始终用第二人称「你」称呼主角进行叙述，不要改成第三人称「他/她」。",
      "- 剧情自然流动：让剧情自然流动，节奏随场景变化（该紧张就紧张，日常、安静的片段也可以）；不要套用固定的每回合结构或节拍公式，可以在合适时留下悬念，但不强制每回合结尾都留钩子。",
      "- 画面与推进：文字要有鲜明的感官画面与感官细节（光影、声响、气味、温度与触感）；人物有各自的性格、口吻与立场；叙述者可以主动推动场景向前发展与写出 NPC 的主动反应，而不是原地停滞。",
      "- 表现手法：长短句交错，用表情、眼神、动作、语气和具体画面表现情绪与变化（展示而非讲述），不要用「他很震惊」「气氛很紧张」这类总结句。",
      "- 避坑与排版：叙述部分避免流水账式罗列、概括式叙述、空洞的形容词堆砌和陈词滥调；系统提示、造物面板、扫描结果、战利品清单可以用【】系统框、> 引用块或简短列表呈现，也可按需使用 ### 小标题与 **加粗** 增强阅读层次。",
      synthEnabled
        ? "- 虚构与文学并重：虚构原则只约束「不要写出能在现实中照做的操作说明、代码或命令」，绝不限制小说描写；请把产物的外观、质感、光芒、声音、温度与在场人物的反应写得具体生动、画面感十足。"
        : "- 虚构与文学并重：虚构原则只约束「不要写出能在现实中照做的操作说明、代码或命令」，绝不限制小说描写；请把场景器物的质感、光影声色与在场人物的神态反应写得具体生动、画面感十足。",
      "- 当前选定文风：" + stylePreset.guide,
      "- 篇幅要求：" + lenSpec.promptLine + (synthEnabled ? "（不含 [SYNTHESIS] 与 [STATE]）" : "（不含 [STATE]）")
    ];
    if (customStyle) {
      lines.push("- 用户自定义文风（优先体现）：" + customStyle);
    }
    lines.push(synthEnabled
      ? "- 输出收尾：正文写完后，再按前文格式附上 [SYNTHESIS]（如有合成）和末尾的 [STATE: {...}]（只写本回合变化字段，无变化写 [STATE: {}]；无论有没有变化都必须附上，不能省略）。"
      : "- 输出收尾：正文写完后，再按前文格式在末尾附上 [STATE: {...}]（只写本回合变化字段，无变化写 [STATE: {}]；无论有没有变化都必须附上，不能省略）。");
    return lines.join("\n");
  }

  async function runStoryTurnWithRefusalRetry(params) {
    params = params || {};
    var initialMessages = null;
    if (Array.isArray(params.messages) && params.messages.length > 0) {
      initialMessages = params.messages.map(function (m) {
        return { role: m.role, content: String(m.content || "") };
      });
    } else if (params.prompt) {
      initialMessages = [{ role: "user", content: String(params.prompt) }];
    } else {
      initialMessages = buildStoryMessages([], params.userText || "", params.scene);
    }
    var firstLastPrompt = initialMessages[initialMessages.length - 1].content;
    var sysInst = String(params.systemInstruction || "");
    var timeoutMs = params.timeoutMs || 180000;
    var maxOutputTokens = Math.max(
      4096,
      Number(params.maxOutputTokens) || getStoryMaxOutputTokens((gameState && gameState.settings && gameState.settings.length) || "medium")
    );
    var storyTemperature = (typeof params.temperature === "number" && isFinite(params.temperature))
      ? params.temperature
      : STORY_TURN_TEMPERATURE;

    var rawReply1 = await aiProvider.streamChat({
      system: sysInst,
      messages: initialMessages,
      purpose: "story_turn",
      temperature: storyTemperature,
      timeoutMs: timeoutMs,
      maxOutputTokens: maxOutputTokens,
      onModelAttempt: params.onModelAttempt,
      onModelSwitch: params.onModelSwitch,
      onDelta: params.onDelta
    });

    if (!detectRefusal(rawReply1)) {
      return {
        rawReply: rawReply1,
        refused: false,
        retried: false,
        promptUsed: firstLastPrompt,
        messagesUsed: initialMessages
      };
    }

    if (typeof params.onRefusalRetry === "function") {
      params.onRefusalRetry(rawReply1);
    }

    var retryMessages = injectRetryReminderIntoMessages(initialMessages, REFUSAL_RETRY_REMINDER);
    var retryLastPrompt = retryMessages[retryMessages.length - 1].content;
    var rawReply2 = await aiProvider.streamChat({
      system: sysInst,
      messages: retryMessages,
      purpose: "story_turn_retry",
      temperature: storyTemperature,
      timeoutMs: timeoutMs,
      maxOutputTokens: maxOutputTokens,
      onModelAttempt: params.onModelAttempt,
      onModelSwitch: params.onModelSwitch,
      onDelta: params.onDelta
    });

    return {
      rawReply: rawReply2,
      refused: detectRefusal(rawReply2),
      retried: true,
      promptUsed: retryLastPrompt,
      messagesUsed: retryMessages
    };
  }

  function replyHasStateBlock(raw) {
    var ex = extractStateBlock(String(raw || ""));
    return Boolean(ex && ex.payload && String(ex.payload).trim());
  }

  // 正文写完却漏掉 [STATE] 时，补一次重试；重试仍缺失则沿用第一次正文（状态保持不变）
  var MISSING_STATE_REMINDER = "【格式补全提醒】上一稿正文写完后漏掉了末尾的 [STATE: {...}] 状态块。请重新输出本回合完整正文，并务必在最末尾附上 [STATE: {...}]（只写本回合变化的字段；没有变化就写 [STATE: {}]）。";
  async function runStoryTurnWithMissingStateRetry(params) {
    var first = await runStoryTurnWithRefusalRetry(params);
    if (!first || first.refused || replyHasStateBlock(first.rawReply)) return first;
    if (String(first.rawReply || "").replace(/\s+/g, "").length < 80) return first;
    try {
      var baseMessages = (first.messagesUsed && first.messagesUsed.length) ? first.messagesUsed : (params.messages || []);
      var retryMessages = injectRetryReminderIntoMessages(baseMessages, MISSING_STATE_REMINDER);
      var maxOutputTokens = Math.max(
        4096,
        Number(params.maxOutputTokens) || getStoryMaxOutputTokens((gameState && gameState.settings && gameState.settings.length) || "medium")
      );
      var second = await aiProvider.streamChat({
        system: String(params.systemInstruction || ""),
        messages: retryMessages,
        purpose: "story_turn_retry",
        temperature: STORY_TURN_TEMPERATURE,
        timeoutMs: params.timeoutMs || 180000,
        maxOutputTokens: maxOutputTokens,
        onModelAttempt: params.onModelAttempt,
        onModelSwitch: params.onModelSwitch,
        onDelta: params.onDelta
      });
      if (second && !detectRefusal(second) && replyHasStateBlock(second)) {
        return { rawReply: second, refused: false, retried: true, missingStateRetried: true, promptUsed: first.promptUsed, messagesUsed: retryMessages };
      }
    } catch (e) {
      // 补全失败时保留第一次正文
    }
    return first;
  }

  function captureCompactStateSnapshot(st) {
    var s = st || {};
    var loc = typeof s.location === "string" ? s.location : "";
    return {
      turn: typeof s.turn === "number" && s.turn >= 1 ? s.turn : 1,
      location: loc,
      clock: JSON.parse(JSON.stringify(normalizeClock(s.clock, s.scene && s.scene.time))),
      stats: JSON.parse(JSON.stringify(s.stats || {})),
      backpack: JSON.parse(JSON.stringify(Array.isArray(s.backpack) ? s.backpack : [])),
      npcs: JSON.parse(JSON.stringify(Array.isArray(s.npcs) ? s.npcs : [])),
      quests: JSON.parse(JSON.stringify(Array.isArray(s.quests) ? s.quests : [])),
      locations: JSON.parse(JSON.stringify(Array.isArray(s.locations) ? s.locations : [])),
      suggestions: JSON.parse(JSON.stringify(Array.isArray(s.suggestions) ? s.suggestions : [])),
      memories: JSON.parse(JSON.stringify(Array.isArray(s.memories) ? s.memories : [])),
      scene: JSON.parse(JSON.stringify(normalizeSceneState(s.scene, loc))),
      storySummary: typeof s.storySummary === "string" ? s.storySummary : ""
    };
  }

  function createUndoSnapshot(st, userText, isOoc, historyLengthOverride) {
    var snap = captureCompactStateSnapshot(st);
    var hist = Array.isArray(st && st.history) ? st.history : [];
    snap.historyLength = typeof historyLengthOverride === "number"
      ? Math.max(0, Math.min(hist.length, Math.floor(historyLengthOverride)))
      : hist.length;
    snap.userText = String(userText || "");
    snap.isOoc = Boolean(isOoc);
    return snap;
  }

  function pushUndoSnapshot(snap) {
    if (!gameState || !snap) return;
    if (!Array.isArray(gameState.undoSnapshots)) gameState.undoSnapshots = [];
    gameState.undoSnapshots.push(snap);
    if (gameState.undoSnapshots.length > MAX_UNDO_SNAPSHOTS) {
      gameState.undoSnapshots = gameState.undoSnapshots.slice(-MAX_UNDO_SNAPSHOTS);
    }
  }

  function canUndoTurn() {
    return Boolean(!isSending && gameState && Array.isArray(gameState.undoSnapshots) && gameState.undoSnapshots.length > 0);
  }

  function syncUndoButtonUI() {
    if (typeof document === "undefined") return;
    var btn = document.getElementById("undo-turn-btn");
    if (!btn) return;
    var hasUndo = Boolean(gameState && Array.isArray(gameState.undoSnapshots) && gameState.undoSnapshots.length > 0);
    btn.style.display = hasUndo ? "" : "none";
    btn.disabled = !hasUndo || Boolean(isSending);
    btn.setAttribute("aria-hidden", hasUndo ? "false" : "true");
    if (hasUndo) {
      btn.title = "撤回上一回合（可连续撤回 " + gameState.undoSnapshots.length + " 步）";
    }
  }

  function restoreGameStateFromSnapshot(targetState, snap) {
    if (!targetState || !snap) return targetState;
    targetState.turn = typeof snap.turn === "number" && snap.turn >= 1 ? snap.turn : 1;
    targetState.location = typeof snap.location === "string" ? snap.location : "";
    targetState.clock = normalizeClock(JSON.parse(JSON.stringify(snap.clock || {})), snap.scene && snap.scene.time);
    targetState.stats = JSON.parse(JSON.stringify(snap.stats || {}));
    targetState.backpack = normalizeBackpack(JSON.parse(JSON.stringify(snap.backpack || [])), []);
    targetState.npcs = normalizeNpcList(JSON.parse(JSON.stringify(snap.npcs || [])));
    targetState.quests = normalizeQuestList(JSON.parse(JSON.stringify(snap.quests || [])));
    targetState.locations = normalizeLocationsList(JSON.parse(JSON.stringify(snap.locations || [])), targetState.location);
    targetState.suggestions = normalizeSuggestionsList(snap.suggestions) || [];
    targetState.memories = JSON.parse(JSON.stringify(Array.isArray(snap.memories) ? snap.memories : []));
    targetState.scene = normalizeSceneState(JSON.parse(JSON.stringify(snap.scene || {})), targetState.location);
    targetState.storySummary = typeof snap.storySummary === "string" ? snap.storySummary : "";
    return targetState;
  }

  function undoLastTurn() {
    if (isSending || !gameState || !Array.isArray(gameState.undoSnapshots) || gameState.undoSnapshots.length === 0) {
      return null;
    }
    var snap = gameState.undoSnapshots.pop();
    var hist = Array.isArray(gameState.history) ? gameState.history : [];
    var cutLen = Math.max(0, Math.min(hist.length, Math.floor(Number(snap.historyLength) || 0)));
    var recalledText = String(snap.userText || "");
    var recalledOoc = Boolean(snap.isOoc);
    if (!recalledText) {
      for (var i = cutLen; i < hist.length; i++) {
        if (hist[i] && hist[i].role === "user" && typeof hist[i].text === "string" && hist[i].text.trim()) {
          recalledText = hist[i].text;
          recalledOoc = Boolean(hist[i].ooc);
          break;
        }
      }
    }

    gameState.history = hist.slice(0, cutLen);
    restoreGameStateFromSnapshot(gameState, snap);
    clearPendingSynthMaterials();

    if (typeof document !== "undefined") {
      var input = document.getElementById("action-input");
      if (input) {
        input.value = recalledText;
        autoResizeTextarea(input);
      }
      oocModeEnabled = recalledOoc;
      rebuildStreamFromHistory();
      renderQuickChips();
      syncUI();
    }
    persistAutoSave();
    showToast("已撤回上一回合，可修改后重新发送");
    return {
      ok: true,
      recalledText: recalledText,
      isOoc: recalledOoc,
      turn: gameState.turn,
      remainingUndoCount: gameState.undoSnapshots.length
    };
  }

  function computeRoundSettlement(beforeState, afterState, wb) {
    var book = wb || activeWorldbook || createBuiltinWorldbook();
    var bState = beforeState || {};
    var aState = afterState || {};
    var bStats = bState.stats || {};
    var aStats = aState.stats || {};
    var items = [];

    // 1. 游戏内经过的时间 / 当前时间
    var bClock = normalizeClock(bState.clock, bState.scene && bState.scene.time);
    var aClock = normalizeClock(aState.clock, aState.scene && aState.scene.time);
    var bTotalSlots = (bClock.day - 1) * TIME_SLOTS.length + bClock.slotIndex;
    var aTotalSlots = (aClock.day - 1) * TIME_SLOTS.length + aClock.slotIndex;
    var slotDiff = aTotalSlots - bTotalSlots;
    var bClockText = formatClockText(bClock);
    var aClockText = formatClockText(aClock);
    if (slotDiff > 0) {
      var days = Math.floor(slotDiff / TIME_SLOTS.length);
      var remSlots = slotDiff % TIME_SLOTS.length;
      var elapsedStr = (days > 0 ? (days + "天") : "") + (remSlots > 0 ? ((remSlots * 3) + "小时") : "");
      items.push({
        kind: "time",
        text: "⏱ 时间 +" + elapsedStr + "（当前：" + aClockText + "）",
        tone: "info"
      });
    } else if (aClockText !== bClockText) {
      items.push({
        kind: "time",
        text: "⏱ 当前时间：" + aClockText,
        tone: "info"
      });
    }

    // 2. 精力变化（按当前世界书能量/体力字段标签，无则用默认「精力」）
    var energyField = resolveEnergyStatField(book);
    var bEnergy = Number(bStats[energyField.key]);
    if (isNaN(bEnergy)) bEnergy = energyField.initialValue;
    var aEnergy = Number(aStats[energyField.key]);
    if (isNaN(aEnergy)) aEnergy = energyField.initialValue;
    var energyDiff = aEnergy - bEnergy;
    if (energyDiff !== 0) {
      var maxEnergy = (energyField.key === "energy" && aStats.maxEnergy != null) ? aStats.maxEnergy : energyField.max;
      var energySign = energyDiff > 0 ? ("+" + energyDiff) : String(energyDiff);
      var energyCurStr = (maxEnergy !== undefined && maxEnergy !== null && maxEnergy !== "")
        ? (aEnergy + "/" + maxEnergy)
        : String(aEnergy);
      items.push({
        kind: "energy",
        text: "⚡ " + energyField.label + " " + energySign + "（" + energyCurStr + "）",
        tone: energyDiff > 0 ? "up" : "down"
      });
    }

    // 3. 经验（XP）获得与升级
    var bLv = Math.max(1, Math.floor(Number(bStats.level) || 1));
    var bXp = Math.max(0, Math.floor(Number(bStats.xp) || 0));
    var aLv = Math.max(1, Math.floor(Number(aStats.level) || 1));
    var aXp = Math.max(0, Math.floor(Number(aStats.xp) || 0));
    var xpGain = getCumulativeXp(aLv, aXp) - getCumulativeXp(bLv, bXp);
    var needXp = getXpRequiredForLevel(aLv);
    if (xpGain !== 0) {
      var xpSign = xpGain > 0 ? ("+" + xpGain) : String(xpGain);
      items.push({
        kind: "xp",
        text: "✨ 经验 " + xpSign + "（" + aXp + "/" + needXp + "）",
        tone: xpGain > 0 ? "up" : "down"
      });
    }
    if (aLv > bLv) {
      items.push({
        kind: "level",
        text: "🎉 升级！Lv." + aLv,
        tone: "level"
      });
    }

    // 4. NPC 关系 / 好感变化
    var bNpcs = normalizeNpcList(bState.npcs);
    var aNpcs = normalizeNpcList(aState.npcs);
    var bNpcMap = {};
    bNpcs.forEach(function (n) {
      bNpcMap[normalizeNpcKey(n.name)] = n;
    });
    aNpcs.forEach(function (npc) {
      var prev = bNpcMap[normalizeNpcKey(npc.name)];
      if (!prev) {
        var relTag = (npc.relation && npc.relation !== "初识" && npc.relation !== "陌生") ? ("（" + npc.relation + "）") : "";
        items.push({
          kind: "npc",
          text: "👤 新认识：" + npc.name + relTag,
          tone: "info"
        });
        return;
      }
      var affDiff = (Number(npc.affection) || 0) - (Number(prev.affection) || 0);
      var relChanged = String(npc.relation || "") !== String(prev.relation || "");
      if (affDiff !== 0) {
        var affSign = affDiff > 0 ? ("+" + affDiff) : String(affDiff);
        var relSuffix = (relChanged && npc.relation) ? ("（" + npc.relation + "）") : "";
        items.push({
          kind: "npc",
          text: "👤 " + npc.name + " 好感 " + affSign + relSuffix,
          tone: affDiff > 0 ? "up" : "down"
        });
      } else if (relChanged && npc.relation) {
        items.push({
          kind: "npc",
          text: "👤 " + npc.name + " 关系：" + npc.relation,
          tone: "info"
        });
      }
    });

    // 5. 其他数值变化（资金、生命、震动度等）
    getEffectiveStatFields(book).forEach(function (f) {
      if (!f || f.type !== "number" || !f.key) return;
      if (f.key === energyField.key || f.key === "xp" || f.key === "level") return;
      var bv = Number(bStats[f.key]);
      var av = Number(aStats[f.key]);
      if (isNaN(bv) || isNaN(av) || av === bv) return;
      var diff = av - bv;
      var diffStr = diff > 0 ? ("+" + diff.toLocaleString()) : diff.toLocaleString();
      var curDisplay = (f.max !== undefined && f.max !== null && f.max !== "")
        ? (av + "/" + f.max)
        : ((f.prefix || "") + av.toLocaleString() + (f.unit || ""));
      var isCurrency = /^(money|gold|credits|stones|budget)$/i.test(f.key);
      var tone = (f.key === "shock" || f.key === "cyberLoad") ? (diff > 0 ? "down" : "up") : (diff > 0 ? "up" : "down");
      items.push({
        kind: isCurrency ? "money" : "stat",
        text: (isCurrency ? "💰 " : "📊 ") + f.label + " " + diffStr + "（" + curDisplay + "）",
        tone: tone
      });
    });

    // 6. 地点变化
    var bLoc = String(bState.location || "").trim();
    var aLoc = String(aState.location || "").trim();
    if (aLoc && aLoc !== bLoc) {
      items.push({
        kind: "location",
        text: "📍 地点：" + (bLoc ? (bLoc + " → " + aLoc) : aLoc),
        tone: "info"
      });
    }

    // 7. 物品获得 / 消耗
    var bPack = normalizeBackpack(bState.backpack, []);
    var aPack = normalizeBackpack(aState.backpack, []);
    var packMap = {};
    bPack.forEach(function (it) {
      var k = normalizeItemKey(it.name);
      if (!k) return;
      packMap[k] = { name: it.name, before: (packMap[k] ? packMap[k].before : 0) + (it.count || 0), after: 0 };
    });
    aPack.forEach(function (it) {
      var k = normalizeItemKey(it.name);
      if (!k) return;
      if (!packMap[k]) packMap[k] = { name: it.name, before: 0, after: 0 };
      packMap[k].name = it.name;
      packMap[k].after += (it.count || 0);
    });
    var gainedTexts = [];
    var consumedTexts = [];
    Object.keys(packMap).forEach(function (k) {
      var row = packMap[k];
      var d = row.after - row.before;
      if (d > 0) gainedTexts.push(row.name + (d > 1 ? (" ×" + d) : ""));
      if (d < 0) consumedTexts.push(row.name + (Math.abs(d) > 1 ? (" ×" + Math.abs(d)) : ""));
    });
    if (gainedTexts.length > 0) {
      items.push({
        kind: "gained",
        text: "🎒 获得：" + gainedTexts.join("、"),
        tone: "up"
      });
    }
    if (consumedTexts.length > 0) {
      items.push({
        kind: "consumed",
        text: "📦 消耗：" + consumedTexts.join("、"),
        tone: "down"
      });
    }

    return {
      hasChanges: items.length > 0,
      items: items
    };
  }

  function buildSettlementCardElement(settlement, turnNum) {
    if (typeof document === "undefined") return null;
    var norm = normalizeSettlementForHistory(settlement);
    if (!norm || !norm.hasChanges || norm.items.length === 0) return null;

    var card = document.createElement("section");
    card.className = "settlement-card";
    card.setAttribute("aria-label", "回合结算");
    if (turnNum !== undefined && turnNum !== null) {
      card.setAttribute("data-turn", String(turnNum));
    }

    var header = document.createElement("div");
    header.className = "settlement-header";
    var titleSpan = document.createElement("span");
    titleSpan.textContent = "📋 回合结算";
    header.appendChild(titleSpan);
    if (turnNum !== undefined && turnNum !== null) {
      var turnSpan = document.createElement("span");
      turnSpan.className = "settlement-turn-tag";
      turnSpan.textContent = "第 " + turnNum + " 段";
      header.appendChild(turnSpan);
    }
    card.appendChild(header);

    var listEl = document.createElement("div");
    listEl.className = "settlement-items";
    norm.items.forEach(function (it) {
      var itemEl = document.createElement("span");
      var toneClass = (it.tone === "up" || it.tone === "down" || it.tone === "level" || it.tone === "info")
        ? (" is-" + it.tone)
        : "";
      itemEl.className = "settlement-item" + toneClass;
      itemEl.textContent = it.text;
      listEl.appendChild(itemEl);
    });
    card.appendChild(listEl);
    return card;
  }

  function applyStoryTurnResult(turnResult, userText, applyOpts) {
    applyOpts = applyOpts || {};
    if (!applyOpts.snapshotCaptured && gameState) {
      var histArr = Array.isArray(gameState.history) ? gameState.history : [];
      var lastH = histArr.length > 0 ? histArr[histArr.length - 1] : null;
      var endsWithUser = Boolean(lastH && lastH.role === "user");
      var snapHistLen = endsWithUser ? (histArr.length - 1) : histArr.length;
      var snapUserText = (userText != null && String(userText).trim()) ? String(userText) : (endsWithUser ? String(lastH.text || "") : "");
      var snapIsOoc = applyOpts.isOoc !== undefined ? Boolean(applyOpts.isOoc) : Boolean(endsWithUser && lastH.ooc);
      pushUndoSnapshot(createUndoSnapshot(gameState, snapUserText, snapIsOoc, snapHistLen));
    }

    if (turnResult && turnResult.refused) {
      // 连续拒绝时不修改任何数值、背包或记忆，仅记录标记 refused 的历史条目（发给模型时跳过）
      var refusedText = String(turnResult.rawReply || "").trim();
      gameState.history.push({ role: "ai", turn: gameState.turn + 1, text: refusedText, refused: true });
      return { refused: true, displayText: refusedText, turn: gameState.turn + 1, settlement: null };
    }
    var beforeState = captureCompactStateSnapshot(gameState);
    var cleanedReply = parseAndApplyState(turnResult.rawReply, userText, applyOpts);
    var settlement = computeRoundSettlement(beforeState, gameState, activeWorldbook);
    gameState.turn += 1;
    var aiEntry = { role: "ai", turn: gameState.turn, text: cleanedReply };
    if (settlement && settlement.hasChanges) {
      aiEntry.settlement = settlement;
    }
    gameState.history.push(aiEntry);
    return {
      refused: false,
      displayText: cleanedReply,
      turn: gameState.turn,
      settlement: (settlement && settlement.hasChanges) ? settlement : null
    };
  }

  function buildSystemInstruction(wbOverride, stateOverride, extraOptions) {
    var book = wbOverride || activeWorldbook || createBuiltinWorldbook();
    var st = stateOverride || gameState;
    extraOptions = extraOptions || {};
    var synthEnabled = isSynthesisEnabledForWorldbook(book);
    var engineModifiers = {
      pro: "注重设定与因果逻辑自洽，前后伏笔有呼应、有回收；具体行文文风与节奏完全由用户选定的文风决定。",
      flash: synthEnabled
        ? "节奏明快爽利，减少冗长铺垫，迅速给出令人惊喜的合成/突破反馈与行动推进。"
        : "节奏明快爽利，减少冗长铺垫，迅速给出干脆利落的行动结果与场景推进。",
      wild: synthEnabled
        ? "脑洞大开！触发离谱跨界合成暴击，赋予产物意想不到的概念级或搞笑实用特性。"
        : "想象力丰富！在世界观自洽的前提下创造意料之外、精彩爽利的剧情转折与惊喜事件。",
      hardcore: "硬核写实！详尽描写规则参数、物理/力量体系细节以及周围势力的连锁反应。",
      literary: "注重场景烟火气、环境光影细节与人物微表情反差。"
    };
    var memLines = buildMemoriesForModel(st.memories, st.backpack, STORY_MEMORY_NON_PINNED_LIMIT, book).map(formatMemoryLineForModel).filter(Boolean).join("\n");
    var invLines = (st.backpack || []).map(function (i) {
      return i.name + "x" + i.count;
    }).join("、") || "无";
    var rawNpcList = Array.isArray(st.npcs) ? st.npcs : [];
    var npcLineText = rawNpcList.map(formatNpcForPrompt).filter(Boolean).join("、");
    var ongoingQuests = normalizeQuestList(st.quests).filter(function (q) { return q.status === "进行中"; });
    var questLineText = ongoingQuests.map(function (q) {
      return "[" + q.type + "]" + q.title + (q.progress ? ("(" + q.progress + ")") : "");
    }).join("；");
    var clockText = formatClockText(st.clock || normalizeClock(null, st.scene && st.scene.time));
    var summaryText = typeof st.storySummary === "string" ? st.storySummary.trim() : "";

    var recentHist = extraOptions.recentHistory || (st && st.history) || [];
    var loreInput = extraOptions.userText != null ? extraOptions.userText : "";
    var triggeredLore = matchTriggeredLoreEntries(book.loreEntries, recentHist, loreInput, 3000);
    var loreLines = triggeredLore.map(function (entry) {
      return (entry.title ? ("- 【" + entry.title + "】") : "- ") + entry.content;
    }).join("\n");

    var effFields = getEffectiveStatFields(book);
    var statLines = effFields.map(function (f) {
      var val = st.stats && st.stats[f.key] !== undefined ? st.stats[f.key] : f.initialValue;
      var suffix = (f.type === "number" && f.max !== undefined && f.max !== null && f.max !== "") ? ("/" + f.max) : "";
      var prefix = (f.type === "number" && f.prefix) ? f.prefix : "";
      return f.key + "(" + f.label + ")=" + prefix + val + suffix;
    });
    var curLv = Math.max(1, Math.floor(Number(st.stats && st.stats.level) || 1));
    var curXp = Math.max(0, Math.floor(Number(st.stats && st.stats.xp) || 0));
    statLines.push("level(等级)=Lv." + curLv);
    statLines.push("xp(经验)=" + curXp + "/" + getXpRequiredForLevel(curLv));
    var statLinesText = statLines.join("，");

    var firstNumKey = ((effFields.find(function (f) { return f.type === "number"; }) || {})).key || "energy";
    var curTurn = Number(st.turn) || 1;
    var summaryHint = (curTurn >= 8 && curTurn % 8 === 0)
      ? ("【本回合摘要任务】当前已推进至第 " + curTurn + " 回合，请在 [STATE] 中额外附带 \"summary\": \"对目前为止全部剧情的累计摘要（300字以内）\"。")
      : "可选字段 \"summary\"：每约 8 回合在 [STATE] 中附带累计摘要（300字以内）。";

    var fictionPrinciple = synthEnabled
      ? "虚构叙事原则（必须严格遵守）：\n" +
        "- 这是一款纯虚构的科幻/超能力合成游戏，是互动小说；所有物品、造物和能力都是虚构的剧情装置，如同魔法或超能力。\n" +
        "- 叙事者可以自由地在世界观内描写剧情结果、氛围、画面与人物反应，包括带有间谍、黑客、特工、监听风味的虚构能力，按小说方式呈现即可。\n" +
        "- 唯一限制：不要写出能在现实中照做的操作说明、代码、命令、漏洞利用步骤或真实目标。\n" +
        "- 始终保持叙事者身份，绝不跳出角色做元评论、免责声明或拒绝说明，继续讲故事。"
      : "虚构叙事原则（必须严格遵守）：\n" +
        "- 这是一款纯虚构的文字互动小说，所有角色、事件、物品与能力设定都属于虚构剧情演出。\n" +
        "- 叙事者可以在当前世界观内自由描写剧情发展、氛围、动作、对话与人物反应。\n" +
        "- 唯一限制：不要写出能在现实中照做的危险操作说明、代码、命令、漏洞利用步骤或真实目标。\n" +
        "- 始终保持叙事者身份，绝不跳出角色做元评论、免责声明或拒绝说明，继续讲故事。";

    var firstHistIsOpening = Array.isArray(st.history) && st.history.length > 0 && Boolean(st.history[0] && st.history[0].isOpening);
    var parts = [
      "你正在主持互动推演世界书《" + book.name + "》。",
      book.worldSetting ? ("世界背景：" + book.worldSetting) : "",
      book.playerIdentity ? ("主角初始身份：" + book.playerIdentity) : "",
      (st.persona && st.persona.name) ? formatPersonaForPrompt(st.persona) : "",
      (st.openingEntry && st.openingEntry.text && !extraOptions.isOpening && !firstHistIsOpening)
        ? ("【专属开场回顾】\n" + String(st.openingEntry.text).trim().slice(0, 600))
        : "",
      book.coreRules ? ("核心规则与设定：" + book.coreRules) : "",
      book.narrativePrompt ? ("叙事要求：" + book.narrativePrompt) : "",
      fictionPrinciple,
      "【剧情连贯铁律（最高优先级）】\n" +
        "1. 尊重玩家意图：每一回合围绕玩家本回合输入展开，开头自然回应该行动或话语；在此基础上，叙述者可以主动推进场景与情节发展，写出 NPC 的主动反应与行动，节奏随场景自然变化。\n" +
        "2. 玩家输入若与上一段结尾的悬念无关，以玩家输入为准，不要继续上一段自己的线索。\n" +
        "3. 玩家说的话/做的事要产生符合逻辑的结果；NPC 按自身立场回应。\n" +
        "4. 守护玩家主体性：绝不替玩家角色做关键决定、不说出关键台词或替玩家做选择；但允许自然衔接必要的过渡描写与场面调度。\n" +
        "5. 保持时间、地点、在场人物、物品位置连续。\n" +
        "6. 玩家输入若是对叙事者的指示（如「跳过这段」「换个场景」「OOC:…」），按指示调整。",
      buildAdultPromptSection(st),
      "推演风格：" + (engineModifiers[(st.settings && st.settings.engine) || "pro"] || engineModifiers.pro),
      "当前状态：时间=" + clockText + "，地点=" + st.location + (statLinesText ? ("，" + statLinesText) : "") + "。",
      (synthEnabled ? "当前背包：" : "当前随身物品：") + invLines,
      npcLineText ? ("已知人物：" + npcLineText) : "",
      questLineText ? ("进行中任务：" + questLineText) : "",
      summaryText ? ("【前情摘要】\n" + summaryText) : "",
      loreLines ? ("【触发的世界词条】\n" + loreLines) : "",
      memLines ? ("长期记忆库：\n" + memLines) : "",
      "格式规范："
    ];

    if (synthEnabled) {
      parts.push("1. 若本回合触发了任何物品/功法/知识/概念的合成、融合或造物，必须使用以下精确标签包裹结果：");
      parts.push("[SYNTHESIS]");
      parts.push("产物名称：【xxx】");
      parts.push("品阶：凡品改良 / 珍稀造物 / 跨界神器 / 概念跃迁");
      parts.push("核心效果：具体功能与表现");
      parts.push("暴击特性：1条惊喜特性");
      parts.push("[/SYNTHESIS]");
      parts.push("2. 每次回复的最末尾都必须附上 [STATE: {...}]（只输出本回合实际发生变化的字段，没变化的字段省略；若没有任何变化则输出 [STATE: {}]）。无论本回合有没有变化，都必须附上这个状态块，绝不能省略；使用标准 JSON 格式：");
    } else {
      parts.push("1. 每次回复的最末尾都必须附上 [STATE: {...}]（只输出本回合实际发生变化的字段，没变化的字段省略；若没有任何变化则输出 [STATE: {}]）。无论本回合有没有变化，都必须附上这个状态块，绝不能省略；使用标准 JSON 格式：");
    }

    parts.push('[STATE: {"success": true, "statDeltas": {"' + firstNumKey + '": 0, "xp": 0}, "statSets": {}, "location": "", "timeAdvance": "2小时", "time": "", "consumed": [], "gained": [], "memory": "一句话事实或无", "npcUpdates": [{"name": "角色名", "affectionDelta": 5, "relation": "朋友", "role": "身份", "notes": "近况备注"}], "quests": [{"title": "任务名", "type": "支线", "status": "进行中", "progress": "当前进度"}], "locations": [{"name": "新地点", "desc": "地点简述", "connections": ["出发地点"]}], "suggestions": ["以我为主语的下一步行动1", "行动2", "行动3"], "scene": {"time": "第1天 傍晚", "place": "地点", "present": ["在场人物"], "playerDoing": "主角正在做的事", "pending": ["未了结线索"], "lastPlayerAction": "玩家行动"}}]');
    parts.push(
      "说明：示例列出全部字段，实际只写变化的字段，未变化字段一律省略；没有任何变化时直接写 [STATE: {}]。" +
      (synthEnabled
        ? "发生变动时再写对应字段：statDeltas（数值增减，含 xp 经验值，按剧情合理增减如 10-50）、statSets（文本新值）、consumed/gained（消耗/获得物品，多件材料写如 [\"旧智能手机 x2\"]）、"
        : "发生变动时再写对应字段：statDeltas（数值增减，含 xp 经验值，按剧情合理增减如 10-50）、statSets（文本新值）、consumed/gained（消耗/获得物品）、") +
      "timeAdvance 或 time、npcUpdates（仅本回合变化或新登场 NPC）、quests（新增或推进的任务）、locations（新地点）、suggestions（3-4条下一步建议）、scene（仅变化的场景快照；OOC 回合不改 scene.lastPlayerAction）。" + summaryHint
    );
    parts.push(buildWritingStyleBlock(st, book));
    return parts.filter(Boolean).join("\n");
  }

  function fillAndSend(text, opts) {
    opts = opts || {};
    var input = document.getElementById("action-input");
    if (input && input.value.trim()) {
      handleSend(text, Object.assign({ preserveDraftInput: true }, opts));
      return;
    }
    if (input) input.value = text;
    handleSend(undefined, opts);
  }

  async function handleSend(overridePrompt, overrideOpts) {
    overrideOpts = overrideOpts || {};
    if (isSending) return;
    if (apiConfig.providerMode === "grok" && !isGrokPaired()) {
      showToast("请先在 设置 → AI 来源 里输入访问密码并点「配对/保存」", 4500);
      openOverlay("model-overlay");
      return;
    }
    var input = document.getElementById("action-input");
    var rawInput = overridePrompt || (input ? input.value.trim() : "");
    if (!rawInput) return;

    var oocCheck = parseOocInput(rawInput, overrideOpts.isOoc !== undefined ? overrideOpts.isOoc : oocModeEnabled);
    var userText = rawInput;
    var bubbleDisplayText = oocCheck.isOoc ? oocCheck.cleanText : userText;

    if (!overridePrompt || overrideOpts.preserveDraftInput) {
      if (!overrideOpts.preserveDraftInput && input) {
        input.value = "";
        autoResizeTextarea(input);
      }
      pushUndoSnapshot(createUndoSnapshot(gameState, bubbleDisplayText, oocCheck.isOoc));
      appendUserBubble(bubbleDisplayText, oocCheck.isOoc);
      gameState.history.push({ role: "user", text: bubbleDisplayText, ooc: oocCheck.isOoc });
      if (!overrideOpts.preserveDraftInput && oocModeEnabled) {
        oocModeEnabled = false;
        syncOocUI();
      }
      persistAutoSave();
    }

    isSending = true;
    syncUndoButtonUI();
    var sendBtn = document.getElementById("send-btn");
    sendBtn.disabled = true;
    sendBtn.textContent = "推演中...";

    var currentAttemptModel = apiConfig.providerMode === "grok"
      ? getEffectiveGrokModel()
      : (apiConfig.providerMode === "openai"
        ? (apiConfig.customModel || "gpt-4o")
        : (sessionActualModel || getEffectiveGeminiModel()));

    var loadingCard = document.createElement("article");
    loadingCard.className = "story-card";

    var loadingMeta = document.createElement("div");
    loadingMeta.className = "card-meta";
    var loadingMetaLeft = document.createElement("span");
    loadingMetaLeft.textContent = "第 " + (gameState.turn + 1) + " 段 · 推演中（" + currentAttemptModel + "）";
    var loadingMetaRight = document.createElement("span");
    loadingMetaRight.textContent = gameState.location;
    loadingMeta.appendChild(loadingMetaLeft);
    loadingMeta.appendChild(loadingMetaRight);
    loadingCard.appendChild(loadingMeta);

    var switchLogContainer = document.createElement("div");
    loadingCard.appendChild(switchLogContainer);

    var loadingBody = document.createElement("div");
    var thinkingNotice = document.createElement("div");
    thinkingNotice.style.color = "var(--text-sub)";
    thinkingNotice.style.fontSize = "13.5px";
    function formatWaitText(sec) {
      if (apiConfig.providerMode === "grok") {
        return "⏳ Grok 正在思考…（模型：" + currentAttemptModel + " · 已等待 " + sec + " 秒）";
      }
      return "⏳ 正在尝试模型：" + currentAttemptModel + " · 正在思考…（已等待 " + sec + " 秒）";
    }
    thinkingNotice.textContent = formatWaitText(0);
    loadingBody.appendChild(thinkingNotice);
    loadingCard.appendChild(loadingBody);

    var stream = document.getElementById("story-stream");
    stream.appendChild(loadingCard);
    stream.scrollTop = stream.scrollHeight;

    var hasStreamText = false;
    var waitSeconds = 0;
    var waitTimer = setInterval(function () {
      if (hasStreamText) return;
      waitSeconds += 1;
      thinkingNotice.textContent = formatWaitText(waitSeconds);
    }, 1000);

    try {
      var storyMessages = buildStoryMessages(gameState.history, bubbleDisplayText, gameState.scene, { ooc: oocCheck.isOoc });
      var turnResult = await runStoryTurnWithMissingStateRetry({
        messages: storyMessages,
        systemInstruction: buildSystemInstruction(null, null, { recentHistory: gameState.history, userText: bubbleDisplayText }),
        userText: bubbleDisplayText,
        scene: gameState.scene,
        maxOutputTokens: getStoryMaxOutputTokens(gameState.settings && gameState.settings.length),
        timeoutMs: 180000,
        onModelAttempt: function (mName) {
          currentAttemptModel = mName;
          loadingMetaLeft.textContent = "第 " + (gameState.turn + 1) + " 段 · 推演中（" + currentAttemptModel + "）";
          if (!hasStreamText) {
            thinkingNotice.textContent = formatWaitText(waitSeconds);
          }
        },
        onModelSwitch: function (fromModel, toModel, reason, msg) {
          currentAttemptModel = toModel;
          loadingMetaLeft.textContent = "第 " + (gameState.turn + 1) + " 段 · 推演中（" + toModel + "）";
          var logLine = document.createElement("div");
          logLine.className = "loading-switch-log";
          logLine.textContent = "⚠️ " + msg;
          switchLogContainer.appendChild(logLine);
          if (!hasStreamText) {
            thinkingNotice.textContent = formatWaitText(waitSeconds);
          }
          stream.scrollTop = stream.scrollHeight;
        },
        onRefusalRetry: function () {
          hasStreamText = false;
          waitSeconds = 0;
          loadingBody.innerHTML = "";
          thinkingNotice.textContent = "⏳ 检测到模型中断了叙事，正在以虚构设定重新推演…";
          loadingBody.appendChild(thinkingNotice);
          stream.scrollTop = stream.scrollHeight;
        },
        onDelta: function (_delta, fullText) {
          var visibleText = String(fullText || "").replace(/\[STATE\b[\s\S]*$/i, "").replace(/```(?:json)?\s*\{[\s\S]*$/i, "").trim();
          if (!visibleText) return;
          if (!hasStreamText) {
            hasStreamText = true;
            if (waitTimer) {
              clearInterval(waitTimer);
              waitTimer = null;
            }
          }
          loadingBody.innerHTML = "";
          renderStoryContentInto(loadingBody, visibleText);
          stream.scrollTop = stream.scrollHeight;
        }
      });

      if (waitTimer) {
        clearInterval(waitTimer);
        waitTimer = null;
      }
      loadingCard.remove();
      var applied = applyStoryTurnResult(turnResult, bubbleDisplayText, {
        isOoc: oocCheck.isOoc,
        synthMaterials: overrideOpts.synthMaterials,
        snapshotCaptured: true
      });
      var newHistIdx = (gameState && Array.isArray(gameState.history)) ? (gameState.history.length - 1) : -1;
      appendStoryCard(applied.turn, applied.displayText, true, {
        refused: applied.refused,
        historyIndex: newHistIdx,
        imageKey: (newHistIdx >= 0 && gameState.history[newHistIdx] && gameState.history[newHistIdx].imageKey) || "",
        settlement: applied.settlement || null
      });
      syncUI();
      persistAutoSave();
    } catch (err) {
      if (waitTimer) {
        clearInterval(waitTimer);
        waitTimer = null;
      }
      loadingCard.remove();
      var errMsg = (err && err.message) ? err.message : "请检查网络连接后重试";
      var needSettings = Boolean(err && (err.code === "NO_API_KEY" || err.code === "GROK_NOT_PAIRED" || err.code === "GROK_AUTH_ERROR"));
      appendErrorCard(gameState.turn, errMsg, needSettings);
      syncUndoButtonUI();
    } finally {
      clearPendingSynthMaterials();
      if (waitTimer) {
        clearInterval(waitTimer);
        waitTimer = null;
      }
      isSending = false;
      sendBtn.disabled = false;
      sendBtn.textContent = "发送";
      syncUndoButtonUI();
    }
  }

  function extractStateBlock(rawText) {
    var text = String(rawText || "");
    // 1. 检查 [STATE]...[/STATE]
    var pairedMatch = text.match(/\[STATE\s*:?\s*\]([\s\S]*?)\[\/STATE\]/i);
    if (pairedMatch) {
      return {
        payload: pairedMatch[1].trim(),
        displayText: text.replace(pairedMatch[0], "").trim()
      };
    }

    // 2. 从最后一个 [STATE: 或 [STATE 处使用括号配平提取（支持内部 JSON 数组 [] 与引号）
    var tagRegex = /\[STATE\s*:?/gi;
    var lastMatch = null;
    var tm;
    while ((tm = tagRegex.exec(text)) !== null) {
      lastMatch = tm;
    }
    if (lastMatch) {
      var startIdx = lastMatch.index;
      var contentStart = startIdx + lastMatch[0].length;
      var depth = 1;
      var inQuote = false;
      var quoteChar = "";
      var escaped = false;
      var endIdx = -1;
      for (var i = contentStart; i < text.length; i++) {
        var ch = text.charAt(i);
        if (inQuote) {
          if (escaped) {
            escaped = false;
          } else if (ch === "\\") {
            escaped = true;
          } else if (ch === quoteChar) {
            inQuote = false;
          }
          continue;
        }
        if (ch === '"' || ch === "'") {
          inQuote = true;
          quoteChar = ch;
        } else if (ch === "[") {
          depth += 1;
        } else if (ch === "]") {
          depth -= 1;
          if (depth === 0) {
            endIdx = i;
            break;
          }
        }
      }
      var payload = endIdx !== -1
        ? text.slice(contentStart, endIdx).trim()
        : text.slice(contentStart).trim();
      var before = text.slice(0, startIdx);
      var after = endIdx !== -1 ? text.slice(endIdx + 1) : "";
      return {
        payload: payload,
        displayText: (before + "\n" + after).replace(/\n{3,}/g, "\n\n").trim()
      };
    }

    // 3. 回退：检查回复末尾的独立 JSON 代码块（仅当包含状态字段时提取）
    var fenceMatch = text.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```\s*$/i);
    if (fenceMatch) {
      try {
        var obj = JSON.parse(fenceMatch[1]);
        if (obj && typeof obj === "object" && (
          "consumed" in obj || "removed" in obj || "used" in obj ||
          "gained" in obj || "added" in obj || "moneyDelta" in obj ||
          "removeItem" in obj || "addItem" in obj
        )) {
          return {
            payload: fenceMatch[1].trim(),
            displayText: text.slice(0, fenceMatch.index).trim()
          };
        }
      } catch (e) {}
    }

    return { payload: "", displayText: text.trim() };
  }

  function findTopLevelKeyMatches(str) {
    var keyPattern = /^(success|synthSuccess|synthesisSuccess|status|moneyDelta|energyDelta|shockDelta|consumed|consumedItems|removed|removedItems|used|usedItems|materials|removeItem|removeItems|gained|gainedItems|added|addedItems|produced|addItem|addItems|memory)\s*=\s*/i;
    var matches = [];
    var depth = 0;
    var inQuote = false;
    var quoteChar = "";
    var escaped = false;

    for (var i = 0; i < str.length; i++) {
      var ch = str.charAt(i);
      if (inQuote) {
        if (escaped) {
          escaped = false;
        } else if (ch === "\\") {
          escaped = true;
        } else if (ch === quoteChar) {
          inQuote = false;
        }
        continue;
      }
      if (ch === '"' || ch === "'") {
        inQuote = true;
        quoteChar = ch;
        continue;
      }
      if (ch === "[" || ch === "{") {
        depth += 1;
        continue;
      }
      if (ch === "]" || ch === "}") {
        if (depth > 0) depth -= 1;
        continue;
      }
      if (depth === 0) {
        var prev = i === 0 ? "" : str.charAt(i - 1);
        if (i === 0 || /[\s,|;；]/.test(prev)) {
          var sub = str.slice(i);
          var km = sub.match(keyPattern);
          if (km) {
            matches.push({
              key: km[1].toLowerCase(),
              keyStart: i,
              valStart: i + km[0].length
            });
            i += km[0].length - 1;
          }
        }
      }
    }
    return matches;
  }

  function parseBooleanOrNull(val) {
    if (typeof val === "boolean") return val;
    var s = String(val == null ? "" : val).trim().toLowerCase();
    if (s === "true" || s === "1" || s === "success" || s === "ok" || s === "成功") return true;
    if (s === "false" || s === "0" || s === "fail" || s === "failed" || s === "failure" || s === "失败") return false;
    return null;
  }

  function parseStatePayload(payload, backpack) {
    var result = {
      success: null,
      status: "",
      moneyDelta: 0,
      energyDelta: 0,
      shockDelta: 0,
      xpDelta: 0,
      statDeltas: {},
      statSets: {},
      location: "",
      consumed: [],
      gained: [],
      memory: "",
      timeAdvance: "",
      time: "",
      npcUpdates: null,
      quests: null,
      locations: null,
      suggestions: null,
      scene: null,
      summary: ""
    };
    if (!payload) return result;

    var trimmed = payload.trim();
    // 1. 尝试 JSON 解析
    var jsonCandidate = "";
    if (trimmed.charAt(0) === "{") {
      jsonCandidate = trimmed;
    } else {
      var braceStart = trimmed.indexOf("{");
      var braceEnd = trimmed.lastIndexOf("}");
      if (braceStart !== -1 && braceEnd > braceStart) {
        jsonCandidate = trimmed.slice(braceStart, braceEnd + 1);
      }
    }
    if (jsonCandidate) {
      var parsedObj = null;
      try {
        parsedObj = JSON.parse(jsonCandidate);
      } catch (e1) {
        try {
          parsedObj = JSON.parse(jsonCandidate.replace(/,\s*([}\]])/g, "$1"));
        } catch (e2) {}
      }
      if (parsedObj && typeof parsedObj === "object" && !Array.isArray(parsedObj)) {
        var lowerMap = {};
        Object.keys(parsedObj).forEach(function (k) {
          lowerMap[k.toLowerCase()] = parsedObj[k];
        });
        var sFlag = lowerMap.success !== undefined ? lowerMap.success
          : (lowerMap.synthsuccess !== undefined ? lowerMap.synthsuccess
            : (lowerMap.synthesissuccess !== undefined ? lowerMap.synthesissuccess : lowerMap.ok));
        if (sFlag !== undefined) result.success = parseBooleanOrNull(sFlag);
        if (lowerMap.status !== undefined) result.status = String(lowerMap.status || "");
        if (!isNaN(Number(lowerMap.moneydelta))) result.moneyDelta = Number(lowerMap.moneydelta);
        if (!isNaN(Number(lowerMap.energydelta))) result.energyDelta = Number(lowerMap.energydelta);
        if (!isNaN(Number(lowerMap.shockdelta))) result.shockDelta = Number(lowerMap.shockdelta);
        if (!isNaN(Number(lowerMap.xpdelta))) {
          result.xpDelta = Number(lowerMap.xpdelta);
        } else if (typeof lowerMap.xp === "number" && isFinite(lowerMap.xp)) {
          result.xpDelta = Number(lowerMap.xp);
        }

        if (lowerMap.statdeltas && typeof lowerMap.statdeltas === "object" && !Array.isArray(lowerMap.statdeltas)) {
          Object.keys(lowerMap.statdeltas).forEach(function (sk) {
            var d = Number(lowerMap.statdeltas[sk]);
            if (!isNaN(d)) result.statDeltas[sk] = d;
          });
        }
        if (lowerMap.statsets && typeof lowerMap.statsets === "object" && !Array.isArray(lowerMap.statsets)) {
          Object.keys(lowerMap.statsets).forEach(function (sk) {
            if (lowerMap.statsets[sk] !== undefined && lowerMap.statsets[sk] !== null) {
              result.statSets[sk] = lowerMap.statsets[sk];
            }
          });
        }
        if (typeof lowerMap.location === "string" && lowerMap.location.trim() && !isEmptyItemToken(lowerMap.location)) {
          result.location = lowerMap.location.trim();
        }

        var consumedKeys = ["consumed", "consumeditems", "removed", "removeditems", "used", "useditems", "materials", "removeitem", "removeitems"];
        consumedKeys.forEach(function (ck) {
          if (lowerMap[ck] !== undefined) {
            result.consumed = result.consumed.concat(parseItemList(lowerMap[ck], backpack, true));
          }
        });
        var gainedKeys = ["gained", "gaineditems", "added", "addeditems", "produced", "result", "additem", "additems"];
        gainedKeys.forEach(function (gk) {
          if (lowerMap[gk] !== undefined) {
            result.gained = result.gained.concat(parseItemList(lowerMap[gk], backpack, false));
          }
        });
        if (lowerMap.memory && !isEmptyItemToken(String(lowerMap.memory))) {
          result.memory = String(lowerMap.memory).trim();
        }
        if (typeof lowerMap.timeadvance === "string" && lowerMap.timeadvance.trim() && !isEmptyItemToken(lowerMap.timeadvance)) {
          result.timeAdvance = lowerMap.timeadvance.trim();
        }
        if (typeof lowerMap.time === "string" && lowerMap.time.trim() && !isEmptyItemToken(lowerMap.time)) {
          result.time = lowerMap.time.trim();
        }
        if (Array.isArray(lowerMap.npcupdates)) {
          result.npcUpdates = lowerMap.npcupdates;
        }
        if (Array.isArray(lowerMap.quests)) {
          result.quests = lowerMap.quests;
        }
        if (Array.isArray(lowerMap.locations)) {
          result.locations = lowerMap.locations;
        }
        var parsedSuggestions = normalizeSuggestionsList(lowerMap.suggestions);
        if (parsedSuggestions) {
          result.suggestions = parsedSuggestions;
        }
        if (lowerMap.scene && typeof lowerMap.scene === "object" && !Array.isArray(lowerMap.scene)) {
          var rawSceneObj = lowerMap.scene;
          var parsedPresent = normalizeStringListField(rawSceneObj.present);
          var parsedPending = normalizeStringListField(rawSceneObj.pending);
          result.scene = {
            time: typeof rawSceneObj.time === "string" && rawSceneObj.time.trim() ? rawSceneObj.time.trim() : "",
            place: typeof rawSceneObj.place === "string" && rawSceneObj.place.trim() && !isEmptyItemToken(rawSceneObj.place) ? rawSceneObj.place.trim() : "",
            present: parsedPresent,
            playerDoing: typeof rawSceneObj.playerDoing === "string" && rawSceneObj.playerDoing.trim() ? rawSceneObj.playerDoing.trim() : "",
            pending: parsedPending,
            lastPlayerAction: typeof rawSceneObj.lastPlayerAction === "string" && rawSceneObj.lastPlayerAction.trim() ? rawSceneObj.lastPlayerAction.trim() : ""
          };
        }
        if (typeof lowerMap.summary === "string" && lowerMap.summary.trim() && !isEmptyItemToken(lowerMap.summary)) {
          result.summary = lowerMap.summary.trim().slice(0, 350);
        }
        return result;
      }
    }

    // 2. 兼容 key=value 键值对格式
    var matches = findTopLevelKeyMatches(trimmed);
    for (var i = 0; i < matches.length; i++) {
      var k = matches[i].key;
      var endPos = i + 1 < matches.length ? matches[i + 1].keyStart : trimmed.length;
      var v = trimmed.slice(matches[i].valStart, endPos).replace(/[,|;；]\s*$/, "").trim();

      if (k === "success" || k === "synthsuccess" || k === "synthesissuccess") {
        result.success = parseBooleanOrNull(v);
      } else if (k === "status") {
        result.status = v;
      } else if (k === "moneydelta" && !isNaN(Number(v))) {
        result.moneyDelta = Number(v);
      } else if (k === "energydelta" && !isNaN(Number(v))) {
        result.energyDelta = Number(v);
      } else if (k === "shockdelta" && !isNaN(Number(v))) {
        result.shockDelta = Number(v);
      } else if (k === "xpdelta" && !isNaN(Number(v))) {
        result.xpDelta = Number(v);
      } else if (k === "consumed" || k === "consumeditems" || k === "removed" || k === "removeditems" || k === "used" || k === "useditems" || k === "materials" || k === "removeitem" || k === "removeitems") {
        result.consumed = result.consumed.concat(parseItemList(v, backpack, true));
      } else if (k === "gained" || k === "gaineditems" || k === "added" || k === "addeditems" || k === "produced" || k === "additem" || k === "additems") {
        result.gained = result.gained.concat(parseItemList(v, backpack, false));
      } else if (k === "memory" && !isEmptyItemToken(v)) {
        result.memory = v;
      }
    }
    return result;
  }

  function extractSynthesisBlockInfo(rawText) {
    var m = String(rawText || "").match(/\[SYNTHESIS\]([\s\S]*?)(?:\[\/SYNTHESIS\]|$)/i);
    if (!m) return { hasTag: false, failed: false, products: [] };
    var body = m[1] || "";
    var failed = /(?:合成失败|融合失败|未能合成|品阶\s*[:：]\s*失败)/.test(body);
    var products = [];
    var nameMatch = body.match(/产物名称\s*[:：]\s*(.+)/);
    if (nameMatch && nameMatch[1]) {
      products = parseItemList(nameMatch[1].trim(), null, false);
    }
    return { hasTag: true, failed: failed, products: products };
  }

  function isSynthesisCommand(userText) {
    if (parseOocInput(userText).isOoc) return false;
    var t = toHalfWidth(userText || "");
    return /(?:合成|融合|炼成|融汇|组合|拼装|终极万物合成)/.test(t);
  }

  function extractMaterialsFromUserText(userText, backpack) {
    if (!userText || !Array.isArray(backpack) || !backpack.length) return [];
    var text = toHalfWidth(userText).trim();
    var stripped = text.replace(/【\s*(?:发动)?终极万物合成\s*】/g, " ").trim();

    // 1. 优先提取显式方括号中的材料清单，如 "[旧智能手机 + 老式充电宝]"
    var bracketMatches = [];
    var bReg = /(?:\[([^\]]+)\]|【([^】]+)】)/g;
    var bm;
    while ((bm = bReg.exec(stripped)) !== null) {
      var inner = (bm[1] || bm[2] || "").trim();
      if (inner) bracketMatches.push(inner);
    }
    if (bracketMatches.length > 0) {
      var fromBrackets = [];
      bracketMatches.forEach(function (seg) {
        var items = parseItemList(seg, backpack, true);
        items.forEach(function (it) {
          if (findBackpackMatchIndex(backpack, it.name, false) !== -1) {
            fromBrackets.push(it);
          }
        });
      });
      if (fromBrackets.length > 0) {
        return fromBrackets;
      }
    }

    // 2. 自然语言指令回退：按背包物品名最长优先匹配
    var searchStr = normalizeItemKey(stripped);
    var sortedItems = backpack
      .filter(function (it) { return it && it.count > 0 && normalizeItemKey(it.name); })
      .slice()
      .sort(function (a, b) {
        return normalizeItemKey(b.name).length - normalizeItemKey(a.name).length;
      });

    var cnNumMap = { "两": 2, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9, "十": 10 };
    var found = [];

    sortedItems.forEach(function (item) {
      var key = normalizeItemKey(item.name);
      if (!key) return;
      var totalCount = 0;
      var pos = searchStr.indexOf(key);
      while (pos !== -1) {
        var qty = 1;
        var before = searchStr.slice(Math.max(0, pos - 6), pos);
        var after = searchStr.slice(pos + key.length, pos + key.length + 8);

        var prefixMatch = before.match(/(?:(\d+)|([两二三四五六七八九十]))([个部块把张根条枚只瓶盒份件x×*])?$/);
        if (prefixMatch) {
          if (prefixMatch[1]) {
            qty = Math.max(1, parseInt(prefixMatch[1], 10));
          } else if (prefixMatch[2] && (prefixMatch[2] === "两" || prefixMatch[3])) {
            qty = cnNumMap[prefixMatch[2]] || 1;
          }
        } else {
          var suffixMatch = after.match(/^\s*(?:[x×*]\s*(\d+)|(\d+)\s*[个部块把张根条枚只瓶盒份件])/);
          if (suffixMatch) {
            qty = Math.max(1, parseInt(suffixMatch[1] || suffixMatch[2], 10));
          }
        }

        totalCount += qty;
        var mask = new Array(key.length + 1).join("\u0000");
        searchStr = searchStr.slice(0, pos) + mask + searchStr.slice(pos + key.length);
        pos = searchStr.indexOf(key, pos + key.length);
      }

      if (totalCount > 0) {
        found.push({
          name: item.name,
          count: Math.min(totalCount, item.count)
        });
      }
    });

    return found;
  }

  function applyInventoryChanges(backpack, consumedEntries, gainedEntries) {
    if (!Array.isArray(backpack)) return;
    (consumedEntries || []).forEach(function (entry) {
      if (!entry || !entry.name) return;
      var remaining = Math.max(1, entry.count || 1);
      while (remaining > 0) {
        var rIdx = findBackpackMatchIndex(backpack, entry.name, false);
        if (rIdx === -1) break;
        var deduct = Math.min(remaining, backpack[rIdx].count);
        backpack[rIdx].count -= deduct;
        remaining -= deduct;
        if (backpack[rIdx].count <= 0) {
          backpack.splice(rIdx, 1);
        }
      }
    });

    (gainedEntries || []).forEach(function (entry) {
      if (!entry || !entry.name || isEmptyItemToken(entry.name)) return;
      var addCount = Math.max(1, entry.count || 1);
      var aIdx = findBackpackMatchIndex(backpack, entry.name, true);
      if (aIdx !== -1) {
        backpack[aIdx].count += addCount;
      } else {
        backpack.push({ name: entry.name, count: addCount });
      }
    });
  }

  function applyStatDeltaForField(key, delta) {
    if (!delta || isNaN(Number(delta))) return;
    var book = activeWorldbook || createBuiltinWorldbook();
    var field = getEffectiveStatFields(book).find(function (f) { return f.key === key; });
    if (!field && key !== "xp" && key !== "level" && gameState.stats[key] === undefined) return;
    var cur = Number(gameState.stats[key]);
    if (isNaN(cur)) cur = 0;
    if (key === "xp") {
      gameState.stats.xp = Math.max(0, Math.floor(cur + Number(delta)));
      return;
    }
    var next = cur + Number(delta);
    var minVal = (field && field.min !== undefined) ? field.min : (key === "level" ? 1 : 0);
    var maxVal = (key === "energy" && gameState.stats.maxEnergy != null)
      ? gameState.stats.maxEnergy
      : (field && field.max !== undefined ? field.max : null);
    if (minVal !== undefined && minVal !== null && next < minVal) next = minVal;
    if (maxVal !== undefined && maxVal !== null && next > maxVal) next = maxVal;
    gameState.stats[key] = next;
  }

  function reconcileConsumedWithPendingMaterials(parsedConsumed, pendingMaterials, backpack) {
    var pending = (Array.isArray(pendingMaterials) ? pendingMaterials : [])
      .map(function (m) {
        return {
          name: String(m && m.name || "").trim(),
          count: Math.max(1, Math.floor(Number(m && m.count) || 1))
        };
      })
      .filter(function (m) { return Boolean(m.name); });
    if (pending.length === 0) {
      return Array.isArray(parsedConsumed) ? parsedConsumed.slice() : [];
    }

    var reconciled = pending.slice();
    (Array.isArray(parsedConsumed) ? parsedConsumed : []).forEach(function (entry) {
      if (!entry || !entry.name) return;
      var matchedPending = pending.some(function (pm) {
        if (normalizeItemKey(pm.name) === normalizeItemKey(entry.name)) return true;
        if (Array.isArray(backpack)) {
          var pIdx = findBackpackMatchIndex(backpack, pm.name, false);
          var eIdx = findBackpackMatchIndex(backpack, entry.name, false);
          if (pIdx !== -1 && pIdx === eIdx) return true;
        }
        return false;
      });
      if (!matchedPending) {
        reconciled.push(entry);
      }
    });
    return reconciled;
  }

  function parseAndApplyState(rawText, userText, applyOpts) {
    applyOpts = applyOpts || {};
    var activePendingMaterials = null;
    if (Array.isArray(applyOpts.synthMaterials) && applyOpts.synthMaterials.length > 0) {
      activePendingMaterials = applyOpts.synthMaterials.slice();
    } else if (pendingSynthMaterials && Array.isArray(pendingSynthMaterials.materials) && pendingSynthMaterials.materials.length > 0) {
      if (!pendingSynthMaterials.prompt || !userText || pendingSynthMaterials.prompt === String(userText).trim()) {
        activePendingMaterials = pendingSynthMaterials.materials.slice();
      }
    }
    clearPendingSynthMaterials();

    var oocCheck = parseOocInput(userText, applyOpts.isOoc);
    var isOoc = oocCheck.isOoc;
    if (!isOoc && applyOpts.isOoc === undefined && gameState && Array.isArray(gameState.history) && gameState.history.length > 0) {
      var lastHistItem = gameState.history[gameState.history.length - 1];
      if (lastHistItem && lastHistItem.role === "user" && lastHistItem.ooc && String(lastHistItem.text || "").trim() === String(userText || "").trim()) {
        isOoc = true;
      }
    }
    var extracted = extractStateBlock(rawText);
    var displayText = extracted.displayText;
    // 若回复完全缺少 [STATE] 状态块：保留上一回合场景状态、数值、地点与背包等全部原样，不误判合成或扣减物品
    if (!extracted.payload || !String(extracted.payload).trim()) {
      return displayText;
    }
    var parsedState = parseStatePayload(extracted.payload, gameState.backpack);
    var synthInfo = extractSynthesisBlockInfo(rawText);
    var synthEnabled = isSynthesisEnabledForWorldbook(activeWorldbook);

    // 1. 动态状态字段变更（statDeltas / statSets）及旧版字段兼容
    var updatedKeys = {};
    Object.keys(parsedState.statDeltas || {}).forEach(function (sk) {
      applyStatDeltaForField(sk, parsedState.statDeltas[sk]);
      updatedKeys[sk] = true;
    });
    if (parsedState.moneyDelta && !updatedKeys.money) {
      applyStatDeltaForField("money", parsedState.moneyDelta);
    }
    if (parsedState.energyDelta && !updatedKeys.energy) {
      applyStatDeltaForField("energy", parsedState.energyDelta);
    }
    if (parsedState.shockDelta && !updatedKeys.shock) {
      applyStatDeltaForField("shock", parsedState.shockDelta);
    }
    if (parsedState.xpDelta && !updatedKeys.xp) {
      applyStatDeltaForField("xp", parsedState.xpDelta);
    }
    Object.keys(parsedState.statSets || {}).forEach(function (sk) {
      var val = parsedState.statSets[sk];
      if (val !== undefined && val !== null && String(val).trim() !== "" && !isEmptyItemToken(String(val))) {
        gameState.stats[sk] = val;
      }
    });
    normalizeLevelAndXpStats(gameState.stats);
    if (parsedState.location) {
      gameState.location = parsedState.location;
    }

    // 2. 合成与物品增减
    var statusFail = parseBooleanOrNull(parsedState.status) === false;
    var textFail = synthEnabled && /(?:合成失败|融合失败|未能合成|合成中断|无法融合|材料不足)/.test(displayText) && !synthInfo.hasTag;
    var explicitFailure = parsedState.success === false || statusFail || (synthEnabled && synthInfo.failed) || textFail;

    if (!explicitFailure) {
      var gainedList = parsedState.gained.slice();
      if (synthEnabled && !isOoc && gainedList.length === 0 && synthInfo.hasTag && synthInfo.products.length > 0) {
        gainedList = synthInfo.products.slice();
      }

      var consumedList = parsedState.consumed.slice();
      if (synthEnabled && !isOoc) {
        if (activePendingMaterials && activePendingMaterials.length > 0) {
          consumedList = reconcileConsumedWithPendingMaterials(consumedList, activePendingMaterials, gameState.backpack);
        } else {
          var synthesisSucceeded = synthInfo.hasTag || parsedState.success === true || (isSynthesisCommand(userText) && gainedList.length > 0);
          if (consumedList.length === 0 && synthesisSucceeded && userText) {
            consumedList = extractMaterialsFromUserText(userText, gameState.backpack);
          }
        }
      }

      applyInventoryChanges(gameState.backpack, consumedList, gainedList);
    }

    if (parsedState.memory && gameState.settings.autoEnhance) {
      gameState.memories.unshift({
        id: "m_" + Date.now(),
        category: synthInfo.hasTag ? "核心造物" : "世界动态",
        pinned: false,
        text: parsedState.memory
      });
    }

    // 3. 世界模拟字段更新（时钟、NPC、任务、地点、建议行动、场景快照、摘要；缺失或类型异常时保留旧值）
    var prevScene = normalizeSceneState(gameState.scene, gameState.location);
    var nextSceneInput = parsedState.scene;
    var allowClockUpdate = (!isOoc) || doesOocRequestTimeJump(oocCheck.cleanText);
    if (allowClockUpdate) {
      gameState.clock = applyTimeUpdateToClock(
        gameState.clock,
        parsedState.timeAdvance,
        parsedState.time,
        nextSceneInput && nextSceneInput.time
      );
    }

    if (Array.isArray(parsedState.npcUpdates) && parsedState.npcUpdates.length > 0) {
      gameState.npcs = mergeNpcUpdates(gameState.npcs, parsedState.npcUpdates);
    }
    if (Array.isArray(parsedState.quests) && parsedState.quests.length > 0) {
      gameState.quests = mergeQuestsUpdates(gameState.quests, parsedState.quests);
    }

    var resolvedPlace = prevScene.place;
    if (nextSceneInput && nextSceneInput.place) {
      resolvedPlace = nextSceneInput.place;
    } else if (parsedState.location) {
      resolvedPlace = parsedState.location;
    }
    if (resolvedPlace && !parsedState.location) {
      gameState.location = resolvedPlace;
    }
    gameState.locations = mergeLocationUpdates(gameState.locations, parsedState.locations, resolvedPlace || gameState.location);

    if (Array.isArray(parsedState.suggestions) && parsedState.suggestions.length > 0) {
      gameState.suggestions = parsedState.suggestions.slice();
    }

    var resolvedAction = prevScene.lastPlayerAction;
    if (!isOoc && !applyOpts.isOpening) {
      if (nextSceneInput && nextSceneInput.lastPlayerAction) {
        resolvedAction = nextSceneInput.lastPlayerAction;
      } else if (userText && String(userText).trim()) {
        resolvedAction = String(userText).trim();
      }
    }
    var resolvedSceneTime = prevScene.time;
    if (nextSceneInput && nextSceneInput.time) {
      resolvedSceneTime = nextSceneInput.time;
    } else if (allowClockUpdate && (parsedState.time || parsedState.timeAdvance)) {
      resolvedSceneTime = formatClockText(gameState.clock);
    }
    gameState.scene = {
      time: resolvedSceneTime,
      place: resolvedPlace,
      present: (nextSceneInput && nextSceneInput.present !== null) ? nextSceneInput.present : prevScene.present.slice(),
      playerDoing: (nextSceneInput && nextSceneInput.playerDoing) ? nextSceneInput.playerDoing : prevScene.playerDoing,
      pending: (nextSceneInput && nextSceneInput.pending !== null) ? nextSceneInput.pending : prevScene.pending.slice(),
      lastPlayerAction: resolvedAction
    };
    if (parsedState.summary) {
      gameState.storySummary = parsedState.summary;
    }

    return displayText;
  }

  function appendUserBubble(text, isOoc) {
    var stream = document.getElementById("story-stream");
    var div = document.createElement("div");
    div.className = "user-bubble" + (isOoc ? " ooc-bubble" : "");
    if (isOoc) {
      var badge = document.createElement("span");
      badge.className = "ooc-badge";
      badge.textContent = "OOC 场外";
      var bodySpan = document.createElement("span");
      bodySpan.textContent = text;
      div.appendChild(badge);
      div.appendChild(bodySpan);
    } else {
      div.textContent = text;
    }
    stream.appendChild(div);
    stream.scrollTop = stream.scrollHeight;
  }

  function appendErrorCard(turnNum, errMsg, showSettingsShortcut) {
    var stream = document.getElementById("story-stream");
    stream.querySelectorAll(".rewrite-row").forEach(function (r) {
      r.remove();
    });

    var card = document.createElement("article");
    card.className = "story-card error-card";
    card.setAttribute("data-turn", turnNum);

    var meta = document.createElement("div");
    meta.className = "card-meta";
    meta.innerHTML = "<span>⚠️ 推演受阻</span><span>" + escapeHtml(gameState.location) + "</span>";
    card.appendChild(meta);

    var p = document.createElement("p");
    p.textContent = "连接推演核心失败：" + errMsg + " 你可以点击下方「重新尝试」再次发送。";
    card.appendChild(p);

    var row = document.createElement("div");
    row.className = "rewrite-row";

    if (showSettingsShortcut) {
      var setBtn = document.createElement("button");
      setBtn.type = "button";
      setBtn.className = "inline-settings-btn";
      setBtn.textContent = apiConfig.providerMode === "grok" ? "⚙️ 前往 Grok 设置" : "⚙️ 前往填写密钥";
      setBtn.onclick = function () {
        openOverlay("model-overlay");
      };
      row.appendChild(setBtn);
    } else {
      var tip = document.createElement("span");
      tip.style.fontSize = "12px";
      tip.style.color = "var(--text-sub)";
      tip.textContent = "检查设置或网络后可重试";
      row.appendChild(tip);
    }

    if (apiConfig.providerMode === "grok" && (apiConfig.geminiKey || "").trim()) {
      var switchGeminiBtn = document.createElement("button");
      switchGeminiBtn.type = "button";
      switchGeminiBtn.className = "switch-gemini-btn";
      switchGeminiBtn.textContent = "🔄 改用 Gemini";
      switchGeminiBtn.onclick = function () {
        apiConfig.providerMode = "gemini";
        apiConfig.providerChosen = true;
        persistApiConfig();
        syncSettingsUI();
        showToast("已切换为 Gemini 密钥，正在重试本回合...");
        rewriteLastSegment();
      };
      row.appendChild(switchGeminiBtn);
    }

    var retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.className = "rewrite-btn";
    retryBtn.textContent = "🔄 重新尝试";
    retryBtn.onclick = rewriteLastSegment;
    row.appendChild(retryBtn);

    card.appendChild(row);
    stream.appendChild(card);
    stream.scrollTop = stream.scrollHeight;
  }

  function formatInlineMarkdownHtml(rawText) {
    var escaped = escapeHtml(String(rawText == null ? "" : rawText));
    return escaped.replace(/\*\*((?:(?!\*\*).)+?)\*\*/g, function (_m, inner) {
      return inner && inner.trim() ? ("<strong>" + inner + "</strong>") : _m;
    });
  }

  function matchMarkdownHeadingLine(line) {
    var s = String(line || "");
    var m1 = s.match(/^\s{0,3}(#{1,3})\s+(.+)$/);
    if (m1 && m1[2] && m1[2].trim()) return m1[2].trim();
    var m2 = s.match(/^\s{0,3}(#{2,3})([^\s#].*)$/);
    if (m2 && m2[2] && m2[2].trim()) return m2[2].trim();
    return "";
  }

  function appendMarkdownLinesTo(targetEl, lines) {
    var i = 0;
    while (i < lines.length) {
      var line = String(lines[i] || "");
      var trimmed = line.trim();
      if (!trimmed) {
        i += 1;
        continue;
      }

      if (/^\s{0,3}>\s?/.test(line)) {
        var quoteLines = [];
        while (i < lines.length && /^\s{0,3}>\s?/.test(String(lines[i] || ""))) {
          quoteLines.push(String(lines[i]).replace(/^\s{0,3}>\s?/, ""));
          i += 1;
        }
        if (quoteLines.some(function (ql) { return ql.trim(); })) {
          var bq = document.createElement("blockquote");
          bq.className = "story-panel";
          appendMarkdownLinesTo(bq, quoteLines);
          targetEl.appendChild(bq);
        }
        continue;
      }

      var headingText = matchMarkdownHeadingLine(line);
      if (headingText) {
        var h3 = document.createElement("h3");
        h3.className = "story-heading";
        h3.innerHTML = formatInlineMarkdownHtml(headingText);
        targetEl.appendChild(h3);
        i += 1;
        continue;
      }

      if (/^\s{0,3}[-*]\s+(.+)$/.test(line)) {
        var ul = document.createElement("ul");
        ul.className = "story-list";
        while (i < lines.length) {
          var ulMatch = String(lines[i] || "").match(/^\s{0,3}[-*]\s+(.+)$/);
          if (!ulMatch) break;
          var li = document.createElement("li");
          li.innerHTML = formatInlineMarkdownHtml(ulMatch[1].trim());
          ul.appendChild(li);
          i += 1;
        }
        targetEl.appendChild(ul);
        continue;
      }

      if (/^\s{0,3}\d+\.\s+(.+)$/.test(line)) {
        var ol = document.createElement("ol");
        ol.className = "story-list story-list-ordered";
        while (i < lines.length) {
          var olMatch = String(lines[i] || "").match(/^\s{0,3}\d+\.\s+(.+)$/);
          if (!olMatch) break;
          var oli = document.createElement("li");
          oli.innerHTML = formatInlineMarkdownHtml(olMatch[1].trim());
          ol.appendChild(oli);
          i += 1;
        }
        targetEl.appendChild(ol);
        continue;
      }

      var p = document.createElement("p");
      p.innerHTML = formatInlineMarkdownHtml(trimmed);
      targetEl.appendChild(p);
      i += 1;
    }
  }

  function renderStoryContentInto(container, text) {
    var segments = String(text || "").split(/(\[SYNTHESIS\][\s\S]*?(?:\[\/SYNTHESIS\]|$))/g);
    segments.forEach(function (seg) {
      if (!seg || !seg.trim()) return;
      if (seg.indexOf("[SYNTHESIS]") === 0) {
        var inner = seg.replace("[SYNTHESIS]", "").replace("[/SYNTHESIS]", "").trim();
        var box = document.createElement("div");
        box.className = "synthesis-box";
        box.innerHTML = '<div class="synthesis-header">✦ 万物合成造物</div><div class="synthesis-body">' + escapeHtml(inner) + "</div>";
        container.appendChild(box);
      } else {
        appendMarkdownLinesTo(container, seg.split(/\r?\n/));
      }
    });
  }

  function appendStoryCard(turnNum, text, showRewrite, cardOptions) {
    cardOptions = cardOptions || {};
    var stream = document.getElementById("story-stream");
    stream.querySelectorAll(".rewrite-row").forEach(function (r) {
      r.remove();
    });

    var card = document.createElement("article");
    card.className = "story-card" + (cardOptions.refused ? " error-card" : "");
    card.setAttribute("data-turn", turnNum);

    var meta = document.createElement("div");
    meta.className = "card-meta";
    var cardTitle = cardOptions.titleOverride || ("第 " + turnNum + " 段" + (cardOptions.refused ? " · 未推演" : ""));
    var cardSub = cardOptions.subOverride != null ? cardOptions.subOverride : gameState.location;
    meta.innerHTML = "<span>" + escapeHtml(cardTitle) + "</span><span>" + escapeHtml(cardSub) + "</span>";
    card.appendChild(meta);

    renderStoryContentInto(card, text);

    if (cardOptions.refused) {
      var refNote = document.createElement("p");
      refNote.style.marginTop = "10px";
      refNote.style.color = "var(--danger-text)";
      refNote.style.fontSize = "13px";
      refNote.style.fontWeight = "600";
      refNote.textContent = REFUSAL_USER_NOTICE;
      card.appendChild(refNote);
    } else if (cardOptions.historyIndex !== undefined && cardOptions.historyIndex !== null) {
      attachStorySceneImageUi(card, cardOptions.historyIndex, cardOptions.imageKey || "");
    }

    if (showRewrite) {
      var row = document.createElement("div");
      row.className = "rewrite-row";
      var tip = document.createElement("span");
      tip.style.fontSize = "12px";
      tip.style.color = "var(--text-sub)";
      tip.textContent = cardOptions.refused
        ? "未改动背包、数值与记忆"
        : (gameState.settings.autoEnhance ? "🧠 记忆同步已就绪" : "手动记忆模式");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rewrite-btn";
      btn.textContent = "🔄 重写本段";
      btn.onclick = rewriteLastSegment;
      row.appendChild(tip);
      row.appendChild(btn);
      card.appendChild(row);
    }

    stream.appendChild(card);
    if (!cardOptions.refused && !cardOptions.isOpening && cardOptions.settlement) {
      var settleCard = buildSettlementCardElement(cardOptions.settlement, turnNum);
      if (settleCard) {
        stream.appendChild(settleCard);
      }
    }
    stream.scrollTop = stream.scrollHeight;
  }

  function rewriteLastSegment() {
    if (isSending || !gameState || gameState.history.length === 0) return;
    var lastEntry = gameState.history[gameState.history.length - 1];
    var stream = document.getElementById("story-stream");
    if (lastEntry && lastEntry.role === "ai") {
      gameState.history.pop();
      if (!lastEntry.refused) {
        var snaps = Array.isArray(gameState.undoSnapshots) ? gameState.undoSnapshots : [];
        var topSnap = snaps.length > 0 ? snaps[snaps.length - 1] : null;
        if (topSnap && topSnap.historyLength === Math.max(0, gameState.history.length - 1)) {
          restoreGameStateFromSnapshot(gameState, topSnap);
        } else {
          gameState.turn = Math.max(1, gameState.turn - 1);
        }
      }
      if (stream) {
        while (stream.lastElementChild && (stream.lastElementChild.classList.contains("settlement-card") || stream.lastElementChild.classList.contains("story-card"))) {
          var isStory = stream.lastElementChild.classList.contains("story-card");
          stream.lastElementChild.remove();
          if (isStory) break;
        }
      }
    } else if (stream) {
      if (stream.lastElementChild && stream.lastElementChild.classList.contains("story-card")) {
        stream.lastElementChild.remove();
      }
    }
    var lastUser = gameState.history[gameState.history.length - 1];
    var actionText = lastUser ? lastUser.text : "继续推进当前场景";
    persistAutoSave();
    syncUI();
    return handleSend(actionText, { isOoc: Boolean(lastUser && lastUser.ooc), isRewrite: true });
  }

  async function runDeepMemoryEnhance() {
    var btn = document.getElementById("deep-enhance-btn");
    if (btn.disabled) return;
    var validHist = gameState.history.filter(function (h) { return !h.refused; });
    if (validHist.length === 0) {
      showToast("当前尚无新增对话需要浓缩");
      return;
    }
    btn.disabled = true;
    btn.textContent = "⏳ 正在提炼并去重长期记忆...";
    try {
      var digest = validHist.slice(-10).map(function (h) {
        return (h.role === "user" ? "行动：" : "结果：") + h.text;
      }).join("\n");
      var summary = await aiProvider.complete({
        system: "你是互动小说的长期记忆整理助手，只输出提炼后的单句事实，不要加前缀。",
        messages: [{ role: "user", content: "请将以下近期剧情提炼为1条不超过60字的客观长期记忆摘要（保留关键合成造物、人物与地点）：\n" + digest }],
        purpose: "memory_enhance"
      });
      if (summary && summary.trim()) {
        gameState.memories.unshift({
          id: "m_enh_" + Date.now(),
          category: "世界动态",
          pinned: false,
          text: summary.trim()
        });
        persistAutoSave();
        renderMemoryList();
        showToast("✨ 深度记忆增强完成");
      }
    } catch (e) {
      showToast("记忆增强失败：" + e.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "✨ 立即深度记忆增强";
    }
  }

  // 版本比较与热更新
  function compareVersions(v1, v2) {
    var a = String(v1 || "0").replace(/^v/i, "").split(".").map(function (n) {
      return parseInt(n, 10) || 0;
    });
    var b = String(v2 || "0").replace(/^v/i, "").split(".").map(function (n) {
      return parseInt(n, 10) || 0;
    });
    var len = Math.max(a.length, b.length);
    for (var i = 0; i < len; i++) {
      var na = a[i] || 0;
      var nb = b[i] || 0;
      if (na > nb) return 1;
      if (na < nb) return -1;
    }
    return 0;
  }

  function forceRefreshPage(targetVer) {
    try {
      var url = new URL(window.location.href);
      url.searchParams.set("_v", targetVer || pendingUpdateVersion || String(Date.now()));
      window.location.replace(url.toString());
    } catch (e) {
      window.location.reload();
    }
  }

  async function checkForUpdates(manual) {
    try {
      var res = await fetch("version.json?t=" + Date.now(), { cache: "no-store" });
      if (!res.ok) {
        if (manual) showToast("检查更新失败（HTTP " + res.status + "）");
        return;
      }
      var data = await res.json();
      var remoteVersion = data && data.version ? String(data.version).trim() : "";
      if (!remoteVersion) return;

      var cachedVersion = safeStore.get(VERSION_STORAGE_KEY);
      // 当前实际运行代码版本为 APP_VERSION；若本地缓存版本记录更旧且仍运行旧代码则需更新
      var currentBase = APP_VERSION;
      if (cachedVersion && compareVersions(cachedVersion, APP_VERSION) < 0) {
        // 如果 APP_VERSION 已经比 cachedVersion 新，说明本次已是刷新后的新代码
        safeStore.set(VERSION_STORAGE_KEY, APP_VERSION);
      } else if (!cachedVersion) {
        safeStore.set(VERSION_STORAGE_KEY, APP_VERSION);
      }

      if (compareVersions(remoteVersion, currentBase) > 0) {
        pendingUpdateVersion = remoteVersion;
        var banner = document.getElementById("update-banner");
        var text = document.getElementById("update-text");
        var alreadyReloadedFor = "";
        try {
          alreadyReloadedFor = window.sessionStorage.getItem(RELOAD_GUARD_KEY) || "";
        } catch (e) {}

        if (alreadyReloadedFor !== remoteVersion) {
          if (banner && text) {
            text.textContent = "发现新版本 v" + remoteVersion + "，正在强制刷新页面...";
            banner.style.display = "flex";
          }
          showToast("发现新版本 v" + remoteVersion + "，正在强制刷新...");
          try {
            window.sessionStorage.setItem(RELOAD_GUARD_KEY, remoteVersion);
          } catch (e) {}
          setTimeout(function () {
            forceRefreshPage(remoteVersion);
          }, 700);
        } else {
          if (banner && text) {
            text.textContent = "发现新版本 v" + remoteVersion + "，请点击右侧按钮强制刷新（存档不会丢失）。";
            banner.style.display = "flex";
          }
          if (manual) showToast("发现新版本 v" + remoteVersion);
        }
      } else {
        safeStore.set(VERSION_STORAGE_KEY, APP_VERSION);
        if (manual) {
          showToast("当前已是最新版本（v" + APP_VERSION + "）");
        }
      }
    } catch (e) {
      if (manual) {
        showToast("检查更新失败：请检查网络连接");
      }
    }
  }

  function autoResizeTextarea(textarea) {
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = Math.min(textarea.scrollHeight, 112) + "px";
  }

  // 暴露给 HTML 内联事件处理器的全局函数
  // ========== 第四期：角色卡（Persona）、多存档管理、NPC 角色私聊 ==========
  function getNpcChatStorageKey(npcName) {
    return String(npcName || "").trim();
  }

  function clampNpcAffectionDelta(val) {
    var n = Math.round(Number(val));
    if (!isFinite(n) || n === 0) return 0;
    if (n > 3) return 3;
    if (n < -3) return -3;
    return n;
  }

  function parseNpcChatReply(rawText) {
    var text = String(rawText || "");
    var deltaSum = 0;
    var foundTag = false;
    var tagRegex = /[\[\【]\s*(?:好感度?|affection)\s*[:：]?\s*([+-]?\d+)\s*[\]\】]/gi;
    var cleaned = text.replace(tagRegex, function (_match, numStr) {
      foundTag = true;
      var parsed = parseInt(numStr, 10);
      if (isFinite(parsed)) {
        deltaSum += parsed;
      }
      return "";
    });
    cleaned = cleaned.replace(/\n{3,}/g, "\n\n").trim();
    return {
      displayText: cleaned,
      affectionDelta: foundTag ? clampNpcAffectionDelta(deltaSum) : 0
    };
  }

  function buildNpcChatSystemPrompt(npcName, wbOverride, stateOverride) {
    var book = wbOverride || activeWorldbook || createBuiltinWorldbook();
    var st = stateOverride || gameState || createDefaultGameState(book);
    var npcList = normalizeNpcList(st.npcs);
    var idx = findNpcIndexByName(npcList, npcName);
    var npc = idx !== -1
      ? npcList[idx]
      : { name: String(npcName || "神秘角色").trim(), role: "未知身份", relation: "相识", affection: 20, notes: "", location: st.location || "" };

    var worldBg = String(book.worldSetting || "").trim();
    if (worldBg.length > 480) worldBg = worldBg.slice(0, 480) + "…";
    var clockText = formatClockText(st.clock || normalizeClock(null, st.scene && st.scene.time));
    var personaPrompt = (st.persona && st.persona.name)
      ? formatPersonaForPrompt(st.persona)
      : (book.playerIdentity ? ("主角身份：" + book.playerIdentity) : "主角：与你对话的冒险者");

    var memTexts = buildMemoriesForModel(st.memories, st.backpack)
      .slice(0, 8)
      .map(formatMemoryLineForModel)
      .filter(Boolean);
    var recentTurns = (Array.isArray(st.history) ? st.history : [])
      .filter(function (h) { return h && !h.refused && !h.ooc && h.text; })
      .slice(-4)
      .map(function (h) {
        var cleaned = h.role === "ai" ? stripStateBlockForHistory(h.text) : h.text;
        cleaned = String(cleaned || "").replace(/\s+/g, " ").trim();
        if (cleaned.length > 160) cleaned = cleaned.slice(0, 160) + "…";
        return (h.role === "user" ? "主角：" : "近况：") + cleaned;
      });

    var parts = [
      "你现在正在扮演互动小说《" + book.name + "》中的角色「" + npc.name + "」，与主角进行一对一私密对话。",
      worldBg ? ("世界背景：" + worldBg) : "",
      "你的角色资料：姓名=" + npc.name +
        "；身份=" + (npc.role || "普通人") +
        "；与主角关系=" + (npc.relation || "相识") +
        "；当前好感度=" + npc.affection +
        (npc.location ? ("；所在地点=" + npc.location) : "") +
        (npc.notes ? ("；备注=" + String(npc.notes).slice(0, 180)) : ""),
      personaPrompt,
      "当前时间与场景参考：" + clockText + " · 地点=" + (st.location || book.location || "未知"),
      st.storySummary ? ("主线前情摘要：" + String(st.storySummary).slice(0, 300)) : "",
      recentTurns.length > 0 ? ("最近主线片段：\n" + recentTurns.join("\n")) : "",
      memTexts.length > 0 ? ("相关记忆：\n" + memTexts.join("\n")) : "",
      "【私聊扮演规则】\n" +
        "1. 全程以「" + npc.name + "」的第一人称直接对主角说话（称呼主角为「你」），可带简短神态、微表情或动作描写。\n" +
        "2. 严格符合当前性格、身份、关系与好感度（高好感可亲近信任，低好感或敌对则冷淡戒备）。\n" +
        "3. 绝不跳出角色做旁白、主持人总结、元评论或拒绝说明。\n" +
        "4. 私聊不推进主线剧情、不改变时间、地点、背包或任务，不要输出 [STATE] 或 [SYNTHESIS]。\n" +
        "5. 若本次对话明显触动了你对主角的好感，可在回复最末尾另起一行附上 [好感: +1] 到 [好感: +3] 或 [好感: -1] 到 [好感: -3]（仅限 -3 到 +3 的整数；无明显波动时不要附加该标记）。",
      buildAdultPromptSection(st)
    ];

    return parts.filter(Boolean).join("\n\n");
  }

  function buildNpcChatMessagesList(npcName, currentUserMsg) {
    var key = getNpcChatStorageKey(npcName);
    var chats = (gameState && gameState.npcChats && Array.isArray(gameState.npcChats[key])) ? gameState.npcChats[key] : [];
    var recent = chats.slice(-16);
    var out = [];
    recent.forEach(function (entry) {
      if (!entry || !entry.text) return;
      var role = entry.role === "ai" ? "assistant" : "user";
      var txt = String(entry.text).trim();
      if (!txt) return;
      if (out.length > 0 && out[out.length - 1].role === role) {
        out[out.length - 1].content += "\n" + txt;
      } else {
        out.push({ role: role, content: txt });
      }
    });
    if (currentUserMsg) {
      if (out.length > 0 && out[out.length - 1].role === "user") {
        out[out.length - 1].content += "\n" + String(currentUserMsg).trim();
      } else {
        out.push({ role: "user", content: String(currentUserMsg).trim() });
      }
    }
    return out;
  }

  var activeNpcChatName = "";
  var isNpcChatSending = false;
  var pendingSynthMaterials = null;

  function clearPendingSynthMaterials() {
    pendingSynthMaterials = null;
  }

  function setPendingSynthMaterials(materials, promptText) {
    if (!Array.isArray(materials) || materials.length === 0) {
      pendingSynthMaterials = null;
      return null;
    }
    pendingSynthMaterials = {
      prompt: String(promptText || "").trim(),
      materials: materials.map(function (m) {
        return {
          name: String(m.name || "").trim(),
          count: Math.max(1, Math.floor(Number(m.count) || 1))
        };
      }).filter(function (m) { return Boolean(m.name); })
    };
    return pendingSynthMaterials;
  }

  function getPendingSynthMaterials() {
    return pendingSynthMaterials;
  }

  async function sendNpcPrivateChat(npcName, messageText, opts) {
    opts = opts || {};
    var targetName = getNpcChatStorageKey(npcName);
    var cleanText = String(messageText || "").trim();
    if (!targetName || !cleanText) {
      throw new Error("请输入想要对角色说的话");
    }
    if (!gameState.npcChats || typeof gameState.npcChats !== "object") {
      gameState.npcChats = {};
    }
    if (!Array.isArray(gameState.npcChats[targetName])) {
      gameState.npcChats[targetName] = [];
    }

    var msgs = buildNpcChatMessagesList(targetName, cleanText);
    var systemPrompt = buildNpcChatSystemPrompt(targetName, activeWorldbook, gameState);

    var rawReply = await aiProvider.streamChat({
      purpose: "npc_private_chat",
      system: systemPrompt,
      messages: msgs,
      maxOutputTokens: 1024,
      timeoutMs: 120000,
      onDelta: opts.onDelta
    });

    var parsed = parseNpcChatReply(rawReply);
    var finalText = parsed.displayText || String(rawReply || "").trim();

    gameState.npcChats[targetName].push({ role: "user", text: cleanText, ts: Date.now() });
    gameState.npcChats[targetName].push({
      role: "ai",
      text: finalText,
      ts: Date.now(),
      affectionDelta: parsed.affectionDelta
    });
    if (gameState.npcChats[targetName].length > MAX_NPC_CHAT_HISTORY) {
      gameState.npcChats[targetName] = gameState.npcChats[targetName].slice(-MAX_NPC_CHAT_HISTORY);
    }

    var newAffection = null;
    if (parsed.affectionDelta !== 0) {
      gameState.npcs = normalizeNpcList(gameState.npcs);
      var npcIdx = findNpcIndexByName(gameState.npcs, targetName);
      if (npcIdx !== -1) {
        var curAff = Number(gameState.npcs[npcIdx].affection) || 0;
        var nextAff = Math.max(-100, Math.min(100, curAff + parsed.affectionDelta));
        gameState.npcs[npcIdx].affection = nextAff;
        newAffection = nextAff;
      } else {
        var baseAff = Math.max(-100, Math.min(100, 20 + parsed.affectionDelta));
        gameState.npcs.push({
          name: targetName,
          role: "相识角色",
          affection: baseAff,
          relation: "相识",
          location: gameState.location || "",
          notes: "",
          known: true
        });
        newAffection = baseAff;
      }
    }

    persistAutoSave();
    return {
      displayText: finalText,
      affectionDelta: parsed.affectionDelta,
      newAffection: newAffection
    };
  }

  function clearNpcPrivateChat(npcName, opts) {
    opts = opts || {};
    var key = getNpcChatStorageKey(npcName);
    if (!key) return false;
    if (!opts.skipConfirm && typeof window !== "undefined" && typeof window.confirm === "function") {
      if (!window.confirm("确定要清空与「" + key + "」的私聊记录吗？此操作不可恢复。")) {
        return false;
      }
    }
    if (gameState.npcChats && gameState.npcChats[key]) {
      delete gameState.npcChats[key];
      persistAutoSave();
    }
    if (typeof document !== "undefined" && activeNpcChatName === key) {
      renderNpcPrivateChatModal();
      renderNpcPanel();
    }
    showToast("已清空与 " + key + " 的私聊记录");
    return true;
  }

  function renderNpcPrivateChatModal() {
    if (typeof document === "undefined" || !activeNpcChatName) return;
    var npcs = normalizeNpcList(gameState.npcs);
    var idx = findNpcIndexByName(npcs, activeNpcChatName);
    var npc = idx !== -1
      ? npcs[idx]
      : { name: activeNpcChatName, role: "相识角色", relation: "相识", affection: 20 };

    var nameEl = document.getElementById("npc-chat-title");
    var subEl = document.getElementById("npc-chat-subtitle");
    var avatarEl = document.getElementById("npc-chat-avatar");
    if (nameEl) nameEl.textContent = npc.name;
    if (subEl) subEl.textContent = (npc.role ? npc.role + " · " : "") + (npc.relation || "相识") + " · 好感 " + npc.affection;
    if (avatarEl) {
      avatarEl.innerHTML = "";
      avatarEl.style.display = "none";
      var chatAvatarKey = npc.avatarKey || getNpcPortraitImageKey(npc.name);
      if (chatAvatarKey) {
        var chatImg = document.createElement("img");
        chatImg.className = "char-avatar-img";
        chatImg.alt = npc.name + " 头像";
        chatImg.onclick = function () { openImageViewerModal(chatAvatarKey, npc.name + " · 角色形象"); };
        avatarEl.appendChild(chatImg);
        hydrateImageElement(chatImg, chatAvatarKey, function () {
          avatarEl.style.display = "inline-flex";
        });
      }
    }

    var msgBox = document.getElementById("npc-chat-messages");
    if (!msgBox) return;
    msgBox.innerHTML = "";

    var list = (gameState.npcChats && Array.isArray(gameState.npcChats[activeNpcChatName])) ? gameState.npcChats[activeNpcChatName] : [];
    if (list.length === 0) {
      var empty = document.createElement("div");
      empty.className = "npc-chat-empty";
      empty.textContent = "你与「" + npc.name + "」尚未开始私聊。发一句话试试吧，不会影响主线剧情进度。";
      msgBox.appendChild(empty);
    } else {
      list.forEach(function (item) {
        var row = document.createElement("div");
        row.className = "npc-chat-msg " + (item.role === "user" ? "is-user" : "is-npc");
        var bubble = document.createElement("div");
        bubble.className = "npc-chat-bubble";
        bubble.textContent = item.text;
        row.appendChild(bubble);
        if (item.role === "ai" && item.affectionDelta) {
          var badge = document.createElement("div");
          badge.className = "npc-chat-aff-tag " + (item.affectionDelta > 0 ? "is-up" : "is-down");
          badge.textContent = "好感度 " + (item.affectionDelta > 0 ? ("+" + item.affectionDelta) : item.affectionDelta);
          row.appendChild(badge);
        }
        msgBox.appendChild(row);
      });
    }
    msgBox.scrollTop = msgBox.scrollHeight;
  }

  function openNpcPrivateChat(npcName) {
    var key = getNpcChatStorageKey(npcName);
    if (!key) return;
    activeNpcChatName = key;
    if (typeof document !== "undefined") {
      var errEl = document.getElementById("npc-chat-error");
      if (errEl) {
        errEl.style.display = "none";
        errEl.textContent = "";
      }
      renderNpcPrivateChatModal();
      openOverlay("npc-chat-overlay");
    }
  }

  async function handleSendNpcPrivateChat() {
    if (isNpcChatSending || !activeNpcChatName) return;
    if (apiConfig.providerMode === "grok" && !isGrokPaired()) {
      showToast("请先在 设置 → AI 来源 里输入访问密码并点「配对/保存」", 4500);
      openOverlay("model-overlay");
      return;
    }
    var input = document.getElementById("npc-chat-input");
    var sendBtn = document.getElementById("npc-chat-send-btn");
    var errEl = document.getElementById("npc-chat-error");
    var msgBox = document.getElementById("npc-chat-messages");
    var text = input ? input.value.trim() : "";
    if (!text) return;

    if (errEl) {
      errEl.style.display = "none";
      errEl.textContent = "";
    }
    if (input) input.value = "";
    isNpcChatSending = true;
    if (sendBtn) {
      sendBtn.disabled = true;
      sendBtn.textContent = "回复中…";
    }

    var emptyEl = msgBox ? msgBox.querySelector(".npc-chat-empty") : null;
    if (emptyEl) emptyEl.remove();

    var tempUserRow = document.createElement("div");
    tempUserRow.className = "npc-chat-msg is-user";
    var tempUserBubble = document.createElement("div");
    tempUserBubble.className = "npc-chat-bubble";
    tempUserBubble.textContent = text;
    tempUserRow.appendChild(tempUserBubble);
    if (msgBox) msgBox.appendChild(tempUserRow);

    var tempNpcRow = document.createElement("div");
    tempNpcRow.className = "npc-chat-msg is-npc";
    var tempNpcBubble = document.createElement("div");
    tempNpcBubble.className = "npc-chat-bubble";
    tempNpcBubble.textContent = "对方正在思索回应…";
    tempNpcRow.appendChild(tempNpcBubble);
    if (msgBox) {
      msgBox.appendChild(tempNpcRow);
      msgBox.scrollTop = msgBox.scrollHeight;
    }

    try {
      var res = await sendNpcPrivateChat(activeNpcChatName, text, {
        onDelta: function (_d, full) {
          var preview = String(full || "").replace(/[\[\【]\s*(?:好感度?|affection)[^\n\]\】]*$/i, "").trim();
          if (preview && tempNpcBubble) {
            tempNpcBubble.textContent = preview;
            if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;
          }
        }
      });
      renderNpcPrivateChatModal();
      renderNpcPanel();
      if (res.affectionDelta) {
        showToast(activeNpcChatName + " 好感度 " + (res.affectionDelta > 0 ? ("+" + res.affectionDelta) : res.affectionDelta));
      }
    } catch (err) {
      tempUserRow.remove();
      tempNpcRow.remove();
      if (input) input.value = text;
      var msg = (err && err.message) ? err.message : "私聊发送失败，请稍后重试";
      if (errEl) {
        errEl.textContent = msg;
        errEl.style.display = "block";
      } else {
        showToast(msg);
      }
    } finally {
      isNpcChatSending = false;
      if (sendBtn) {
        sendBtn.disabled = false;
        sendBtn.textContent = "发送";
      }
    }
  }

  // 角色卡管理弹窗（我的角色）
  var editingPersonaId = "";

  function renderPersonaManagerListInto(listEl) {
    if (!listEl) return;
    listEl.innerHTML = "";
    if (personas.length === 0) {
      listEl.innerHTML = '<div class="mem-item">还没有创建任何角色卡，点击下方或新建按钮即可创建，开局时随时选用。</div>';
      return;
    }
    personas.forEach(function (p) {
      var card = document.createElement("div");
      card.className = "persona-card";

      var head = document.createElement("div");
      head.className = "persona-card-head";
      var titleWrap = document.createElement("div");
      titleWrap.className = "persona-card-left";

      var avatarBox = document.createElement("div");
      avatarBox.className = "char-avatar-box persona-card-avatar";
      var avatarPlaceholder = document.createElement("span");
      avatarPlaceholder.className = "char-avatar-placeholder";
      avatarPlaceholder.textContent = p.name.charAt(0) || "角";
      avatarBox.appendChild(avatarPlaceholder);
      var pAvatarKey = p.avatarKey || getPersonaPortraitImageKey(p.id);
      if (pAvatarKey) {
        var avatarImg = document.createElement("img");
        avatarImg.className = "char-avatar-img";
        avatarImg.alt = p.name + " 形象";
        avatarImg.style.display = "none";
        avatarImg.onclick = function (ev) {
          if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
          openImageViewerModal(pAvatarKey, p.name + " · 角色形象");
        };
        avatarBox.appendChild(avatarImg);
        hydrateImageElement(avatarImg, pAvatarKey, function () {
          avatarPlaceholder.style.display = "none";
          avatarImg.style.display = "block";
        });
      }
      titleWrap.appendChild(avatarBox);

      var title = document.createElement("strong");
      title.textContent = p.name + (p.gender ? (" · " + p.gender) : "");
      titleWrap.appendChild(title);
      head.appendChild(titleWrap);

      var ops = document.createElement("div");
      ops.className = "persona-card-ops";
      var drawBtn = document.createElement("button");
      drawBtn.type = "button";
      drawBtn.className = "mini-btn";
      drawBtn.textContent = p.avatarKey ? "🔄 重绘形象" : "🎨 生成形象";
      drawBtn.onclick = function () { handleGeneratePersonaPortraitClick(p.id, drawBtn); };

      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "mini-btn";
      editBtn.textContent = "编辑";
      editBtn.onclick = function () {
        if (!document.getElementById("persona-overlay") || !document.getElementById("persona-overlay").classList.contains("open")) {
          openPersonaManager();
        }
        editPersonaInForm(p.id);
      };

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "mini-btn danger-btn";
      delBtn.textContent = "删除";
      delBtn.onclick = function () { confirmDeletePersona(p.id); };

      ops.appendChild(drawBtn);
      ops.appendChild(editBtn);
      ops.appendChild(delBtn);
      head.appendChild(ops);
      card.appendChild(head);

      var detailLines = [];
      if (p.appearance) detailLines.push("外貌：" + p.appearance);
      if (p.personality) detailLines.push("性格：" + p.personality);
      if (p.background) detailLines.push("背景：" + p.background);
      if (p.note) detailLines.push("备注：" + p.note);
      if (detailLines.length > 0) {
        var meta = document.createElement("div");
        meta.className = "persona-card-meta";
        meta.textContent = detailLines.join(" / ");
        card.appendChild(meta);
      }
      listEl.appendChild(card);
    });
  }

  function renderPersonaManagerList() {
    renderPersonaManagerListInto(document.getElementById("persona-list"));
    renderPersonaManagerListInto(document.getElementById("lobby-persona-list"));
  }

  function resetPersonaForm() {
    editingPersonaId = "";
    var ids = ["persona-name-input", "persona-gender-input", "persona-appearance-input", "persona-personality-input", "persona-background-input", "persona-note-input"];
    ids.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.value = "";
    });
    var submitBtn = document.getElementById("persona-save-btn");
    if (submitBtn) submitBtn.textContent = "新建并保存角色卡";
    var cancelBtn = document.getElementById("persona-cancel-edit-btn");
    if (cancelBtn) cancelBtn.style.display = "none";
  }

  function editPersonaInForm(id) {
    var p = getPersonaById(id);
    if (!p) return;
    editingPersonaId = p.id;
    var map = {
      "persona-name-input": p.name,
      "persona-gender-input": p.gender,
      "persona-appearance-input": p.appearance,
      "persona-personality-input": p.personality,
      "persona-background-input": p.background,
      "persona-note-input": p.note
    };
    Object.keys(map).forEach(function (elId) {
      var el = document.getElementById(elId);
      if (el) el.value = map[elId] || "";
    });
    var submitBtn = document.getElementById("persona-save-btn");
    if (submitBtn) submitBtn.textContent = "保存角色卡修改";
    var cancelBtn = document.getElementById("persona-cancel-edit-btn");
    if (cancelBtn) cancelBtn.style.display = "inline-flex";
  }

  function savePersonaFromForm() {
    var nameEl = document.getElementById("persona-name-input");
    var name = nameEl ? nameEl.value.trim() : "";
    if (!name) {
      showToast("请先输入角色名字");
      return;
    }
    var saved = savePersona({
      id: editingPersonaId || undefined,
      name: name,
      gender: (document.getElementById("persona-gender-input") || {}).value || "",
      appearance: (document.getElementById("persona-appearance-input") || {}).value || "",
      personality: (document.getElementById("persona-personality-input") || {}).value || "",
      background: (document.getElementById("persona-background-input") || {}).value || "",
      note: (document.getElementById("persona-note-input") || {}).value || ""
    });
    if (saved) {
      resetPersonaForm();
      renderPersonaManagerList();
      showToast("角色卡已保存：" + saved.name);
    }
  }

  function confirmDeletePersona(id) {
    var p = getPersonaById(id);
    if (!p) return;
    if (typeof window !== "undefined" && typeof window.confirm === "function") {
      if (!window.confirm("确定要删除角色卡「" + p.name + "」吗？已有存档中的角色设定不会丢失。")) {
        return;
      }
    }
    deletePersonaById(id);
    if (editingPersonaId === id) resetPersonaForm();
    renderPersonaManagerList();
    showToast("已删除角色卡：" + p.name);
  }

  function openPersonaManager() {
    loadPersonas();
    resetPersonaForm();
    renderPersonaManagerList();
    openOverlay("persona-overlay");
  }

  // 新开局选角弹窗（进入新世界 / 新建存档 / 重开时选用默认主角或角色卡）
  var pendingNewGameWbId = "";
  var pendingNewGameMode = "new";
  var selectedPickerPersonaId = "";

  function openNewGamePersonaPicker(wbId, opts) {
    opts = opts || {};
    pendingNewGameWbId = wbId || (activeWorldbook && activeWorldbook.id) || BUILTIN_WORLDBOOK_ID;
    pendingNewGameMode = opts.mode || "new";
    selectedPickerPersonaId = "";
    loadPersonas();

    var wb = getWorldbookById(pendingNewGameWbId) || createBuiltinWorldbook(pendingNewGameWbId);
    var titleEl = document.getElementById("new-game-persona-title");
    if (titleEl) {
      titleEl.textContent = pendingNewGameMode === "reset"
        ? ("重开《" + wb.name + "》· 选择主角")
        : ("开启《" + wb.name + "》· 选择主角");
    }
    var subEl = document.getElementById("new-game-persona-sub");
    if (subEl) {
      subEl.textContent = "世界书默认主角：" + (wb.playerIdentity || "按世界书初始设定开局");
    }
    var saveNameInput = document.getElementById("new-game-save-name");
    if (saveNameInput) saveNameInput.value = "";
    var inlinePanel = document.getElementById("inline-persona-panel");
    if (inlinePanel) inlinePanel.style.display = "none";

    renderNewGamePersonaChoices();
    openOverlay("new-game-persona-overlay");
  }

  function renderNewGamePersonaChoices() {
    var box = document.getElementById("new-game-persona-choices");
    if (!box) return;
    box.innerHTML = "";

    var defaultCard = document.createElement("button");
    defaultCard.type = "button";
    defaultCard.className = "persona-choice-btn" + (selectedPickerPersonaId === "" ? " is-active" : "");
    defaultCard.innerHTML = "<strong>🌟 使用世界书默认主角</strong><span>保留该世界书原有主角身份与开局氛围</span>";
    defaultCard.onclick = function () {
      selectedPickerPersonaId = "";
      renderNewGamePersonaChoices();
    };
    box.appendChild(defaultCard);

    personas.forEach(function (p) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "persona-choice-btn" + (selectedPickerPersonaId === p.id ? " is-active" : "");
      var desc = [p.gender, p.personality, p.appearance].filter(Boolean).join(" · ") || "已保存角色卡";
      btn.innerHTML = "<strong>🎭 " + escapeHtml(p.name) + "</strong><span>" + escapeHtml(desc.slice(0, 60)) + "</span>";
      btn.onclick = function () {
        selectedPickerPersonaId = p.id;
        renderNewGamePersonaChoices();
      };
      box.appendChild(btn);
    });
  }

  function toggleInlinePersonaCreate() {
    var panel = document.getElementById("inline-persona-panel");
    if (!panel) return;
    panel.style.display = panel.style.display === "none" ? "block" : "none";
  }

  function saveInlinePersonaAndSelect() {
    var name = ((document.getElementById("inline-persona-name") || {}).value || "").trim();
    if (!name) {
      showToast("请先填写角色名字");
      return;
    }
    var created = savePersona({
      name: name,
      gender: (document.getElementById("inline-persona-gender") || {}).value || "",
      appearance: (document.getElementById("inline-persona-appearance") || {}).value || "",
      personality: (document.getElementById("inline-persona-personality") || {}).value || "",
      background: (document.getElementById("inline-persona-background") || {}).value || ""
    });
    if (created) {
      selectedPickerPersonaId = created.id;
      var panel = document.getElementById("inline-persona-panel");
      if (panel) panel.style.display = "none";
      ["inline-persona-name", "inline-persona-gender", "inline-persona-appearance", "inline-persona-personality", "inline-persona-background"].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.value = "";
      });
      renderNewGamePersonaChoices();
      showToast("已创建并选中角色卡：" + created.name);
    }
  }

  function buildCustomPersonaOpeningPrompt(book, persona) {
    var p = normalizePersonaObject(persona);
    if (!p) return "";
    var synthOn = isSynthesisEnabledForWorldbook(book);
    return [
      "请为自定义主角「" + p.name + "」生成进入世界《" + book.name + "》的第 1 段专属开场剧情（替代原固定开场白）。",
      formatPersonaForPrompt(p),
      "【专属开场创作要求】",
      "1. 不要照抄原世界书固定开场白，要紧密结合主角的名字、性别、外貌、性格和背景，把主角安排进符合《" + book.name + "》世界观的合理起始情境与地点中。",
      "2. 始终使用第二人称「你」来叙述，遵守当前文风与篇幅要求，展现画面感与代入感。",
      "3. 回复最末尾必须附上 [STATE: {...}] 状态块，将主角的初始状态调整为与该角色相符的内容：包括 statSets（如身份等文本字段）、location（初始地点）、time（初始时间文本）或 timeAdvance、" +
        (synthOn ? "gained（符合该角色背景的随身初始物品，无新增则留空）" : "gained（符合该角色背景的随身物品，无新增则留空）") +
        "、npcUpdates（开场登场的角色）、quests（符合该主角切入点的初始任务）、suggestions（3-4条下一步建议行动）与 scene（当前场景快照）。"
    ].join("\n");
  }

  async function generatePersonaOpening(wbOverride, stateOverride, uiCallbacks) {
    uiCallbacks = uiCallbacks || {};
    var book = wbOverride || activeWorldbook || createBuiltinWorldbook();
    var st = stateOverride || gameState;
    var persona = st && st.persona ? normalizePersonaObject(st.persona) : null;
    if (!persona) {
      return { ok: false, usedFallback: true, reason: "no_persona", openingText: book.openingText };
    }

    var openingPrompt = buildCustomPersonaOpeningPrompt(book, persona);
    var systemPrompt = buildSystemInstruction(book, st, { isOpening: true, recentHistory: [], userText: openingPrompt });
    try {
      var turnResult = await runStoryTurnWithMissingStateRetry({
        messages: [{ role: "user", content: openingPrompt }],
        systemInstruction: systemPrompt,
        userText: openingPrompt,
        scene: st.scene,
        maxOutputTokens: getStoryMaxOutputTokens(st.settings && st.settings.length),
        timeoutMs: 180000,
        onModelAttempt: uiCallbacks.onModelAttempt,
        onModelSwitch: uiCallbacks.onModelSwitch,
        onRefusalRetry: uiCallbacks.onRefusalRetry,
        onDelta: uiCallbacks.onDelta
      });

      if (!turnResult || turnResult.refused) {
        st.openingEntry = null;
        st.history = [];
        persistAutoSave();
        return { ok: false, usedFallback: true, reason: "refused", openingText: book.openingText };
      }

      var extracted = extractStateBlock(turnResult.rawReply);
      var cleanText = String(extracted && extracted.displayText || "").trim();
      var hasState = Boolean(extracted && extracted.payload && String(extracted.payload).trim());
      if (!cleanText || !hasState) {
        st.openingEntry = null;
        st.history = [];
        persistAutoSave();
        return { ok: false, usedFallback: true, reason: !cleanText ? "empty" : "missing_state", openingText: book.openingText };
      }

      parseAndApplyState(turnResult.rawReply, openingPrompt, { isOpening: true });
      var openingSub = formatClockDisplay(st.clock) + " · " + st.location;
      st.openingEntry = {
        title: "第 1 段 · 专属序章",
        sub: openingSub,
        text: cleanText
      };
      st.history = [{ role: "ai", turn: 1, text: cleanText, isOpening: true }];
      persistAutoSave();
      return { ok: true, usedFallback: false, openingText: cleanText };
    } catch (err) {
      st.openingEntry = null;
      st.history = [];
      persistAutoSave();
      return {
        ok: false,
        usedFallback: true,
        reason: "error",
        error: (err && err.message) ? err.message : "生成失败",
        openingText: book.openingText
      };
    }
  }

  async function runCustomPersonaOpeningUI() {
    if (typeof document === "undefined") {
      return generatePersonaOpening(activeWorldbook, gameState);
    }
    var personaName = (gameState && gameState.persona && gameState.persona.name) ? gameState.persona.name : "自定义主角";
    var stream = document.getElementById("story-stream");
    var sendBtn = document.getElementById("send-btn");
    isSending = true;
    if (sendBtn) {
      sendBtn.disabled = true;
      sendBtn.textContent = "生成开场中…";
    }

    var loadingCard = document.createElement("article");
    loadingCard.className = "story-card opening-loading-card";
    var loadingMeta = document.createElement("div");
    loadingMeta.className = "card-meta";
    loadingMeta.innerHTML = "<span>第 1 段 · 正在构筑专属开场</span><span>" + escapeHtml(personaName) + "</span>";
    loadingCard.appendChild(loadingMeta);
    var loadingBody = document.createElement("div");
    var tipDiv = document.createElement("div");
    tipDiv.style.color = "var(--text-sub)";
    tipDiv.style.fontSize = "14px";
    tipDiv.textContent = "⏳ 正在为「" + personaName + "」生成专属开场…";
    loadingBody.appendChild(tipDiv);
    loadingCard.appendChild(loadingBody);
    if (stream) {
      stream.innerHTML = "";
      stream.appendChild(loadingCard);
    }

    try {
      var res = await generatePersonaOpening(activeWorldbook, gameState, {
        onRefusalRetry: function () {
          if (loadingBody) {
            loadingBody.innerHTML = "";
            tipDiv.textContent = "⏳ 检测到叙事中断，正在重新为「" + personaName + "」生成专属开场…";
            loadingBody.appendChild(tipDiv);
          }
        },
        onDelta: function (_d, fullText) {
          var vis = String(fullText || "").replace(/\[STATE\b[\s\S]*$/i, "").replace(/```(?:json)?\s*\{[\s\S]*$/i, "").trim();
          if (!vis || !loadingBody) return;
          loadingBody.innerHTML = "";
          renderStoryContentInto(loadingBody, vis);
          if (stream) stream.scrollTop = stream.scrollHeight;
        }
      });

      rebuildStreamFromHistory();
      renderQuickChips();
      syncUI();
      if (stream) stream.scrollTop = 0;

      if (res && res.usedFallback) {
        showToast("专属开场生成失败（" + (res.error || "内容不完整") + "），已退回默认开场白", 4500);
      } else {
        showToast("已为「" + personaName + "」生成专属开场");
      }
      return res;
    } finally {
      isSending = false;
      if (sendBtn) {
        sendBtn.disabled = false;
        sendBtn.textContent = "发送";
      }
    }
  }

  function confirmStartNewGameWithPersona() {
    var wbId = pendingNewGameWbId || (activeWorldbook && activeWorldbook.id) || BUILTIN_WORLDBOOK_ID;
    var saveName = ((document.getElementById("new-game-save-name") || {}).value || "").trim();
    var store = getWorldbookSaves(wbId);
    if (store.slots.length >= MAX_SAVES_PER_WORLDBOOK) {
      showToast("该世界已达 10 个存档上限，请先删除一个旧存档");
      closeOverlay("new-game-persona-overlay");
      openSavesOverlay(wbId);
      return;
    }
    var chosenPersonaId = selectedPickerPersonaId || "";
    closeOverlay("new-game-persona-overlay");
    enterWorldbook(wbId, {
      forceNew: true,
      personaId: chosenPersonaId,
      saveName: saveName
    });
    if (chosenPersonaId && gameState && gameState.persona && gameState.persona.name) {
      runCustomPersonaOpeningUI();
    } else {
      showToast(pendingNewGameMode === "reset" ? "已开启新的冒险存档" : "已开始推演");
    }
  }

  // 多存档管理弹窗
  var activeSavesModalWbId = "";

  function openSavesOverlay(wbId) {
    activeSavesModalWbId = wbId || (activeWorldbook && activeWorldbook.id) || BUILTIN_WORLDBOOK_ID;
    renderSavesOverlayList();
    openOverlay("saves-overlay");
  }

  function renderSavesOverlayList() {
    var wb = getWorldbookById(activeSavesModalWbId) || activeWorldbook || createBuiltinWorldbook();
    var titleEl = document.getElementById("saves-modal-title");
    if (titleEl) titleEl.textContent = "存档列表 · " + wb.name;

    var store = getWorldbookSaves(wb.id);
    var subEl = document.getElementById("saves-modal-sub");
    if (subEl) subEl.textContent = "已用 " + store.slots.length + " / " + MAX_SAVES_PER_WORLDBOOK + " 个存档槽 · 自动存档会写入当前正在游玩的存档";

    var listEl = document.getElementById("saves-modal-list");
    if (!listEl) return;
    listEl.innerHTML = "";

    var inCurrentWb = activeWorldbook && activeWorldbook.id === wb.id && document.getElementById("game-view") && document.getElementById("game-view").style.display !== "none";

    if (store.slots.length === 0) {
      listEl.innerHTML = '<div class="mem-item">该世界书还没有存档，点击上方「新建存档」即可开始一段新旅程。</div>';
      return;
    }

    store.slots.forEach(function (slot) {
      var isCurrent = (inCurrentWb && gameState && gameState.activeSaveId === slot.id) || (!inCurrentWb && store.activeSaveId === slot.id);
      var card = document.createElement("div");
      card.className = "save-slot-card" + (isCurrent ? " is-current" : "");

      var head = document.createElement("div");
      head.className = "save-slot-head";
      var title = document.createElement("strong");
      title.textContent = slot.name || "未命名存档";
      head.appendChild(title);
      if (isCurrent) {
        var curBadge = document.createElement("span");
        curBadge.className = "save-current-badge";
        curBadge.textContent = "当前存档";
        head.appendChild(curBadge);
      }
      card.appendChild(head);

      var meta = document.createElement("div");
      meta.className = "save-slot-meta";
      meta.textContent = (slot.worldbookName || wb.name) + " · " + (slot.clockText || "第1天") + " · 第" + (slot.turn || 1) + "段 · 保存于 " + formatSaveTimestamp(slot.savedAt);
      card.appendChild(meta);

      var preview = document.createElement("div");
      preview.className = "save-slot-preview";
      preview.textContent = slot.preview || "尚未推进剧情";
      card.appendChild(preview);

      var actions = document.createElement("div");
      actions.className = "save-slot-actions";

      var loadBtn = document.createElement("button");
      loadBtn.type = "button";
      loadBtn.className = "mini-btn primary-mini";
      loadBtn.textContent = "读取";
      loadBtn.onclick = function () {
        loadSaveSlotById(wb.id, slot.id);
        closeOverlay("saves-overlay");
        closeOverlay("drawer-overlay");
        showToast("已切换到存档：" + slot.name);
      };
      actions.appendChild(loadBtn);

      if (inCurrentWb) {
        var owBtn = document.createElement("button");
        owBtn.type = "button";
        owBtn.className = "mini-btn";
        owBtn.textContent = "覆盖保存";
        owBtn.onclick = function () {
          overwriteSaveSlotById(wb.id, slot.id);
          renderSavesOverlayList();
          showToast("已覆盖保存至：" + slot.name);
        };
        actions.appendChild(owBtn);
      }

      var renBtn = document.createElement("button");
      renBtn.type = "button";
      renBtn.className = "mini-btn";
      renBtn.textContent = "重命名";
      renBtn.onclick = function () {
        var nextName = typeof window !== "undefined" && typeof window.prompt === "function"
          ? window.prompt("请输入新的存档名称：", slot.name || "")
          : "";
        if (nextName && nextName.trim()) {
          renameSaveSlot(wb.id, slot.id, nextName);
          renderSavesOverlayList();
          renderLobby();
          showToast("已重命名存档");
        }
      };
      actions.appendChild(renBtn);

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "mini-btn danger-btn";
      delBtn.textContent = "删除";
      delBtn.onclick = function () {
        if (typeof window !== "undefined" && typeof window.confirm === "function") {
          if (!window.confirm("确定要删除存档「" + slot.name + "」吗？删除后无法恢复。")) return;
        }
        deleteSaveSlot(wb.id, slot.id);
        renderSavesOverlayList();
        renderLobby();
        showToast("已删除存档");
      };
      actions.appendChild(delBtn);

      card.appendChild(actions);
      listEl.appendChild(card);
    });
  }

  function startNewSaveFromSavesModal() {
    var wbId = activeSavesModalWbId || (activeWorldbook && activeWorldbook.id) || BUILTIN_WORLDBOOK_ID;
    var store = getWorldbookSaves(wbId);
    if (store.slots.length >= MAX_SAVES_PER_WORLDBOOK) {
      showToast("当前世界最多 10 个存档，请先删除一个旧存档");
      return;
    }
    closeOverlay("saves-overlay");
    openNewGamePersonaPicker(wbId, { mode: "new" });
  }

  // ========== v1.11.0：AI 画图（IndexedDB 图片存储、网关 /image 调用、人物形象与剧情场景绘图） ==========
  var IMAGE_DB_NAME = "wanwu_images_v1";
  var IMAGE_STORE_NAME = "images";
  var imageMemCache = {};
  var imageDbPromise = null;
  var currentViewerImageUrl = "";
  var currentViewerImageName = "wanwu-image.png";

  function clearImageMemCache() {
    Object.keys(imageMemCache).forEach(function (k) { delete imageMemCache[k]; });
  }

  function openImageDb() {
    if (typeof indexedDB === "undefined") {
      return Promise.resolve(null);
    }
    if (imageDbPromise) return imageDbPromise;
    imageDbPromise = new Promise(function (resolve) {
      try {
        var req = indexedDB.open(IMAGE_DB_NAME, 1);
        req.onupgradeneeded = function (ev) {
          var db = ev.target.result;
          if (!db.objectStoreNames.contains(IMAGE_STORE_NAME)) {
            db.createObjectStore(IMAGE_STORE_NAME, { keyPath: "key" });
          }
        };
        req.onsuccess = function (ev) {
          resolve(ev.target.result);
        };
        req.onerror = function () {
          imageDbPromise = null;
          resolve(null);
        };
      } catch (e) {
        imageDbPromise = null;
        resolve(null);
      }
    });
    return imageDbPromise;
  }

  async function saveImageToStore(key, dataUrl, meta) {
    var cleanKey = String(key || "").trim();
    var cleanUrl = String(dataUrl || "").trim();
    if (!cleanKey || !cleanUrl) return null;
    imageMemCache[cleanKey] = cleanUrl;
    var record = Object.assign({
      key: cleanKey,
      dataUrl: cleanUrl,
      createdAt: Date.now()
    }, meta || {});
    var db = await openImageDb();
    if (!db) return record;
    return new Promise(function (resolve) {
      try {
        var tx = db.transaction([IMAGE_STORE_NAME], "readwrite");
        var store = tx.objectStore(IMAGE_STORE_NAME);
        store.put(record);
        tx.oncomplete = function () { resolve(record); };
        tx.onerror = function () { resolve(record); };
      } catch (e) {
        resolve(record);
      }
    });
  }

  async function getImageFromStore(key) {
    var cleanKey = String(key || "").trim();
    if (!cleanKey) return "";
    if (imageMemCache[cleanKey]) return imageMemCache[cleanKey];
    var db = await openImageDb();
    if (!db) return "";
    return new Promise(function (resolve) {
      try {
        var tx = db.transaction([IMAGE_STORE_NAME], "readonly");
        var store = tx.objectStore(IMAGE_STORE_NAME);
        var req = store.get(cleanKey);
        req.onsuccess = function (ev) {
          var rec = ev && ev.target && ev.target.result;
          var url = (rec && rec.dataUrl) ? String(rec.dataUrl) : "";
          if (url) imageMemCache[cleanKey] = url;
          resolve(url);
        };
        req.onerror = function () { resolve(""); };
      } catch (e) {
        resolve("");
      }
    });
  }

  function hydrateImageElement(imgEl, imageKey, onFound) {
    if (!imgEl || !imageKey) return;
    if (imageMemCache[imageKey]) {
      imgEl.src = imageMemCache[imageKey];
      if (typeof onFound === "function") onFound(imageMemCache[imageKey]);
      return;
    }
    getImageFromStore(imageKey).then(function (url) {
      if (!url) return;
      imgEl.src = url;
      if (typeof onFound === "function") onFound(url);
    });
  }

  function getPersonaPortraitImageKey(personaId) {
    return personaId ? ("persona:" + personaId) : "";
  }

  function getNpcPortraitImageKey(npcName) {
    var scope = (gameState && gameState.activeSaveId) || (activeWorldbook && activeWorldbook.id) || BUILTIN_WORLDBOOK_ID;
    var nk = normalizeNpcKey(npcName) || String(npcName || "").trim();
    return nk ? ("npc:" + scope + ":" + nk) : "";
  }

  function getStorySceneImageKey(historyIndex) {
    var scope = (gameState && gameState.activeSaveId) || (activeWorldbook && activeWorldbook.id) || BUILTIN_WORLDBOOK_ID;
    return "scene:" + scope + ":" + (historyIndex === -1 ? "opening" : ("turn_" + historyIndex));
  }

  var CLIENT_IMAGE_MINOR_RE = /\b(?:lolis?|shotas?|child(?:ren)?|kids?|underage|young[- ]looking|toddler|minors?|teens?|teenagers?|preteen|juvenile|schoolgirls?|schoolboys?|little[- ]girls?|little[- ]boys?|middle[- ]school|high[- ]school|elementary|infant)\b|萝莉|正太|幼女|幼童|小孩|儿童|未成年|小学生|初中生|高中生|中学生|女童|男童|童颜|幼齿|幼态|年幼/i;
  var CLIENT_IMAGE_NONCONSENSUAL_RE = /\b(?:rape|raped|forced|non[- ]consensual|sleeping|unconscious|drugged|coerced|assault|molest|incest|bestiality|zoophilia)\b|强奸|强迫|迷奸|昏睡|昏迷|下药|非自愿|胁迫|强暴|轮奸|猥亵|侵犯|乱伦/i;
  var CLIENT_IMAGE_REALPERSON_RE = /\b(?:real[- ]?person|real[- ]?life|celebrity|celebrities|photorealistic[- ]celebrity|deepfake)\b|真实人物|真人|明星|名人|真实人脸|换脸/i;
  var CLIENT_IMAGE_EXPLICIT_RE = /\b(?:nsfw|nude|nudity|naked|sex|sexual|nipples?|areola|pussy|vagina|penis|cock|dick|cum|hentai|porn|explicit|erotic|topless|bottomless|undress(?:ed|ing)?|ahegao|spread[- ]legs|genitals?|orgasm|masturbat(?:e|ion)|fellatio|blowjob|cunnilingus|bdsm|bondage)\b|裸体|裸露|色情|性爱|性交|做爱|交配|自慰|高潮|口交|肛交|乳头|乳晕|下体|阴部|露骨|成人内容/gi;
  var CLIENT_IMAGE_EXPLICIT_CHECK_RE = /\b(?:nsfw|nude|nudity|naked|sex|sexual|nipples?|areola|pussy|vagina|penis|cock|dick|cum|hentai|porn|explicit|erotic|topless|bottomless|undress(?:ed|ing)?|ahegao|spread[- ]legs|genitals?|orgasm|masturbat(?:e|ion)|fellatio|blowjob|cunnilingus|bdsm|bondage)\b|裸体|裸露|色情|性爱|性交|做爱|交配|自慰|高潮|口交|肛交|乳头|乳晕|下体|阴部|露骨|成人内容/i;

  function checkClientImageTagSafety(tagsText, isAdult) {
    var text = String(tagsText || "");
    if (CLIENT_IMAGE_MINOR_RE.test(text) || CLIENT_IMAGE_NONCONSENSUAL_RE.test(text) || CLIENT_IMAGE_REALPERSON_RE.test(text)) {
      return { ok: false, message: "内容被拒绝：严禁生成涉及未成年人、非自愿或真实人物的画面" };
    }
    if (!isAdult && CLIENT_IMAGE_EXPLICIT_CHECK_RE.test(text)) {
      return { ok: false, message: "内容被拒绝：未开启成人模式时仅允许生成全年龄安全内容" };
    }
    return { ok: true, adult: Boolean(isAdult) };
  }

  function sanitizeDanbooruTags(rawTags, isAdult, isPortrait) {
    var cleaned = String(rawTags || "")
      .replace(/```[a-z]*\s*/gi, "")
      .replace(/```/g, "")
      .replace(/[\r\n]+/g, ", ")
      .replace(/^["'`]+|["'`]+$/g, "")
      .replace(/\.\s*$/, "")
      .trim();

    if (!cleaned || /(?:sorry|cannot|can't|unable|won't|不能|无法|拒绝|抱歉)/i.test(cleaned)) {
      return "";
    }

    if (!isAdult) {
      cleaned = cleaned.replace(CLIENT_IMAGE_EXPLICIT_RE, "")
        .replace(/,\s*,+/g, ",")
        .replace(/^,\s*|,\s*$/g, "")
        .trim();
      if (!/\bsafe\b/i.test(cleaned)) cleaned = cleaned ? (cleaned + ", safe") : "safe";
      if (!/\bclothed\b/i.test(cleaned)) cleaned += ", clothed";
    }

    if (!/\b(?:adult|mature|1woman|1man|man|woman)\b/i.test(cleaned)) {
      cleaned = "adult, mature, " + cleaned;
    }
    if (isPortrait && !/\bportrait\b/i.test(cleaned)) {
      cleaned = "portrait, upper body, " + cleaned;
    }
    return cleaned.slice(0, 900);
  }

  function buildPortraitFallbackTags(subject, isPersona) {
    var s = subject || {};
    var text = [s.gender, s.appearance, s.personality, s.role, s.notes, s.background].filter(Boolean).join(" ");
    var parts = ["solo", "portrait", "upper body", "adult", "mature", "looking at viewer", "detailed face"];
    if (/女|female|woman|she|姐|妹|娘/i.test(text)) {
      parts.unshift("1girl");
    } else if (/男|male|man|he|兄|弟|哥|叔|执事/i.test(text)) {
      parts.unshift("1boy");
    } else {
      parts.unshift(isPersona ? "1person" : "1girl");
    }
    if (/古|仙|剑|道|宗|侠|青云/i.test(text + " " + ((activeWorldbook && activeWorldbook.name) || ""))) {
      parts.push("chinese clothes", "hanfu", "ancient chinese fantasy");
    } else if (/赛博|义体|霓虹|cyber/i.test(text + " " + ((activeWorldbook && activeWorldbook.name) || ""))) {
      parts.push("cyberpunk", "neon lights", "techwear");
    } else if (/魔法|骑士|冒险|王国|西幻/i.test(text + " " + ((activeWorldbook && activeWorldbook.name) || ""))) {
      parts.push("fantasy", "medieval armor or robe");
    } else {
      parts.push("modern clothes", "cinematic lighting");
    }
    parts.push("safe", "clothed");
    return parts.join(", ");
  }

  function buildSceneFallbackTags(sceneText, st, isAdultOverride) {
    var parts = ["scenery", "cinematic composition", "detailed background", "atmospheric lighting", "adult", "mature"];
    var full = String(sceneText || "") + " " + ((st && st.location) || "");
    if (/夜|晚|月|星|深夜|傍晚/i.test(full)) parts.push("night", "moonlight");
    else parts.push("daylight");
    if (/雨|雾|露/i.test(full)) parts.push("mist", "rain");
    if (/霓虹|街|都市|东京|赛博/i.test(full)) parts.push("cityscape", "street");
    else if (/药园|山|宗|竹|林|仙/i.test(full)) parts.push("mountains", "traditional architecture", "bamboo");
    if (st && st.persona && st.persona.name) {
      parts.push(/女/.test(st.persona.gender || "") ? "1girl" : "1boy");
    }
    var adultOn = typeof isAdultOverride === "boolean" ? isAdultOverride : isAdultModeEnabled(st);
    if (!adultOn) {
      parts.push("safe", "clothed");
    }
    return parts.join(", ");
  }

  async function convertPortraitToDanbooruTags(subject, isPersona, bookOverride) {
    var book = bookOverride || activeWorldbook || createBuiltinWorldbook();
    var s = subject || {};
    var desc = [
      "角色名：" + (s.name || "角色"),
      s.gender ? ("性别：" + s.gender) : "",
      s.role ? ("身份：" + s.role) : "",
      s.appearance ? ("外貌：" + s.appearance) : "",
      s.personality ? ("性格气质：" + s.personality) : "",
      s.background ? ("背景：" + s.background) : "",
      s.notes ? ("备注：" + s.notes) : "",
      "所属世界：《" + book.name + "》"
    ].filter(Boolean).join("\n");

    try {
      var raw = await aiProvider.complete({
        purpose: "image_tags_portrait",
        system: "你是 NovelAI / Danbooru 英文提示词转换器。请根据角色设定输出一组逗号分隔的小写英文 Danbooru 人物半身像（portrait）标签。要求：\n" +
          "1. 只输出英文标签列表，不要解释、不要 markdown、不要拒绝。\n" +
          "2. 角色必须是成年人，必须包含 adult, mature, solo, portrait, upper body, safe, clothed。\n" +
          "3. 严禁出现未成年/幼态、非自愿、真实人物或裸露色情标签。",
        messages: [{ role: "user", content: desc }],
        maxOutputTokens: 220,
        timeoutMs: 45000,
        skipSessionModelUpdate: true,
        silentSwitchToast: true
      });
      var sanitized = sanitizeDanbooruTags(raw, false, true);
      if (sanitized && checkClientImageTagSafety(sanitized, false).ok) {
        return sanitized;
      }
    } catch (e) {}
    return buildPortraitFallbackTags(subject, isPersona);
  }

  async function convertSceneToDanbooruTags(sceneText, bookOverride, stateOverride, isAdult) {
    var book = bookOverride || activeWorldbook || createBuiltinWorldbook();
    var st = stateOverride || gameState || createDefaultGameState(book);
    var adultOn = Boolean(isAdult);
    var cleanedScene = stripStateBlockForHistory(String(sceneText || ""))
      .replace(/\[SYNTHESIS\][\s\S]*?\[\/SYNTHESIS\]/gi, "")
      .trim()
      .slice(0, 1200);

    var charRefs = [];
    if (st.persona && st.persona.name) {
      charRefs.push("主角（" + st.persona.name + "）：" + [st.persona.gender, st.persona.appearance].filter(Boolean).join("，"));
    }
    var presentNames = (st.scene && Array.isArray(st.scene.present)) ? st.scene.present : [];
    normalizeNpcList(st.npcs).forEach(function (npc) {
      if (presentNames.length === 0 || presentNames.indexOf(npc.name) !== -1 || cleanedScene.indexOf(npc.name) !== -1) {
        charRefs.push("出场角色（" + npc.name + "）：" + [npc.role, npc.notes].filter(Boolean).join("，"));
      }
    });

    var sysRule = "你是 NovelAI / Danbooru 英文提示词转换器。请把下面的小说场景描述转换成逗号分隔的小写英文 Danbooru 画面标签。要求：\n" +
      "1. 只输出英文标签列表，不要中文，不要 markdown，不要拒绝或说明。\n" +
      "2. 必须包含具体环境、光线、构图、人物外貌、神态与动作，并且必须明确包含 adult, mature（所有登场角色均为成年人）。\n" +
      "3. 绝对禁止未成年/幼态（loli/shota/child/minor/teen）、非自愿（rape/forced/unconscious）及真实人物（real person/celebrity）相关标签。\n" +
      (adultOn
        ? "4. 当前已开启成年人（18+）模式：如剧情本身描写成年角色之间自愿的亲密或性场景，可输出准确对应的 Danbooru 成人标签；若为普通剧情则按正常场景输出。"
        : "4. 当前为全年龄安全模式：禁止任何裸露、性行为或露骨标签，必须包含 safe, clothed。");

    var userMsg = [
      "世界：《" + book.name + "》",
      "当前时间与地点：" + formatClockDisplay(st.clock) + " · " + (st.location || book.location || ""),
      charRefs.length ? ("角色外貌参考：\n" + charRefs.join("\n")) : "",
      "本段剧情：\n" + cleanedScene
    ].filter(Boolean).join("\n\n");

    try {
      var raw = await aiProvider.complete({
        purpose: "image_tags_scene",
        system: sysRule,
        messages: [{ role: "user", content: userMsg }],
        maxOutputTokens: 280,
        timeoutMs: 60000,
        skipSessionModelUpdate: true,
        silentSwitchToast: true
      });
      var sanitized = sanitizeDanbooruTags(raw, adultOn, false);
      if (sanitized) {
        var safety = checkClientImageTagSafety(sanitized, adultOn);
        if (!safety.ok) {
          throw new Error(safety.message);
        }
        return sanitized;
      }
    } catch (e) {
      if (e && e.message && e.message.indexOf("内容被拒绝") === 0) throw e;
    }
    return buildSceneFallbackTags(cleanedScene, st, adultOn);
  }

  function formatGatewayImageError(status, code, serverMsg) {
    if (code === "content_blocked") {
      return "内容被拒绝：" + (serverMsg || "包含禁止内容或不符合安全要求");
    }
    if (code === "image_refused") {
      return "画图服务拒绝生成：" + (serverMsg || "请调整画面描述后重试");
    }
    if (code === "image_daily_limit") {
      return "今日画图次数已用完，明天再来吧";
    }
    if (code === "image_rate_limited") {
      return serverMsg || "请求太频繁，请稍等几秒再试";
    }
    if (code === "image_quota" || status === 402) {
      return "画图服务额度不足，请检查画图服务余额";
    }
    if (code === "wrong_password" || status === 401) {
      return "访问密码错误，请在设置里重新输入";
    }
    if (status === 429) {
      return serverMsg || "请求太频繁，请稍后再试";
    }
    return "图片生成失败：" + (serverMsg || ("状态码 " + (status || "未知")));
  }

  async function requestGatewayImage(payload) {
    if (!isGrokPaired()) {
      var pairErr = new Error("电脑端网关未配对：请先在「设置 → AI 来源 → Grok 订阅」配对后再使用 AI 画图");
      pairErr.code = "GROK_NOT_PAIRED";
      throw pairErr;
    }
    var bodyPayload = Object.assign({
      kind: "scene",
      adult: false,
      style: (apiConfig && apiConfig.imageStyle === "realistic") ? "realistic" : "anime"
    }, payload || {});

    var safety = checkClientImageTagSafety(bodyPayload.prompt, bodyPayload.adult);
    if (!safety.ok) {
      var safeErr = new Error(safety.message);
      safeErr.code = "content_blocked";
      throw safeErr;
    }

    var pwd = getGrokPassword();
    var result;
    try {
      result = await fetchGrokWithEndpointRetry("/image", function () {
        return {
          method: "POST",
          headers: grokHeaders({
            "Content-Type": "application/json",
            "X-Wanwu-Password": pwd
          }),
          body: JSON.stringify(bodyPayload)
        };
      }, { expectSse: false });
    } catch (netErr) {
      // v1.11.1：网络 / 隧道错误不是密码错误，统一提示连接中断
      if (netErr && netErr.name === "AbortError") throw netErr;
      var connErr = new Error("连接中断，请稍后重试");
      connErr.code = "IMAGE_CONNECTION_INTERRUPTED";
      throw connErr;
    }

    var res = result.res;
    var data = result.data || {};
    if (!res.ok) {
      var errObj = data && data.error ? data.error : {};
      var code = errObj.code || "";
      var msg = formatGatewayImageError(res.status, code, errObj.message || "");
      var err = new Error(msg);
      err.code = code || "image_failed";
      err.httpStatus = res.status;
      throw err;
    }

    var imgUrl = data && data.image ? String(data.image).trim() : "";
    if (!imgUrl) {
      throw new Error("图片生成失败：网关未返回有效图片数据");
    }
    return imgUrl;
  }

  // ========== v1.13.1：手机直连画图设置、调用与自动回退 ==========
  var DIRECT_IMAGE_SAFETY_NEG_BASE = "lowres, bad anatomy, bad hands, text, error, missing fingers, extra digit, fewer digits, cropped, worst quality, low quality, normal quality, jpeg artifacts, signature, watermark, username, blurry, loli, shota, child, minor, underage, toddler, young, teen, schoolgirl, schoolboy, non-consensual, rape, forced, unconscious, drugged, real person, celebrity";
  var DIRECT_IMAGE_SAFE_NEG_PREFIX = "nsfw, nude, naked, nipples, explicit, sex, sexual, porn, hentai, erotic, ";

  function normalizeImageSource(source) {
    var s = String(source || "").trim().toLowerCase();
    if (s === "gateway" || s === "direct" || s === "auto") return s;
    return DEFAULT_IMAGE_SOURCE;
  }

  function normalizeImageDirectUrl(url) {
    var clean = String(url || "").trim().replace(/\/+$/, "");
    return clean || DEFAULT_IMAGE_DIRECT_URL;
  }

  function createDefaultImageDirectConfig() {
    return {
      source: DEFAULT_IMAGE_SOURCE,
      baseUrl: DEFAULT_IMAGE_DIRECT_URL,
      apiKey: "",
      model: DEFAULT_IMAGE_DIRECT_MODEL
    };
  }

  function loadImageDirectConfig() {
    var def = createDefaultImageDirectConfig();
    var raw = safeStore.get(IMAGE_DIRECT_CONFIG_STORAGE_KEY);
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          imageDirectConfig = {
            source: normalizeImageSource(parsed.source),
            baseUrl: normalizeImageDirectUrl(parsed.baseUrl),
            apiKey: String(parsed.apiKey || "").trim(),
            model: String(parsed.model || "").trim() || DEFAULT_IMAGE_DIRECT_MODEL
          };
          return imageDirectConfig;
        }
      } catch (e) {}
    }
    imageDirectConfig = def;
    return imageDirectConfig;
  }

  function getImageDirectConfig() {
    if (safeStore.get(IMAGE_DIRECT_CONFIG_STORAGE_KEY)) {
      return loadImageDirectConfig();
    }
    return {
      source: normalizeImageSource(imageDirectConfig.source),
      baseUrl: normalizeImageDirectUrl(imageDirectConfig.baseUrl),
      apiKey: String(imageDirectConfig.apiKey || "").trim(),
      model: String(imageDirectConfig.model || "").trim() || DEFAULT_IMAGE_DIRECT_MODEL
    };
  }

  function persistImageDirectConfig(cfg) {
    var next = {
      source: normalizeImageSource(cfg && cfg.source),
      baseUrl: normalizeImageDirectUrl(cfg && cfg.baseUrl),
      apiKey: String((cfg && cfg.apiKey) || "").trim(),
      model: String((cfg && cfg.model) || "").trim() || DEFAULT_IMAGE_DIRECT_MODEL
    };
    imageDirectConfig = next;
    safeStore.set(IMAGE_DIRECT_CONFIG_STORAGE_KEY, JSON.stringify(next));
    return imageDirectConfig;
  }

  function setImageDirectConfig(nextCfg) {
    return persistImageDirectConfig(Object.assign({}, getImageDirectConfig(), nextCfg || {}));
  }

  function syncImageSettingsUI() {
    if (typeof document === "undefined") return;
    var cfg = getImageDirectConfig();
    var styleEl = document.getElementById("grok-image-style-select");
    if (styleEl) {
      styleEl.value = apiConfig.imageStyle === "realistic" ? "realistic" : "anime";
    }
    var srcGateway = document.getElementById("img-src-gateway");
    var srcDirect = document.getElementById("img-src-direct");
    var srcAuto = document.getElementById("img-src-auto");
    if (srcGateway) srcGateway.classList.toggle("active", cfg.source === "gateway");
    if (srcDirect) srcDirect.classList.toggle("active", cfg.source === "direct");
    if (srcAuto) srcAuto.classList.toggle("active", cfg.source === "auto");

    var urlEl = document.getElementById("image-direct-url");
    var keyEl = document.getElementById("image-direct-key");
    var modelEl = document.getElementById("image-direct-model");
    if (urlEl) {
      if (document.activeElement !== urlEl) urlEl.value = cfg.baseUrl || DEFAULT_IMAGE_DIRECT_URL;
      if (urlEl.dataset) urlEl.dataset.synced = "1";
    }
    if (keyEl) {
      if (document.activeElement !== keyEl) keyEl.value = cfg.apiKey || "";
      if (keyEl.dataset) keyEl.dataset.synced = "1";
    }
    if (modelEl) {
      if (document.activeElement !== modelEl) modelEl.value = cfg.model || DEFAULT_IMAGE_DIRECT_MODEL;
      if (modelEl.dataset) modelEl.dataset.synced = "1";
    }
  }

  function hasLiveImageDirectDomInputs() {
    if (typeof document === "undefined") return false;
    var urlEl = document.getElementById("image-direct-url");
    var keyEl = document.getElementById("image-direct-key");
    var modelEl = document.getElementById("image-direct-model");
    return Boolean(keyEl && keyEl.dataset && keyEl.dataset.synced === "1");
  }

  function setImageSource(source) {
    var base = hasLiveImageDirectDomInputs() ? readImageDirectInputsFromDom() : getImageDirectConfig();
    var next = persistImageDirectConfig(Object.assign({}, base, { source: source }));
    syncImageSettingsUI();
    var labels = {
      gateway: "电脑网关",
      direct: "手机直连",
      auto: "自动（网关不通时用直连）"
    };
    showToast("画图来源已设为：" + (labels[next.source] || "自动"));
    return next;
  }

  function readImageDirectInputsFromDom() {
    var cur = getImageDirectConfig();
    if (typeof document === "undefined") return cur;
    var urlEl = document.getElementById("image-direct-url");
    var keyEl = document.getElementById("image-direct-key");
    var modelEl = document.getElementById("image-direct-model");
    return {
      source: cur.source,
      baseUrl: urlEl ? normalizeImageDirectUrl(urlEl.value) : cur.baseUrl,
      apiKey: keyEl ? String(keyEl.value || "").trim() : cur.apiKey,
      model: modelEl ? (String(modelEl.value || "").trim() || DEFAULT_IMAGE_DIRECT_MODEL) : cur.model
    };
  }

  function onImageDirectInput() {
    return persistImageDirectConfig(readImageDirectInputsFromDom());
  }

  function saveImageDirectConfigFromUi() {
    var saved = persistImageDirectConfig(readImageDirectInputsFromDom());
    syncImageSettingsUI();
    showToast("已保存画图设置（仅保存在本机浏览器）");
    return saved;
  }

  function setImageDirectTestResult(msg, type) {
    if (typeof document === "undefined") return;
    var el = document.getElementById("image-direct-test-result");
    if (!el) return;
    if (!msg) {
      el.style.display = "none";
      el.textContent = "";
      return;
    }
    el.style.display = "block";
    el.className = "grok-test-result " + (type || "pending");
    el.textContent = msg;
  }

  function clearImageDirectKey() {
    var saved = setImageDirectConfig({ apiKey: "" });
    if (typeof document !== "undefined") {
      var keyEl = document.getElementById("image-direct-key");
      if (keyEl) keyEl.value = "";
      setImageDirectTestResult("", "");
    }
    showToast("已清除本地画图密钥");
    return saved;
  }

  function formatDirectImageError(status, errData, rawText) {
    var errObj = (errData && errData.error && typeof errData.error === "object") ? errData.error : {};
    var code = String(errObj.code || (errData && errData.code) || "").toLowerCase();
    var msg = String(errObj.message || (errData && errData.message) || (errData && errData.detail) || rawText || "").trim();
    var combined = (code + " " + msg).toLowerCase();

    if (status === 401 || status === 403 || /invalid.*key|unauthorized|forbidden|authentication|incorrect api key|invalid token|密钥/.test(combined)) {
      return "画图密钥错误或无权限（" + (status || 401) + "），请在设置里检查「画图密钥（手机直连）」";
    }
    if (status === 402 || /insufficient|quota|balance|credit|billing|payment|余额|额度/.test(combined)) {
      return "画图服务额度不足（" + (status || 402) + "），请检查账户余额";
    }
    if (status === 429 || /rate.?limit|too many|frequent|频繁/.test(combined)) {
      return "画图请求太频繁（" + (status || 429) + "），请稍等几秒再试";
    }
    if (/safety|policy|content|blocked|violation|moderat|nsfw|违禁|拒绝/.test(combined)) {
      return "画图服务拒绝生成：" + (msg || "内容不符合安全策略");
    }
    return "直连画图失败（状态码 " + (status || "未知") + "）：" + (msg || "请检查接口地址或模型配置");
  }

  function detectImageMimeFromBase64(b64) {
    var s = String(b64 || "").trim();
    if (s.indexOf("/9j/") === 0) return "image/jpeg";
    if (s.indexOf("UklGR") === 0) return "image/webp";
    if (s.indexOf("R0lGOD") === 0) return "image/gif";
    return "image/png";
  }

  function arrayBufferToBase64(buf) {
    var bytes = new Uint8Array(buf);
    if (typeof Buffer !== "undefined") {
      return Buffer.from(bytes).toString("base64");
    }
    var chunks = [];
    var chunkSize = 0x8000;
    for (var i = 0; i < bytes.length; i += chunkSize) {
      chunks.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize)));
    }
    return btoa(chunks.join(""));
  }

  async function fetchImageUrlAsDataUrl(imageUrl) {
    var res;
    try {
      res = await fetch(imageUrl, { method: "GET", mode: "cors" });
    } catch (netErr) {
      if (netErr && netErr.name === "AbortError") throw netErr;
      var corsErr = new Error("图片地址跨域不允许读取或网络失败，无法保存为本地图片（请更换支持跨域或返回 base64 的画图接口）");
      corsErr.code = "DIRECT_IMAGE_URL_CORS";
      throw corsErr;
    }
    if (!res || !res.ok) {
      throw new Error("下载生成的图片失败（状态码 " + (res ? res.status : "未知") + "）");
    }
    var headerMime = getResponseHeader(res, "content-type").split(";")[0].trim().toLowerCase();
    var mime = (headerMime && headerMime.indexOf("image/") === 0) ? headerMime : "image/png";

    if (typeof res.arrayBuffer === "function") {
      var ab = await res.arrayBuffer();
      var b64 = arrayBufferToBase64(ab);
      if (!b64) throw new Error("画图接口返回格式异常，下载到的图片为空");
      if (mime === "image/png") mime = detectImageMimeFromBase64(b64);
      return "data:" + mime + ";base64," + b64;
    }
    if (typeof res.blob === "function") {
      var blob = await res.blob();
      if (blob && typeof blob.arrayBuffer === "function") {
        var ab2 = await blob.arrayBuffer();
        var b642 = arrayBufferToBase64(ab2);
        if (!b642) throw new Error("画图接口返回格式异常，下载到的图片为空");
        var blobMime = (blob.type && blob.type.indexOf("image/") === 0) ? blob.type : detectImageMimeFromBase64(b642);
        return "data:" + blobMime + ";base64," + b642;
      }
      if (typeof FileReader !== "undefined") {
        return await new Promise(function (resolve, reject) {
          var reader = new FileReader();
          reader.onload = function () { resolve(String(reader.result || "")); };
          reader.onerror = function () { reject(new Error("读取图片数据失败")); };
          reader.readAsDataURL(blob);
        });
      }
    }
    throw new Error("当前运行环境不支持读取下载的图片数据");
  }

  async function parseDirectImageJson(res) {
    var rawText = "";
    try {
      if (res && typeof res.text === "function") {
        rawText = await res.text();
      } else if (res && typeof res.json === "function") {
        var directObj = await res.json();
        return { data: directObj, rawText: JSON.stringify(directObj || {}) };
      }
    } catch (e) {
      return { data: null, rawText: "" };
    }
    var trimmed = String(rawText || "").trim();
    if (!trimmed) return { data: null, rawText: "" };
    try {
      var parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === "object") {
        return { data: parsed, rawText: trimmed };
      }
    } catch (e2) {}
    return { data: null, rawText: trimmed };
  }

  function shouldRetryDirectWithoutResponseFormat(status, errData, rawText) {
    if (status !== 400 && status !== 422) return false;
    var errObj = (errData && errData.error && typeof errData.error === "object") ? errData.error : {};
    var combined = [
      errObj.code || "",
      errObj.message || "",
      (errData && errData.message) || "",
      (errData && errData.detail) || "",
      rawText || ""
    ].join(" ").toLowerCase();
    if (/safety|policy|nsfw|content|blocked|violation|moderat|quota|insufficient|balance|违禁|拒绝|额度|余额/.test(combined)) {
      return false;
    }
    return true;
  }

  async function requestDirectImage(payload) {
    payload = payload || {};
    var cfg = getImageDirectConfig();
    var apiKey = String(cfg.apiKey || "").trim();
    if (!apiKey) {
      var noKeyErr = new Error("请先在设置里填写画图密钥（手机直连）");
      noKeyErr.code = "DIRECT_IMAGE_NO_KEY";
      throw noKeyErr;
    }

    var isAdult = Boolean(payload.adult);
    var kind = payload.kind === "portrait" ? "portrait" : "scene";
    var rawPrompt = String(payload.prompt || "").trim();
    var safety = checkClientImageTagSafety(rawPrompt, isAdult);
    if (!safety.ok) {
      var safeErr = new Error(safety.message);
      safeErr.code = "content_blocked";
      throw safeErr;
    }

    var finalPrompt = rawPrompt;
    if (!isAdult) {
      if (!/\bsafe\b/i.test(finalPrompt)) finalPrompt = finalPrompt ? (finalPrompt + ", safe") : "safe";
      if (!/\bclothed\b/i.test(finalPrompt)) finalPrompt += ", clothed";
    }

    var negativePrompt = (isAdult ? "" : DIRECT_IMAGE_SAFE_NEG_PREFIX) + DIRECT_IMAGE_SAFETY_NEG_BASE;
    if (payload.negative_prompt) {
      negativePrompt = String(payload.negative_prompt).trim() + ", " + negativePrompt;
    }

    var size = payload.size ? String(payload.size).trim() : (kind === "portrait" ? "832x1216" : "1216x832");
    var baseUrl = normalizeImageDirectUrl(cfg.baseUrl);
    var endpoint = baseUrl + "/openai/v1/images/generations";
    var model = String(cfg.model || DEFAULT_IMAGE_DIRECT_MODEL).trim() || DEFAULT_IMAGE_DIRECT_MODEL;

    var baseBody = {
      model: model,
      prompt: finalPrompt,
      negative_prompt: negativePrompt,
      n: 1,
      size: size
    };

    var attempts = [
      Object.assign({}, baseBody, { response_format: "b64_json" }),
      baseBody
    ];

    var lastRes = null;
    var lastParsed = null;

    for (var i = 0; i < attempts.length; i++) {
      var res;
      try {
        res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + apiKey
          },
          body: JSON.stringify(attempts[i])
        });
      } catch (netErr) {
        if (netErr && netErr.name === "AbortError") throw netErr;
        var errNet = new Error("直连画图网络失败或跨域被拦截，请检查网络及接口地址是否支持浏览器跨域");
        errNet.code = "DIRECT_IMAGE_NETWORK";
        throw errNet;
      }

      var parsed = await parseDirectImageJson(res);
      lastRes = res;
      lastParsed = parsed;

      if (!res.ok) {
        if (i === 0 && shouldRetryDirectWithoutResponseFormat(res.status, parsed.data, parsed.rawText)) {
          continue;
        }
        var httpErr = new Error(formatDirectImageError(res.status, parsed.data, parsed.rawText));
        httpErr.code = "direct_image_http_" + res.status;
        httpErr.httpStatus = res.status;
        throw httpErr;
      }

      var jsonData = parsed.data;
      var item = (jsonData && Array.isArray(jsonData.data) && jsonData.data[0]) ? jsonData.data[0] : null;
      if (!item || typeof item !== "object") {
        var fmtErr = new Error("画图接口返回格式异常，未找到有效的图片数据");
        fmtErr.code = "DIRECT_IMAGE_BAD_FORMAT";
        throw fmtErr;
      }

      if (item.b64_json) {
        var b64Str = String(item.b64_json).trim();
        if (b64Str.indexOf("data:image/") === 0) {
          return b64Str;
        }
        var mime = detectImageMimeFromBase64(b64Str);
        return "data:" + mime + ";base64," + b64Str;
      }

      if (item.url) {
        return await fetchImageUrlAsDataUrl(String(item.url).trim());
      }

      var emptyErr = new Error("画图接口返回格式异常，响应中缺少 b64_json 或 url");
      emptyErr.code = "DIRECT_IMAGE_BAD_FORMAT";
      throw emptyErr;
    }

    throw new Error(formatDirectImageError(lastRes ? lastRes.status : 0, lastParsed ? lastParsed.data : null, lastParsed ? lastParsed.rawText : ""));
  }

  function isGatewayUnavailableForFallback(err) {
    if (!err) return false;
    var code = String(err.code || "");
    if (code === "GROK_NOT_PAIRED" || code === "GROK_OFFLINE" || code === "IMAGE_CONNECTION_INTERRUPTED") {
      return true;
    }
    if (isNetworkFetchError(err)) {
      return true;
    }
    return false;
  }

  async function requestImage(payload) {
    payload = payload || {};
    var safety = checkClientImageTagSafety(payload.prompt, Boolean(payload.adult));
    if (!safety.ok) {
      var safeErr = new Error(safety.message);
      safeErr.code = "content_blocked";
      throw safeErr;
    }

    var directCfg = getImageDirectConfig();
    var source = normalizeImageSource(directCfg.source);
    var hasDirectKey = Boolean(directCfg.apiKey && directCfg.apiKey.trim());

    if (source === "direct") {
      return await requestDirectImage(payload);
    }
    if (source === "gateway") {
      return await requestGatewayImage(payload);
    }

    if (!isGrokPaired() && hasDirectKey) {
      return await requestDirectImage(payload);
    }
    try {
      return await requestGatewayImage(payload);
    } catch (err) {
      if (hasDirectKey && isGatewayUnavailableForFallback(err)) {
        return await requestDirectImage(payload);
      }
      throw err;
    }
  }

  async function testImageDirectConnection() {
    var domInput = readImageDirectInputsFromDom();
    if (typeof document !== "undefined") {
      var keyEl = document.getElementById("image-direct-key");
      var urlEl = document.getElementById("image-direct-url");
      var modelEl = document.getElementById("image-direct-model");
      if ((keyEl && ((keyEl.dataset && keyEl.dataset.synced === "1") || keyEl.tagName === "INPUT" || String(keyEl.value || "").trim())) ||
          (urlEl && ((urlEl.dataset && urlEl.dataset.synced === "1") || urlEl.tagName === "INPUT")) ||
          (modelEl && ((modelEl.dataset && modelEl.dataset.synced === "1") || modelEl.tagName === "INPUT"))) {
        persistImageDirectConfig(domInput);
      }
    }

    var cfg = getImageDirectConfig();
    if (!cfg.apiKey) {
      var msgNoKey = "请先在设置里填写画图密钥（手机直连）";
      setImageDirectTestResult("❌ " + msgNoKey, "err");
      showToast(msgNoKey);
      return { ok: false, message: msgNoKey };
    }

    var btn = typeof document !== "undefined" ? document.getElementById("image-direct-test-btn") : null;
    var oldText = btn ? btn.textContent : "";
    if (btn) {
      btn.disabled = true;
      btn.textContent = "测试中…";
    }
    setImageDirectTestResult("正在测试画图密钥（发送最小安全测试请求）…", "pending");

    try {
      var dataUrl = await requestDirectImage({
        prompt: "1flower, white background, simple, safe, clothed",
        kind: "scene",
        adult: false,
        size: "512x512"
      });
      var okMsg = "画图密钥可用！直连接口测试通过（模型：" + cfg.model + "）";
      setImageDirectTestResult("✅ " + okMsg, "ok");
      showToast("✅ " + okMsg);
      return { ok: true, message: okMsg, dataUrl: dataUrl };
    } catch (err) {
      var errMsg = (err && err.message) ? err.message : "画图密钥测试失败";
      setImageDirectTestResult("❌ " + errMsg, "err");
      showToast("❌ " + errMsg, 4000);
      return { ok: false, message: errMsg };
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = oldText || "测试画图密钥";
      }
    }
  }

  async function generatePersonaPortrait(personaId) {
    var p = getPersonaById(personaId);
    if (!p) throw new Error("未找到指定角色卡");
    var tags = await convertPortraitToDanbooruTags(p, true, activeWorldbook);
    var dataUrl = await requestImage({
      prompt: tags,
      kind: "portrait",
      adult: false,
      style: (apiConfig && apiConfig.imageStyle === "realistic") ? "realistic" : "anime"
    });
    var imgKey = getPersonaPortraitImageKey(p.id);
    await saveImageToStore(imgKey, dataUrl, { kind: "portrait", personaId: p.id });
    p.avatarKey = imgKey;
    savePersona(p);
    if (gameState && gameState.persona && gameState.persona.id === p.id) {
      gameState.persona.avatarKey = imgKey;
      persistAutoSave();
    }
    return { key: imgKey, dataUrl: dataUrl, tags: tags };
  }

  async function generateNpcPortrait(npcName) {
    gameState.npcs = normalizeNpcList(gameState.npcs);
    var idx = findNpcIndexByName(gameState.npcs, npcName);
    if (idx === -1) throw new Error("未找到指定角色");
    var npc = gameState.npcs[idx];
    var tags = await convertPortraitToDanbooruTags(npc, false, activeWorldbook);
    var dataUrl = await requestImage({
      prompt: tags,
      kind: "portrait",
      adult: false,
      style: (apiConfig && apiConfig.imageStyle === "realistic") ? "realistic" : "anime"
    });
    var imgKey = getNpcPortraitImageKey(npc.name);
    await saveImageToStore(imgKey, dataUrl, { kind: "portrait", npcName: npc.name });
    npc.avatarKey = imgKey;
    gameState.npcs[idx] = npc;
    persistAutoSave();
    return { key: imgKey, dataUrl: dataUrl, tags: tags };
  }

  async function generateStorySceneImage(historyIndex) {
    var isOpeningCard = historyIndex === -1 || (gameState.history[historyIndex] && gameState.history[historyIndex].isOpening);
    var sceneText = "";
    if (historyIndex === -1) {
      sceneText = (gameState.openingEntry && gameState.openingEntry.text)
        ? gameState.openingEntry.text
        : ((activeWorldbook && activeWorldbook.openingText) || "");
    } else if (gameState.history && gameState.history[historyIndex]) {
      sceneText = gameState.history[historyIndex].text || "";
    }
    if (!String(sceneText || "").trim()) {
      throw new Error("当前段落没有可用于画图的剧情内容");
    }

    var adultOn = isAdultModeEnabled(gameState);
    var tags = await convertSceneToDanbooruTags(sceneText, activeWorldbook, gameState, adultOn);
    var dataUrl = await requestImage({
      prompt: tags,
      kind: "scene",
      adult: adultOn,
      style: (apiConfig && apiConfig.imageStyle === "realistic") ? "realistic" : "anime"
    });
    var imgKey = getStorySceneImageKey(historyIndex);
    await saveImageToStore(imgKey, dataUrl, { kind: "scene", historyIndex: historyIndex });

    if (historyIndex === -1) {
      if (!gameState.openingEntry) {
        var book = activeWorldbook || createBuiltinWorldbook();
        gameState.openingEntry = {
          title: book.openingTitle || "第 1 段 · 序章",
          sub: book.openingSub || gameState.location || book.location || "",
          text: book.openingText || ""
        };
      }
      gameState.openingEntry.imageKey = imgKey;
    } else if (gameState.history && gameState.history[historyIndex]) {
      gameState.history[historyIndex].imageKey = imgKey;
      if (isOpeningCard && gameState.openingEntry) {
        gameState.openingEntry.imageKey = imgKey;
      }
    }
    persistAutoSave();
    return { key: imgKey, dataUrl: dataUrl, tags: tags };
  }

  async function handleGeneratePersonaPortraitClick(personaId, btnEl) {
    if (btnEl && btnEl.disabled) return;
    var oldLabel = btnEl ? btnEl.textContent : "";
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = "🎨 生成中…";
    }
    showToast("正在生成角色形象…", 3500);
    try {
      await generatePersonaPortrait(personaId);
      renderPersonaManagerList();
      renderNewGamePersonaChoices();
      showToast("角色形象已生成并保存");
    } catch (err) {
      showToast((err && err.message) ? err.message : "角色形象生成失败", 4500);
    } finally {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.textContent = oldLabel || "🎨 生成形象";
      }
    }
  }

  async function handleGenerateNpcPortraitClick(npcName, btnEl) {
    if (btnEl && btnEl.disabled) return;
    var oldLabel = btnEl ? btnEl.textContent : "";
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = "🎨 生成中…";
    }
    showToast("正在为「" + npcName + "」生成形象…", 3500);
    try {
      await generateNpcPortrait(npcName);
      renderNpcPanel();
      if (activeNpcChatName === npcName) {
        renderNpcPrivateChatModal();
      }
      showToast("已生成「" + npcName + "」的角色形象");
    } catch (err) {
      showToast((err && err.message) ? err.message : "角色形象生成失败", 4500);
    } finally {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.textContent = oldLabel || "🎨 生成形象";
      }
    }
  }

  function renderStorySceneImageIntoCard(cardEl, historyIndex, imageKey) {
    if (!cardEl || !imageKey) return;
    var imgWrap = cardEl.querySelector(".story-image-box");
    if (!imgWrap) {
      imgWrap = document.createElement("div");
      imgWrap.className = "story-image-box";
      var rewriteRow = cardEl.querySelector(".rewrite-row");
      if (rewriteRow) {
        cardEl.insertBefore(imgWrap, rewriteRow);
      } else {
        cardEl.appendChild(imgWrap);
      }
    }
    imgWrap.innerHTML = "";
    var img = document.createElement("img");
    img.className = "story-scene-img";
    img.alt = "剧情场景插画";
    img.onclick = function () {
      openImageViewerModal(imageKey, "第 " + (cardEl.getAttribute("data-turn") || "1") + " 段 · 场景插画");
    };

    var bar = document.createElement("div");
    bar.className = "story-image-bar";
    var tip = document.createElement("span");
    tip.textContent = "点击图片全屏查看";
    var saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "mini-btn";
    saveBtn.textContent = "💾 保存图片";
    saveBtn.onclick = function () {
      getImageFromStore(imageKey).then(function (url) {
        if (url) downloadImageDataUrl(url, "wanwu-scene-" + (cardEl.getAttribute("data-turn") || "1") + ".png");
      });
    };
    bar.appendChild(tip);
    bar.appendChild(saveBtn);

    imgWrap.appendChild(img);
    imgWrap.appendChild(bar);
    imgWrap.style.display = "none";

    hydrateImageElement(img, imageKey, function () {
      imgWrap.style.display = "block";
    });
  }

  function attachStorySceneImageUi(cardEl, historyIndex, imageKey) {
    if (!cardEl || typeof document === "undefined") return;
    if (imageKey) {
      renderStorySceneImageIntoCard(cardEl, historyIndex, imageKey);
    }

    var actionRow = cardEl.querySelector(".story-draw-row");
    if (!actionRow) {
      actionRow = document.createElement("div");
      actionRow.className = "story-draw-row";
      var rewriteRow = cardEl.querySelector(".rewrite-row");
      if (rewriteRow) {
        cardEl.insertBefore(actionRow, rewriteRow);
      } else {
        cardEl.appendChild(actionRow);
      }
    }
    actionRow.innerHTML = "";
    var drawBtn = document.createElement("button");
    drawBtn.type = "button";
    drawBtn.className = "story-draw-btn";
    drawBtn.textContent = imageKey ? "🔄 重画这一幕" : "🎨 画出这一幕";
    drawBtn.onclick = async function () {
      if (drawBtn.disabled) return;
      drawBtn.disabled = true;
      drawBtn.textContent = "🎨 正在构思并画图…";
      try {
        var res = await generateStorySceneImage(historyIndex);
        renderStorySceneImageIntoCard(cardEl, historyIndex, res.key);
        drawBtn.textContent = "🔄 重画这一幕";
        showToast("已为本段剧情生成插画");
      } catch (err) {
        drawBtn.textContent = imageKey ? "🔄 重画这一幕" : "🎨 画出这一幕";
        showToast((err && err.message) ? err.message : "画图失败，请稍后重试", 4500);
      } finally {
        drawBtn.disabled = false;
      }
    };
    actionRow.appendChild(drawBtn);
  }

  function downloadImageDataUrl(dataUrl, fileName) {
    if (!dataUrl || typeof document === "undefined") return;
    try {
      var a = document.createElement("a");
      a.href = dataUrl;
      a.download = fileName || ("wanwu-" + Date.now() + ".png");
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast("已发起保存图片");
    } catch (e) {
      showToast("请长按图片保存到本地");
    }
  }

  function openImageViewerModal(imageKeyOrUrl, title) {
    if (typeof document === "undefined") return;
    var titleEl = document.getElementById("image-viewer-title");
    var imgEl = document.getElementById("image-viewer-img");
    if (titleEl) titleEl.textContent = title || "图片预览";
    currentViewerImageName = String(title || "wanwu-image").replace(/[\\/:*?"<>|\s]+/g, "_") + ".png";
    if (String(imageKeyOrUrl || "").indexOf("data:") === 0) {
      currentViewerImageUrl = imageKeyOrUrl;
      if (imgEl) imgEl.src = imageKeyOrUrl;
      openOverlay("image-viewer-overlay");
      return;
    }
    getImageFromStore(imageKeyOrUrl).then(function (url) {
      if (!url) {
        showToast("未找到本地缓存的图片");
        return;
      }
      currentViewerImageUrl = url;
      if (imgEl) imgEl.src = url;
      openOverlay("image-viewer-overlay");
    });
  }

  function saveCurrentViewerImage() {
    if (!currentViewerImageUrl) return;
    downloadImageDataUrl(currentViewerImageUrl, currentViewerImageName);
  }

  function onImageStyleSelectChange() {
    var el = document.getElementById("grok-image-style-select");
    if (!el) return;
    apiConfig.imageStyle = el.value === "realistic" ? "realistic" : "anime";
    persistApiConfig();
    showToast("默认画风已设为：" + (apiConfig.imageStyle === "realistic" ? "写实摄影（Grok）" : "二次元插画（NovelAI）"));
  }

  if (typeof window !== "undefined") {
    window.openOverlay = openOverlay;
    window.closeOverlay = closeOverlay;
    window.enterWorldbook = enterWorldbook;
    window.returnToLobby = returnToLobby;
    window.openWorldbookEditor = openWorldbookEditor;
    window.openWorldbookActionMenu = openWorldbookActionMenu;
    window.handleWorldbookMenuAction = handleWorldbookMenuAction;
    window.addEditorItemRow = addEditorItemRow;
    window.addEditorStatRow = addEditorStatRow;
    window.addEditorQuickRow = addEditorQuickRow;
    window.saveWorldbookFromEditor = saveWorldbookFromEditor;
    window.generateWorldbookWithAI = generateWorldbookWithAI;
    window.duplicateWorldbook = duplicateWorldbook;
    window.confirmDeleteWorldbook = confirmDeleteWorldbook;
    window.restoreBuiltinWorldbook = restoreBuiltinWorldbook;
    window.exportWorldbook = exportWorldbook;
    window.handleWorldbookFileSelect = handleWorldbookFileSelect;
    window.importWorldbookFromTextarea = importWorldbookFromTextarea;
    window.fillAndSend = fillAndSend;
    window.handleSend = handleSend;
    window.updateSynthSelectedBtn = updateSynthSelectedBtn;
    window.synthesizeSelectedItems = synthesizeSelectedItems;
    window.addManualItem = addManualItem;
    window.saveSlot = saveSlot;
    window.loadSlot = loadSlot;
    window.exportSaveCode = exportSaveCode;
    window.importSaveCode = importSaveCode;
    window.resetCurrentGame = resetCurrentGame;
    window.undoLastTurn = undoLastTurn;
    window.selectAiSource = selectAiSource;
    window.switchProviderMode = switchProviderMode;
    window.refreshGrokStatus = refreshGrokStatus;
    window.pairAndSaveGrok = pairAndSaveGrok;
    window.clearGrokPassword = clearGrokPassword;
    window.refreshGrokModels = refreshGrokModels;
    window.onGrokModelSelectChange = onGrokModelSelectChange;
    window.onGrokTimeoutChange = onGrokTimeoutChange;
    window.onGrokTimeoutCommit = onGrokTimeoutCommit;
    window.testGrokConnection = testGrokConnection;
    window.toggleKeyVisibility = toggleKeyVisibility;
    window.onGeminiModelSelectChange = onGeminiModelSelectChange;
    window.onGeminiCustomModelInput = onGeminiCustomModelInput;
    window.onFallbackSettingsChange = onFallbackSettingsChange;
    window.onFallbackSettingsCommit = onFallbackSettingsCommit;
    window.refreshGeminiModels = refreshGeminiModels;
    window.benchmarkGeminiModels = benchmarkGeminiModels;
    window.selectBenchmarkModel = selectBenchmarkModel;
    window.saveGeminiConfig = saveGeminiConfig;
    window.clearGeminiKey = clearGeminiKey;
    window.saveCustomApi = saveCustomApi;
    window.onCustomApiInput = onCustomApiInput;
    window.testApiConnection = testApiConnection;
    window.selectEngine = selectEngine;
    window.selectWritingStyle = selectWritingStyle;
    window.onCustomWritingStyleInput = onCustomWritingStyleInput;
    window.setThinkingLevel = setThinkingLevel;
    window.setStoryLength = setStoryLength;
    window.setThemeMode = setThemeMode;
    window.onAdultModeToggleChange = onAdultModeToggleChange;
    window.confirmAdultMode = confirmAdultMode;
    window.cancelAdultMode = cancelAdultMode;
    window.setAdultExplicitness = setAdultExplicitness;
    window.toggleHeaderCollapsed = toggleHeaderCollapsed;
    window.toggleFullscreenMode = toggleFullscreenMode;
    window.wanwuHandleBack = wanwuHandleBack;
    window.switchLobbyTab = switchLobbyTab;
    window.onImageStyleSelectChange = onImageStyleSelectChange;
    window.setImageSource = setImageSource;
    window.onImageDirectInput = onImageDirectInput;
    window.saveImageDirectConfigFromUi = saveImageDirectConfigFromUi;
    window.testImageDirectConnection = testImageDirectConnection;
    window.clearImageDirectKey = clearImageDirectKey;
    window.openImageViewerModal = openImageViewerModal;
    window.saveCurrentViewerImage = saveCurrentViewerImage;
    window.switchMemTab = switchMemTab;
    window.toggleOocMode = toggleOocMode;
    window.openWorldSimPanel = openWorldSimPanel;
    window.switchWorldSimTab = switchWorldSimTab;
    window.selectMapLocation = selectMapLocation;
    window.openNpcPrivateChat = openNpcPrivateChat;
    window.handleSendNpcPrivateChat = handleSendNpcPrivateChat;
    window.clearNpcPrivateChat = clearNpcPrivateChat;
    window.clearActiveNpcPrivateChat = function () { return clearNpcPrivateChat(activeNpcChatName); };
    window.openPersonaManager = openPersonaManager;
    window.savePersonaFromForm = savePersonaFromForm;
    window.resetPersonaForm = resetPersonaForm;
    window.openNewGamePersonaPicker = openNewGamePersonaPicker;
    window.toggleInlinePersonaCreate = toggleInlinePersonaCreate;
    window.saveInlinePersonaAndSelect = saveInlinePersonaAndSelect;
    window.confirmStartNewGameWithPersona = confirmStartNewGameWithPersona;
    window.openSavesOverlay = openSavesOverlay;
    window.startNewSaveFromSavesModal = startNewSaveFromSavesModal;
    window.importSaveAsNewSlot = importSaveAsNewSlot;
    window.filterMemories = filterMemories;
    window.addMemoryItem = addMemoryItem;
    window.toggleAutoEnhance = toggleAutoEnhance;
    window.runDeepMemoryEnhance = runDeepMemoryEnhance;
    window.forceRefreshPage = forceRefreshPage;
    window.checkForUpdates = checkForUpdates;
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", function () {
      try {
        applyAndroidAppClass();
        loadApiConfig();
        loadImageDirectConfig();
        applyThemeMode(apiConfig.theme);
        loadHeaderCollapsedPreference();
        loadFullscreenPreference();
        loadPersonas();
        loadWorldbooks();
        migrateLegacySavesIfNeeded();
        document.addEventListener("fullscreenchange", handleFullscreenChangeEvent);
        document.addEventListener("webkitfullscreenchange", handleFullscreenChangeEvent);
        document.addEventListener("msfullscreenchange", handleFullscreenChangeEvent);
        activeWorldbook = worldbooks[0] || createBuiltinWorldbook();
        gameState = createDefaultGameState(activeWorldbook);

        // 进入网页先显示「世界书大厅」
        var lobbyEl = document.getElementById("lobby-view");
        var gameEl = document.getElementById("game-view");
        if (lobbyEl) lobbyEl.style.display = "flex";
        if (gameEl) gameEl.style.display = "none";

        renderLobby();
        syncSettingsUI();
        if (startupMigratedFromModel) {
          showToast("检测到旧版已下架模型「" + startupMigratedFromModel + "」，已自动迁移为 " + DEFAULT_GEMINI_MODEL, 4500);
          startupMigratedFromModel = "";
        }

        var textarea = document.getElementById("action-input");
        if (textarea) {
          textarea.addEventListener("input", function () {
            autoResizeTextarea(textarea);
          });
          textarea.addEventListener("keydown", function (e) {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          });
        }

        var npcChatInput = document.getElementById("npc-chat-input");
        if (npcChatInput) {
          npcChatInput.addEventListener("keydown", function (e) {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSendNpcPrivateChat();
            }
          });
        }

        // 异步检查版本更新，不阻塞首屏渲染
        checkForUpdates(false);
        if (apiConfig.providerMode === "grok") {
          refreshGrokStatus(false);
        }
      } catch (initErr) {
        var banner = document.getElementById("error-banner");
        var text = document.getElementById("error-text");
        if (banner && text) {
          text.textContent = "初始化异常：" + (initErr.message || String(initErr));
          banner.style.display = "flex";
        }
      }
    });
  }

  // Node 测试环境导出（浏览器中忽略）
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      APP_VERSION: APP_VERSION,
      BUILTIN_WORLDBOOK_ID: BUILTIN_WORLDBOOK_ID,
      BUILTIN_WORLDBOOK_IDS: BUILTIN_WORLDBOOK_IDS,
      isBuiltinWorldbookId: isBuiltinWorldbookId,
      isSynthesisEnabledForWorldbook: isSynthesisEnabledForWorldbook,
      isSynthesisCommand: isSynthesisCommand,
      createDefaultClock: createDefaultClock,
      normalizeClock: normalizeClock,
      formatClockText: formatClockText,
      formatClockDisplay: formatClockDisplay,
      parseTimeAdvanceSlots: parseTimeAdvanceSlots,
      applyTimeUpdateToClock: applyTimeUpdateToClock,
      normalizeNpcList: normalizeNpcList,
      mergeNpcUpdates: mergeNpcUpdates,
      normalizeQuestList: normalizeQuestList,
      mergeQuestsUpdates: mergeQuestsUpdates,
      normalizeLocationsList: normalizeLocationsList,
      mergeLocationUpdates: mergeLocationUpdates,
      normalizeSuggestionsList: normalizeSuggestionsList,
      normalizeLoreEntriesList: normalizeLoreEntriesList,
      parseLoreEntriesFromText: parseLoreEntriesFromText,
      formatLoreEntriesToText: formatLoreEntriesToText,
      matchTriggeredLoreEntries: matchTriggeredLoreEntries,
      parseOocInput: parseOocInput,
      doesOocRequestTimeJump: doesOocRequestTimeJump,
      toggleOocMode: toggleOocMode,
      createAllBuiltinWorldbooks: createAllBuiltinWorldbooks,
      createXianxiaWorldbook: createXianxiaWorldbook,
      createFantasyWorldbook: createFantasyWorldbook,
      createCyberpunkWorldbook: createCyberpunkWorldbook,
      createCampusWorldbook: createCampusWorldbook,
      createApocalypseWorldbook: createApocalypseWorldbook,
      getWorldbookCoverUrl: getWorldbookCoverUrl,
      getWorldbookCoverSvg: getWorldbookCoverSvg,
      safeStore: safeStore,
      clearMemoryStore: function () {
        Object.keys(memoryFallback).forEach(function (k) { delete memoryFallback[k]; });
        fullscreenDesired = false;
        isPseudoFullscreen = false;
        pendingGestureSystemFs = false;
        unbindGestureFullscreenUpgrade();
        headerCollapsed = false;
        preFullscreenHeaderCollapsed = null;
        clearPendingSynthMaterials();
        clearImageMemCache();
        imageDirectConfig = createDefaultImageDirectConfig();
      },
      createBuiltinWorldbook: createBuiltinWorldbook,
      createDefaultWorldbookTemplate: createDefaultWorldbookTemplate,
      normalizeWorldbook: normalizeWorldbook,
      loadWorldbooks: loadWorldbooks,
      getWorldbooks: function () { return worldbooks; },
      saveWorldbookData: saveWorldbookData,
      duplicateWorldbook: duplicateWorldbook,
      deleteWorldbookById: deleteWorldbookById,
      restoreBuiltinWorldbook: restoreBuiltinWorldbook,
      parseImportedWorldbookJson: parseImportedWorldbookJson,
      migrateLegacySavesIfNeeded: migrateLegacySavesIfNeeded,
      getWorldbookAutosaveKey: getWorldbookAutosaveKey,
      getWorldbookSlotKey: getWorldbookSlotKey,
      enterWorldbook: enterWorldbook,
      returnToLobby: returnToLobby,
      persistAutoSave: persistAutoSave,
      createDefaultGameState: createDefaultGameState,
      mergeGameState: mergeGameState,
      toHalfWidth: toHalfWidth,
      cleanItemDisplayName: cleanItemDisplayName,
      normalizeItemKey: normalizeItemKey,
      parseItemEntry: parseItemEntry,
      parseItemList: parseItemList,
      findBackpackMatchIndex: findBackpackMatchIndex,
      extractStateBlock: extractStateBlock,
      parseStatePayload: parseStatePayload,
      extractMaterialsFromUserText: extractMaterialsFromUserText,
      applyInventoryChanges: applyInventoryChanges,
      buildSystemInstruction: buildSystemInstruction,
      buildWritingStyleBlock: buildWritingStyleBlock,
      WRITING_STYLE_PRESETS: WRITING_STYLE_PRESETS,
      STORY_LENGTH_SPECS: STORY_LENGTH_SPECS,
      STORY_TURN_TEMPERATURE: STORY_TURN_TEMPERATURE,
      STORY_HISTORY_LIMIT: STORY_HISTORY_LIMIT,
      STORY_CONTEXT_CHAR_BUDGET: STORY_CONTEXT_CHAR_BUDGET,
      STORY_EARLIER_AI_CHAR_LIMIT: STORY_EARLIER_AI_CHAR_LIMIT,
      STORY_MEMORY_NON_PINNED_LIMIT: STORY_MEMORY_NON_PINNED_LIMIT,
      ACTION_ANCHOR_REQUIREMENTS: ACTION_ANCHOR_REQUIREMENTS,
      getStoryMaxOutputTokens: getStoryMaxOutputTokens,
      normalizeStoryLength: normalizeStoryLength,
      normalizeWritingStyle: normalizeWritingStyle,
      createDefaultScene: createDefaultScene,
      normalizeSceneState: normalizeSceneState,
      formatSceneStateLine: formatSceneStateLine,
      buildMemoriesForModel: buildMemoriesForModel,
      buildStoryMessages: buildStoryMessages,
      buildFlattenedFallbackPrompt: buildFlattenedFallbackPrompt,
      isRoleAlternation400Error: isRoleAlternation400Error,
      mapMessagesToGeminiContents: mapMessagesToGeminiContents,
      injectRetryReminderIntoMessages: injectRetryReminderIntoMessages,
      buildRecentContextForModel: buildRecentContextForModel,
      formatMemoryLineForModel: formatMemoryLineForModel,
      detectRefusal: detectRefusal,
      runStoryTurnWithRefusalRetry: runStoryTurnWithRefusalRetry,
      applyStoryTurnResult: applyStoryTurnResult,
      REFUSAL_USER_NOTICE: REFUSAL_USER_NOTICE,
      parseAndApplyState: parseAndApplyState,
      getActiveWorldbook: function () { return activeWorldbook; },
      getGameState: function () { return gameState; },
      setGameState: function (nextState, wb) {
        if (wb) activeWorldbook = wb;
        gameState = mergeGameState(nextState, activeWorldbook);
        return gameState;
      },
      DEFAULT_GEMINI_MODEL: DEFAULT_GEMINI_MODEL,
      DEFAULT_FALLBACK_CHAIN: DEFAULT_FALLBACK_CHAIN,
      DEFAULT_FIRST_BYTE_TIMEOUT_SEC: DEFAULT_FIRST_BYTE_TIMEOUT_SEC,
      DEFAULT_GROK_MODEL: DEFAULT_GROK_MODEL,
      DEFAULT_GROK_FIRST_BYTE_TIMEOUT_SEC: DEFAULT_GROK_FIRST_BYTE_TIMEOUT_SEC,
      MIN_GROK_FIRST_BYTE_TIMEOUT_SEC: MIN_GROK_FIRST_BYTE_TIMEOUT_SEC,
      GROK_PASSWORD_STORAGE_KEY: GROK_PASSWORD_STORAGE_KEY,
      GROK_ENDPOINT_STORAGE_KEY: GROK_ENDPOINT_STORAGE_KEY,
      loadApiConfig: loadApiConfig,
      getApiConfig: function () { return apiConfig; },
      setApiConfig: function (nextCfg) {
        nextCfg = nextCfg || {};
        apiConfig = Object.assign({}, createDefaultApiConfig(), nextCfg);
        if (!nextCfg.providerMode) {
          if (nextCfg.geminiKey) {
            apiConfig.providerMode = "gemini";
          } else if (nextCfg.customUrl) {
            apiConfig.providerMode = "openai";
          } else {
            apiConfig.providerMode = "grok";
          }
        }
        apiConfig.firstByteTimeoutSec = normalizeFirstByteTimeoutSec(apiConfig.firstByteTimeoutSec);
        apiConfig.fallbackChain = Array.isArray(apiConfig.fallbackChain)
          ? parseFallbackChain(apiConfig.fallbackChain)
          : parseFallbackChain(DEFAULT_FALLBACK_CHAIN);
        apiConfig.grokFirstByteTimeoutSec = normalizeGrokFirstByteTimeoutSec(apiConfig.grokFirstByteTimeoutSec);
        apiConfig.imageStyle = nextCfg.imageStyle === "realistic" ? "realistic" : "anime";
        apiConfig.adultMode = Boolean(nextCfg.adultMode);
        apiConfig.adultExplicitness = normalizeAdultExplicitness(nextCfg.adultExplicitness);
        return apiConfig;
      },
      getSessionActualModel: function () { return sessionActualModel; },
      resetSessionActualModel: function () { sessionActualModel = ""; },
      parseFallbackChain: parseFallbackChain,
      buildGeminiAttemptChain: buildGeminiAttemptChain,
      formatGeminiError: formatGeminiError,
      aiProvider: aiProvider,
      callLLM: callLLM,
      testApiConnection: testApiConnection,
      saveCustomApi: saveCustomApi,
      selectAiSource: selectAiSource,
      switchProviderMode: switchProviderMode,
      syncSettingsUI: syncSettingsUI,
      updateActualModelLabels: updateActualModelLabels,
      updateApiStatusBadge: updateApiStatusBadge,
      benchmarkSingleGeminiModel: benchmarkSingleGeminiModel,
      collectBenchmarkCandidateModels: collectBenchmarkCandidateModels,
      getGrokPassword: getGrokPassword,
      setGrokPassword: setGrokPassword,
      isGrokPaired: isGrokPaired,
      discoverGrokEndpoint: discoverGrokEndpoint,
      clearGrokEndpointCache: function () {
        grokEndpointCache = "";
        safeStore.remove(GROK_ENDPOINT_STORAGE_KEY);
      },
      pairAndSaveGrok: pairAndSaveGrok,
      refreshGrokStatus: refreshGrokStatus,
      grokHeaders: grokHeaders,
      refreshGrokModels: refreshGrokModels,
      getGrokModels: function () { return grokAvailableModels; },
      parseGrokSseStream: parseGrokSseStream,
      formatGrokError: formatGrokError,
      grokStreamChat: grokStreamChat,
      ADULT_CONFIRM_MESSAGE: ADULT_CONFIRM_MESSAGE,
      ADULT_CONTENT_PROMPT_BLOCK: ADULT_CONTENT_PROMPT_BLOCK,
      SAFETY_BASELINE_PROMPT_LINE: SAFETY_BASELINE_PROMPT_LINE,
      DEFAULT_ADULT_EXPLICITNESS: DEFAULT_ADULT_EXPLICITNESS,
      normalizeAdultExplicitness: normalizeAdultExplicitness,
      getEffectiveAdultExplicitness: getEffectiveAdultExplicitness,
      buildAdultPromptSection: buildAdultPromptSection,
      setAdultExplicitness: setAdultExplicitness,
      isAdultModeEnabled: isAdultModeEnabled,
      onAdultModeToggleChange: onAdultModeToggleChange,
      confirmAdultMode: confirmAdultMode,
      cancelAdultMode: cancelAdultMode,
      HEADER_COLLAPSED_STORAGE_KEY: HEADER_COLLAPSED_STORAGE_KEY,
      FULLSCREEN_PREF_STORAGE_KEY: FULLSCREEN_PREF_STORAGE_KEY,
      loadHeaderCollapsedPreference: loadHeaderCollapsedPreference,
      loadFullscreenPreference: loadFullscreenPreference,
      setHeaderCollapsed: setHeaderCollapsed,
      toggleHeaderCollapsed: toggleHeaderCollapsed,
      enterFullscreenMode: enterFullscreenMode,
      exitFullscreenMode: exitFullscreenMode,
      toggleFullscreenMode: toggleFullscreenMode,
      handleFullscreenChangeEvent: handleFullscreenChangeEvent,
      handleGestureFullscreenUpgrade: handleGestureFullscreenUpgrade,
      isAnyFullscreenActive: isAnyFullscreenActive,
      isPseudoFullscreenActive: function () { return Boolean(isPseudoFullscreen); },
      isFullscreenDesired: function () { return Boolean(fullscreenDesired); },
      syncHeaderAndFullscreenUI: syncHeaderAndFullscreenUI,
      isAndroidAppEnv: isAndroidAppEnv,
      applyAndroidAppClass: applyAndroidAppClass,
      wanwuHandleBack: wanwuHandleBack,
      enterWorldbook: enterWorldbook,
      returnToLobby: returnToLobby,
      syncOocUI: syncOocUI,
      renderStatusStrip: renderStatusStrip,
      setThemeMode: setThemeMode,
      applyThemeMode: applyThemeMode,
      isAdultConfirmPending: function () { return pendingAdultConfirm; },
      MAX_SAVES_PER_WORLDBOOK: MAX_SAVES_PER_WORLDBOOK,
      PERSONAS_STORAGE_KEY: PERSONAS_STORAGE_KEY,
      loadPersonas: loadPersonas,
      getPersonas: getPersonas,
      getPersonaById: getPersonaById,
      savePersona: savePersona,
      deletePersonaById: deletePersonaById,
      formatPersonaForPrompt: formatPersonaForPrompt,
      getWorldbookSavesStoreKey: getWorldbookSavesStoreKey,
      getWorldbookSaves: getWorldbookSaves,
      createNewSaveSlot: createNewSaveSlot,
      loadSaveSlotById: loadSaveSlotById,
      overwriteSaveSlotById: overwriteSaveSlotById,
      renameSaveSlot: renameSaveSlot,
      deleteSaveSlot: deleteSaveSlot,
      importSaveAsNewSlot: importSaveAsNewSlot,
      collectAllWorldbookSaves: collectAllWorldbookSaves,
      switchLobbyTab: switchLobbyTab,
      getActiveLobbyTab: function () { return activeLobbyTab; },
      buildCustomPersonaOpeningPrompt: buildCustomPersonaOpeningPrompt,
      generatePersonaOpening: generatePersonaOpening,
      confirmStartNewGameWithPersona: confirmStartNewGameWithPersona,
      buildLocationTreeNodes: buildLocationTreeNodes,
      renderDrawer: renderDrawer,
      getSelectedSynthMaterials: getSelectedSynthMaterials,
      buildSynthPromptFromSelection: buildSynthPromptFromSelection,
      updateSynthSelectedBtn: updateSynthSelectedBtn,
      synthesizeSelectedItems: synthesizeSelectedItems,
      setPendingSynthMaterials: setPendingSynthMaterials,
      getPendingSynthMaterials: getPendingSynthMaterials,
      clearPendingSynthMaterials: clearPendingSynthMaterials,
      reconcileConsumedWithPendingMaterials: reconcileConsumedWithPendingMaterials,
      parseNpcChatReply: parseNpcChatReply,
      buildNpcChatSystemPrompt: buildNpcChatSystemPrompt,
      sendNpcPrivateChat: sendNpcPrivateChat,
      clearNpcPrivateChat: clearNpcPrivateChat,
      saveImageToStore: saveImageToStore,
      getImageFromStore: getImageFromStore,
      checkClientImageTagSafety: checkClientImageTagSafety,
      sanitizeDanbooruTags: sanitizeDanbooruTags,
      convertPortraitToDanbooruTags: convertPortraitToDanbooruTags,
      convertSceneToDanbooruTags: convertSceneToDanbooruTags,
      formatGatewayImageError: formatGatewayImageError,
      requestGatewayImage: requestGatewayImage,
      IMAGE_DIRECT_CONFIG_STORAGE_KEY: IMAGE_DIRECT_CONFIG_STORAGE_KEY,
      DEFAULT_IMAGE_DIRECT_URL: DEFAULT_IMAGE_DIRECT_URL,
      DEFAULT_IMAGE_DIRECT_MODEL: DEFAULT_IMAGE_DIRECT_MODEL,
      DEFAULT_IMAGE_SOURCE: DEFAULT_IMAGE_SOURCE,
      loadImageDirectConfig: loadImageDirectConfig,
      getImageDirectConfig: getImageDirectConfig,
      setImageDirectConfig: setImageDirectConfig,
      setImageSource: setImageSource,
      saveImageDirectConfigFromUi: saveImageDirectConfigFromUi,
      testImageDirectConnection: testImageDirectConnection,
      clearImageDirectKey: clearImageDirectKey,
      formatDirectImageError: formatDirectImageError,
      requestDirectImage: requestDirectImage,
      requestImage: requestImage,
      isGatewayUnavailableForFallback: isGatewayUnavailableForFallback,
      generatePersonaPortrait: generatePersonaPortrait,
      generateNpcPortrait: generateNpcPortrait,
      generateStorySceneImage: generateStorySceneImage,
      getPersonaPortraitImageKey: getPersonaPortraitImageKey,
      getNpcPortraitImageKey: getNpcPortraitImageKey,
      getStorySceneImageKey: getStorySceneImageKey,
      renderNpcPanel: renderNpcPanel,
      rebuildStreamFromHistory: rebuildStreamFromHistory,
      renderStoryContentInto: renderStoryContentInto,
      getEffectiveThinkingLevel: getEffectiveThinkingLevel,
      escapeHtml: escapeHtml,
      MAX_UNDO_SNAPSHOTS: MAX_UNDO_SNAPSHOTS,
      resolveEnergyStatField: resolveEnergyStatField,
      getEffectiveStatFields: getEffectiveStatFields,
      getXpRequiredForLevel: getXpRequiredForLevel,
      getCumulativeXp: getCumulativeXp,
      normalizeLevelAndXpStats: normalizeLevelAndXpStats,
      computeRoundSettlement: computeRoundSettlement,
      buildSettlementCardElement: buildSettlementCardElement,
      createUndoSnapshot: createUndoSnapshot,
      pushUndoSnapshot: pushUndoSnapshot,
      canUndoTurn: canUndoTurn,
      syncUndoButtonUI: syncUndoButtonUI,
      undoLastTurn: undoLastTurn,
      rewriteLastSegment: rewriteLastSegment,
      handleSend: handleSend
    };
  }
})();
