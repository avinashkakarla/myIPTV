(function () {
  "use strict";

  const DEFAULT_SERVER_URL = "http://192.168.1.22:5001";
  const STORAGE_KEY = "jiotv_server_url";
  const LANG_KEY = "jiotv_language";
  const QUALITY_KEY = "jiotv_quality";
  const RECENT_KEY = "jiotv_recent";
  const COUNTS_KEY = "jiotv_counts";
  const SCALE_KEY = "jiotv_ui_scale";

  const CATEGORY_ORDER = ["Entertainment", "Movies", "News", "Music", "Sports", "Bhakthi", "Kids"];
  const PROVIDER_ORDER = ["ETV", "Star / Maa", "Sun / Gemini", "Zee", "News & Free"];
  const NEWS_POPULARITY = ["tv9", "tv5", "ntv", "abn", "sakshi", "etv andhra", "etv telangana", "hmtv", "v6", "10tv", "t news", "raj news", "mahaa", "cvr"];

  function getNewsRank(name) {
    const n = name.toLowerCase();
    for (let i = 0; i < NEWS_POPULARITY.length; i++) {
      if (n.indexOf(NEWS_POPULARITY[i]) !== -1) return i;
    }
    return NEWS_POPULARITY.length;
  }

  const els = {
    grid: document.getElementById("channel-grid"),
    count: document.getElementById("channel-count"),
    statusView: document.getElementById("status-view"),
    statusMsg: document.getElementById("status-message"),
    btnRetry: document.getElementById("btn-retry"),
    btnStatusSettings: document.getElementById("btn-status-settings"),
    btnRefresh: document.getElementById("btn-refresh"),
    btnSettings: document.getElementById("btn-settings"),
    searchInput: document.getElementById("search-input"),
    langSelect: document.getElementById("language-select"),
    qualitySelect: document.getElementById("quality-select"),
    categorySelect: document.getElementById("category-select"),
    familySelect: document.getElementById("family-select"),
    providerBar: document.getElementById("provider-bar"),
    settingsModal: document.getElementById("settings-modal"),
    serverInput: document.getElementById("server-url-input"),
    uiScaleSelect: document.getElementById("ui-scale-select"),
    btnSaveSettings: document.getElementById("btn-save-settings"),
    btnCancelSettings: document.getElementById("btn-cancel-settings"),
    playerOverlay: document.getElementById("player-overlay"),
    playerFrame: document.getElementById("player-frame"),
    playerHud: document.getElementById("player-hud"),
    btnPlayerBack: document.getElementById("btn-player-back"),
    btnQuickView: document.getElementById("btn-quick-view"),
    btnSchedule: document.getElementById("btn-schedule"),
    topClock: document.getElementById("top-clock"),
    panchangamTable: document.getElementById("panchangam-table"),
    playerClock: document.getElementById("player-clock"),
    playerNowName: document.getElementById("player-now-name"),
    playerEpgInfo: document.getElementById("player-epg-info"),
    dthBar: document.getElementById("dth-bar"),
    qvOverlay: document.getElementById("quick-view-overlay"),
    qvLangSelect: document.getElementById("qv-lang-select"),
    btnCloseQv: document.getElementById("btn-close-qv"),
    qvTabs: document.getElementById("qv-tabs"),
    qvGrid: document.getElementById("qv-grid"),
    scheduleOverlay: document.getElementById("schedule-overlay"),
    scheduleTitle: document.getElementById("schedule-title"),
    scheduleList: document.getElementById("schedule-list"),
    btnCloseSchedule: document.getElementById("btn-close-schedule"),
    chNumOsd: document.getElementById("ch-num-osd"),
    recentList: document.getElementById("recent-list"),
    mostWatchedList: document.getElementById("most-watched-list"),
    sidebarEpgCh: document.getElementById("sidebar-epg-ch"),
    sidebarEpgGrid: document.getElementById("sidebar-epg-grid"),
  };

  const epgCache = {};

  let allChannels = [];
  let customNumberMap = {
    "ETV HD": 101, "ETV Telugu": 102, "Sun Gemini HD": 103, "Maa HD": 104,
    "ETV Plus HD": 105, "ETV Plus": 106, "Sun Gemini Comedy": 107, "ETV Comedy": 108,
    "ETV Josh": 109, "Maa Gold": 110, "ETV Life": 111, "Sun Gemini Life": 112,
    "DD Saptagiri": 113, "DD Yadagiri": 114, "Vanitha": 115, "Vissa TV": 116,
    "Studio One": 117, "Studio Yuva": 118, "TeluguOne": 119, "ETV Cinema HD": 120,
    "ETV Cinema": 121, "Sun Gemini Movies HD": 122, "Maa Movies HD": 123,
    "TV9 Telugu": 124, "TV 5 News": 125, "NTV": 126, "ABN Andhra Jyothi": 127,
    "Sakshi tv": 128, "ETV Andhra pradesh": 129, "ETV Telangana": 130, "ETV News": 131,
    "HM TV": 132, "V6 News": 133, "10 TV": 134, "T News": 135,
    "Raj News Telugu": 136, "Mahaa News": 137, "CVR News": 138, "I News": 139,
    "Zee Telugu News": 140, "6 TV": 141, "Big TV": 142, "99 TV": 143,
    "Prime 9 News": 144, "Swatantra News": 145, "News 360": 146,
    "Sun Gemini Music HD": 147, "ETV Music": 148, "Maa Music": 149,
    "ETV Beats": 150, "Raj Music Telugu": 151, "Sony Ten 4 Telugu": 152,
    "Discovery HD Telugu": 153, "Discovery Telugu": 154, "History TV18 HD Telugu": 155,
    "Animal Planet HD Telugu": 156, "Animal Planet Telugu": 157, "CVR Health": 158,
    "Sri Venkateshwar Bhakti": 159, "Bhakti TV": 160, "Aradhana TV": 161,
    "Subhavartha TV": 162, "CVR OM Spiritual": 163, "Divya Vani": 164,
    "Hindu Dharmam": 165, "Calvary": 166, "Aastha Telugu": 167,
    "Mahaa Bhakthi": 168, "Sai TV Telugu": 169, "Gospel TV": 170, "PMC Telugu": 171,
    "Cartoon Network HD+ Telugu": 172, "Cartoon Network Telugu": 173, "Pogo Telugu": 174,
    "Nick Telugu": 175, "Sonic Telugu": 176, "Sony Yay Telugu": 177,
    "Kushi TV": 178, "Discovery Kids Telugu": 179, "Mahaa Max": 180,
    "T SAT Nipuna": 181, "T SAT Vidya": 182, "Telugu Naaptol": 183, "TEST9 HD": 184
  };
  let activeProvider = "All";
  let activeQvCategory = "All";
  let lastFocusedCard = null;
  let currentChannel = null;
  let hudTimer = null;
  let chNumBuffer = "";
  let chNumTimer = null;

  function getServerUrl() {
    return (localStorage.getItem(STORAGE_KEY) || DEFAULT_SERVER_URL).replace(/\/+$/, "");
  }

  function setServerUrl(url) {
    const cleaned = (url || DEFAULT_SERVER_URL).trim().replace(/\/+$/, "");
    localStorage.setItem(STORAGE_KEY, cleaned);
    return cleaned;
  }

  function detectCategory(name, groupTitle) {
    const text = (name + " " + (groupTitle || "")).toLowerCase();
    if (/(bhakthi|bhakti|svbc|venkateshwar|subhavartha|aaradhana|divya|sanskar|aastha|shirdi)/.test(text)) return "Bhakthi";
    if (/(kid|cartoon|nick|pogo|disney|hungama|kushi|sonic|chutti)/.test(text)) return "Kids";
    if (/(sport|cricket|espn|ten|star sports|sony six|euro)/.test(text)) return "Sports";
    if (/(music|mtv|9xm|vh1|etv music|gemini music|maa music)/.test(text)) return "Music";
    if (/(movie|cinema|maa movies|gemini movies|zee cinemalu|etv cinema)/.test(text)) return "Movies";
    if (/(news|tv9|ntv|tv5|abn|sakshi|hmtv|v6|10tv|t news|cvr|mahaa|raj news)/.test(text)) return "News";
    return "Entertainment";
  }

  function detectProvider(name) {
    const n = name.toLowerCase();
    if (/\betv\b/.test(n)) return "ETV";
    if (/\b(star|maa)\b/.test(n)) return "Star / Maa";
    if (/\b(sun|gemini|kushi|adithya)\b/.test(n)) return "Sun / Gemini";
    if (/\bzee\b/.test(n)) return "Zee";
    return "News & Free";
  }

  function showStatus(message, showActions) {
    els.grid.classList.add("hidden");
    els.statusView.classList.remove("hidden");
    els.statusMsg.textContent = message;
    els.btnRetry.classList.toggle("hidden", !showActions);
    els.btnStatusSettings.classList.toggle("hidden", !showActions);
    if (showActions) els.btnRetry.focus();
  }

  function hideStatus() {
    els.statusView.classList.add("hidden");
    els.grid.classList.remove("hidden");
  }

  function extractChannelId(extinfLine, streamUrl) {
    const idMatch = extinfLine.match(/tvg-id="([^"]+)"/i);
    if (idMatch && idMatch[1]) return idMatch[1].trim();
    const parts = streamUrl.split("/").filter(Boolean);
    const last = parts[parts.length - 1] || "";
    return last.replace(/\.(m3u8|mpd|ts)$/i, "");
  }

  function parseM3U(text) {
    const lines = text.split(/\r?\n/);
    const parsed = [];
    let currentExtinf = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      if (line.startsWith("#EXTINF:")) {
        currentExtinf = line;
      } else if (!line.startsWith("#") && currentExtinf) {
        const logoMatch = currentExtinf.match(/tvg-logo="([^"]*)"/i);
        const commaIdx = currentExtinf.lastIndexOf(",");
        const name = commaIdx !== -1 ? currentExtinf.slice(commaIdx + 1).trim() : "Unknown";
        const id = extractChannelId(currentExtinf, line);

        if (id) {
          parsed.push({
            id: id,
            name: name,
            logo: logoMatch ? logoMatch[1].trim() : "",
            streamUrl: line,
            provider: detectProvider(name),
          });
        }
        currentExtinf = null;
      }
    }

    parsed.sort((a, b) => {
      const ca = CATEGORY_ORDER.indexOf(a.category);
      const cb = CATEGORY_ORDER.indexOf(b.category);
      if (ca !== cb) return ca - cb;
      if (a.category === "News") {
        const na = getNewsRank(a.name);
        const nb = getNewsRank(b.name);
        if (na !== nb) return na - nb;
      } else {
        const pa = PROVIDER_ORDER.indexOf(a.provider);
        const pb = PROVIDER_ORDER.indexOf(b.provider);
        if (pa !== pb) return pa - pb;
      }
      const aHd = /\bhd\b/i.test(a.name) ? 0 : 1;
      const bHd = /\bhd\b/i.test(b.name) ? 0 : 1;
      if (aHd !== bHd) return aHd - bHd;
      return a.name.localeCompare(b.name);
    });

    let nextAutoNum = 201;
    parsed.forEach((ch) => {
      const custom = customNumberMap[ch.name] || customNumberMap[ch.id];
      if (custom) {
        ch.num = custom;
      } else {
        while (Object.values(customNumberMap).indexOf(nextAutoNum) !== -1) {
          nextAutoNum++;
        }
        ch.num = nextAutoNum++;
      }
    });

    parsed.sort((a, b) => a.num - b.num);

    return parsed;
  }

  function getFilteredChannels() {
    const query = els.searchInput.value.trim().toLowerCase();
    const catFilter = els.categorySelect ? els.categorySelect.value : "All";
    return allChannels.filter((ch) => {
      const cat = ch.category || detectCategory(ch.name, "");
      if (catFilter !== "All" && cat !== catFilter) return false;
      if (activeProvider !== "All" && ch.provider !== activeProvider) return false;
      if (query && !ch.name.toLowerCase().includes(query)) return false;
      return true;
    });
  }

  async function fetchEpg(channelId) {
    if (epgCache[channelId]) return epgCache[channelId];
    const resp = await fetch(getServerUrl() + "/epg/" + encodeURIComponent(channelId) + "/0");
    if (!resp.ok) return [];
    const data = await resp.json();
    const epg = data && data.epg ? data.epg : [];
    epgCache[channelId] = epg;
    return epg;
  }

  async function updateSidebarEpg(ch) {
    els.sidebarEpgCh.textContent = "#" + (ch.num || ch.id) + " " + ch.name;
    els.sidebarEpgGrid.innerHTML = '<div class="sidebar-empty">Loading schedule...</div>';
    try {
      const epg = await fetchEpg(ch.id);
      const now = Date.now();
      const toMs = (t) => (t && t < 1e12 ? t * 1000 : t);
      const currentIdx = epg.findIndex((p) => toMs(p.startEpoch) <= now && toMs(p.endEpoch) >= now);
      const startIdx = currentIdx >= 0 ? currentIdx : 0;
      const slots = epg.slice(startIdx, startIdx + 6);

      els.sidebarEpgGrid.innerHTML = "";
      if (!slots.length) {
        els.sidebarEpgGrid.innerHTML = '<div class="sidebar-empty">No schedule available</div>';
        return;
      }
      slots.forEach((p, i) => {
        const div = document.createElement("div");
        div.className = "epg-slot" + (i === 0 && currentIdx >= 0 ? " epg-now" : "");
        const d = new Date(toMs(p.startEpoch));
        const timeStr = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        div.innerHTML = '<span class="epg-slot-time"></span><span class="epg-slot-name"></span>';
        div.querySelector(".epg-slot-time").textContent = (i === 0 && currentIdx >= 0 ? "NOW • " : "") + timeStr;
        div.querySelector(".epg-slot-name").textContent = p.showname || "Program";
        els.sidebarEpgGrid.appendChild(div);
      });
    } catch (_) {
      els.sidebarEpgGrid.innerHTML = '<div class="sidebar-empty">Schedule unavailable</div>';
    }
  }

  function renderChannels() {
    const list = getFilteredChannels();
    els.grid.innerHTML = "";
    els.count.textContent = list.length + (list.length === 1 ? " channel" : " channels");

    if (list.length === 0) {
      showStatus("No channels match the current filter.", false);
      return;
    }

    hideStatus();
    const frag = document.createDocumentFragment();

    list.forEach((ch, idx) => {
      const card = document.createElement("button");
      card.className = "channel-card focusable";
      card.setAttribute("data-nav", "grid");
      card.setAttribute("aria-label", ch.name);

      const numBadge = document.createElement("span");
      numBadge.className = "channel-num";
      numBadge.textContent = String(ch.num || ch.id);
      card.appendChild(numBadge);

      const logoWrap = document.createElement("div");
      logoWrap.className = "channel-logo-wrap";

      if (ch.logo) {
        const img = document.createElement("img");
        img.className = "channel-logo";
        img.src = ch.logo;
        img.alt = ch.name;
        img.loading = "lazy";
        img.onerror = function () {
          logoWrap.innerHTML = "";
          const fb = document.createElement("div");
          fb.className = "channel-logo-fallback";
          fb.textContent = ch.name.slice(0, 2).toUpperCase();
          logoWrap.appendChild(fb);
        };
        logoWrap.appendChild(img);
      } else {
        const fb = document.createElement("div");
        fb.className = "channel-logo-fallback";
        fb.textContent = ch.name.slice(0, 2).toUpperCase();
        logoWrap.appendChild(fb);
      }

      const nameEl = document.createElement("div");
      nameEl.className = "channel-name";
      nameEl.textContent = ch.name;

      card.appendChild(logoWrap);
      card.appendChild(nameEl);
      card.addEventListener("focus", () => updateSidebarEpg(ch));
      card.addEventListener("mouseenter", () => updateSidebarEpg(ch));
      card.addEventListener("click", () => openPlayer(ch, card));
      frag.appendChild(card);
    });

    els.grid.appendChild(frag);
  }

  async function loadChannels() {
    const serverUrl = getServerUrl();
    const lang = els.langSelect.value;
    const quality = els.qualitySelect.value;

    localStorage.setItem(LANG_KEY, lang);
    localStorage.setItem(QUALITY_KEY, quality);

    const params = [];
    if (lang) params.push("l=" + encodeURIComponent(lang));
    if (quality && quality !== "auto") params.push("q=" + encodeURIComponent(quality));
    const playlistUrl = serverUrl + "/playlist.m3u" + (params.length ? "?" + params.join("&") : "");

    const cacheKey = "jiotv_cache_v5_" + lang + "_" + quality;
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      try {
        allChannels = JSON.parse(cached);
        renderChannels();
        const firstCard = els.grid.querySelector(".channel-card");
        if (firstCard) firstCard.focus();
      } catch (_) {}
    } else {
      showStatus("Loading channels...", false);
    }

    try {
      const resp = await fetch(playlistUrl, { cache: "no-store" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      const text = await resp.text();
      allChannels = parseM3U(text);
      localStorage.setItem(cacheKey, JSON.stringify(allChannels));
      renderChannels();
      if (!cached) {
        const firstCard = els.grid.querySelector(".channel-card");
        if (firstCard) firstCard.focus();
      }
    } catch (err) {
      if (!cached) {
        els.count.textContent = "0 channels";
        showStatus("Unable to load channels (" + err.message + "). Check Settings.", true);
      }
    }
  }

  function recordChannelPlay(ch) {
    let recent = [];
    try { recent = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); } catch (_) {}
    recent = recent.filter((item) => item.id !== ch.id);
    recent.unshift({ id: ch.id, name: ch.name });
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, 4)));

    let counts = {};
    try { counts = JSON.parse(localStorage.getItem(COUNTS_KEY) || "{}"); } catch (_) {}
    counts[ch.id] = { id: ch.id, name: ch.name, count: ((counts[ch.id] && counts[ch.id].count) || 0) + 1 };
    localStorage.setItem(COUNTS_KEY, JSON.stringify(counts));
    renderSidebar();
  }

  function renderSidebar() {
    let recent = [];
    let counts = {};
    try { recent = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); } catch (_) {}
    try { counts = JSON.parse(localStorage.getItem(COUNTS_KEY) || "{}"); } catch (_) {}

    els.recentList.innerHTML = "";
    if (recent.length === 0) {
      els.recentList.innerHTML = '<div class="sidebar-empty">No channels yet</div>';
    } else {
      recent.forEach((item) => {
        const btn = document.createElement("button");
        btn.className = "sidebar-item focusable";
        btn.setAttribute("data-nav", "sidebar");
        btn.textContent = item.name;
        btn.addEventListener("click", () => openPlayer(item, btn));
        els.recentList.appendChild(btn);
      });
    }

    const top = Object.values(counts).sort((a, b) => b.count - a.count).slice(0, 4);
    els.mostWatchedList.innerHTML = "";
    if (top.length === 0) {
      els.mostWatchedList.innerHTML = '<div class="sidebar-empty">No channels yet</div>';
    } else {
      top.forEach((item) => {
        const btn = document.createElement("button");
        btn.className = "sidebar-item focusable";
        btn.setAttribute("data-nav", "sidebar");
        btn.textContent = item.name + " (" + item.count + ")";
        btn.addEventListener("click", () => openPlayer(item, btn));
        els.mostWatchedList.appendChild(btn);
      });
    }
  }

  function renderDthBar(currentCh) {
    const list = getFilteredChannels();
    els.dthBar.innerHTML = "";
    list.forEach((ch) => {
      const btn = document.createElement("button");
      btn.className = "dth-card focusable" + (ch.id === currentCh.id ? " dth-current" : "");
      btn.setAttribute("data-nav", "dth");
      if (ch.logo) {
        const img = document.createElement("img");
        img.src = ch.logo;
        img.alt = ch.name;
        btn.appendChild(img);
      }
      const info = document.createElement("div");
      info.className = "dth-info";
      info.innerHTML = '<span class="dth-label">#' + (ch.num || ch.id) + (ch.id === currentCh.id ? ' • NOW' : '') + '</span><span class="dth-name"></span><span class="dth-epg"></span>';
      info.querySelector(".dth-name").textContent = ch.name;
      const epgEl = info.querySelector(".dth-epg");
      btn.appendChild(info);
      btn.addEventListener("focus", async () => {
        if (epgEl.textContent) return;
        try {
          const epg = await fetchEpg(ch.id);
          const now = Date.now();
          const toMs = (t) => (t && t < 1e12 ? t * 1000 : t);
          const cur = epg.find((p) => toMs(p.startEpoch) <= now && toMs(p.endEpoch) >= now) || epg[0];
          if (cur && cur.showname) epgEl.textContent = cur.showname;
        } catch (_) {}
      });
      btn.addEventListener("click", () => openPlayer(ch, lastFocusedCard));
      els.dthBar.appendChild(btn);
    });
  }

  function showPlayerHud(focusEl) {
    els.playerHud.classList.remove("fade");
    if (focusEl) {
      focusEl.focus();
      if (focusEl.scrollIntoView) {
        focusEl.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      }
    }
    clearTimeout(hudTimer);
    hudTimer = setTimeout(() => {
      els.playerHud.classList.add("fade");
    }, 4000);
  }

  async function loadEpgInfo(channelId) {
    els.playerEpgInfo.textContent = "";
    try {
      const resp = await fetch(getServerUrl() + "/epg/" + encodeURIComponent(channelId) + "/0");
      if (!resp.ok) return;
      const data = await resp.json();
      const epg = data && data.epg ? data.epg : [];
      const now = Date.now();
      const toMs = (t) => (t && t < 1e12 ? t * 1000 : t);
      const current = epg.find((p) => toMs(p.startEpoch) <= now && toMs(p.endEpoch) >= now) || epg[0];
      const next = epg.find((p) => toMs(p.startEpoch) > now);
      const parts = [];
      if (current && current.showname) parts.push("Now: " + current.showname);
      if (next && next.showname) parts.push("Next: " + next.showname);
      els.playerEpgInfo.textContent = parts.join("  |  ");
    } catch (_) {}
  }

  function renderQuickView() {
    els.qvGrid.innerHTML = "";
    const list = allChannels.filter((ch) => {
      const cat = ch.category || detectCategory(ch.name, "");
      return activeQvCategory === "All" || cat === activeQvCategory;
    });
    list.forEach((ch) => {
      const btn = document.createElement("button");
      btn.className = "qv-card focusable";
      btn.setAttribute("data-nav", "qv-item");
      if (ch.logo) {
        const img = document.createElement("img");
        img.src = ch.logo;
        img.alt = ch.name;
        btn.appendChild(img);
      }
      const info = document.createElement("div");
      info.className = "qv-card-info";
      info.innerHTML = '<span class="qv-card-num"></span><span class="qv-card-name"></span>';
      info.querySelector(".qv-card-num").textContent = "#" + (ch.num || ch.id);
      info.querySelector(".qv-card-name").textContent = ch.name;
      btn.appendChild(info);
      btn.addEventListener("click", () => {
        closeQuickView();
        openPlayer(ch, lastFocusedCard);
      });
      els.qvGrid.appendChild(btn);
    });
  }

  function openQuickView() {
    els.qvLangSelect.value = els.langSelect.value;
    renderQuickView();
    els.qvOverlay.classList.remove("hidden");
    const activeTab = els.qvTabs.querySelector(".pill.active");
    if (activeTab) activeTab.focus();
  }

  function handleNumberKey(digit) {
    chNumBuffer += String(digit);
    els.chNumOsd.textContent = chNumBuffer;
    els.chNumOsd.classList.remove("hidden");
    clearTimeout(chNumTimer);
    chNumTimer = setTimeout(() => {
      const num = parseInt(chNumBuffer, 10);
      chNumBuffer = "";
      els.chNumOsd.classList.add("hidden");
      if (!isNaN(num)) {
        const match = allChannels.find((c) => c.num === num || c.id === String(num));
        if (match) {
          openPlayer(match, lastFocusedCard);
        } else {
          els.chNumOsd.textContent = "Ch " + num + " not found";
          els.chNumOsd.classList.remove("hidden");
          setTimeout(() => els.chNumOsd.classList.add("hidden"), 1500);
        }
      }
    }, 1400);
  }

  function stepChannel(delta) {
    const list = getFilteredChannels();
    if (!list.length || !currentChannel) return;
    const idx = list.findIndex((c) => c.id === currentChannel.id);
    const nextIdx = idx === -1 ? 0 : (idx + delta + list.length) % list.length;
    openPlayer(list[nextIdx], lastFocusedCard);
  }

  async function openSchedule() {
    if (!currentChannel) return;
    els.scheduleTitle.textContent = "#" + (currentChannel.num || currentChannel.id) + " " + currentChannel.name + " — Schedule";
    els.scheduleList.innerHTML = '<div class="sidebar-empty">Loading schedule...</div>';
    els.scheduleOverlay.classList.remove("hidden");
    els.btnCloseSchedule.focus();
    try {
      const epg = await fetchEpg(currentChannel.id);
      const now = Date.now();
      const toMs = (t) => (t && t < 1e12 ? t * 1000 : t);
      els.scheduleList.innerHTML = "";
      if (!epg.length) {
        els.scheduleList.innerHTML = '<div class="sidebar-empty">No schedule available</div>';
        return;
      }
      epg.forEach((p) => {
        const isNow = toMs(p.startEpoch) <= now && toMs(p.endEpoch) >= now;
        const row = document.createElement("div");
        row.className = "schedule-row" + (isNow ? " epg-now" : "");
        const t1 = new Date(toMs(p.startEpoch)).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        const t2 = new Date(toMs(p.endEpoch)).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        row.innerHTML = '<span class="schedule-time"></span><span class="schedule-show"></span>';
        row.querySelector(".schedule-time").textContent = (isNow ? "NOW • " : "") + t1 + " - " + t2;
        row.querySelector(".schedule-show").textContent = p.showname || "Program";
        els.scheduleList.appendChild(row);
      });
      const nowRow = els.scheduleList.querySelector(".epg-now");
      if (nowRow) nowRow.scrollIntoView({ block: "start" });
    } catch (_) {
      els.scheduleList.innerHTML = '<div class="sidebar-empty">Schedule unavailable</div>';
    }
  }

  function closeSchedule() {
    els.scheduleOverlay.classList.add("hidden");
    showPlayerHud(els.btnSchedule);
  }

  function closeQuickView() {
    els.qvOverlay.classList.add("hidden");
    showPlayerHud(els.btnQuickView);
  }

  function openPlayer(ch, cardEl) {
    lastFocusedCard = cardEl || document.activeElement;
    currentChannel = ch;
    recordChannelPlay(ch);

    const serverUrl = getServerUrl();
    const quality = els.qualitySelect.value || "high";
    els.playerFrame.src = serverUrl + "/mpd/" + encodeURIComponent(ch.id) + "?q=" + encodeURIComponent(quality);
    els.playerNowName.textContent = ch.name;
    loadEpgInfo(ch.id);

    renderDthBar(ch);
    els.playerOverlay.classList.remove("hidden");
    showPlayerHud(els.btnPlayerBack);
  }

  function closePlayer() {
    clearTimeout(hudTimer);
    els.playerOverlay.classList.add("hidden");
    els.playerFrame.src = "about:blank";
    if (lastFocusedCard && document.body.contains(lastFocusedCard)) {
      lastFocusedCard.focus();
    }
  }

  function applyUiScale(scale) {
    document.documentElement.style.zoom = "1";
    document.body.classList.remove("ui-large", "ui-xlarge");
    if (scale === "1.15") document.body.classList.add("ui-large");
    else if (scale === "1.3") document.body.classList.add("ui-xlarge");
  }

  function openSettings() {
    els.serverInput.value = getServerUrl();
    els.uiScaleSelect.value = localStorage.getItem(SCALE_KEY) || "1.3";
    els.settingsModal.classList.remove("hidden");
    els.btnSaveSettings.focus();
  }

  function closeSettings() {
    els.settingsModal.classList.add("hidden");
    els.btnSettings.focus();
  }

  function getGridColumns() {
    const cards = els.grid.querySelectorAll(".channel-card");
    if (cards.length < 2) return 1;
    const firstTop = cards[0].getBoundingClientRect().top;
    let cols = 0;
    for (let i = 0; i < cards.length; i++) {
      if (Math.abs(cards[i].getBoundingClientRect().top - firstTop) < 10) cols++;
      else break;
    }
    return Math.max(1, cols);
  }

  function handleKeyDown(e) {
    const key = e.keyCode || e.which;
    const isInput = document.activeElement && document.activeElement.tagName === "INPUT";
    const isBack = key === 461 || key === 27 || (key === 8 && !isInput);

    if (key >= 48 && key <= 57 && !isInput) {
      e.preventDefault();
      handleNumberKey(key - 48);
      return;
    }

    if (!els.scheduleOverlay.classList.contains("hidden")) {
      if (isBack) {
        e.preventDefault();
        closeSchedule();
      }
      return;
    }

    if (!els.qvOverlay.classList.contains("hidden")) {
      if (isBack) {
        e.preventDefault();
        closeQuickView();
        return;
      }
      const active = document.activeElement;
      const nav = active ? active.getAttribute("data-nav") : "";
      if (nav === "qv-tab") {
        const tabs = Array.from(els.qvTabs.querySelectorAll(".pill"));
        const idx = tabs.indexOf(active);
        if (key === 39 && idx + 1 < tabs.length) { e.preventDefault(); tabs[idx + 1].focus(); }
        else if (key === 37 && idx - 1 >= 0) { e.preventDefault(); tabs[idx - 1].focus(); }
        else if (key === 40) { e.preventDefault(); const first = els.qvGrid.querySelector(".qv-card"); if (first) first.focus(); }
        else if (key === 38) { e.preventDefault(); els.btnCloseQv.focus(); }
      } else if (nav === "qv-item") {
        const items = Array.from(els.qvGrid.querySelectorAll(".qv-card"));
        const idx = items.indexOf(active);
        if (key === 39 && idx + 1 < items.length) { e.preventDefault(); items[idx + 1].focus(); }
        else if (key === 37 && idx - 1 >= 0) { e.preventDefault(); items[idx - 1].focus(); }
        else if (key === 40 && idx + 4 < items.length) { e.preventDefault(); items[idx + 4].focus(); }
        else if (key === 38) {
          e.preventDefault();
          if (idx - 4 >= 0) items[idx - 4].focus();
          else els.qvTabs.querySelector(".pill.active").focus();
        }
      } else if (nav === "qv-close" && key === 40) {
        e.preventDefault();
        els.qvTabs.querySelector(".pill.active").focus();
      }
      return;
    }

    if (!els.playerOverlay.classList.contains("hidden")) {
      if (isBack) {
        e.preventDefault();
        closePlayer();
        return;
      }
      if (key === 458 || e.key === "Guide") {
        e.preventDefault();
        openQuickView();
        return;
      }
      if (key === 402 || key === 33) {
        e.preventDefault();
        stepChannel(1);
        return;
      }
      if (key === 403 || key === 34) {
        e.preventDefault();
        stepChannel(-1);
        return;
      }
      const dthItems = Array.from(els.dthBar.querySelectorAll(".dth-card"));
      const active = document.activeElement;
      if (key === 40) {
        e.preventDefault();
        const curr = els.dthBar.querySelector(".dth-current") || dthItems[0];
        showPlayerHud(curr);
      } else if (key === 38) {
        e.preventDefault();
        showPlayerHud(els.btnPlayerBack);
      } else if (key === 39 && active === els.btnPlayerBack) {
        e.preventDefault();
        showPlayerHud(els.btnQuickView);
      } else if (key === 39 && active === els.btnQuickView) {
        e.preventDefault();
        showPlayerHud(els.btnSchedule);
      } else if (key === 37 && active === els.btnSchedule) {
        e.preventDefault();
        showPlayerHud(els.btnQuickView);
      } else if (key === 37 && active === els.btnQuickView) {
        e.preventDefault();
        showPlayerHud(els.btnPlayerBack);
      } else if (key === 39 && dthItems.indexOf(active) !== -1) {
        e.preventDefault();
        const nextIdx = (dthItems.indexOf(active) + 1) % dthItems.length;
        showPlayerHud(dthItems[nextIdx]);
      } else if (key === 37 && dthItems.indexOf(active) !== -1) {
        e.preventDefault();
        const prevIdx = (dthItems.indexOf(active) - 1 + dthItems.length) % dthItems.length;
        showPlayerHud(dthItems[prevIdx]);
      } else {
        showPlayerHud();
      }
      return;
    }

    if (!els.settingsModal.classList.contains("hidden")) {
      if (isBack) {
        e.preventDefault();
        closeSettings();
        return;
      }
      const modalItems = [els.serverInput, els.uiScaleSelect, els.btnSaveSettings, els.btnCancelSettings];
      const idx = modalItems.indexOf(document.activeElement);
      if (key === 40 || (key === 39 && !isInput)) {
        e.preventDefault();
        modalItems[(idx + 1) % modalItems.length].focus();
      } else if (key === 38 || (key === 37 && !isInput)) {
        e.preventDefault();
        modalItems[(idx - 1 + modalItems.length) % modalItems.length].focus();
      }
      return;
    }

    if (isBack) {
      e.preventDefault();
      return;
    }

    const active = document.activeElement;
    const navGroup = active ? active.getAttribute("data-nav") : null;

    if (navGroup === "grid") {
      const cards = Array.from(els.grid.querySelectorAll(".channel-card"));
      const idx = cards.indexOf(active);
      const cols = getGridColumns();

      if (key === 39 && idx + 1 < cards.length) {
        e.preventDefault();
        cards[idx + 1].focus();
      } else if (key === 37 && idx - 1 >= 0) {
        e.preventDefault();
        cards[idx - 1].focus();
      } else if (key === 40 && idx + cols < cards.length) {
        e.preventDefault();
        cards[idx + cols].focus();
      } else if (key === 38) {
        e.preventDefault();
        if (idx - cols >= 0) cards[idx - cols].focus();
        else els.providerBar.querySelector(".pill.active").focus();
      }
    } else if (navGroup === "provider") {
      const pills = Array.from(els.providerBar.querySelectorAll(".pill"));
      const idx = pills.indexOf(active);
      if (key === 39 && idx + 1 < pills.length) {
        e.preventDefault();
        pills[idx + 1].focus();
      } else if (key === 37 && idx - 1 >= 0) {
        e.preventDefault();
        pills[idx - 1].focus();
      } else if (key === 40) {
        e.preventDefault();
        const firstCard = els.grid.querySelector(".channel-card");
        if (firstCard) firstCard.focus();
      } else if (key === 38) {
        e.preventDefault();
        els.langSelect.focus();
      }
    } else if (navGroup === "filter") {
      const filters = [els.searchInput, els.langSelect, els.qualitySelect, els.categorySelect, els.familySelect];
      const idx = filters.indexOf(active);
      if (key === 39 && idx + 1 < filters.length && !isInput) {
        e.preventDefault();
        filters[idx + 1].focus();
      } else if (key === 37 && idx - 1 >= 0 && !isInput) {
        e.preventDefault();
        filters[idx - 1].focus();
      } else if (key === 40) {
        e.preventDefault();
        els.providerBar.querySelector(".pill.active").focus();
      } else if (key === 38) {
        e.preventDefault();
        els.btnRefresh.focus();
      }
    } else if (navGroup === "header") {
      if (key === 39 && active === els.btnRefresh) {
        e.preventDefault();
        els.btnSettings.focus();
      } else if (key === 37 && active === els.btnSettings) {
        e.preventDefault();
        els.btnRefresh.focus();
      } else if (key === 40) {
        e.preventDefault();
        els.langSelect.focus();
      }
    }
  }

  // Init saved preferences
  const savedLang = localStorage.getItem(LANG_KEY);
  const savedQuality = localStorage.getItem(QUALITY_KEY);
  if (savedLang !== null) els.langSelect.value = savedLang;
  if (savedQuality !== null) els.qualitySelect.value = savedQuality;

  // Event listeners
  els.btnRefresh.addEventListener("click", loadChannels);
  els.btnRetry.addEventListener("click", loadChannels);
  els.langSelect.addEventListener("change", loadChannels);
  els.qualitySelect.addEventListener("change", loadChannels);
  els.categorySelect.addEventListener("change", renderChannels);
  els.familySelect.addEventListener("change", () => {
    activeProvider = els.familySelect.value;
    renderChannels();
  });
  els.searchInput.addEventListener("input", renderChannels);
  els.btnSettings.addEventListener("click", openSettings);
  els.btnStatusSettings.addEventListener("click", openSettings);
  els.btnCancelSettings.addEventListener("click", closeSettings);

  els.btnSaveSettings.addEventListener("click", () => {
    setServerUrl(els.serverInput.value);
    const scale = els.uiScaleSelect.value || "1";
    localStorage.setItem(SCALE_KEY, scale);
    applyUiScale(scale);
    closeSettings();
    loadChannels();
  });

  els.providerBar.addEventListener("click", (e) => {
    const pill = e.target.closest(".pill");
    if (!pill) return;
    els.providerBar.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    activeProvider = pill.getAttribute("data-provider");
    renderChannels();
  });

  els.btnPlayerBack.addEventListener("click", closePlayer);
  els.btnQuickView.addEventListener("click", openQuickView);
  els.btnSchedule.addEventListener("click", openSchedule);
  els.btnCloseSchedule.addEventListener("click", closeSchedule);
  els.btnCloseQv.addEventListener("click", closeQuickView);
  els.qvLangSelect.addEventListener("change", async () => {
    els.langSelect.value = els.qvLangSelect.value;
    await loadChannels();
    renderQuickView();
  });
  els.qvTabs.addEventListener("click", (e) => {
    const pill = e.target.closest(".pill");
    if (!pill) return;
    els.qvTabs.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    activeQvCategory = pill.getAttribute("data-cat");
    renderQuickView();
  });
  els.playerOverlay.addEventListener("mousemove", () => showPlayerHud());

  async function loadCustomMap() {
    try {
      const resp = await fetch("channels_map.json", { cache: "no-store" });
      if (resp.ok) customNumberMap = await resp.json();
    } catch (_) {}
  }

  const TELUGU_VARAM = ["ఆదివారం", "సోమవారం", "మంగళవారం", "బుధవారం", "గురువారం", "శుక్రవారం", "శనివారం"];
  const TITHI_NAMES = [
    "శుక్ల పాడ్యమి", "శుక్ల విదియ", "శుక్ల తదియ", "శుక్ల చవితి", "శుక్ల పంచమి",
    "శుక్ల షష్ఠి", "శుక్ల సప్తమి", "శుక్ల అష్టమి", "శుక్ల నవమి", "శుక్ల దశమి",
    "శుక్ల ఏకాదశి", "శుక్ల ద్వాదశి", "శుక్ల త్రయోదశి", "శుక్ల చతుర్దశి", "పౌర్ణమి",
    "కృష్ణ పాడ్యమి", "కృష్ణ విదియ", "కృష్ణ తదియ", "కృష్ణ చవితి", "కృష్ణ పంచమి",
    "కృష్ణ షష్ఠి", "కృష్ణ సప్తమి", "కృష్ణ అష్టమి", "కృష్ణ నవమి", "కృష్ణ దశమి",
    "కృష్ణ ఏకాదశి", "కృష్ణ ద్వాదశి", "కృష్ణ త్రయోదశి", "కృష్ణ చతుర్దశి", "అమావాస్య"
  ];
  const NAKSHATRA_NAMES = [
    "అశ్విని", "భరణి", "కృత్తిక", "రోహిణి", "మృగశిర", "ఆర్ద్ర", "పునర్వసు", "పుష్యమి", "ఆశ్లేష",
    "మఖ", "పుబ్బ", "ఉత్తర", "హస్త", "చిత్త", "స్వాతి", "విశాఖ", "అనూరాధ", "జ్యేష్ఠ",
    "మూల", "పూర్వాషాఢ", "ఉత్తరాషాఢ", "శ్రవణం", "ధనిష్ఠ", "శతభిషం", "పూర్వాభాద్ర", "ఉత్తరాభాద్ర", "రేవతి"
  ];

  function getTeluguPanchangam(d) {
    const jd = d.getTime() / 86400000 + 2440587.5;
    const n = jd - 2451545.0;
    const L = (280.460 + 0.9856474 * n) % 360;
    const g = ((357.528 + 0.9856003 * n) % 360) * Math.PI / 180;
    const sunLon = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g) + 360) % 360;
    const Lm = (218.316 + 13.176396 * n) % 360;
    const Mm = ((134.963 + 13.064993 * n) % 360) * Math.PI / 180;
    const moonLon = (Lm + 6.289 * Math.sin(Mm) + 360) % 360;
    const diff = (moonLon - sunLon + 360) % 360;
    const tithiIdx = Math.floor(diff / 12) % 30;
    const ayanamsa = 24.1;
    const sidMoon = (moonLon - ayanamsa + 360) % 360;
    const nakIdx = Math.floor(sidMoon / (360 / 27)) % 27;
    const sidSun = (sunLon - ayanamsa + 360) % 360;
    const ayanam = (sidSun >= 270 || sidSun < 90) ? "ఉత్తరాయనం" : "దక్షిణాయనం";
    const paksham = tithiIdx < 15 ? "శుక్లపక్షం" : "కృష్ణపక్షం";
    const MASAM_NAMES = [
      "చైత్ర మాసం", "వైశాఖ మాసం", "జ్యేష్ఠ మాసం", "ఆషాఢ మాసం", "శ్రావణ మాసం", "భాద్రపద మాసం",
      "ఆశ్వయుజ మాసం", "కార్తీక మాసం", "మార్గశిర మాసం", "పుష్య మాసం", "మాఘ మాసం", "ఫాల్గుణ మాసం"
    ];
    const RUTHUVU_NAMES = [
      "వసంత ఋతువు", "గ్రీష్మ ఋతువు", "వర్ష ఋతువు", "శరద్ ఋతువు", "హేమంత ఋతువు", "శిశిర ఋతువు"
    ];
    const masamIdx = Math.floor(sidSun / 30) % 12;
    const ruthuvuIdx = Math.floor(masamIdx / 2) % 6;
    const samvatsaram = d.getFullYear() === 2026 ? "శ్రీ పరాభవ నామ సంవత్సరం" : String(d.getFullYear());
    return {
      date: d.getDate() + " " + d.toLocaleDateString("te-IN", { month: "long" }) + " " + d.getFullYear(),
      samvatsaram: samvatsaram,
      ayanam: ayanam,
      ruthuvu: RUTHUVU_NAMES[ruthuvuIdx],
      masam: MASAM_NAMES[masamIdx],
      paksham: paksham,
      varam: TELUGU_VARAM[d.getDay()],
      tithi: TITHI_NAMES[tithiIdx],
      nakshatram: NAKSHATRA_NAMES[nakIdx],
    };
  }

  function renderPanchangam(d) {
    if (!els.panchangamTable) return;
    const p = getTeluguPanchangam(d);
    const rows = [
      ["తేదీ:", p.date],
      ["సంవత్సరం:", p.samvatsaram],
      ["అయనం:", p.ayanam],
      ["ఋతువు:", p.ruthuvu],
      ["మాసం:", p.masam],
      ["పక్షం:", p.paksham],
      ["వారం (తెలుగు):", p.varam],
      ["తిథి:", p.tithi],
      ["నక్షత్రం:", p.nakshatram],
    ];
    els.panchangamTable.innerHTML = rows
      .map((r) => '<div class="panchangam-row"><span class="panchangam-label">' + r[0] + '</span><span class="panchangam-val">' + r[1] + '</span></div>')
      .join("");
  }

  function updateClocks() {
    const now = new Date();
    const dateStr = now.toLocaleDateString([], { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
    const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    if (els.topClock) {
      els.topClock.textContent = dateStr + "  " + timeStr;
    }
    if (els.playerClock) {
      els.playerClock.textContent = dateStr + "  " + timeStr;
    }
  }

  applyUiScale(localStorage.getItem(SCALE_KEY) || "1.3");
  document.addEventListener("keydown", handleKeyDown);
  updateClocks();
  renderPanchangam(new Date());
  setInterval(updateClocks, 1000);
  renderSidebar();
  loadCustomMap().then(loadChannels);
})();
