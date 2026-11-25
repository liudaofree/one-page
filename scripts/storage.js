window.OnePageStorage = (function () {
  const STORAGE_KEY = 'one_page_terminal_data_v1';
  const WEATHER_CACHE_KEY = 'one_page_weather_cache_v1';

  function hasChromeStorage() {
    return typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
  }

  function hasChromeBookmarks() {
    return typeof chrome !== 'undefined' && chrome.bookmarks && typeof chrome.bookmarks.getTree === 'function';
  }

  function getModeLabel() {
    return hasChromeStorage()
      ? '模式: Chrome/Edge 扩展持久化 (chrome.storage.local)'
      : '模式: 浏览器本地网页存储 (localStorage)';
  }

  function normalizeData(raw) {
    const defaults = window.OnePageDefaults.createDefaultData();
    if (!raw || typeof raw !== 'object') {
      return defaults;
    }

    const settings = Object.assign({}, defaults.settings, raw.settings || {});
    const notes = typeof raw.notes === 'string' ? raw.notes : defaults.notes;
    const groups = Array.isArray(raw.groups)
      ? raw.groups
          .filter((g) => g && typeof g === 'object' && typeof g.name === 'string')
          .map((g, idx) => ({
            id: g.id || `grp_${Date.now()}_${idx}`,
            name: g.name.trim() || '未命名分组',
            code: typeof g.code === 'string' ? g.code.trim().toUpperCase() : '',
            color: typeof g.color === 'string' && g.color ? g.color : '#22d3ee',
            collapsed: Boolean(g.collapsed),
            cards: Array.isArray(g.cards)
              ? g.cards
                  .filter((c) => c && typeof c === 'object' && typeof c.url === 'string')
                  .map((c, cIdx) => ({
                    id: c.id || `card_${Date.now()}_${idx}_${cIdx}`,
                    title: (c.title || c.url).trim(),
                    url: normalizeUrl(c.url),
                    desc: typeof c.desc === 'string' ? c.desc.trim() : '',
                    tags: Array.isArray(c.tags)
                      ? c.tags.map((t) => String(t).trim()).filter(Boolean)
                      : [],
                    icon: typeof c.icon === 'string' ? c.icon.trim() : ''
                  }))
              : []
          }))
      : defaults.groups;

    return {
      version: 1,
      settings,
      notes,
      groups
    };
  }

  function normalizeUrl(input) {
    const trimmed = String(input || '').trim();
    if (!trimmed) return '';
    if (/^(https?|chrome|edge|file|about):\/\//i.test(trimmed)) {
      return trimmed;
    }
    return `https://${trimmed}`;
  }

  async function loadData() {
    if (hasChromeStorage()) {
      return new Promise((resolve) => {
        chrome.storage.local.get([STORAGE_KEY], (result) => {
          resolve(normalizeData(result ? result[STORAGE_KEY] : null));
        });
      });
    }

    try {
      const text = localStorage.getItem(STORAGE_KEY);
      return normalizeData(text ? JSON.parse(text) : null);
    } catch (_err) {
      return window.OnePageDefaults.createDefaultData();
    }
  }

  async function saveData(data) {
    const normalized = normalizeData(data);
    if (hasChromeStorage()) {
      return new Promise((resolve, reject) => {
        chrome.storage.local.set({ [STORAGE_KEY]: normalized }, () => {
          if (chrome.runtime && chrome.runtime.lastError) {
            reject(chrome.runtime.lastError);
          } else {
            resolve(normalized);
          }
        });
      });
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return normalized;
  }

  function loadWeatherCache() {
    try {
      const raw = localStorage.getItem(WEATHER_CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_err) {
      return null;
    }
  }

  function saveWeatherCache(payload) {
    try {
      localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(payload));
    } catch (_err) {
      // Ignore quota errors on cache
    }
  }

  function exportToJsonFile(data) {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'ONE-PAGE Terminal Start',
      data
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `one-page-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function parseImportedJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    const candidate = parsed && parsed.data && Array.isArray(parsed.data.groups) ? parsed.data : parsed;
    if (!candidate || !Array.isArray(candidate.groups)) {
      throw new Error('JSON 文件格式不正确：缺少 groups 字段');
    }
    return normalizeData(candidate);
  }

  async function readBrowserBookmarkFolders() {
    if (!hasChromeBookmarks()) {
      throw new Error('当前非浏览器插件环境，无法读取浏览器书签。请加载为 Chrome/Edge 扩展后使用。');
    }

    const tree = await new Promise((resolve) => {
      chrome.bookmarks.getTree((nodes) => resolve(nodes || []));
    });

    const folders = [];
    function traverse(node, pathParts) {
      if (!node) return;
      const children = Array.isArray(node.children) ? node.children : [];
      const directLinks = children
        .filter((child) => child.url && /^https?:\/\//i.test(child.url))
        .map((child) => ({
          title: (child.title || child.url).trim(),
          url: child.url
        }));

      const title = (node.title || '').trim();
      const nextPath = title ? [...pathParts, title] : pathParts;

      if (directLinks.length > 0) {
        folders.push({
          id: node.id,
          name: title || '书签栏',
          path: nextPath.join(' / ') || '书签栏',
          links: directLinks
        });
      }

      children
        .filter((child) => Array.isArray(child.children))
        .forEach((subFolder) => traverse(subFolder, nextPath));
    }

    tree.forEach((root) => traverse(root, []));
    return folders;
  }

  return {
    hasChromeStorage,
    hasChromeBookmarks,
    getModeLabel,
    normalizeUrl,
    normalizeData,
    loadData,
    saveData,
    loadWeatherCache,
    saveWeatherCache,
    exportToJsonFile,
    parseImportedJson,
    readBrowserBookmarkFolders
  };
})();
