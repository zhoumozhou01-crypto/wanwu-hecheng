(function () {
  "use strict";

  var APP_VERSION = "1.0.1";
  var VERSION_STORAGE_KEY = "synth_earth_app_version";
  var RELOAD_GUARD_KEY = "synth_earth_reloaded_for";
  var API_CONFIG_STORAGE_KEY = "synth_earth_api_config";
  var AUTOSAVE_STORAGE_KEY = "synth_earth_autosave";
  var SLOT_STORAGE_PREFIX = "synth_earth_slot_";

  var DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";
  var PRESET_GEMINI_MODELS = [
    { id: "gemini-4-hydrogen", label: "gemini-4-hydrogen（推荐·免费额度最友好）" },
    { id: "gemini-4-neon", label: "gemini-4-neon" },
    { id: "gemini-4-carbon", label: "gemini-4-carbon" },
    { id: "gemini-flash-latest", label: "gemini-flash-latest" },
    { id: "gemini-pro-latest", label: "gemini-pro-latest" }
  ];

  // 全局异常捕获，避免移动端白屏无提示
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

  function createDefaultGameState() {
    return {
      turn: 1,
      location: "东京·台东区·浅草桥",
      stats: {
        role: "普通青年",
        perm: "Lv.1 万物融汇",
        energy: 100,
        maxEnergy: 100,
        money: 5000,
        shock: 0
      },
      backpack: [
        { name: "旧智能手机", count: 2 },
        { name: "老式充电宝", count: 1 }
      ],
      npcs: ["佐藤健太（隔壁五金铺老板 · 友善）"],
      memories: [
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
      history: [],
      settings: {
        engine: "pro",
        length: "short",
        autoEnhance: true
      }
    };
  }

  function createDefaultApiConfig() {
    return {
      providerMode: "gemini",
      geminiKey: "",
      geminiModel: DEFAULT_GEMINI_MODEL,
      geminiCustomModel: "",
      thinkingLevel: "low",
      customUrl: "",
      customKey: "",
      customModel: ""
    };
  }

  var gameState = createDefaultGameState();
  var apiConfig = createDefaultApiConfig();
  var currentMemFilter = "全部";
  var isSending = false;
  var pendingUpdateVersion = "";
  var startupMigratedFromModel = "";

  function mergeGameState(parsed) {
    var def = createDefaultGameState();
    if (!parsed || typeof parsed !== "object") return def;
    var mergedStats = Object.assign({}, def.stats, parsed.stats || {});
    var mergedSettings = Object.assign({}, def.settings, parsed.settings || {});
    // 不把密钥留在 gameState 中
    delete mergedSettings.customKey;
    return {
      turn: typeof parsed.turn === "number" && parsed.turn >= 1 ? parsed.turn : def.turn,
      location: typeof parsed.location === "string" && parsed.location ? parsed.location : def.location,
      stats: mergedStats,
      backpack: Array.isArray(parsed.backpack) ? parsed.backpack : def.backpack,
      npcs: Array.isArray(parsed.npcs) ? parsed.npcs : def.npcs,
      memories: Array.isArray(parsed.memories) ? parsed.memories : def.memories,
      history: Array.isArray(parsed.history) ? parsed.history : [],
      settings: mergedSettings
    };
  }

  function normalizeGeminiModelId(modelName) {
    return String(modelName || "").replace(/^models\//i, "").trim();
  }

  function isDeprecatedGeminiModel(modelName) {
    var clean = normalizeGeminiModelId(modelName).toLowerCase();
    if (!clean) return false;
    if (/^gemini-(1\.0|1\.5|2\.0|2\.5)(-|\/|$)/.test(clean)) return true;
    return clean === "gemini-pro" || clean === "gemini-pro-vision" || clean === "gemini-3-pro-preview";
  }

  function hasSelectOption(selEl, val) {
    if (!selEl || !val) return false;
    for (var i = 0; i < selEl.options.length; i++) {
      if (selEl.options[i].value === val) return true;
    }
    return false;
  }

  function loadApiConfig() {
    startupMigratedFromModel = "";
    var raw = safeStore.get(API_CONFIG_STORAGE_KEY);
    var def = createDefaultApiConfig();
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
          if (migrated) persistApiConfig();
          return;
        }
      } catch (e) {}
    }
    apiConfig = def;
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
    if (id === "model-overlay") syncSettingsUI();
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
    var cUrlEl = document.getElementById("custom-base-url");
    var cKeyEl = document.getElementById("custom-api-key");
    var cModEl = document.getElementById("custom-model-id");
    if (gKeyEl) apiConfig.geminiKey = gKeyEl.value.trim();
    if (gSelEl && gSelEl.value !== "__custom__") apiConfig.geminiModel = gSelEl.value;
    if (gCustomEl) apiConfig.geminiCustomModel = gCustomEl.value.trim();
    if (cUrlEl) apiConfig.customUrl = cUrlEl.value.trim();
    if (cKeyEl) apiConfig.customKey = cKeyEl.value.trim();
    if (cModEl) apiConfig.customModel = cModEl.value.trim();
    persistApiConfig();
    updateApiStatusBadge();
  }

  function getEffectiveGeminiModel() {
    var custom = (apiConfig.geminiCustomModel || "").trim();
    var selEl = document.getElementById("gemini-model-select");
    var customInputEl = document.getElementById("gemini-model-custom");
    if (customInputEl && customInputEl.value.trim()) {
      custom = customInputEl.value.trim();
    }
    var model = custom || (selEl && selEl.value !== "__custom__" ? selEl.value : "") || apiConfig.geminiModel || DEFAULT_GEMINI_MODEL;
    return normalizeGeminiModelId(model);
  }

  function syncUI() {
    document.getElementById("header-sub").textContent = "第" + gameState.turn + "段 · " + gameState.location;
    document.getElementById("stat-role").textContent = gameState.stats.role;
    document.getElementById("stat-perm").textContent = gameState.stats.perm;
    document.getElementById("stat-energy").textContent = gameState.stats.energy + "/" + gameState.stats.maxEnergy;
    document.getElementById("stat-money").textContent = "¥" + Number(gameState.stats.money).toLocaleString();
    document.getElementById("stat-shock").textContent = gameState.stats.shock + "/100";
    renderDrawer();
    renderMemoryList();
    syncSettingsUI();
  }

  function syncSettingsUI() {
    // 接口模式切换按钮
    var isOpenAI = apiConfig.providerMode === "openai";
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

    // 篇幅偏好
    var lenShort = document.getElementById("len-short");
    var lenLong = document.getElementById("len-long");
    if (lenShort) lenShort.classList.toggle("active", gameState.settings.length !== "long");
    if (lenLong) lenLong.classList.toggle("active", gameState.settings.length === "long");

    // 自动记忆开关
    var autoToggle = document.getElementById("auto-enhance-toggle");
    if (autoToggle) autoToggle.checked = gameState.settings.autoEnhance !== false;

    updateApiStatusBadge();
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
    var el = document.getElementById("effective-model-label");
    if (!el) return;
    el.textContent = "当前生效模型：" + getEffectiveGeminiModel();
  }

  function updateApiStatusBadge() {
    var badge = document.getElementById("api-status-badge");
    if (!badge) return;
    if (apiConfig.providerMode === "openai") {
      if (apiConfig.customUrl) {
        badge.className = "status-badge status-badge-green";
        badge.textContent = "● 已启用自定义 OpenAI 接口 · 模型：" + (apiConfig.customModel || "gpt-4o");
      } else {
        badge.className = "status-badge status-badge-warn";
        badge.textContent = "● 已切换自定义接口，但尚未填写 Base URL";
      }
    } else {
      if (apiConfig.geminiKey) {
        badge.className = "status-badge status-badge-green";
        badge.textContent = "● 已配置 Google AI Studio 密钥（本地保存）· 模型：" + getEffectiveGeminiModel();
      } else {
        badge.className = "status-badge status-badge-warn";
        badge.textContent = "● 未配置 Google AI Studio 密钥 · 请在下方填写后开始推演";
      }
    }
  }

  function switchProviderMode(mode) {
    apiConfig.providerMode = mode === "openai" ? "openai" : "gemini";
    persistApiConfig();
    syncSettingsUI();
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
      persistApiConfig();
    }
    updateEffectiveModelLabel();
    updateApiStatusBadge();
  }

  function onGeminiCustomModelInput() {
    var sel = document.getElementById("gemini-model-select");
    var customInput = document.getElementById("gemini-model-custom");
    if (!customInput) return;
    var val = customInput.value.trim();
    apiConfig.geminiCustomModel = val;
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

  function saveGeminiConfig() {
    var keyVal = document.getElementById("gemini-api-key").value.trim();
    var selVal = document.getElementById("gemini-model-select").value;
    var customModelVal = document.getElementById("gemini-model-custom").value.trim();

    if (selVal === "__custom__" && !customModelVal) {
      showToast("请填写手动输入的模型 ID，或从下拉框选择预设模型");
      return;
    }

    apiConfig.providerMode = "gemini";
    apiConfig.geminiKey = keyVal;
    if (selVal !== "__custom__") {
      apiConfig.geminiModel = selVal;
    }
    apiConfig.geminiCustomModel = customModelVal;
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

  function saveCustomApi() {
    var url = document.getElementById("custom-base-url").value.trim();
    var key = document.getElementById("custom-api-key").value.trim();
    var model = document.getElementById("custom-model-id").value.trim();
    if (!url) {
      showToast("请先填写 Base URL");
      return;
    }
    apiConfig.providerMode = "openai";
    apiConfig.customUrl = url;
    apiConfig.customKey = key;
    apiConfig.customModel = model;
    persistApiConfig();
    syncSettingsUI();
    showToast("已保存并启用自定义 OpenAI 接口");
  }

  async function refreshGeminiModels(options) {
    options = options || {};
    if (!options.fromSave) {
      captureApiInputsSilently();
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
            var disp = m.displayName ? String(m.displayName).trim() : "";
            labelMap[id] = disp && disp !== id ? (id + "（" + disp + "）") : id;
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

  async function testApiConnection() {
    captureApiInputsSilently();
    showToast("正在测试接口连通性，请稍候...");
    var fallbackNotice = "";
    try {
      var reply = await callLLM("请只回复“连接成功”四个字，不要附加其他内容。", "你是连通性测试助手。", {
        maxOutputTokens: 2048,
        timeoutMs: 60000,
        onFallback: function (fromModel, toModel) {
          fallbackNotice = "模型「" + fromModel + "」404 不可用，已自动回退至 " + toModel + " 并连接成功！";
        }
      });
      if (reply && reply.trim()) {
        showToast(fallbackNotice ? ("⚠️ " + fallbackNotice) : "✅ 接口连接成功！", fallbackNotice ? 4500 : 2400);
      } else {
        showToast("已收到响应，但内容为空");
      }
    } catch (err) {
      showToast("连接失败：" + (err.message || "未知错误"));
      var banner = document.getElementById("error-banner");
      var text = document.getElementById("error-text");
      if (banner && text) {
        text.textContent = "测试连接失败：" + (err.message || "未知错误");
        banner.style.display = "flex";
      }
    }
  }

  function renderDrawer() {
    document.getElementById("drawer-location").textContent = gameState.location;
    var bp = document.getElementById("backpack-list");
    bp.innerHTML = "";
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
    var name = inp.value.trim();
    if (!name) return;
    var existing = gameState.backpack.find(function (i) {
      return i.name === name;
    });
    if (existing) existing.count += 1;
    else gameState.backpack.push({ name: name, count: 1 });
    inp.value = "";
    renderDrawer();
    persistAutoSave();
    showToast("已收纳：" + name);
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

  var ENGINE_MODEL_MAP = {
    flash: "gemini-4-hydrogen",
    pro: "gemini-4-neon",
    hardcore: "gemini-4-neon"
  };

  // 引擎与篇幅偏好
  function selectEngine(engineId, cardEl) {
    captureApiInputsSilently();
    gameState.settings.engine = engineId;
    document.querySelectorAll("#engine-cards .select-card").forEach(function (c) {
      c.classList.remove("active");
    });
    if (cardEl) cardEl.classList.add("active");
    persistAutoSave();

    var mappedModel = ENGINE_MODEL_MAP[engineId];
    if (mappedModel && apiConfig.providerMode === "gemini" && !(apiConfig.geminiCustomModel || "").trim()) {
      var selEl = document.getElementById("gemini-model-select");
      if (!selEl || hasSelectOption(selEl, mappedModel)) {
        apiConfig.geminiModel = mappedModel;
        persistApiConfig();
        syncSettingsUI();
        showToast("已切换推演引擎（模型同步为 " + mappedModel + "）");
        return;
      }
    }
    showToast("已切换推演风格引擎");
  }

  function setStoryLength(len) {
    gameState.settings.length = len;
    document.getElementById("len-short").classList.toggle("active", len === "short");
    document.getElementById("len-long").classList.toggle("active", len === "long");
    persistAutoSave();
  }

  // 存档与导入导出（保存于 localStorage，不丢失且不导出密钥）
  function persistAutoSave() {
    safeStore.set(AUTOSAVE_STORAGE_KEY, JSON.stringify(gameState));
  }

  function saveSlot(num) {
    safeStore.set(SLOT_STORAGE_PREFIX + num, JSON.stringify(gameState));
    showToast("已保存至存档槽 " + num);
  }

  function loadSlot(num) {
    var raw = safeStore.get(SLOT_STORAGE_PREFIX + num);
    if (!raw) {
      showToast("存档槽 " + num + " 为空");
      return;
    }
    try {
      var parsed = JSON.parse(raw);
      migrateLegacyCustomSettings(parsed);
      gameState = mergeGameState(parsed);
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
        gameState = mergeGameState(parsed);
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
    if (!window.confirm("确定要重开新局吗？当前未存入存档槽的进度将被重置，API 密钥和存档槽不会受影响。")) {
      return;
    }
    gameState = createDefaultGameState();
    rebuildStreamFromHistory();
    syncUI();
    persistAutoSave();
    closeOverlay("drawer-overlay");
    showToast("已重置为初始开局状态");
  }

  function rebuildStreamFromHistory() {
    var stream = document.getElementById("story-stream");
    var firstCard = stream.querySelector('[data-turn="1"]');
    stream.innerHTML = "";
    if (firstCard) stream.appendChild(firstCard);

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
        appendStoryCard(item.turn, item.text, idx === lastAiIndex);
      }
    });
  }

  // 错误信息中文格式化
  function formatGeminiError(status, errData, modelName) {
    var apiErr = (errData && errData.error) || {};
    var errStatus = String(apiErr.status || "");
    var errMsg = String(apiErr.message || "");

    if (status === 400) {
      if (errStatus === "INVALID_ARGUMENT" && /api key not valid/i.test(errMsg)) {
        return "API 密钥无效（400）：请检查 Google AI Studio 密钥是否填写正确或有多余空格。";
      }
      if (/API_KEY_INVALID/i.test(JSON.stringify(errData))) {
        return "API 密钥无效（400）：请确认你粘贴的是有效的 Google AI Studio 密钥。";
      }
      if (/User location is not supported/i.test(errMsg) || errStatus === "FAILED_PRECONDITION") {
        return "当前所在网络地区不支持直接调用（400）：请开启或切换支持地区的网络代理（如日本、新加坡、美国节点）。";
      }
      return "请求参数有误（400）：" + (errMsg || "请检查模型 ID 或输入内容");
    }
    if (status === 401 || status === 403) {
      return "密钥无效或无访问权限（" + status + "）：请核对 Google AI Studio API 密钥及模型权限。";
    }
    if (status === 404) {
      return "模型不存在或已下架（404）：未找到模型「" + modelName + "」，请点击「🔄 刷新可用模型」或切换其他模型。";
    }
    if (status === 429) {
      return "API 额度已用完或触发限流（429）：免费额度可能已耗尽或请求过快，请稍后再试或检查 Google AI Studio 配额。";
    }
    if (status >= 500) {
      return "Google AI 服务端暂时繁忙或出错（" + status + "）：请稍后点击重试，或尝试切换其他模型。";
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

  function processGeminiChunkPayload(chunk, targetModel, state, onChunk) {
    if (!chunk || typeof chunk !== "object") return;
    if (chunk.error) {
      throw new Error(formatGeminiError(chunk.error.code || 500, chunk, targetModel));
    }
    if (chunk.promptFeedback && chunk.promptFeedback.blockReason) {
      throw new Error("请求触发安全过滤（" + chunk.promptFeedback.blockReason + "），请调整输入内容后重试。");
    }
    var candidate = chunk.candidates && chunk.candidates[0];
    if (!candidate) return;
    state.hasCandidate = true;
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

  function consumeGeminiSseEvent(eventBlock, targetModel, state, onChunk) {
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
    processGeminiChunkPayload(parsed, targetModel, state, onChunk);
  }

  async function sendGeminiStreamRequest(targetModel, apiKey, payload, signal, onChunk) {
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
      hasCandidate: false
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
              consumeGeminiSseEvent(events[i], targetModel, state, onChunk);
            }
          }
        }
        if (readRes.done) break;
      }
      if (decoder) {
        buffer += decoder.decode();
      }
      if (buffer.trim()) {
        consumeGeminiSseEvent(buffer, targetModel, state, onChunk);
      }
    } else {
      var rawText = await restRes.text();
      var trimmed = rawText.trim();
      if (trimmed.indexOf("data:") !== -1) {
        var blocks = rawText.split(/\r?\n\r?\n/);
        for (var j = 0; j < blocks.length; j++) {
          if (blocks[j].trim()) {
            consumeGeminiSseEvent(blocks[j], targetModel, state, onChunk);
          }
        }
      } else if (trimmed) {
        var jsonPayload = null;
        try { jsonPayload = JSON.parse(trimmed); } catch (e) {}
        if (Array.isArray(jsonPayload)) {
          for (var k = 0; k < jsonPayload.length; k++) {
            processGeminiChunkPayload(jsonPayload[k], targetModel, state, onChunk);
          }
        } else if (jsonPayload) {
          processGeminiChunkPayload(jsonPayload, targetModel, state, onChunk);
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

  // 直接调用 REST API（不依赖任何外部 SDK）
  async function callLLM(promptText, sysText, options) {
    options = options || {};
    var timeoutMs = options.timeoutMs || 180000;
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timerId = controller ? setTimeout(function () {
      controller.abort();
    }, timeoutMs) : null;

    try {
      // 1. 自定义 OpenAI 兼容接口
      if (apiConfig.providerMode === "openai") {
        if (!apiConfig.customUrl) {
          throw new Error("未配置自定义接口的 Base URL，请前往「设置」填写。");
        }
        var endpoint = apiConfig.customUrl.replace(/\/$/, "") + "/chat/completions";
        var customModel = (apiConfig.customModel || "gpt-4o").trim();
        var headers = { "Content-Type": "application/json" };
        if (apiConfig.customKey) {
          headers["Authorization"] = "Bearer " + apiConfig.customKey;
        }
        var bodyObj = {
          model: customModel,
          messages: [
            { role: "system", content: sysText },
            { role: "user", content: promptText }
          ]
        };
        if (options.maxOutputTokens) bodyObj.max_tokens = options.maxOutputTokens;

        var res = await fetch(endpoint, {
          method: "POST",
          headers: headers,
          body: JSON.stringify(bodyObj),
          signal: controller ? controller.signal : undefined
        });

        var resJson = null;
        try { resJson = await res.json(); } catch (e) {}

        if (!res.ok) {
          throw new Error(formatOpenAIError(res.status, resJson, customModel));
        }
        var content = resJson && resJson.choices && resJson.choices[0] && resJson.choices[0].message && resJson.choices[0].message.content;
        if (!content) {
          throw new Error("自定义接口返回内容为空，请检查模型配置。");
        }
        return content;
      }

      // 2. Google AI Studio 官方流式 SSE REST 接口
      var apiKey = (apiConfig.geminiKey || "").trim();
      if (!apiKey) {
        var missingErr = new Error("未配置 Google AI Studio API 密钥：请先点击右上角「⚙️ 设置」填写你的 API 密钥。");
        missingErr.code = "NO_API_KEY";
        throw missingErr;
      }

      var modelName = getEffectiveGeminiModel();
      var payload = {
        systemInstruction: { parts: [{ text: sysText }] },
        contents: [{ role: "user", parts: [{ text: promptText }] }],
        generationConfig: {
          thinkingConfig: {
            thinkingLevel: getEffectiveThinkingLevel()
          }
        }
      };
      if (options.maxOutputTokens) {
        payload.generationConfig.maxOutputTokens = options.maxOutputTokens;
      }

      var signal = controller ? controller.signal : undefined;
      var tried404Fallback = false;
      var triedStripThinking = false;
      var attempt;

      while (true) {
        attempt = await sendGeminiStreamRequest(modelName, apiKey, payload, signal, options.onChunk);
        if (attempt.ok) break;

        if (!tried404Fallback && attempt.status === 404 && modelName.toLowerCase() !== DEFAULT_GEMINI_MODEL) {
          tried404Fallback = true;
          var failedModel = modelName;
          modelName = DEFAULT_GEMINI_MODEL;
          apiConfig.geminiModel = DEFAULT_GEMINI_MODEL;
          if ((apiConfig.geminiCustomModel || "").trim()) {
            apiConfig.geminiCustomModel = "";
          }
          persistApiConfig();
          syncSettingsUI();
          showToast("模型「" + failedModel + "」返回 404 不可用，已自动回退至 " + DEFAULT_GEMINI_MODEL, 4500);
          if (typeof options.onFallback === "function") {
            options.onFallback(failedModel, modelName);
          }
          continue;
        }

        if (!triedStripThinking && attempt.status === 400 && payload.generationConfig && payload.generationConfig.thinkingConfig && isThinkingConfigUnsupportedError(attempt.data)) {
          triedStripThinking = true;
          delete payload.generationConfig.thinkingConfig;
          if (Object.keys(payload.generationConfig).length === 0) {
            delete payload.generationConfig;
          }
          continue;
        }

        throw new Error(formatGeminiError(attempt.status, attempt.data, modelName));
      }

      return attempt.text;
    } catch (err) {
      if (err && err.name === "AbortError") {
        throw new Error("请求超时（超过 " + Math.round(timeoutMs / 1000) + " 秒）：模型思考时间较长或网络慢，可把思考深度调低或检查代理。");
      }
      if (isNetworkFetchError(err)) {
        if (apiConfig.providerMode === "openai") {
          throw new Error("网络连接失败：无法访问自定义接口，请检查 Base URL、网络代理或跨域设置。");
        }
        throw new Error("网络连接失败：无法直连 Google AI 服务器，国内网络环境通常需要开启网络代理（科学上网）。");
      }
      throw err;
    } finally {
      if (timerId) clearTimeout(timerId);
    }
  }

  function buildSystemInstruction() {
    var engineModifiers = {
      pro: "保持严谨细腻的现代都市科幻推演风格，科技原理逻辑自洽，势力博弈真实。",
      flash: "节奏明快爽利，减少冗长铺垫，迅速给出令人惊喜的合成反馈与行动推进。",
      wild: "脑洞大开！触发离谱跨界合成暴击，赋予产物意想不到的概念级黑科技或搞笑实用特性。",
      hardcore: "硬核写实！详尽描写材料物理参数、算力/能源指标以及互联网极客与科研界的震撼连锁反应。",
      literary: "细腻文豪笔触！注重东京/现代街头的烟火气息、光影细节与旁观者微表情反差。"
    };
    var lenRule = gameState.settings.length === "long"
      ? "单段正文约450-650字，描写丰富细腻。"
      : "单段正文约220-320字，紧凑爽快。";
    var memLines = gameState.memories.map(function (m) {
      return (m.pinned ? "[置顶铁律] " : "[" + m.category + "] ") + m.text;
    }).join("\n");
    var invLines = gameState.backpack.map(function (i) {
      return i.name + "x" + i.count;
    }).join("、") || "无";

    return [
      "你正在主持一部现代地球都市科幻互动小说《现代地球：终极万物合成》。",
      "核心规则：2026年真实现代地球，无修仙魔法；主角拥有【终极万物合成系统】，世间万物（物质、生物、知识、概念）皆可无条件融合，100%成功。",
      "文风指令：" + (engineModifiers[gameState.settings.engine] || engineModifiers.pro) + " " + lenRule,
      "当前状态：地点=" + gameState.location + "，身份=" + gameState.stats.role + "，权限=" + gameState.stats.perm + "，充能=" + gameState.stats.energy + "/" + gameState.stats.maxEnergy + "，资金=¥" + gameState.stats.money + "，震动度=" + gameState.stats.shock + "/100。",
      "当前背包：" + invLines,
      "长期记忆库：\n" + memLines,
      "格式规范：",
      "1. 若本回合触发了任何物品/知识/概念合成，必须使用以下精确标签包裹合成结果：",
      "[SYNTHESIS]",
      "产物名称：【xxx】",
      "品阶：凡物改良 / 尖端黑科技 / 跨时代造物 / 概念神器",
      "核心效果：具体功能与物理表现",
      "暴击特性：1条惊喜特性",
      "[/SYNTHESIS]",
      "2. 在回复最末尾，附带一行隐藏状态指令（玩家不可见，用于同步面板）：",
      "[STATE: moneyDelta=0, energyDelta=-5, shockDelta=0, addItem=新物品名或无, removeItem=消耗物品名或无, memory=本回合值得记住的一句话事实或无]"
    ].join("\n");
  }

  function fillAndSend(text) {
    document.getElementById("action-input").value = text;
    handleSend();
  }

  async function handleSend(overridePrompt) {
    if (isSending) return;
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

    var loadingCard = document.createElement("article");
    loadingCard.className = "story-card";

    var loadingMeta = document.createElement("div");
    loadingMeta.className = "card-meta";
    loadingMeta.innerHTML = "<span>第 " + (gameState.turn + 1) + " 段 · 推演中</span><span>" + escapeHtml(gameState.location) + "</span>";
    loadingCard.appendChild(loadingMeta);

    var loadingBody = document.createElement("div");
    var thinkingNotice = document.createElement("div");
    thinkingNotice.style.color = "var(--text-sub)";
    thinkingNotice.style.fontSize = "13.5px";
    thinkingNotice.textContent = "⏳ 正在思考…（已等待 0 秒）";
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
      thinkingNotice.textContent = "⏳ 正在思考…（已等待 " + waitSeconds + " 秒）";
    }, 1000);

    try {
      var recentContext = gameState.history.slice(-6).map(function (h) {
        return (h.role === "user" ? "主角行动：" : "剧情发展：") + h.text;
      }).join("\n\n");
      var prompt = recentContext + "\n\n请紧接以上剧情，推演主角最新行动的结果。";
      var rawReply = await callLLM(prompt, buildSystemInstruction(), {
        timeoutMs: 180000,
        onChunk: function (partialText) {
          var visibleText = partialText.replace(/\[STATE:[\s\S]*$/i, "").trim();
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
      var cleanedReply = parseAndApplyState(rawReply);
      gameState.turn += 1;
      gameState.history.push({ role: "ai", turn: gameState.turn, text: cleanedReply });
      appendStoryCard(gameState.turn, cleanedReply, true);
      syncUI();
      persistAutoSave();
    } catch (err) {
      if (waitTimer) {
        clearInterval(waitTimer);
        waitTimer = null;
      }
      loadingCard.remove();
      var errMsg = (err && err.message) ? err.message : "请检查网络连接后重试";
      appendErrorCard(gameState.turn, errMsg, err && err.code === "NO_API_KEY");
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

  function parseAndApplyState(rawText) {
    var stateRegex = /\[STATE:\s*([^\]]+)\]/i;
    var match = rawText.match(stateRegex);
    var displayText = rawText.replace(stateRegex, "").trim();

    if (match && match[1]) {
      var stateStr = match[1];
      var keyRegex = /(moneyDelta|energyDelta|shockDelta|addItem|removeItem|memory)\s*=\s*/g;
      var matches = [];
      var m;
      while ((m = keyRegex.exec(stateStr)) !== null) {
        matches.push({ key: m[1], valStart: m.index + m[0].length, keyStart: m.index });
      }
      for (var i = 0; i < matches.length; i++) {
        var k = matches[i].key;
        var endPos = i + 1 < matches.length ? matches[i + 1].keyStart : stateStr.length;
        var v = stateStr.slice(matches[i].valStart, endPos).replace(/,\s*$/, "").trim();

        if (k === "moneyDelta" && !isNaN(Number(v))) {
          gameState.stats.money = Math.max(0, gameState.stats.money + Number(v));
        } else if (k === "energyDelta" && !isNaN(Number(v))) {
          gameState.stats.energy = Math.min(gameState.stats.maxEnergy, Math.max(0, gameState.stats.energy + Number(v)));
        } else if (k === "shockDelta" && !isNaN(Number(v))) {
          gameState.stats.shock = Math.min(100, Math.max(0, gameState.stats.shock + Number(v)));
        } else if (k === "addItem" && v && v !== "无") {
          var found = gameState.backpack.find(function (item) {
            return item.name === v;
          });
          if (found) found.count += 1;
          else gameState.backpack.push({ name: v, count: 1 });
        } else if (k === "removeItem" && v && v !== "无") {
          var rIdx = gameState.backpack.findIndex(function (item) {
            return item.name.indexOf(v) !== -1;
          });
          if (rIdx !== -1) {
            gameState.backpack[rIdx].count -= 1;
            if (gameState.backpack[rIdx].count <= 0) gameState.backpack.splice(rIdx, 1);
          }
        } else if (k === "memory" && v && v !== "无" && gameState.settings.autoEnhance) {
          gameState.memories.unshift({
            id: "m_" + Date.now(),
            category: displayText.indexOf("[SYNTHESIS]") !== -1 ? "核心造物" : "世界动态",
            pinned: false,
            text: v
          });
        }
      }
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
      setBtn.textContent = "⚙️ 前往填写密钥";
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

  function appendStoryCard(turnNum, text, showRewrite) {
    var stream = document.getElementById("story-stream");
    stream.querySelectorAll(".rewrite-row").forEach(function (r) {
      r.remove();
    });

    var card = document.createElement("article");
    card.className = "story-card";
    card.setAttribute("data-turn", turnNum);

    var meta = document.createElement("div");
    meta.className = "card-meta";
    meta.innerHTML = "<span>第 " + turnNum + " 段</span><span>" + escapeHtml(gameState.location) + "</span>";
    card.appendChild(meta);

    renderStoryContentInto(card, text);

    if (showRewrite) {
      var row = document.createElement("div");
      row.className = "rewrite-row";
      var tip = document.createElement("span");
      tip.style.fontSize = "12px";
      tip.style.color = "var(--text-sub)";
      tip.textContent = gameState.settings.autoEnhance ? "🧠 记忆同步已就绪" : "手动记忆模式";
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
    if (gameState.history[gameState.history.length - 1].role === "ai") {
      gameState.history.pop();
      gameState.turn = Math.max(1, gameState.turn - 1);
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
    if (gameState.history.length === 0) {
      showToast("当前尚无新增对话需要浓缩");
      return;
    }
    btn.disabled = true;
    btn.textContent = "⏳ 正在提炼并去重长期记忆...";
    try {
      var digest = gameState.history.slice(-10).map(function (h) {
        return (h.role === "user" ? "行动：" : "结果：") + h.text;
      }).join("\n");
      var summary = await callLLM(
        "请将以下近期剧情提炼为1条不超过60字的客观长期记忆摘要（保留关键合成造物、人物与地点）：\n" + digest,
        "你是互动小说的长期记忆整理助手，只输出提炼后的单句事实，不要加前缀。"
      );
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
  window.openOverlay = openOverlay;
  window.closeOverlay = closeOverlay;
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
  window.switchProviderMode = switchProviderMode;
  window.toggleKeyVisibility = toggleKeyVisibility;
  window.onGeminiModelSelectChange = onGeminiModelSelectChange;
  window.onGeminiCustomModelInput = onGeminiCustomModelInput;
  window.refreshGeminiModels = refreshGeminiModels;
  window.saveGeminiConfig = saveGeminiConfig;
  window.clearGeminiKey = clearGeminiKey;
  window.saveCustomApi = saveCustomApi;
  window.testApiConnection = testApiConnection;
  window.selectEngine = selectEngine;
  window.setThinkingLevel = setThinkingLevel;
  window.setStoryLength = setStoryLength;
  window.switchMemTab = switchMemTab;
  window.filterMemories = filterMemories;
  window.addMemoryItem = addMemoryItem;
  window.toggleAutoEnhance = toggleAutoEnhance;
  window.runDeepMemoryEnhance = runDeepMemoryEnhance;
  window.forceRefreshPage = forceRefreshPage;
  window.checkForUpdates = checkForUpdates;

  document.addEventListener("DOMContentLoaded", function () {
    try {
      loadApiConfig();
      var saved = safeStore.get(AUTOSAVE_STORAGE_KEY);
      if (saved) {
        try {
          var parsed = JSON.parse(saved);
          if (parsed && parsed.stats && Array.isArray(parsed.memories)) {
            migrateLegacyCustomSettings(parsed);
            gameState = mergeGameState(parsed);
            rebuildStreamFromHistory();
          }
        } catch (e) {}
      }
      syncUI();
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
    } catch (initErr) {
      var banner = document.getElementById("error-banner");
      var text = document.getElementById("error-text");
      if (banner && text) {
        text.textContent = "初始化异常：" + (initErr.message || String(initErr));
        banner.style.display = "flex";
      }
    }
  });
})();
