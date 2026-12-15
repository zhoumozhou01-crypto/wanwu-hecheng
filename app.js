(function () {
  "use strict";

  var APP_VERSION = "1.4.0";
  var VERSION_STORAGE_KEY = "synth_earth_app_version";
  var RELOAD_GUARD_KEY = "synth_earth_reloaded_for";
  var API_CONFIG_STORAGE_KEY = "synth_earth_api_config";
  var GROK_PASSWORD_STORAGE_KEY = "synth_grok_password";
  var GROK_PAIRED_STORAGE_KEY = "synth_grok_paired";
  var GROK_ENDPOINT_STORAGE_KEY = "synth_grok_endpoint";
  var WORLDBOOKS_STORAGE_KEY = "synth_earth_worldbooks";
  var BUILTIN_WORLDBOOK_ID = "wb_modern_synth";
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
      desc: "节奏快、情绪起伏大、强调爽点与旁观者震惊反应，兼顾画面细节",
      guide: "文风定位「网文爽文」：节奏紧凑犀利、情绪起伏强烈、爽感拉满。突出主角破局与跨界造物的震撼感，并着重通过旁观者瞳孔微缩、动作凝滞、低声惊呼等具体画面与神态来侧面衬托冲击力（切忌空洞喊口号，必须用具体画面落地）。"
    },
    concise_fast: {
      id: "concise_fast",
      name: "简洁快节奏",
      desc: "文字精炼、动作推进快，同时保持画面感",
      guide: "文风定位「简洁快节奏」：文字凝练克制、剪辑感强，去掉多余寒暄，用精准利落的动作链和干净的感官细节快速推进场景与因果，句句有物、短小精悍却依然画面感十足。"
    }
  };
  var STORY_LENGTH_SPECS = {
    short: { id: "short", label: "短", wordRange: "约 350-500 字", promptLine: "单段正文篇幅：约 350-500 字，紧凑凝练但保持充分的画面与感官细节。", maxTokens: 4096 },
    medium: { id: "medium", label: "中", wordRange: "约 600-900 字", promptLine: "单段正文篇幅：约 600-900 字，展开充分的环境、动作、对话与心理描写。", maxTokens: 4096 },
    long: { id: "long", label: "长", wordRange: "约 1000-1400 字", promptLine: "单段正文篇幅：约 1000-1400 字，以长篇小说章节质感从容铺陈场景细节、人物交锋与情绪层次。", maxTokens: 6144 }
  };
  var STORY_HISTORY_LIMIT = 18;
  var STORY_CONTEXT_CHAR_BUDGET = 12000;
  var STORY_EARLIER_AI_CHAR_LIMIT = 600;
  var STORY_MEMORY_NON_PINNED_LIMIT = 20;
  var ACTION_ANCHOR_REQUIREMENTS = "【回应要求】先直接回应并呈现这个行动本身及其直接结果（若是对话就让对方回应这句话；若是动作就写这个动作发生的过程和结果），然后再写世界与他人的反应。不要跳过、忽略或替换玩家的行动，不要替玩家做决定或说玩家没说的话。随后附 [STATE]。";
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
      narrativePrompt: "保持现代地球真实感与都市烟火气，每次合成后展现造物的具体功能、物理表现与旁观者反差。",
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
      updatedAt: "2026-12-14"
    };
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
      coreRules: "主角可借助随身系统将物品、知识或能力进行融合推演，创造意想不到的新事物。",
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
      updatedAt: new Date().toISOString().slice(0, 10)
    };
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

  function createDefaultGameState(wb) {
    var book = wb || activeWorldbook || createBuiltinWorldbook();
    var stats = {};
    (book.statFields || []).forEach(function (f) {
      if (!f || !f.key) return;
      if (f.type === "number") {
        var n = Number(f.initialValue);
        stats[f.key] = !isNaN(n) ? n : 0;
      } else {
        stats[f.key] = String(f.initialValue != null ? f.initialValue : "");
      }
    });
    if (book.id === BUILTIN_WORLDBOOK_ID && stats.maxEnergy == null) {
      stats.maxEnergy = 100;
    }

    var memories = Array.isArray(book.initialMemories) && book.initialMemories.length
      ? JSON.parse(JSON.stringify(book.initialMemories))
      : buildDefaultMemoriesForWorldbook(book);

    return {
      worldbookId: book.id,
      turn: 1,
      location: book.location || "未知地点",
      stats: stats,
      backpack: normalizeBackpack(book.initialItems || [], []),
      npcs: Array.isArray(book.initialNpcs) ? book.initialNpcs.slice() : [],
      memories: memories,
      history: [],
      scene: createDefaultScene(book),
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

  function createDefaultApiConfig() {
    return {
      providerMode: "grok",
      providerChosen: false,
      geminiKey: "",
      geminiModel: DEFAULT_GEMINI_MODEL,
      geminiCustomModel: "",
      thinkingLevel: "low",
      firstByteTimeoutSec: DEFAULT_FIRST_BYTE_TIMEOUT_SEC,
      fallbackChain: DEFAULT_FALLBACK_CHAIN.slice(),
      customUrl: "",
      customKey: "",
      customModel: "",
      grokModel: DEFAULT_GROK_MODEL,
      grokFirstByteTimeoutSec: DEFAULT_GROK_FIRST_BYTE_TIMEOUT_SEC,
      adultMode: false
    };
  }

  var worldbooks = [createBuiltinWorldbook()];
  var activeWorldbook = worldbooks[0];
  var gameState = createDefaultGameState(activeWorldbook);
  var apiConfig = createDefaultApiConfig();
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
    var isBuiltin = !forceNewId && raw.id === BUILTIN_WORLDBOOK_ID;
    var fallback = isBuiltin ? createBuiltinWorldbook() : base;
    var id = forceNewId
      ? ("wb_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6))
      : (String(raw.id || "").trim() || ("wb_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6)));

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
        ? raw.initialNpcs.map(function (n) { return String(n || "").trim(); }).filter(Boolean)
        : (fallback.initialNpcs || []).slice(),
      statFields: statFields,
      quickActions: [],
      initialMemories: Array.isArray(raw.initialMemories) && raw.initialMemories.length
        ? raw.initialMemories.filter(function (m) { return m && typeof m.text === "string"; })
        : (isBuiltin ? fallback.initialMemories : undefined),
      updatedAt: String(raw.updatedAt || "").trim() || new Date().toISOString().slice(0, 10)
    };
    normalized.quickActions = normalizeQuickActions(raw.quickActions, normalized);
    return normalized;
  }

  function loadWorldbooks() {
    var raw = safeStore.get(WORLDBOOKS_STORAGE_KEY);
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          worldbooks = parsed.map(function (w) { return normalizeWorldbook(w, false); });
          return worldbooks;
        }
      } catch (e) {}
    }
    worldbooks = [createBuiltinWorldbook()];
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

  function mergeGameState(parsed, wb) {
    var book = wb || activeWorldbook || getWorldbookById((parsed && parsed.worldbookId) || "") || createBuiltinWorldbook();
    var def = createDefaultGameState(book);
    if (!parsed || typeof parsed !== "object") return def;
    var cleanStats = (parsed.stats && typeof parsed.stats === "object") ? parsed.stats : {};
    var mergedStats = Object.assign({}, def.stats, cleanStats);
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
    return {
      worldbookId: book.id,
      turn: typeof parsed.turn === "number" && parsed.turn >= 1 ? parsed.turn : def.turn,
      location: typeof parsed.location === "string" && parsed.location ? parsed.location : def.location,
      stats: mergedStats,
      backpack: normalizeBackpack(parsed.backpack, def.backpack),
      npcs: Array.isArray(parsed.npcs) ? parsed.npcs.filter(function (n) { return typeof n === "string" && n.trim(); }) : def.npcs,
      memories: Array.isArray(parsed.memories) ? parsed.memories.filter(function (m) { return m && typeof m === "object" && typeof m.text === "string"; }) : def.memories,
      history: Array.isArray(parsed.history) ? parsed.history.filter(function (h) { return h && typeof h === "object" && typeof h.text === "string"; }) : [],
      scene: normalizeSceneState(parsed.scene, (typeof parsed.location === "string" && parsed.location) ? parsed.location : def.location),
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
          apiConfig.adultMode = Boolean(parsed.adultMode);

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
    var fields = Array.isArray(book.statFields) ? book.statFields : [];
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
      }
      var pill = document.createElement("span");
      pill.className = "stat-pill";
      pill.innerHTML = escapeHtml(f.label) + " <b>" + escapeHtml(displayVal) + "</b>";
      strip.appendChild(pill);
    });
  }

  function renderQuickChips() {
    if (typeof document === "undefined") return;
    var container = document.getElementById("quick-chips");
    if (!container) return;
    container.innerHTML = "";
    var book = activeWorldbook || createBuiltinWorldbook();
    var actions = normalizeQuickActions(book.quickActions, book);
    actions.forEach(function (act) {
      var btn = document.createElement("button");
      btn.className = "chip-btn";
      btn.type = "button";
      btn.textContent = act.label;
      btn.onclick = function () {
        fillAndSend(act.prompt);
      };
      container.appendChild(btn);
    });
  }

  function syncUI() {
    var titleEl = document.getElementById("game-title");
    if (titleEl && activeWorldbook) titleEl.textContent = activeWorldbook.name;
    var subEl = document.getElementById("header-sub");
    if (subEl) subEl.textContent = "第" + gameState.turn + "段 · " + gameState.location;
    renderStatusStrip();
    renderDrawer();
    renderMemoryList();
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
    var grokTimeEl = document.getElementById("grok-first-byte-timeout-sec");
    if (grokTimeEl) grokTimeEl.value = String(getGrokFirstByteTimeoutSec());
    renderGrokModelSelect();
    renderGrokStatusRow();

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

    syncAdultModeUI();
    updateApiStatusBadge();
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
    var lv = String(apiConfig.thinkingLevel || "low").toLowerCase();
    return (lv === "medium" || lv === "high") ? lv : "low";
  }

  function setThinkingLevel(level) {
    captureApiInputsSilently();
    var normalized = (level === "medium" || level === "high") ? level : "low";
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
    document.getElementById("drawer-location").textContent = gameState.location;
    var bp = document.getElementById("backpack-list");
    bp.innerHTML = "";
    if (!gameState.backpack.length) {
      var emptyDiv = document.createElement("div");
      emptyDiv.style.fontSize = "12.5px";
      emptyDiv.style.color = "var(--text-sub)";
      emptyDiv.style.padding = "4px 0";
      emptyDiv.textContent = "背包暂无物品";
      bp.appendChild(emptyDiv);
    }
    gameState.backpack.forEach(function (item) {
      var label = document.createElement("label");
      label.className = "inv-item";
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "inv-check";
      cb.value = item.name;
      cb.onchange = updateSynthSelectedBtn;
      var span = document.createElement("span");
      span.textContent = item.name + " x" + item.count;
      label.appendChild(cb);
      label.appendChild(span);
      bp.appendChild(label);
    });
    updateSynthSelectedBtn();

    var npcBox = document.getElementById("npc-list");
    npcBox.innerHTML = gameState.npcs.map(function (n) {
      return "• " + escapeHtml(n);
    }).join("<br>");

    var verLabel = document.getElementById("drawer-version-label");
    if (verLabel) verLabel.textContent = "当前版本 v" + APP_VERSION;
  }

  function updateSynthSelectedBtn() {
    var checks = document.querySelectorAll(".inv-check:checked");
    var btn = document.getElementById("synth-selected-btn");
    if (btn) btn.style.display = checks.length >= 2 ? "block" : "none";
  }

  function synthesizeSelectedItems() {
    var checks = Array.from(document.querySelectorAll(".inv-check:checked")).map(function (c) {
      return c.value;
    });
    if (checks.length < 2) return;
    closeOverlay("drawer-overlay");
    fillAndSend("【发动终极万物合成】将背包中的 [" + checks.join(" + ") + "] 进行跨界融合！");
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

  // 存档与导入导出（按世界书 ID 分开保存于 localStorage，互不干扰，不导出密钥）
  function persistAutoSave() {
    var wbId = (activeWorldbook && activeWorldbook.id) || gameState.worldbookId || BUILTIN_WORLDBOOK_ID;
    safeStore.set(getWorldbookAutosaveKey(wbId), JSON.stringify(gameState));
  }

  function saveSlot(num) {
    var wbId = (activeWorldbook && activeWorldbook.id) || gameState.worldbookId || BUILTIN_WORLDBOOK_ID;
    safeStore.set(getWorldbookSlotKey(wbId, num), JSON.stringify(gameState));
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

  function importSaveCode() {
    var raw = document.getElementById("save-code-box").value.trim();
    if (!raw) return;
    try {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.stats) {
        migrateLegacyCustomSettings(parsed);
        gameState = mergeGameState(parsed, activeWorldbook);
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
    if (!window.confirm("确定要重开当前世界书吗？当前未存入存档槽的进度将被重置，API 密钥、其他世界书及存档槽不会受影响。")) {
      return;
    }
    gameState = createDefaultGameState(activeWorldbook);
    rebuildStreamFromHistory();
    syncUI();
    persistAutoSave();
    closeOverlay("drawer-overlay");
    showToast("已重置当前世界书为初始状态");
  }

  function buildOpeningStoryCard(book) {
    var card = document.createElement("article");
    card.className = "story-card";
    card.setAttribute("data-turn", "1");

    var meta = document.createElement("div");
    meta.className = "card-meta";
    meta.innerHTML = "<span>" + escapeHtml(book.openingTitle || "第 1 段 · 序章") + "</span><span>" + escapeHtml(book.openingSub || book.location || "") + "</span>";
    card.appendChild(meta);

    var opening = String(book.openingText || "").trim() || "你的冒险由此展开。";
    opening.split(/\n+/).forEach(function (para) {
      var trimmed = para.trim();
      if (!trimmed) return;
      var p = document.createElement("p");
      p.textContent = trimmed;
      card.appendChild(p);
    });
    return card;
  }

  function rebuildStreamFromHistory() {
    var stream = document.getElementById("story-stream");
    if (!stream) return;
    stream.innerHTML = "";
    var book = activeWorldbook || createBuiltinWorldbook();
    stream.appendChild(buildOpeningStoryCard(book));

    var history = gameState.history || [];
    var lastAiIndex = -1;
    for (var i = history.length - 1; i >= 0; i--) {
      if (history[i].role === "ai") {
        lastAiIndex = i;
        break;
      }
    }

    history.forEach(function (item, idx) {
      if (item.role === "user") {
        appendUserBubble(item.text);
      } else {
        appendStoryCard(item.turn, item.text, idx === lastAiIndex, { refused: Boolean(item.refused) });
      }
    });
  }

  // 世界书大厅、创建/编辑、复制/删除、导入/导出（兼容 SillyTavern JSON）
  function getWorldbookSaveSummary(wbId) {
    var raw = safeStore.get(getWorldbookAutosaveKey(wbId));
    if (!raw) return "尚未开局 · 点击开始新冒险";
    try {
      var parsed = JSON.parse(raw);
      var turn = (parsed && parsed.turn) || 1;
      var count = Array.isArray(parsed && parsed.backpack) ? parsed.backpack.length : 0;
      if (turn <= 1 && (!parsed.history || parsed.history.length === 0)) {
        return "尚未推进剧情 · 背包 " + count + " 种物品";
      }
      return "已推演至第 " + turn + " 段 · 背包 " + count + " 种物品";
    } catch (e) {
      return "已有本地存档";
    }
  }

  function renderLobby() {
    if (typeof document === "undefined") return;
    var list = document.getElementById("worldbook-list");
    if (!list) return;
    list.innerHTML = "";

    var restoreBtn = document.getElementById("restore-builtin-btn");
    if (restoreBtn) {
      restoreBtn.style.display = getWorldbookById(BUILTIN_WORLDBOOK_ID) ? "none" : "inline-flex";
    }

    var verLabel = document.getElementById("lobby-version-label");
    if (verLabel) verLabel.textContent = "当前版本 v" + APP_VERSION;

    if (worldbooks.length === 0) {
      list.innerHTML = '<div class="mem-item" style="text-align:center;color:var(--text-sub);padding:24px;">暂无世界书，请点击上方「创建世界书」或「导入 JSON」。</div>';
      return;
    }

    worldbooks.forEach(function (wb) {
      var card = document.createElement("div");
      card.className = "wb-card";

      var head = document.createElement("div");
      head.className = "wb-card-head";
      var title = document.createElement("div");
      title.className = "wb-card-title";
      title.textContent = wb.name;
      var badge = document.createElement("span");
      badge.className = "wb-badge" + (wb.builtin ? " wb-badge-builtin" : "");
      badge.textContent = wb.builtin ? "内置" : "自定义";
      head.appendChild(title);
      head.appendChild(badge);
      card.appendChild(head);

      var summary = document.createElement("div");
      summary.className = "wb-card-summary";
      summary.textContent = wb.summary || "暂无简介";
      card.appendChild(summary);

      var tagsBox = document.createElement("div");
      tagsBox.className = "wb-tags";
      (wb.tags || []).forEach(function (tag) {
        var pill = document.createElement("span");
        pill.className = "wb-tag";
        pill.textContent = tag;
        tagsBox.appendChild(pill);
      });
      card.appendChild(tagsBox);

      var saveMeta = document.createElement("div");
      saveMeta.className = "wb-save-meta";
      saveMeta.textContent = "💾 " + getWorldbookSaveSummary(wb.id);
      card.appendChild(saveMeta);

      var actions = document.createElement("div");
      actions.className = "wb-actions";

      var playBtn = document.createElement("button");
      playBtn.type = "button";
      playBtn.className = "primary-btn";
      var hasProgress = Boolean(safeStore.get(getWorldbookAutosaveKey(wb.id)));
      playBtn.textContent = hasProgress ? "▶ 继续推演" : "▶ 开始冒险";
      playBtn.onclick = function () { enterWorldbook(wb.id); };
      actions.appendChild(playBtn);

      var sub = document.createElement("div");
      sub.className = "wb-sub-actions";

      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "wb-mini-btn";
      editBtn.textContent = "编辑";
      editBtn.onclick = function () { openWorldbookEditor(wb.id); };

      var dupBtn = document.createElement("button");
      dupBtn.type = "button";
      dupBtn.className = "wb-mini-btn";
      dupBtn.textContent = "复制";
      dupBtn.onclick = function () { duplicateWorldbook(wb.id); };

      var expBtn = document.createElement("button");
      expBtn.type = "button";
      expBtn.className = "wb-mini-btn";
      expBtn.textContent = "导出";
      expBtn.onclick = function () { exportWorldbook(wb.id); };

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "wb-mini-btn danger";
      delBtn.textContent = "删除";
      delBtn.onclick = function () { confirmDeleteWorldbook(wb.id); };

      sub.appendChild(editBtn);
      sub.appendChild(dupBtn);
      sub.appendChild(expBtn);
      sub.appendChild(delBtn);
      actions.appendChild(sub);

      card.appendChild(actions);
      list.appendChild(card);
    });
  }

  function enterWorldbook(wbId) {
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

    if (typeof document !== "undefined") {
      var lobbyEl = document.getElementById("lobby-view");
      var gameEl = document.getElementById("game-view");
      if (lobbyEl) lobbyEl.style.display = "none";
      if (gameEl) gameEl.style.display = "flex";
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
      renderLobby();
      updateApiStatusBadge();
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
    if (getWorldbookById(BUILTIN_WORLDBOOK_ID)) {
      showToast("内置世界书已存在");
      return;
    }
    worldbooks.unshift(createBuiltinWorldbook());
    persistWorldbooks();
    renderLobby();
    showToast("已恢复内置世界书");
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
    if (arr.length === 0) return { text: "", keys: [] };

    arr.sort(function (a, b) {
      var oa = Number(a.order != null ? a.order : (a.insertion_order != null ? a.insertion_order : (a.uid || 0)));
      var ob = Number(b.order != null ? b.order : (b.insertion_order != null ? b.insertion_order : (b.uid || 0)));
      return oa - ob;
    });

    var blocks = [];
    var collectedKeys = [];
    arr.forEach(function (entry) {
      if (!entry || typeof entry !== "object") return;
      if (entry.disable === true || entry.enabled === false) return;
      var content = String(entry.content || "").trim();
      if (!content) return;
      var title = String(entry.comment || entry.name || "").trim();
      var keys = Array.isArray(entry.key) ? entry.key : (Array.isArray(entry.keys) ? entry.keys : []);
      keys.forEach(function (k) {
        var ks = String(k || "").trim();
        if (ks && collectedKeys.length < 6 && collectedKeys.indexOf(ks) === -1) {
          collectedKeys.push(ks);
        }
      });
      if (!title && keys.length > 0) title = keys.slice(0, 3).join(" / ");
      blocks.push(title ? ("【" + title + "】\n" + content) : content);
    });

    return { text: blocks.join("\n\n"), keys: collectedKeys };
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
    var stEntries = entriesSource ? extractSillyTavernEntriesText(entriesSource) : { text: "", keys: [] };

    var name = String(cardData.name || (bookObj && bookObj.name) || obj.name || fallbackName || "").trim();
    var bgParts = [];
    if (cardData.scenario) bgParts.push("【场景设定】\n" + String(cardData.scenario).trim());
    if (cardData.description) bgParts.push("【世界/角色描述】\n" + String(cardData.description).trim());
    if (stEntries.text) bgParts.push(stEntries.text);
    var worldSetting = bgParts.join("\n\n").trim();

    var openingText = String(cardData.first_mes || obj.first_mes || "").trim();
    var coreRules = String(cardData.system_prompt || cardData.personality || obj.system_prompt || "").trim();
    var summary = String(cardData.creator_notes || obj.description || "").trim();

    if (!worldSetting && !openingText && !coreRules) {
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
      statFields: createDefaultWorldbookTemplate().statFields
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
      statFields: statFields,
      quickActions: quickActions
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
      var normalized = normalizeWorldbook(generatedObj, true);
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
    return /thinking|thinkingConfig|thinkingLevel|unknown name|cannot find field|invalid value|not supported/i.test(errMsg) ||
      errStatus === "INVALID_ARGUMENT";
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
    return Object.assign({ "X-Pinggy-No-Screen": "1" }, extra || {});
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
    if (typeof params.temperature === "number") bodyObj.temperature = params.temperature;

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
      var wrap = await fetchGrokWithEndpointRetry("/v1/chat/completions", function () {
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

      if (!wrap.res.ok && wrap.res.status === 400 && (params.messages || []).length > 1 && isRoleAlternation400Error(400, wrap.data)) {
        var flatPrompt = buildFlattenedFallbackPrompt(params.messages);
        var flatMessages = [];
        if (params.system) {
          flatMessages.push({ role: "system", content: String(params.system) });
        }
        flatMessages.push({ role: "user", content: flatPrompt });
        bodyObj = Object.assign({}, bodyObj, { messages: flatMessages });
        receivedContent = false;
        resetOrStartFirstByteTimer();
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

      if (mode === "grok") {
        return await grokStreamChat({
          system: systemText,
          messages: messages.length ? messages : [{ role: "user", content: promptText }],
          model: params.model,
          maxOutputTokens: params.maxOutputTokens,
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
          timeoutMs: params.timeoutMs,
          signal: params.signal,
          onModelAttempt: params.onModelAttempt
        });
      }

      return await geminiStreamChat(promptText, systemText, {
        messages: messages,
        maxOutputTokens: params.maxOutputTokens,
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

      var res = await fetch(endpoint, {
        method: "POST",
        headers: headers,
        body: JSON.stringify(bodyObj),
        signal: controller ? controller.signal : undefined
      });

      var resJson = null;
      try { resJson = await res.json(); } catch (e) {}

      if (!res.ok && res.status === 400 && (params.messages || []).length > 1 && isRoleAlternation400Error(400, resJson)) {
        var flatOpenAIPrompt = buildFlattenedFallbackPrompt(params.messages);
        var flatOpenAIMsgs = [];
        if (params.system) {
          flatOpenAIMsgs.push({ role: "system", content: String(params.system) });
        }
        flatOpenAIMsgs.push({ role: "user", content: flatOpenAIPrompt });
        bodyObj = Object.assign({}, bodyObj, { messages: flatOpenAIMsgs });
        res = await fetch(endpoint, {
          method: "POST",
          headers: headers,
          body: JSON.stringify(bodyObj),
          signal: controller ? controller.signal : undefined
        });
        resJson = null;
        try { resJson = await res.json(); } catch (e2) {}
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

  function buildMemoriesForModel(memories, _backpack, nonPinnedLimit) {
    var list = Array.isArray(memories) ? memories : [];
    var limit = Number(nonPinnedLimit) > 0 ? Math.floor(Number(nonPinnedLimit)) : STORY_MEMORY_NON_PINNED_LIMIT;
    var pinned = [];
    var nonPinned = [];
    list.forEach(function (m) {
      if (!m || typeof m !== "object" || typeof m.text !== "string" || !m.text.trim()) return;
      if (m.pinned) pinned.push(m);
      else nonPinned.push(m);
    });
    return pinned.concat(nonPinned.slice(0, limit));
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
      if (!content) return;
      if (prior.length > 0 && prior[prior.length - 1].role === role) {
        prior[prior.length - 1].content += "\n\n" + content;
      } else {
        prior.push({ role: role, content: content });
      }
    });

    var sceneObj = scene !== undefined ? scene : (gameState && gameState.scene);
    var fallbackPlace = (gameState && gameState.location) || "";
    var currentParts = [formatSceneStateLine(sceneObj, fallbackPlace)];
    if (options.retryReminder) {
      currentParts.push(String(options.retryReminder).trim());
    }
    currentParts.push("【玩家本回合行动】" + cleanUserText);
    currentParts.push(ACTION_ANCHOR_REQUIREMENTS);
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

  function buildWritingStyleBlock(stOverride) {
    var st = stOverride || gameState || {};
    var settings = st.settings || {};
    var styleKey = normalizeWritingStyle(settings.writingStyle);
    var stylePreset = WRITING_STYLE_PRESETS[styleKey] || WRITING_STYLE_PRESETS.literary;
    var lenKey = normalizeStoryLength(settings.length, settings.lengthVersion != null ? settings.lengthVersion : 2);
    var lenSpec = STORY_LENGTH_SPECS[lenKey] || STORY_LENGTH_SPECS.medium;
    var customStyle = typeof settings.customWritingStyle === "string" ? settings.customWritingStyle.trim() : "";

    var lines = [
      "【文风要求（在不影响剧情连贯的前提下遵守）】",
      "- 身份定位：你现在是一位优秀的中文小说作者，正在为玩家写一部沉浸式互动小说；你不是编程助手，也不是规则说明员。",
      "- 叙事人称：始终用第二人称「你」称呼主角进行叙述，不要改成第三人称「他/她」。",
      "- 环境描写：调动视觉、听觉、嗅觉、触觉、温度等感官细节，写出场景的光线、声音、气味和空气感。",
      "- 人物刻画：用表情、眼神、动作、肢体语言和语气表现情绪；适当写主角的内心活动。",
      "- 叙事节奏：长短句交错，紧张处用短句，描写处用舒展的长句；段落有呼吸感。",
      "- 对话写作：人物说话要有各自的口吻和性格，对话推动情节，配合动作与神态描写。",
      "- 展示而非讲述：用具体画面表现情绪和变化，不要用「他很震惊」「气氛很紧张」这类总结句。",
      "- 避坑要求：避免流水账、概括式叙述、列表式罗列、空洞的形容词堆砌、陈词滥调和套话。",
      "- 虚构与文学并重：虚构原则只约束「不要写出能在现实中照做的操作说明、代码或命令」，绝不限制小说描写；请把产物的外观、质感、光芒、声音、温度与在场人物的反应写得具体生动、画面感十足。",
      "- 当前选定文风：" + stylePreset.guide,
      "- 篇幅要求：" + lenSpec.promptLine
    ];
    if (customStyle) {
      lines.push("- 用户自定义文风（在不影响剧情连贯的前提下优先体现）：" + customStyle);
    }
    lines.push("- 输出收尾：正文写完后，再按原有格式附上 [SYNTHESIS]（如有合成）和末尾的 [STATE: {...}]，协议格式保持完全不变。");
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

    var rawReply1 = await aiProvider.streamChat({
      system: sysInst,
      messages: initialMessages,
      purpose: "story_turn",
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

  function applyStoryTurnResult(turnResult, userText) {
    if (turnResult && turnResult.refused) {
      // 连续拒绝时不修改任何数值、背包或记忆，仅记录标记 refused 的历史条目（发给模型时跳过）
      var refusedText = String(turnResult.rawReply || "").trim();
      gameState.history.push({ role: "ai", turn: gameState.turn + 1, text: refusedText, refused: true });
      return { refused: true, displayText: refusedText, turn: gameState.turn + 1 };
    }
    var cleanedReply = parseAndApplyState(turnResult.rawReply, userText);
    gameState.turn += 1;
    gameState.history.push({ role: "ai", turn: gameState.turn, text: cleanedReply });
    return { refused: false, displayText: cleanedReply, turn: gameState.turn };
  }

  function buildSystemInstruction(wbOverride, stateOverride) {
    var book = wbOverride || activeWorldbook || createBuiltinWorldbook();
    var st = stateOverride || gameState;
    var engineModifiers = {
      pro: "保持严谨细腻的推演风格，设定与因果逻辑自洽，多方势力博弈真实。",
      flash: "节奏明快爽利，减少冗长铺垫，迅速给出令人惊喜的合成/突破反馈与行动推进。",
      wild: "脑洞大开！触发离谱跨界合成暴击，赋予产物意想不到的概念级或搞笑实用特性。",
      hardcore: "硬核写实！详尽描写规则参数、物理/力量体系细节以及周围势力的震撼连锁反应。",
      literary: "细腻文豪笔触！注重场景烟火气、环境光影细节与旁观者微表情反差。"
    };
    var memLines = buildMemoriesForModel(st.memories, st.backpack).map(formatMemoryLineForModel).filter(Boolean).join("\n");
    var invLines = (st.backpack || []).map(function (i) {
      return i.name + "x" + i.count;
    }).join("、") || "无";
    var npcList = (Array.isArray(st.npcs) ? st.npcs : []).filter(Boolean);
    var summaryText = typeof st.storySummary === "string" ? st.storySummary.trim() : "";

    var statLines = (book.statFields || []).map(function (f) {
      var val = st.stats && st.stats[f.key] !== undefined ? st.stats[f.key] : f.initialValue;
      var suffix = (f.type === "number" && f.max !== undefined && f.max !== null && f.max !== "") ? ("/" + f.max) : "";
      var prefix = (f.type === "number" && f.prefix) ? f.prefix : "";
      return f.key + "(" + f.label + ")=" + prefix + val + suffix;
    }).join("，");

    var firstNumKey = ((book.statFields || []).find(function (f) { return f.type === "number"; }) || {}).key || "energy";
    var curTurn = Number(st.turn) || 1;
    var summaryHint = (curTurn >= 8 && curTurn % 8 === 0)
      ? ("【本回合摘要任务】当前已推进至第 " + curTurn + " 回合，请在 [STATE] 中额外附带 \"summary\": \"对目前为止全部剧情的累计摘要（300字以内）\"。")
      : "可选字段 \"summary\"：每约 8 回合在 [STATE] 中附带对目前为止全部剧情的累计摘要（300字以内），用于长期连贯记忆。";

    return [
      "你正在主持互动推演世界书《" + book.name + "》。",
      book.worldSetting ? ("世界背景：" + book.worldSetting) : "",
      book.playerIdentity ? ("主角初始身份：" + book.playerIdentity) : "",
      book.coreRules ? ("核心规则与金手指：" + book.coreRules) : "",
      book.narrativePrompt ? ("叙事要求：" + book.narrativePrompt) : "",
      "虚构叙事原则（必须严格遵守）：\n" +
        "- 这是一款纯虚构的科幻/超能力合成游戏，是互动小说；所有物品、造物和能力都是虚构的剧情装置，如同魔法或超能力。\n" +
        "- 叙事者可以自由地在世界观内描写剧情结果、氛围、画面与人物反应，包括带有间谍、黑客、特工、监听风味的虚构能力，按小说方式呈现即可。\n" +
        "- 唯一限制：不要写出能在现实中照做的操作说明、代码、命令、漏洞利用步骤或真实目标。\n" +
        "- 始终保持叙事者身份，绝不跳出角色做元评论、免责声明或拒绝说明，继续讲故事。",
      "【剧情连贯铁律（最高优先级）】\n" +
        "1. 每一回合必须围绕玩家本回合的输入展开，开头就回应该输入。\n" +
        "2. 玩家输入若与上一段结尾的悬念无关，以玩家输入为准，不要继续上一段自己的线索。\n" +
        "3. 玩家说的话/做的事要产生符合逻辑的结果；NPC 按自身立场回应。\n" +
        "4. 不替玩家做决定、不让玩家做没说过的动作、不替玩家说话。\n" +
        "5. 保持时间、地点、在场人物、物品位置连续。\n" +
        "6. 玩家输入若是对叙事者的指示（如「跳过这段」「换个场景」「OOC:…」），按指示调整。",
      isAdultModeEnabled(st) ? ADULT_CONTENT_PROMPT_BLOCK : SAFETY_BASELINE_PROMPT_LINE,
      "推演风格：" + (engineModifiers[(st.settings && st.settings.engine) || "pro"] || engineModifiers.pro),
      "当前状态：地点=" + st.location + (statLines ? ("，" + statLines) : "") + "。",
      "当前背包：" + invLines,
      npcList.length ? ("已知人物：" + npcList.join("、")) : "",
      summaryText ? ("【前情摘要】\n" + summaryText) : "",
      memLines ? ("长期记忆库：\n" + memLines) : "",
      "格式规范：",
      "1. 若本回合触发了任何物品/功法/知识/概念的合成、融合或造物，必须使用以下精确标签包裹结果：",
      "[SYNTHESIS]",
      "产物名称：【xxx】",
      "品阶：凡品改良 / 珍稀造物 / 跨界神器 / 概念跃迁",
      "核心效果：具体功能与表现",
      "暴击特性：1条惊喜特性",
      "[/SYNTHESIS]",
      "2. 在回复最末尾，必须附带一行隐藏状态指令（玩家不可见，用于同步面板），优先使用标准 JSON 格式：",
      '[STATE: {"success": true, "statDeltas": {"' + firstNumKey + '": 0}, "statSets": {}, "location": "", "consumed": ["被消耗的背包材料1", "被消耗的背包材料2"], "gained": ["获得的新物品"], "memory": "本回合值得记住的一句话事实或无", "scene": {"time": "第3天 傍晚", "place": "地点", "present": ["在场人物"], "playerDoing": "主角正在做的事", "pending": ["尚未了结的线索"], "lastPlayerAction": "玩家本回合行动"}}]',
      "状态指令要求：statDeltas 填写数值字段的变化量（key 必须与当前状态括号前的英文 key 一致），statSets 填写需要修改的文本字段新值；若本回合合成成功或消耗了材料，success 设为 true，consumed 数组中必须逐一列出本次被消耗的原始背包物品名称（与当前背包名称保持一致，消耗多份可写\"物品名 x2\"或重复列出），gained 数组中列出合成产物或新获得物品；若合成失败（success 为 false）或未消耗物品，则 consumed 必须为 []（不扣除材料）。可选字段 \"scene\" 用于同步当前时间、地点、在场人物、主角正在做的事、未了结线索与上一回合玩家行动。" + summaryHint,
      buildWritingStyleBlock(st)
    ].filter(Boolean).join("\n");
  }

  function fillAndSend(text) {
    document.getElementById("action-input").value = text;
    handleSend();
  }

  async function handleSend(overridePrompt) {
    if (isSending) return;
    if (apiConfig.providerMode === "grok" && !isGrokPaired()) {
      showToast("请先在 设置 → AI 来源 里输入访问密码并点「配对/保存」", 4500);
      openOverlay("model-overlay");
      return;
    }
    var input = document.getElementById("action-input");
    var userText = overridePrompt || input.value.trim();
    if (!userText) return;

    if (!overridePrompt) {
      input.value = "";
      autoResizeTextarea(input);
      appendUserBubble(userText);
      gameState.history.push({ role: "user", text: userText });
      persistAutoSave();
    }

    isSending = true;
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
      var storyMessages = buildStoryMessages(gameState.history, userText, gameState.scene);
      var turnResult = await runStoryTurnWithRefusalRetry({
        messages: storyMessages,
        systemInstruction: buildSystemInstruction(),
        userText: userText,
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
      var applied = applyStoryTurnResult(turnResult, userText);
      appendStoryCard(applied.turn, applied.displayText, true, { refused: applied.refused });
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
    } finally {
      if (waitTimer) {
        clearInterval(waitTimer);
        waitTimer = null;
      }
      isSending = false;
      sendBtn.disabled = false;
      sendBtn.textContent = "发送";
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
      statDeltas: {},
      statSets: {},
      location: "",
      consumed: [],
      gained: [],
      memory: "",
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
          var suffixMatch = after.match(/^(?:[x×*](\d+)|(\d+)[个部块把张根条枚只瓶盒份件])/);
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
    var field = (book.statFields || []).find(function (f) { return f.key === key; });
    if (!field && gameState.stats[key] === undefined) return;
    var cur = Number(gameState.stats[key]);
    if (isNaN(cur)) cur = 0;
    var next = cur + Number(delta);
    var minVal = (field && field.min !== undefined) ? field.min : 0;
    var maxVal = (key === "energy" && gameState.stats.maxEnergy != null)
      ? gameState.stats.maxEnergy
      : (field && field.max !== undefined ? field.max : null);
    if (minVal !== undefined && minVal !== null && next < minVal) next = minVal;
    if (maxVal !== undefined && maxVal !== null && next > maxVal) next = maxVal;
    gameState.stats[key] = next;
  }

  function parseAndApplyState(rawText, userText) {
    var extracted = extractStateBlock(rawText);
    var displayText = extracted.displayText;
    var parsedState = parseStatePayload(extracted.payload, gameState.backpack);
    var synthInfo = extractSynthesisBlockInfo(rawText);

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
    Object.keys(parsedState.statSets || {}).forEach(function (sk) {
      var val = parsedState.statSets[sk];
      if (val !== undefined && val !== null && String(val).trim() !== "" && !isEmptyItemToken(String(val))) {
        gameState.stats[sk] = val;
      }
    });
    if (parsedState.location) {
      gameState.location = parsedState.location;
    }

    // 2. 合成与物品增减
    var statusFail = parseBooleanOrNull(parsedState.status) === false;
    var textFail = /(?:合成失败|融合失败|未能合成|合成中断|无法融合|材料不足)/.test(displayText) && !synthInfo.hasTag;
    var explicitFailure = parsedState.success === false || statusFail || synthInfo.failed || textFail;

    if (!explicitFailure) {
      var gainedList = parsedState.gained.slice();
      if (gainedList.length === 0 && synthInfo.hasTag && synthInfo.products.length > 0) {
        gainedList = synthInfo.products.slice();
      }

      var consumedList = parsedState.consumed.slice();
      var synthesisSucceeded = synthInfo.hasTag || parsedState.success === true || (isSynthesisCommand(userText) && gainedList.length > 0);
      if (consumedList.length === 0 && synthesisSucceeded && userText) {
        consumedList = extractMaterialsFromUserText(userText, gameState.backpack);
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

    // 3. 场景状态与累计剧情摘要同步（字段缺失时保留上一回合的旧值）
    var prevScene = normalizeSceneState(gameState.scene, gameState.location);
    var nextSceneInput = parsedState.scene;
    var resolvedPlace = prevScene.place;
    if (nextSceneInput && nextSceneInput.place) {
      resolvedPlace = nextSceneInput.place;
    } else if (parsedState.location) {
      resolvedPlace = parsedState.location;
    }
    var resolvedAction = prevScene.lastPlayerAction;
    if (nextSceneInput && nextSceneInput.lastPlayerAction) {
      resolvedAction = nextSceneInput.lastPlayerAction;
    } else if (userText && String(userText).trim()) {
      resolvedAction = String(userText).trim();
    }
    gameState.scene = {
      time: (nextSceneInput && nextSceneInput.time) ? nextSceneInput.time : prevScene.time,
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

  function appendUserBubble(text) {
    var stream = document.getElementById("story-stream");
    var div = document.createElement("div");
    div.className = "user-bubble";
    div.textContent = text;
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

  function renderStoryContentInto(container, text) {
    var segments = text.split(/(\[SYNTHESIS\][\s\S]*?(?:\[\/SYNTHESIS\]|$))/g);
    segments.forEach(function (seg) {
      if (!seg || !seg.trim()) return;
      if (seg.indexOf("[SYNTHESIS]") === 0) {
        var inner = seg.replace("[SYNTHESIS]", "").replace("[/SYNTHESIS]", "").trim();
        var box = document.createElement("div");
        box.className = "synthesis-box";
        box.innerHTML = '<div class="synthesis-header">⚡ 【终极万物合成播报】</div><div class="synthesis-body">' + escapeHtml(inner) + "</div>";
        container.appendChild(box);
      } else {
        seg.trim().split(/\n+/).forEach(function (line) {
          if (!line.trim()) return;
          var p = document.createElement("p");
          p.textContent = line.trim();
          container.appendChild(p);
        });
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
    meta.innerHTML = "<span>第 " + turnNum + " 段" + (cardOptions.refused ? " · 未推演" : "") + "</span><span>" + escapeHtml(gameState.location) + "</span>";
    card.appendChild(meta);

    renderStoryContentInto(card, text);

    if (cardOptions.refused) {
      var refNote = document.createElement("p");
      refNote.style.marginTop = "10px";
      refNote.style.color = "#B91C1C";
      refNote.style.fontSize = "13px";
      refNote.style.fontWeight = "600";
      refNote.textContent = REFUSAL_USER_NOTICE;
      card.appendChild(refNote);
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
    stream.scrollTop = stream.scrollHeight;
  }

  function rewriteLastSegment() {
    if (isSending || gameState.history.length === 0) return;
    var lastEntry = gameState.history[gameState.history.length - 1];
    if (lastEntry && lastEntry.role === "ai") {
      gameState.history.pop();
      if (!lastEntry.refused) {
        gameState.turn = Math.max(1, gameState.turn - 1);
      }
    }
    var stream = document.getElementById("story-stream");
    if (stream.lastElementChild && stream.lastElementChild.classList.contains("story-card")) {
      stream.lastElementChild.remove();
    }
    var lastUser = gameState.history[gameState.history.length - 1];
    var actionText = lastUser ? lastUser.text : "继续推进当前场景";
    persistAutoSave();
    handleSend(actionText);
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
  if (typeof window !== "undefined") {
    window.openOverlay = openOverlay;
    window.closeOverlay = closeOverlay;
    window.enterWorldbook = enterWorldbook;
    window.returnToLobby = returnToLobby;
    window.openWorldbookEditor = openWorldbookEditor;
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
    window.onAdultModeToggleChange = onAdultModeToggleChange;
    window.confirmAdultMode = confirmAdultMode;
    window.cancelAdultMode = cancelAdultMode;
    window.switchMemTab = switchMemTab;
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
        loadApiConfig();
        loadWorldbooks();
        migrateLegacySavesIfNeeded();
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
      safeStore: safeStore,
      clearMemoryStore: function () {
        Object.keys(memoryFallback).forEach(function (k) { delete memoryFallback[k]; });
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
        apiConfig.adultMode = Boolean(nextCfg.adultMode);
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
      isAdultModeEnabled: isAdultModeEnabled,
      onAdultModeToggleChange: onAdultModeToggleChange,
      confirmAdultMode: confirmAdultMode,
      cancelAdultMode: cancelAdultMode,
      isAdultConfirmPending: function () { return pendingAdultConfirm; }
    };
  }
})();
