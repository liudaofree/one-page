(function () {
  const { STYLES, SEARCH_ENGINES, THEMES, RELAX_THEMES, GLASS_THEMES, GROUP_COLORS, createDefaultData } =
    window.OnePageDefaults;
  const Storage = window.OnePageStorage;
  const Widgets = window.OnePageWidgets;

  let state = createDefaultData();
  let activeGroupFilter = 'ALL';
  let searchQuery = '';
  let kbdSelectedIndex = -1;
  let visibleCardRefs = [];
  let notesController = null;
  let scannedBookmarkFolders = [];

  // Drag & Drop state
  let dragState = {
    type: null, // 'card' | 'group'
    cardId: null,
    fromGroupId: null,
    groupId: null
  };

  // DOM references
  const dom = {
    engineBtn: document.getElementById('engine-btn'),
    engineBadge: document.getElementById('engine-badge'),
    engineName: document.getElementById('engine-name'),
    engineMenu: document.getElementById('engine-menu'),
    searchInput: document.getElementById('search-input'),
    searchClear: document.getElementById('search-clear'),
    searchSubmit: document.getElementById('search-submit'),
    searchSubmitLabel: document.getElementById('search-submit-label'),
    notesDrawerTitle: document.getElementById('notes-drawer-title'),
    searchHints: document.getElementById('search-hints'),
    searchMatchInfo: document.getElementById('search-match-info'),
    groupTabs: document.getElementById('group-tabs'),
    statsPill: document.getElementById('stats-pill'),
    btnToggleAll: document.getElementById('btn-toggle-all'),
    groupsContainer: document.getElementById('groups-container'),
    emptyState: document.getElementById('empty-state'),
    emptyText: document.getElementById('empty-text'),
    emptyWebSearch: document.getElementById('empty-web-search'),
    emptyReset: document.getElementById('empty-reset'),

    // Top bar actions
    styleSwitcher: document.getElementById('style-switcher'),
    btnAddGroup: document.getElementById('btn-add-group'),
    btnAddCard: document.getElementById('btn-add-card'),
    btnTheme: document.getElementById('btn-theme'),
    btnSettings: document.getElementById('btn-settings'),
    btnHelp: document.getElementById('btn-help'),
    weatherBtn: document.getElementById('weather-btn'),

    // Modals
    modalBackdrop: document.getElementById('modal-backdrop'),
    cardModal: document.getElementById('card-modal'),
    cardModalTitle: document.getElementById('card-modal-title'),
    cardForm: document.getElementById('card-form'),
    cardId: document.getElementById('card-id'),
    cardUrl: document.getElementById('card-url'),
    cardTitle: document.getElementById('card-title'),
    cardGroup: document.getElementById('card-group'),
    cardDesc: document.getElementById('card-desc'),
    cardTags: document.getElementById('card-tags'),
    cardIcon: document.getElementById('card-icon'),
    cardDeleteBtn: document.getElementById('card-delete-btn'),

    groupModal: document.getElementById('group-modal'),
    groupModalTitle: document.getElementById('group-modal-title'),
    groupForm: document.getElementById('group-form'),
    groupId: document.getElementById('group-id'),
    groupName: document.getElementById('group-name'),
    groupCode: document.getElementById('group-code'),
    groupColor: document.getElementById('group-color'),
    groupColorPicker: document.getElementById('group-color-picker'),
    groupDeleteBtn: document.getElementById('group-delete-btn'),

    settingsModal: document.getElementById('settings-modal'),
    settingsStyles: document.getElementById('settings-styles'),
    settingsThemeLabel: document.getElementById('settings-theme-label'),
    settingsThemes: document.getElementById('settings-themes'),
    settingOpenMode: document.getElementById('setting-open-mode'),
    settingScanlines: document.getElementById('setting-scanlines'),
    settingScanlinesRow: document.getElementById('setting-scanlines-row'),
    settingGlassWallpaperRow: document.getElementById('setting-glass-wallpaper-row'),
    btnUploadWallpaper: document.getElementById('btn-upload-wallpaper'),
    btnClearWallpaper: document.getElementById('btn-clear-wallpaper'),
    wallpaperFileInput: document.getElementById('wallpaper-file-input'),
    bgWallpaper: document.getElementById('bg-wallpaper'),
    settingCompact: document.getElementById('setting-compact'),
    storageInfo: document.getElementById('storage-info'),
    btnExportJson: document.getElementById('btn-export-json'),
    btnImportJson: document.getElementById('btn-import-json'),
    btnImportBookmarks: document.getElementById('btn-import-bookmarks'),
    btnResetDefaults: document.getElementById('btn-reset-defaults'),
    importFileInput: document.getElementById('import-file-input'),

    weatherModal: document.getElementById('weather-modal'),
    weatherForm: document.getElementById('weather-form'),
    weatherCityInput: document.getElementById('weather-city-input'),
    weatherModalStatus: document.getElementById('weather-modal-status'),
    weatherRefreshBtn: document.getElementById('weather-refresh-btn'),

    bookmarksModal: document.getElementById('bookmarks-modal'),
    bookmarkFolderList: document.getElementById('bookmark-folder-list'),
    bookmarksSelectedCount: document.getElementById('bookmarks-selected-count'),
    btnConfirmBookmarks: document.getElementById('btn-confirm-bookmarks'),

    helpModal: document.getElementById('help-modal'),
    toastContainer: document.getElementById('toast-container')
  };

  /* ========================================================================
     Utilities
     ======================================================================== */
  function generateId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function getHost(url) {
    try {
      return new URL(url).hostname.replace(/^www\./i, '');
    } catch (_err) {
      return url;
    }
  }

  function showToast(message, isError) {
    const toast = document.createElement('div');
    toast.className = isError ? 'toast toast-error' : 'toast';
    toast.textContent = message;
    dom.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 180ms ease';
      setTimeout(() => toast.remove(), 200);
    }, 2400);
  }

  async function persist() {
    state = await Storage.saveData(state);
  }

  function getActiveEngine() {
    return SEARCH_ENGINES.find((e) => e.id === state.settings.engineId) || SEARCH_ENGINES[0];
  }

  function parseQueryPrefix(raw) {
    const trimmed = raw.trim();
    const match = trimmed.match(/^([a-z]{1,3})\s+(.+)$/i);
    if (!match) {
      return { engine: getActiveEngine(), query: trimmed, hasPrefix: false };
    }
    const prefix = match[1].toLowerCase();
    const matchedEngine = SEARCH_ENGINES.find((e) => e.prefix === prefix);
    if (matchedEngine) {
      return { engine: matchedEngine, query: match[2].trim(), hasPrefix: true };
    }
    return { engine: getActiveEngine(), query: trimmed, hasPrefix: false };
  }

  function isLikelyDirectUrl(text) {
    if (!text || /\s/.test(text)) return false;
    if (/^https?:\/\//i.test(text)) return true;
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(text);
  }

  function createHighlightedFragment(text, keyword) {
    const frag = document.createDocumentFragment();
    const source = String(text || '');
    const cleanKey = (keyword || '').trim();
    if (!cleanKey) {
      frag.appendChild(document.createTextNode(source));
      return frag;
    }

    const lowerSource = source.toLowerCase();
    const lowerKey = cleanKey.toLowerCase();
    let cursor = 0;
    let idx = lowerSource.indexOf(lowerKey, cursor);

    if (idx === -1) {
      frag.appendChild(document.createTextNode(source));
      return frag;
    }

    while (idx !== -1) {
      if (idx > cursor) {
        frag.appendChild(document.createTextNode(source.slice(cursor, idx)));
      }
      const mark = document.createElement('mark');
      mark.className = 'highlight-mark';
      mark.textContent = source.slice(idx, idx + cleanKey.length);
      frag.appendChild(mark);
      cursor = idx + cleanKey.length;
      idx = lowerSource.indexOf(lowerKey, cursor);
    }

    if (cursor < source.length) {
      frag.appendChild(document.createTextNode(source.slice(cursor)));
    }
    return frag;
  }

  function isPrivateOrLocalHost(host) {
    if (!host) return true;
    const h = host.toLowerCase();
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || !h.includes('.')) {
      return true;
    }
    return /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h);
  }

  function createCardIconElement(card) {
    const wrap = document.createElement('div');
    wrap.className = 'card-icon-wrap';

    const fallbackText = () => {
      const host = getHost(card.url);
      const source = (card.title || host || '?').trim();
      return source.slice(0, 2).toUpperCase();
    };

    const showMonogram = () => {
      wrap.classList.remove('has-favicon');
      wrap.textContent = fallbackText();
    };

    if (card.icon) {
      wrap.textContent = card.icon.slice(0, 2);
      return wrap;
    }

    let parsedUrl = null;
    try {
      parsedUrl = new URL(card.url);
    } catch (_err) {
      showMonogram();
      return wrap;
    }

    const host = parsedUrl.hostname.replace(/^www\./i, '');
    if (!host || !/^https?:$/i.test(parsedUrl.protocol)) {
      showMonogram();
      return wrap;
    }

    const isExt = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id;
    const isPrivate = isPrivateOrLocalHost(host);

    // Chrome's /_favicon/ only reads local history cache and silently returns a grey
    // blank page icon (HTTP 200) for unvisited sites. For public sites, prioritize
    // online favicon services first so every card gets a crisp real icon immediately.
    const candidates = isPrivate
      ? [
          `${parsedUrl.origin}/favicon.ico`,
          isExt ? `${chrome.runtime.getURL('/_favicon/')}?pageUrl=${encodeURIComponent(card.url)}&size=64` : null
        ].filter(Boolean)
      : [
          `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`,
          `https://icons.duckduckgo.com/ip3/${encodeURIComponent(host)}.ico`,
          `${parsedUrl.origin}/favicon.ico`
        ];

    const img = document.createElement('img');
    img.className = 'card-favicon';
    img.alt = '';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';

    let candidateIdx = 0;
    let loadTimer = null;

    const clearTimer = () => {
      if (loadTimer) {
        clearTimeout(loadTimer);
        loadTimer = null;
      }
    };

    const tryNext = () => {
      clearTimer();
      candidateIdx += 1;
      if (candidateIdx >= candidates.length) {
        showMonogram();
        return;
      }
      loadCandidate(candidateIdx);
    };

    const loadCandidate = (idx) => {
      clearTimer();
      const src = candidates[idx];
      // Guard against slow/blocked external favicon endpoints (e.g. restricted networks)
      loadTimer = setTimeout(() => {
        if (!img.complete || img.naturalWidth === 0) {
          tryNext();
        }
      }, 3200);
      img.src = src;
    };

    img.addEventListener('load', () => {
      clearTimer();
      const currentSrc = candidates[candidateIdx] || '';
      // Google S2 returns a 16x16 generic globe when it doesn't have an icon for a domain
      if (currentSrc.includes('google.com/s2/favicons') && img.naturalWidth <= 16 && img.naturalHeight <= 16) {
        tryNext();
        return;
      }
      if (img.naturalWidth === 0) {
        tryNext();
        return;
      }
      wrap.classList.add('has-favicon');
    });

    img.addEventListener('error', tryNext);

    wrap.appendChild(img);
    loadCandidate(0);
    return wrap;
  }

  /* ========================================================================
     Style, Theme & Preferences
     ======================================================================== */
  function getActiveStyle() {
    if (state.settings.style === 'relax') return 'relax';
    if (state.settings.style === 'glass') return 'glass';
    return 'geek';
  }

  function getThemesForStyle(styleId) {
    if (styleId === 'relax') return RELAX_THEMES;
    if (styleId === 'glass') return GLASS_THEMES;
    return THEMES;
  }

  function getCurrentThemeId() {
    const styleId = getActiveStyle();
    if (styleId === 'relax') return state.settings.relaxTheme || 'warm-paper';
    if (styleId === 'glass') return state.settings.glassTheme || 'aurora-night';
    return state.settings.theme || 'cyber-cyan';
  }

  function applyVisualSettings() {
    const styleId = getActiveStyle();
    const themeId = getCurrentThemeId();
    const hasCustomWallpaper = styleId === 'glass' && Boolean(state.settings.glassWallpaper);

    document.documentElement.setAttribute('data-style', styleId);
    document.documentElement.setAttribute('data-theme', themeId);
    if (hasCustomWallpaper) {
      document.documentElement.setAttribute('data-wallpaper', 'custom');
      if (dom.bgWallpaper) {
        dom.bgWallpaper.style.backgroundImage = `url("${state.settings.glassWallpaper}")`;
      }
    } else {
      document.documentElement.removeAttribute('data-wallpaper');
      if (dom.bgWallpaper) {
        dom.bgWallpaper.style.backgroundImage = '';
      }
    }

    document.body.classList.toggle('scanlines-on', styleId === 'geek' && Boolean(state.settings.scanlines));
    document.body.classList.toggle('compact-mode', Boolean(state.settings.compact));

    // Sync top-bar segmented switcher
    if (dom.styleSwitcher) {
      dom.styleSwitcher.querySelectorAll('[data-style-choice]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.styleChoice === styleId);
      });
    }

    // Adapt subtle microcopy to style mood
    if (dom.searchSubmitLabel) {
      dom.searchSubmitLabel.textContent = styleId === 'geek' ? 'RUN' : '搜索';
    }
    if (dom.notesDrawerTitle) {
      dom.notesDrawerTitle.textContent = styleId === 'geek' ? 'SCRATCHPAD.md' : '随手便签';
    }
    if (dom.settingScanlinesRow) {
      dom.settingScanlinesRow.hidden = styleId !== 'geek';
    }
    if (dom.settingGlassWallpaperRow) {
      dom.settingGlassWallpaperRow.hidden = styleId !== 'glass';
    }
    if (dom.btnClearWallpaper) {
      dom.btnClearWallpaper.hidden = !Boolean(state.settings.glassWallpaper);
    }
  }

  async function switchStyle(nextStyle) {
    const target = nextStyle === 'relax' || nextStyle === 'glass' ? nextStyle : 'geek';
    if (getActiveStyle() === target) return;
    state.settings.style = target;
    applyVisualSettings();
    renderSettingsStyles();
    renderSettingsThemes();
    await persist();
    const styleMeta = STYLES.find((s) => s.id === target);
    showToast(`已切换至：${styleMeta ? styleMeta.name : target}风格`);
  }

  async function cycleTheme() {
    const styleId = getActiveStyle();
    const palette = getThemesForStyle(styleId);
    const currentId = getCurrentThemeId();
    const idx = palette.findIndex((t) => t.id === currentId);
    const next = palette[(idx + 1) % palette.length];
    if (styleId === 'relax') {
      state.settings.relaxTheme = next.id;
    } else if (styleId === 'glass') {
      state.settings.glassTheme = next.id;
      // Clear custom wallpaper when user explicitly cycles gradient presets
      state.settings.glassWallpaper = '';
    } else {
      state.settings.theme = next.id;
    }
    applyVisualSettings();
    renderSettingsThemes();
    await persist();
    showToast(`已切换配色：${next.name}`);
  }

  function compressImageToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('读取图片失败'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('图片格式不受支持'));
        img.onload = () => {
          const maxDim = 1920;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ========================================================================
     Engine Selector & Search Execution
     ======================================================================== */
  function renderEngineSelector() {
    const active = getActiveEngine();
    dom.engineBadge.textContent = active.badge;
    dom.engineName.textContent = active.name;

    dom.engineMenu.innerHTML = '';
    SEARCH_ENGINES.forEach((engine) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `engine-option${engine.id === active.id ? ' active' : ''}`;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(engine.id === active.id));

      const left = document.createElement('span');
      left.className = 'engine-option-left';

      const badge = document.createElement('span');
      badge.className = 'engine-badge';
      badge.textContent = engine.badge;

      const label = document.createElement('span');
      label.textContent = engine.name;

      left.appendChild(badge);
      left.appendChild(label);

      const prefix = document.createElement('span');
      prefix.className = 'engine-prefix-tag';
      prefix.textContent = `${engine.prefix} + 空格`;

      btn.appendChild(left);
      btn.appendChild(prefix);

      btn.addEventListener('click', async () => {
        state.settings.engineId = engine.id;
        dom.engineMenu.hidden = true;
        renderEngineSelector();
        updateSearchMeta();
        await persist();
        dom.searchInput.focus();
      });

      dom.engineMenu.appendChild(btn);
    });
  }

  async function cycleSearchEngine() {
    const idx = SEARCH_ENGINES.findIndex((e) => e.id === state.settings.engineId);
    const next = SEARCH_ENGINES[(idx + 1) % SEARCH_ENGINES.length];
    state.settings.engineId = next.id;
    renderEngineSelector();
    updateSearchMeta();
    await persist();
  }

  function openUrl(url, forceNewTab) {
    const target = forceNewTab ? '_blank' : state.settings.openMode || '_self';
    if (target === '_blank') {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = url;
    }
  }

  function executeWebSearch(rawInput, forceNewTab) {
    const trimmed = (rawInput || '').trim();
    if (!trimmed) return;

    const { engine, query, hasPrefix } = parseQueryPrefix(trimmed);
    if (!hasPrefix && isLikelyDirectUrl(trimmed)) {
      openUrl(Storage.normalizeUrl(trimmed), forceNewTab);
      return;
    }

    const searchUrl = engine.url.replace('{q}', encodeURIComponent(query));
    openUrl(searchUrl, forceNewTab);
  }

  function updateSearchMeta() {
    const trimmed = searchQuery.trim();
    dom.searchClear.hidden = trimmed.length === 0;

    if (!trimmed) {
      dom.searchMatchInfo.hidden = true;
      dom.searchHints.hidden = false;
      return;
    }

    const { engine, query, hasPrefix } = parseQueryPrefix(trimmed);
    dom.searchHints.hidden = true;
    dom.searchMatchInfo.hidden = false;

    if (hasPrefix) {
      dom.searchMatchInfo.textContent = `⚡ 前缀指令 -> ${engine.name} 搜索 "${query}" (按 ↵ 执行)`;
      return;
    }

    if (kbdSelectedIndex >= 0 && visibleCardRefs[kbdSelectedIndex]) {
      const selected = visibleCardRefs[kbdSelectedIndex].card;
      dom.searchMatchInfo.textContent = `已选中 [${selected.title}] · ↵ 打开站点 · Shift+↵ 用 ${engine.name} 搜索`;
      return;
    }

    if (visibleCardRefs.length > 0) {
      dom.searchMatchInfo.textContent = `站内命中 ${visibleCardRefs.length} 个卡片 · 按 ↓ 选中卡片 · ↵ 用 ${engine.name} 全网搜索`;
    } else {
      dom.searchMatchInfo.textContent = `站内无匹配 · 按 ↵ 使用 ${engine.name} 搜索 "${trimmed}"`;
    }
  }

  function syncKeyboardSelectionUI() {
    visibleCardRefs.forEach((ref, idx) => {
      const isSelected = idx === kbdSelectedIndex;
      ref.el.classList.toggle('is-kbd-active', isSelected);
      if (isSelected) {
        ref.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });
    updateSearchMeta();
  }

  /* ========================================================================
     Rendering: Group Tabs & Workspace Grid
     ======================================================================== */
  function renderGroupTabs() {
    dom.groupTabs.innerHTML = '';
    const totalCards = state.groups.reduce((sum, g) => sum + g.cards.length, 0);
    dom.statsPill.textContent = `${state.groups.length} 分组 · ${totalCards} 站点`;

    const allCollapsed = state.groups.length > 0 && state.groups.every((g) => g.collapsed);
    dom.btnToggleAll.textContent = allCollapsed ? '展开全部' : '折叠全部';

    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = `group-tab${activeGroupFilter === 'ALL' ? ' active' : ''}`;
    allBtn.innerHTML = '';
    const allLabel = document.createElement('span');
    allLabel.textContent = '0 · ALL';
    const allCount = document.createElement('span');
    allCount.className = 'tab-count';
    allCount.textContent = String(totalCards);
    allBtn.appendChild(allLabel);
    allBtn.appendChild(allCount);
    allBtn.addEventListener('click', () => {
      activeGroupFilter = 'ALL';
      kbdSelectedIndex = -1;
      renderAll();
    });
    dom.groupTabs.appendChild(allBtn);

    state.groups.forEach((group, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `group-tab${activeGroupFilter === group.id ? ' active' : ''}`;

      const dot = document.createElement('span');
      dot.className = 'tab-dot';
      dot.style.backgroundColor = group.color || '#22d3ee';

      const name = document.createElement('span');
      const keyPrefix = idx < 9 ? `${idx + 1} · ` : '';
      name.textContent = `${keyPrefix}${group.name}`;

      const count = document.createElement('span');
      count.className = 'tab-count';
      count.textContent = String(group.cards.length);

      btn.appendChild(dot);
      btn.appendChild(name);
      btn.appendChild(count);

      btn.addEventListener('click', () => {
        activeGroupFilter = group.id;
        kbdSelectedIndex = -1;
        renderAll();
      });

      dom.groupTabs.appendChild(btn);
    });
  }

  function cardMatchesKeyword(card, group, keyword) {
    if (!keyword) return true;
    const q = keyword.toLowerCase();
    return (
      (card.title && card.title.toLowerCase().includes(q)) ||
      (card.desc && card.desc.toLowerCase().includes(q)) ||
      (card.url && card.url.toLowerCase().includes(q)) ||
      (Array.isArray(card.tags) && card.tags.some((t) => t.toLowerCase().includes(q))) ||
      (group.name && group.name.toLowerCase().includes(q)) ||
      (group.code && group.code.toLowerCase().includes(q))
    );
  }

  function renderWorkspace() {
    dom.groupsContainer.innerHTML = '';
    visibleCardRefs = [];

    const parsed = parseQueryPrefix(searchQuery);
    const filterKeyword = parsed.hasPrefix ? '' : parsed.query;
    const isSearching = filterKeyword.length > 0;

    const groupsToShow = state.groups.filter((group) => {
      if (activeGroupFilter !== 'ALL' && group.id !== activeGroupFilter) {
        return false;
      }
      return true;
    });

    let renderedGroupCount = 0;

    groupsToShow.forEach((group) => {
      const matchedCards = group.cards.filter((card) => cardMatchesKeyword(card, group, filterKeyword));

      if (isSearching && matchedCards.length === 0) {
        return;
      }

      renderedGroupCount += 1;
      const section = document.createElement('section');
      const isCollapsed = !isSearching && Boolean(group.collapsed);
      section.className = `group-section${isCollapsed ? ' is-collapsed' : ''}`;
      section.dataset.groupId = group.id;

      // Group drag-and-drop listeners (reorder groups)
      section.addEventListener('dragover', (e) => {
        if (dragState.type === 'group' && dragState.groupId !== group.id) {
          e.preventDefault();
          section.classList.add('is-group-drag-over');
        }
      });
      section.addEventListener('dragleave', (e) => {
        if (!section.contains(e.relatedTarget)) {
          section.classList.remove('is-group-drag-over');
        }
      });
      section.addEventListener('drop', async (e) => {
        if (dragState.type === 'group' && dragState.groupId && dragState.groupId !== group.id) {
          e.preventDefault();
          section.classList.remove('is-group-drag-over');
          await reorderGroups(dragState.groupId, group.id);
        }
      });

      // Header
      const header = document.createElement('div');
      header.className = 'group-header';
      header.draggable = true;

      header.addEventListener('dragstart', (e) => {
        if (e.target.closest('button')) {
          e.preventDefault();
          return;
        }
        dragState = { type: 'group', groupId: group.id, cardId: null, fromGroupId: null };
        section.classList.add('is-group-dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', `group:${group.id}`);
      });

      header.addEventListener('dragend', () => {
        section.classList.remove('is-group-dragging');
        document.querySelectorAll('.is-group-drag-over').forEach((el) => el.classList.remove('is-group-drag-over'));
        dragState = { type: null, cardId: null, fromGroupId: null, groupId: null };
      });

      const titleWrap = document.createElement('div');
      titleWrap.className = 'group-title-wrap';

      const handle = document.createElement('span');
      handle.className = 'group-drag-handle';
      handle.textContent = '::';
      handle.title = '拖拽调整分组顺序';

      const bar = document.createElement('span');
      bar.className = 'group-accent-bar';
      bar.style.backgroundColor = group.color || '#22d3ee';

      const h2 = document.createElement('h2');
      h2.className = 'group-name';
      h2.appendChild(createHighlightedFragment(group.name, filterKeyword));

      titleWrap.appendChild(handle);
      titleWrap.appendChild(bar);

      if (group.code) {
        const codeSpan = document.createElement('span');
        codeSpan.className = 'group-code';
        codeSpan.textContent = group.code;
        titleWrap.appendChild(codeSpan);
      }

      titleWrap.appendChild(h2);

      const countSpan = document.createElement('span');
      countSpan.className = 'group-count';
      countSpan.textContent = `[${matchedCards.length}]`;
      titleWrap.appendChild(countSpan);

      const actions = document.createElement('div');
      actions.className = 'group-actions';

      const btnQuickAdd = document.createElement('button');
      btnQuickAdd.type = 'button';
      btnQuickAdd.className = 'group-action-btn';
      btnQuickAdd.textContent = '+ 站点';
      btnQuickAdd.title = '在此分组新增网站卡片';
      btnQuickAdd.addEventListener('click', () => openCardModal(null, group.id));

      const btnEditGroup = document.createElement('button');
      btnEditGroup.type = 'button';
      btnEditGroup.className = 'group-action-btn';
      btnEditGroup.textContent = '编辑';
      btnEditGroup.title = '编辑或删除分组';
      btnEditGroup.addEventListener('click', () => openGroupModal(group));

      const btnCollapse = document.createElement('button');
      btnCollapse.type = 'button';
      btnCollapse.className = 'group-action-btn';
      btnCollapse.textContent = isCollapsed ? '▸ 展开' : '▾ 折叠';
      btnCollapse.addEventListener('click', async () => {
        group.collapsed = !group.collapsed;
        await persist();
        renderAll();
      });

      actions.appendChild(btnQuickAdd);
      actions.appendChild(btnEditGroup);
      actions.appendChild(btnCollapse);

      header.appendChild(titleWrap);
      header.appendChild(actions);
      section.appendChild(header);

      // Cards Grid
      const grid = document.createElement('div');
      grid.className = 'cards-grid';
      grid.dataset.groupId = group.id;

      // Drop onto grid (append to end or into empty group)
      grid.addEventListener('dragover', (e) => {
        if (dragState.type === 'card') {
          e.preventDefault();
          grid.classList.add('is-card-drop-zone');
        }
      });

      grid.addEventListener('dragleave', (e) => {
        if (!grid.contains(e.relatedTarget)) {
          grid.classList.remove('is-card-drop-zone');
        }
      });

      grid.addEventListener('drop', async (e) => {
        if (dragState.type === 'card') {
          e.preventDefault();
          grid.classList.remove('is-card-drop-zone');
          // Only handle grid-level drop if not dropped directly on a card
          if (!e.target.closest('.site-card')) {
            await moveCard(dragState.fromGroupId, dragState.cardId, group.id, null, false);
          }
        }
      });

      if (matchedCards.length === 0) {
        const emptyHint = document.createElement('div');
        emptyHint.className = 'empty-group-hint';
        emptyHint.textContent = '// 该分组暂无站点，点击右上角 "+ 站点" 添加，或将其他卡片拖拽至此';
        grid.appendChild(emptyHint);
      } else {
        matchedCards.forEach((card) => {
          const cardEl = createSiteCardElement(card, group, filterKeyword);
          grid.appendChild(cardEl);
          visibleCardRefs.push({ card, group, el: cardEl });
        });
      }

      section.appendChild(grid);
      dom.groupsContainer.appendChild(section);
    });

    // Show empty state if needed
    const hasAnyVisible = renderedGroupCount > 0;
    dom.emptyState.hidden = hasAnyVisible;
    if (!hasAnyVisible) {
      if (isSearching) {
        dom.emptyText.textContent = `站内未找到与 "${filterKeyword}" 相关的网站卡片。`;
        dom.emptyWebSearch.hidden = false;
      } else {
        dom.emptyText.textContent = '当前没有任何分组，点击右上角 "+ 分组" 开始整理你的工作台。';
        dom.emptyWebSearch.hidden = true;
      }
    }

    if (kbdSelectedIndex >= visibleCardRefs.length) {
      kbdSelectedIndex = visibleCardRefs.length > 0 ? 0 : -1;
    }
    syncKeyboardSelectionUI();
  }

  function createSiteCardElement(card, group, filterKeyword) {
    const a = document.createElement('a');
    a.className = 'site-card';
    a.href = card.url;
    a.target = state.settings.openMode || '_self';
    if (a.target === '_blank') {
      a.rel = 'noopener noreferrer';
    }
    a.draggable = true;
    a.dataset.cardId = card.id;
    a.dataset.groupId = group.id;
    a.style.setProperty('--card-accent', group.color || '#22d3ee');

    // Icon
    a.appendChild(createCardIconElement(card));

    // Body
    const body = document.createElement('div');
    body.className = 'card-body';

    const titleRow = document.createElement('div');
    titleRow.className = 'card-title-row';

    const titleEl = document.createElement('span');
    titleEl.className = 'card-title';
    titleEl.appendChild(createHighlightedFragment(card.title, filterKeyword));
    titleRow.appendChild(titleEl);
    body.appendChild(titleRow);

    if (card.desc) {
      const descEl = document.createElement('div');
      descEl.className = 'card-desc';
      descEl.appendChild(createHighlightedFragment(card.desc, filterKeyword));
      body.appendChild(descEl);
    }

    const metaRow = document.createElement('div');
    metaRow.className = 'card-footer-meta';

    const hostEl = document.createElement('span');
    hostEl.className = 'card-host';
    hostEl.appendChild(createHighlightedFragment(getHost(card.url), filterKeyword));
    metaRow.appendChild(hostEl);

    if (Array.isArray(card.tags) && card.tags.length > 0) {
      card.tags.slice(0, 2).forEach((tag) => {
        const tagEl = document.createElement('span');
        tagEl.className = 'card-tag';
        tagEl.appendChild(createHighlightedFragment(`#${tag}`, filterKeyword));
        metaRow.appendChild(tagEl);
      });
    }

    body.appendChild(metaRow);
    a.appendChild(body);

    // Hover quick actions
    const hoverActions = document.createElement('div');
    hoverActions.className = 'card-hover-actions';

    const openNewBtn = document.createElement('button');
    openNewBtn.type = 'button';
    openNewBtn.className = 'card-mini-action';
    openNewBtn.textContent = '↗';
    openNewBtn.title = '在新标签页打开';
    openNewBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openUrl(card.url, true);
    });

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'card-mini-action';
    editBtn.textContent = '✎';
    editBtn.title = '编辑卡片';
    editBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openCardModal(card, group.id);
    });

    hoverActions.appendChild(openNewBtn);
    hoverActions.appendChild(editBtn);
    a.appendChild(hoverActions);

    // Card Drag & Drop
    a.addEventListener('dragstart', (e) => {
      e.stopPropagation();
      dragState = {
        type: 'card',
        cardId: card.id,
        fromGroupId: group.id,
        groupId: null
      };
      a.classList.add('is-dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', `card:${card.id}`);
    });

    a.addEventListener('dragend', () => {
      a.classList.remove('is-dragging');
      clearAllDragIndicators();
      dragState = { type: null, cardId: null, fromGroupId: null, groupId: null };
    });

    a.addEventListener('dragover', (e) => {
      if (dragState.type !== 'card' || dragState.cardId === card.id) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = a.getBoundingClientRect();
      const isAfter = e.clientX > rect.left + rect.width / 2;
      a.classList.toggle('is-drop-before', !isAfter);
      a.classList.toggle('is-drop-after', isAfter);
    });

    a.addEventListener('dragleave', () => {
      a.classList.remove('is-drop-before', 'is-drop-after');
    });

    a.addEventListener('drop', async (e) => {
      if (dragState.type !== 'card' || dragState.cardId === card.id) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = a.getBoundingClientRect();
      const insertAfter = e.clientX > rect.left + rect.width / 2;
      clearAllDragIndicators();
      await moveCard(dragState.fromGroupId, dragState.cardId, group.id, card.id, insertAfter);
    });

    return a;
  }

  function clearAllDragIndicators() {
    document
      .querySelectorAll('.is-drop-before, .is-drop-after, .is-card-drop-zone, .is-group-drag-over')
      .forEach((el) => {
        el.classList.remove('is-drop-before', 'is-drop-after', 'is-card-drop-zone', 'is-group-drag-over');
      });
  }

  async function moveCard(fromGroupId, cardId, toGroupId, targetCardId, insertAfter) {
    const sourceGroup = state.groups.find((g) => g.id === fromGroupId);
    const targetGroup = state.groups.find((g) => g.id === toGroupId);
    if (!sourceGroup || !targetGroup) return;

    const fromIndex = sourceGroup.cards.findIndex((c) => c.id === cardId);
    if (fromIndex === -1) return;

    const [movedCard] = sourceGroup.cards.splice(fromIndex, 1);

    if (!targetCardId) {
      targetGroup.cards.push(movedCard);
    } else {
      let targetIndex = targetGroup.cards.findIndex((c) => c.id === targetCardId);
      if (targetIndex === -1) {
        targetGroup.cards.push(movedCard);
      } else {
        if (insertAfter) targetIndex += 1;
        targetGroup.cards.splice(targetIndex, 0, movedCard);
      }
    }

    await persist();
    renderAll();
    if (fromGroupId !== toGroupId) {
      showToast(`已将 "${movedCard.title}" 移动至 [${targetGroup.name}]`);
    }
  }

  async function reorderGroups(sourceGroupId, targetGroupId) {
    const fromIdx = state.groups.findIndex((g) => g.id === sourceGroupId);
    const toIdx = state.groups.findIndex((g) => g.id === targetGroupId);
    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;

    const [moved] = state.groups.splice(fromIdx, 1);
    state.groups.splice(toIdx, 0, moved);
    await persist();
    renderAll();
    showToast(`已调整分组 [${moved.name}] 顺序`);
  }

  function renderAll() {
    renderGroupTabs();
    renderWorkspace();
    updateSearchMeta();
  }

  /* ========================================================================
     Modals Management
     ======================================================================== */
  function closeAllModals() {
    dom.modalBackdrop.hidden = true;
    [
      dom.cardModal,
      dom.groupModal,
      dom.settingsModal,
      dom.weatherModal,
      dom.bookmarksModal,
      dom.helpModal
    ].forEach((m) => {
      m.hidden = true;
    });
  }

  function openModal(modalEl) {
    closeAllModals();
    dom.modalBackdrop.hidden = false;
    modalEl.hidden = false;
  }

  function isAnyModalOpen() {
    return !dom.modalBackdrop.hidden;
  }

  // Card Modal
  function openCardModal(card, presetGroupId) {
    if (state.groups.length === 0) {
      showToast('请先创建一个分组，再添加网站卡片', true);
      openGroupModal(null);
      return;
    }

    dom.cardGroup.innerHTML = '';
    state.groups.forEach((g) => {
      const opt = document.createElement('option');
      opt.value = g.id;
      opt.textContent = g.name;
      dom.cardGroup.appendChild(opt);
    });

    if (card) {
      dom.cardModalTitle.innerHTML = '<span class="prompt-dollar">&gt;</span> 编辑网站卡片';
      dom.cardId.value = card.id;
      dom.cardUrl.value = card.url;
      dom.cardTitle.value = card.title;
      dom.cardGroup.value = presetGroupId || state.groups[0].id;
      dom.cardDesc.value = card.desc || '';
      dom.cardTags.value = Array.isArray(card.tags) ? card.tags.join(', ') : '';
      dom.cardIcon.value = card.icon || '';
      dom.cardDeleteBtn.hidden = false;
    } else {
      dom.cardModalTitle.innerHTML = '<span class="prompt-dollar">&gt;</span> 新增网站卡片';
      dom.cardId.value = '';
      dom.cardUrl.value = '';
      dom.cardTitle.value = '';
      dom.cardGroup.value =
        presetGroupId ||
        (activeGroupFilter !== 'ALL' ? activeGroupFilter : state.groups[0].id);
      dom.cardDesc.value = '';
      dom.cardTags.value = '';
      dom.cardIcon.value = '';
      dom.cardDeleteBtn.hidden = true;
    }

    openModal(dom.cardModal);
    dom.cardUrl.focus();
  }

  // Group Modal
  function renderGroupColorPicker(selectedColor) {
    dom.groupColorPicker.innerHTML = '';
    dom.groupColor.value = selectedColor;
    GROUP_COLORS.forEach((color) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `color-swatch${color === selectedColor ? ' active' : ''}`;
      btn.style.backgroundColor = color;
      btn.title = color;
      btn.addEventListener('click', () => {
        dom.groupColor.value = color;
        dom.groupColorPicker.querySelectorAll('.color-swatch').forEach((s) => s.classList.remove('active'));
        btn.classList.add('active');
      });
      dom.groupColorPicker.appendChild(btn);
    });
  }

  function openGroupModal(group) {
    if (group) {
      dom.groupModalTitle.innerHTML = '<span class="prompt-dollar">&gt;</span> 编辑分组';
      dom.groupId.value = group.id;
      dom.groupName.value = group.name;
      dom.groupCode.value = group.code || '';
      renderGroupColorPicker(group.color || GROUP_COLORS[0]);
      dom.groupDeleteBtn.hidden = false;
    } else {
      dom.groupModalTitle.innerHTML = '<span class="prompt-dollar">&gt;</span> 新增分组';
      dom.groupId.value = '';
      dom.groupName.value = '';
      dom.groupCode.value = '';
      const nextColor = GROUP_COLORS[state.groups.length % GROUP_COLORS.length];
      renderGroupColorPicker(nextColor);
      dom.groupDeleteBtn.hidden = true;
    }

    openModal(dom.groupModal);
    dom.groupName.focus();
  }

  // Settings Modal
  function renderSettingsStyles() {
    if (!dom.settingsStyles) return;
    const activeStyle = getActiveStyle();
    dom.settingsStyles.innerHTML = '';
    STYLES.forEach((styleItem) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `theme-pill${activeStyle === styleItem.id ? ' active' : ''}`;
      btn.textContent = styleItem.name;
      btn.title = styleItem.desc;
      btn.addEventListener('click', () => switchStyle(styleItem.id));
      dom.settingsStyles.appendChild(btn);
    });
  }

  function renderSettingsThemes() {
    const styleId = getActiveStyle();
    const palette = getThemesForStyle(styleId);
    const activeTheme = getCurrentThemeId();

    if (dom.settingsThemeLabel) {
      const labelMap = {
        geek: '极客风配色方案',
        relax: '轻松风配色方案',
        glass: '琉璃风渐变底色'
      };
      dom.settingsThemeLabel.textContent = labelMap[styleId] || '当前风格配色';
    }

    dom.settingsThemes.innerHTML = '';
    palette.forEach((theme) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = activeTheme === theme.id && !(styleId === 'glass' && state.settings.glassWallpaper);
      btn.className = `theme-pill${isSelected ? ' active' : ''}`;

      const dot = document.createElement('span');
      dot.className = 'theme-dot';
      dot.style.backgroundColor = theme.swatch;

      const label = document.createElement('span');
      label.textContent = theme.name;

      btn.appendChild(dot);
      btn.appendChild(label);
      btn.addEventListener('click', async () => {
        if (styleId === 'relax') {
          state.settings.relaxTheme = theme.id;
        } else if (styleId === 'glass') {
          state.settings.glassTheme = theme.id;
          state.settings.glassWallpaper = '';
        } else {
          state.settings.theme = theme.id;
        }
        applyVisualSettings();
        renderSettingsThemes();
        await persist();
      });

      dom.settingsThemes.appendChild(btn);
    });
  }

  function openSettingsModal() {
    renderSettingsStyles();
    renderSettingsThemes();
    dom.settingOpenMode.value = state.settings.openMode || '_self';
    dom.settingScanlines.checked = Boolean(state.settings.scanlines);
    dom.settingCompact.checked = Boolean(state.settings.compact);
    const activeStyle = getActiveStyle();
    if (dom.settingScanlinesRow) {
      dom.settingScanlinesRow.hidden = activeStyle !== 'geek';
    }
    if (dom.settingGlassWallpaperRow) {
      dom.settingGlassWallpaperRow.hidden = activeStyle !== 'glass';
    }
    if (dom.btnClearWallpaper) {
      dom.btnClearWallpaper.hidden = !Boolean(state.settings.glassWallpaper);
    }
    dom.storageInfo.textContent = Storage.getModeLabel();
    openModal(dom.settingsModal);
  }

  // Weather Modal
  function openWeatherModal() {
    dom.weatherCityInput.value = state.settings.weatherCity || '';
    dom.weatherModalStatus.textContent = '使用 Open-Meteo 免费气象接口，无需 API Key。';
    openModal(dom.weatherModal);
    dom.weatherCityInput.focus();
  }

  // Bookmarks Import Modal
  async function openBookmarksImporter() {
    try {
      scannedBookmarkFolders = await Storage.readBrowserBookmarkFolders();
      if (scannedBookmarkFolders.length === 0) {
        showToast('未在浏览器中检测到包含网页链接的书签文件夹', true);
        return;
      }

      dom.bookmarkFolderList.innerHTML = '';
      scannedBookmarkFolders.forEach((folder, idx) => {
        const label = document.createElement('label');
        label.className = 'bookmark-folder-item';

        const left = document.createElement('div');
        left.className = 'bookmark-folder-left';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = String(idx);
        checkbox.checked = idx < 3;
        checkbox.addEventListener('change', updateBookmarkSelectedCount);

        const name = document.createElement('span');
        name.className = 'bookmark-folder-name';
        name.textContent = folder.path;

        left.appendChild(checkbox);
        left.appendChild(name);

        const meta = document.createElement('span');
        meta.className = 'bookmark-folder-meta';
        meta.textContent = `${folder.links.length} 个链接`;

        label.appendChild(left);
        label.appendChild(meta);
        dom.bookmarkFolderList.appendChild(label);
      });

      updateBookmarkSelectedCount();
      openModal(dom.bookmarksModal);
    } catch (err) {
      showToast(err.message || '读取浏览器书签失败', true);
    }
  }

  function updateBookmarkSelectedCount() {
    const checked = dom.bookmarkFolderList.querySelectorAll('input[type="checkbox"]:checked').length;
    dom.bookmarksSelectedCount.textContent = `已选 ${checked} 个文件夹`;
  }

  async function importSelectedBookmarkFolders() {
    const checkedInputs = Array.from(
      dom.bookmarkFolderList.querySelectorAll('input[type="checkbox"]:checked')
    );
    if (checkedInputs.length === 0) {
      showToast('请至少选择一个书签文件夹', true);
      return;
    }

    const existingUrls = new Set();
    state.groups.forEach((g) => g.cards.forEach((c) => existingUrls.add(c.url.toLowerCase())));

    let addedGroups = 0;
    let addedCards = 0;

    checkedInputs.forEach((input) => {
      const folder = scannedBookmarkFolders[Number(input.value)];
      if (!folder) return;

      let targetGroup = state.groups.find((g) => g.name === folder.name);
      if (!targetGroup) {
        targetGroup = {
          id: generateId('grp'),
          name: folder.name,
          code: 'BM_IMP',
          color: GROUP_COLORS[state.groups.length % GROUP_COLORS.length],
          collapsed: false,
          cards: []
        };
        state.groups.push(targetGroup);
        addedGroups += 1;
      }

      folder.links.forEach((link) => {
        const normalized = Storage.normalizeUrl(link.url);
        if (!normalized || existingUrls.has(normalized.toLowerCase())) return;
        existingUrls.add(normalized.toLowerCase());
        targetGroup.cards.push({
          id: generateId('card'),
          title: link.title || getHost(normalized),
          url: normalized,
          desc: '',
          tags: ['书签'],
          icon: ''
        });
        addedCards += 1;
      });
    });

    await persist();
    closeAllModals();
    renderAll();
    showToast(`导入完成：新增 ${addedGroups} 个分组，${addedCards} 个站点卡片`);
  }

  /* ========================================================================
     Event Bindings
     ======================================================================== */
  function bindEvents() {
    // Engine dropdown toggle
    dom.engineBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dom.engineMenu.hidden = !dom.engineMenu.hidden;
    });

    document.addEventListener('click', (e) => {
      if (!dom.engineMenu.hidden && !dom.engineMenu.contains(e.target) && !dom.engineBtn.contains(e.target)) {
        dom.engineMenu.hidden = true;
      }
    });

    // Search input
    dom.searchInput.addEventListener('input', () => {
      searchQuery = dom.searchInput.value;
      kbdSelectedIndex = -1;
      renderWorkspace();
    });

    dom.searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        cycleSearchEngine();
        return;
      }

      if (e.key === 'ArrowDown') {
        if (visibleCardRefs.length > 0) {
          e.preventDefault();
          kbdSelectedIndex = (kbdSelectedIndex + 1) % visibleCardRefs.length;
          syncKeyboardSelectionUI();
        }
        return;
      }

      if (e.key === 'ArrowUp') {
        if (visibleCardRefs.length > 0) {
          e.preventDefault();
          kbdSelectedIndex = kbdSelectedIndex <= 0 ? visibleCardRefs.length - 1 : kbdSelectedIndex - 1;
          syncKeyboardSelectionUI();
        }
        return;
      }

      if (e.key === 'Enter') {
        e.preventDefault();
        const trimmed = dom.searchInput.value.trim();
        const parsed = parseQueryPrefix(trimmed);
        if (!e.shiftKey && !parsed.hasPrefix && kbdSelectedIndex >= 0 && visibleCardRefs[kbdSelectedIndex]) {
          openUrl(visibleCardRefs[kbdSelectedIndex].card.url, e.ctrlKey || e.metaKey);
        } else {
          executeWebSearch(trimmed, e.ctrlKey || e.metaKey);
        }
        return;
      }

      if (e.key === 'Escape') {
        if (dom.searchInput.value) {
          dom.searchInput.value = '';
          searchQuery = '';
          kbdSelectedIndex = -1;
          renderWorkspace();
        } else {
          dom.searchInput.blur();
        }
      }
    });

    dom.searchClear.addEventListener('click', () => {
      dom.searchInput.value = '';
      searchQuery = '';
      kbdSelectedIndex = -1;
      renderWorkspace();
      dom.searchInput.focus();
    });

    dom.searchSubmit.addEventListener('click', () => {
      executeWebSearch(dom.searchInput.value, false);
    });

    dom.emptyWebSearch.addEventListener('click', () => {
      executeWebSearch(dom.searchInput.value, false);
    });

    dom.emptyReset.addEventListener('click', () => {
      dom.searchInput.value = '';
      searchQuery = '';
      activeGroupFilter = 'ALL';
      kbdSelectedIndex = -1;
      renderAll();
    });

    // Top bar buttons
    if (dom.styleSwitcher) {
      dom.styleSwitcher.querySelectorAll('[data-style-choice]').forEach((btn) => {
        btn.addEventListener('click', () => switchStyle(btn.dataset.styleChoice));
      });
    }
    dom.btnAddCard.addEventListener('click', () => openCardModal(null, null));
    dom.btnAddGroup.addEventListener('click', () => openGroupModal(null));
    dom.btnTheme.addEventListener('click', cycleTheme);
    dom.btnSettings.addEventListener('click', openSettingsModal);
    dom.btnHelp.addEventListener('click', () => openModal(dom.helpModal));
    dom.weatherBtn.addEventListener('click', openWeatherModal);

    // Toggle collapse/expand all
    dom.btnToggleAll.addEventListener('click', async () => {
      const allCollapsed = state.groups.length > 0 && state.groups.every((g) => g.collapsed);
      state.groups.forEach((g) => {
        g.collapsed = !allCollapsed;
      });
      await persist();
      renderAll();
    });

    // Modal backdrop & close buttons
    dom.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === dom.modalBackdrop) {
        closeAllModals();
      }
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', closeAllModals);
    });

    // Auto-fill title from URL when blurred and title is empty
    dom.cardUrl.addEventListener('blur', () => {
      if (!dom.cardTitle.value.trim() && dom.cardUrl.value.trim()) {
        const host = getHost(Storage.normalizeUrl(dom.cardUrl.value));
        if (host) {
          const base = host.split('.')[0];
          dom.cardTitle.value = base.charAt(0).toUpperCase() + base.slice(1);
        }
      }
    });

    // Card form submit
    dom.cardForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = dom.cardId.value;
      const targetGroupId = dom.cardGroup.value;
      const normalizedUrl = Storage.normalizeUrl(dom.cardUrl.value);
      const title = dom.cardTitle.value.trim() || getHost(normalizedUrl);
      const desc = dom.cardDesc.value.trim();
      const tags = dom.cardTags.value
        .split(/[,，]/)
        .map((t) => t.trim())
        .filter(Boolean);
      const icon = dom.cardIcon.value.trim();

      if (!normalizedUrl) {
        showToast('请输入有效的网站地址', true);
        return;
      }

      const targetGroup = state.groups.find((g) => g.id === targetGroupId);
      if (!targetGroup) return;

      if (id) {
        let existingCard = null;
        let oldGroup = null;
        state.groups.forEach((g) => {
          const found = g.cards.find((c) => c.id === id);
          if (found) {
            existingCard = found;
            oldGroup = g;
          }
        });

        if (existingCard && oldGroup) {
          existingCard.title = title;
          existingCard.url = normalizedUrl;
          existingCard.desc = desc;
          existingCard.tags = tags;
          existingCard.icon = icon;

          if (oldGroup.id !== targetGroup.id) {
            oldGroup.cards = oldGroup.cards.filter((c) => c.id !== id);
            targetGroup.cards.push(existingCard);
          }
        }
        showToast(`已更新卡片：${title}`);
      } else {
        targetGroup.cards.push({
          id: generateId('card'),
          title,
          url: normalizedUrl,
          desc,
          tags,
          icon
        });
        targetGroup.collapsed = false;
        showToast(`已添加卡片：${title}`);
      }

      await persist();
      closeAllModals();
      renderAll();
    });

    // Card delete
    dom.cardDeleteBtn.addEventListener('click', async () => {
      const id = dom.cardId.value;
      if (!id) return;
      state.groups.forEach((g) => {
        g.cards = g.cards.filter((c) => c.id !== id);
      });
      await persist();
      closeAllModals();
      renderAll();
      showToast('已删除网站卡片');
    });

    // Group form submit
    dom.groupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = dom.groupId.value;
      const name = dom.groupName.value.trim();
      const code = dom.groupCode.value.trim().toUpperCase();
      const color = dom.groupColor.value || GROUP_COLORS[0];

      if (!name) return;

      if (id) {
        const group = state.groups.find((g) => g.id === id);
        if (group) {
          group.name = name;
          group.code = code;
          group.color = color;
          showToast(`已更新分组：${name}`);
        }
      } else {
        state.groups.push({
          id: generateId('grp'),
          name,
          code,
          color,
          collapsed: false,
          cards: []
        });
        showToast(`已创建分组：${name}`);
      }

      await persist();
      closeAllModals();
      renderAll();
    });

    // Group delete
    dom.groupDeleteBtn.addEventListener('click', async () => {
      const id = dom.groupId.value;
      const group = state.groups.find((g) => g.id === id);
      if (!group) return;

      if (group.cards.length > 0) {
        const ok = window.confirm(`分组 "${group.name}" 中包含 ${group.cards.length} 个站点卡片，确认一并删除吗？`);
        if (!ok) return;
      }

      state.groups = state.groups.filter((g) => g.id !== id);
      if (activeGroupFilter === id) {
        activeGroupFilter = 'ALL';
      }
      await persist();
      closeAllModals();
      renderAll();
      showToast(`已删除分组：${group.name}`);
    });

    // Settings controls
    dom.settingOpenMode.addEventListener('change', async () => {
      state.settings.openMode = dom.settingOpenMode.value;
      await persist();
      renderWorkspace();
    });

    dom.settingScanlines.addEventListener('change', async () => {
      state.settings.scanlines = dom.settingScanlines.checked;
      applyVisualSettings();
      await persist();
    });

    dom.settingCompact.addEventListener('change', async () => {
      state.settings.compact = dom.settingCompact.checked;
      applyVisualSettings();
      await persist();
    });

    // Glass custom wallpaper upload / reset
    if (dom.btnUploadWallpaper && dom.wallpaperFileInput) {
      dom.btnUploadWallpaper.addEventListener('click', () => {
        dom.wallpaperFileInput.value = '';
        dom.wallpaperFileInput.click();
      });

      dom.wallpaperFileInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          const dataUrl = await compressImageToDataUrl(file);
          state.settings.glassWallpaper = dataUrl;
          await persist();
          applyVisualSettings();
          renderSettingsThemes();
          showToast('自定义毛玻璃壁纸已生效');
        } catch (err) {
          showToast(err.message || '壁纸设置失败（图片可能过大）', true);
        }
      });
    }

    if (dom.btnClearWallpaper) {
      dom.btnClearWallpaper.addEventListener('click', async () => {
        state.settings.glassWallpaper = '';
        await persist();
        applyVisualSettings();
        renderSettingsThemes();
        showToast('已恢复流体渐变背景');
      });
    }

    // Data Import / Export / Reset
    dom.btnExportJson.addEventListener('click', () => {
      Storage.exportToJsonFile(state);
      showToast('已导出 JSON 备份文件');
    });

    dom.btnImportJson.addEventListener('click', () => {
      dom.importFileInput.value = '';
      dom.importFileInput.click();
    });

    dom.importFileInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const imported = Storage.parseImportedJson(text);
        state = imported;
        activeGroupFilter = 'ALL';
        await persist();
        applyVisualSettings();
        renderEngineSelector();
        if (notesController) {
          notesController.setNotesValue(state.notes);
        }
        closeAllModals();
        renderAll();
        showToast(`成功导入配置：${state.groups.length} 个分组`);
      } catch (err) {
        showToast(`导入失败：${err.message}`, true);
      }
    });

    dom.btnImportBookmarks.addEventListener('click', openBookmarksImporter);
    dom.btnConfirmBookmarks.addEventListener('click', importSelectedBookmarkFolders);

    dom.btnResetDefaults.addEventListener('click', async () => {
      if (!window.confirm('确认重置为默认示例分组和站点吗？建议先导出 JSON 备份。')) return;
      state = createDefaultData();
      activeGroupFilter = 'ALL';
      await persist();
      applyVisualSettings();
      renderEngineSelector();
      if (notesController) {
        notesController.setNotesValue(state.notes);
      }
      closeAllModals();
      renderAll();
      showToast('已恢复默认示例数据');
    });

    // Weather modal
    dom.weatherForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const city = dom.weatherCityInput.value.trim();
      if (!city) return;
      dom.weatherModalStatus.textContent = `正在获取 "${city}" 的实时天气…`;
      try {
        const data = await Widgets.fetchWeatherForCity(city, true);
        state.settings.weatherCity = city;
        await persist();
        dom.weatherModalStatus.textContent = `已更新：${data.city} ${Math.round(data.temp)}°C`;
        closeAllModals();
        showToast(`天气已切换至 ${data.city}`);
      } catch (err) {
        dom.weatherModalStatus.textContent = `获取失败：${err.message}`;
      }
    });

    dom.weatherRefreshBtn.addEventListener('click', async () => {
      const city = dom.weatherCityInput.value.trim() || state.settings.weatherCity;
      if (!city) {
        dom.weatherModalStatus.textContent = '请先输入城市名称';
        return;
      }
      dom.weatherModalStatus.textContent = `正在刷新 "${city}" 天气…`;
      try {
        const data = await Widgets.fetchWeatherForCity(city, true);
        dom.weatherModalStatus.textContent = `刷新成功：${data.city} ${Math.round(data.temp)}°C`;
        showToast('天气数据已刷新');
      } catch (err) {
        dom.weatherModalStatus.textContent = `刷新失败：${err.message}`;
      }
    });

    // Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      const isCtrlK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k';
      if (isCtrlK) {
        e.preventDefault();
        if (isAnyModalOpen()) closeAllModals();
        dom.searchInput.focus();
        dom.searchInput.select();
        return;
      }

      if (e.key === 'Escape') {
        if (!dom.engineMenu.hidden) {
          dom.engineMenu.hidden = true;
          return;
        }
        if (isAnyModalOpen()) {
          closeAllModals();
          return;
        }
        if (notesController && notesController.isOpen()) {
          notesController.closeDrawer();
          return;
        }
      }

      // Ignore single-key shortcuts when typing inside inputs/textareas/selects or when modal is open
      const tag = document.activeElement && document.activeElement.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (isTyping || isAnyModalOpen() || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      if (e.key === '/') {
        e.preventDefault();
        dom.searchInput.focus();
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === 'n') {
        e.preventDefault();
        openCardModal(null, null);
      } else if (lower === 'g') {
        e.preventDefault();
        openGroupModal(null);
      } else if (lower === 'm') {
        e.preventDefault();
        if (notesController) notesController.toggleDrawer();
      } else if (e.key === '?') {
        e.preventDefault();
        openModal(dom.helpModal);
      } else if (e.key >= '0' && e.key <= '9') {
        const num = Number(e.key);
        if (num === 0) {
          activeGroupFilter = 'ALL';
          kbdSelectedIndex = -1;
          renderAll();
        } else if (state.groups[num - 1]) {
          activeGroupFilter = state.groups[num - 1].id;
          kbdSelectedIndex = -1;
          renderAll();
        }
      }
    });
  }

  /* ========================================================================
     Bootstrap
     ======================================================================== */
  async function init() {
    state = await Storage.loadData();
    applyVisualSettings();
    renderEngineSelector();

    Widgets.initClock(
      () => state.settings.use24Hour,
      async () => {
        state.settings.use24Hour = !state.settings.use24Hour;
        await persist();
      }
    );

    notesController = Widgets.initNotes(
      state.notes,
      async (nextText) => {
        state.notes = nextText;
        await persist();
      },
      showToast
    );

    bindEvents();
    renderAll();

    // Load weather asynchronously without blocking UI
    if (state.settings.weatherCity) {
      Widgets.fetchWeatherForCity(state.settings.weatherCity, false).catch(() => {
        Widgets.renderWeatherUI(null, state.settings.weatherCity);
      });
    }
  }

  init();
})();
