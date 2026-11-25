window.OnePageWidgets = (function () {
  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const WEATHER_TTL_MS = 30 * 60 * 1000;

  let clockTimer = null;
  let notesSaveTimer = null;

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function mapWeatherCode(code) {
    if (code === 0) return { icon: '☀', label: '晴' };
    if (code >= 1 && code <= 3) return { icon: '⛅', label: '多云' };
    if (code === 45 || code === 48) return { icon: '🌫', label: '雾' };
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return { icon: '🌧', label: '雨' };
    if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return { icon: '❄', label: '雪' };
    if (code >= 95) return { icon: '⚡', label: '雷暴' };
    return { icon: '◈', label: '阴' };
  }

  function initClock(getUse24Hour, onToggle24Hour) {
    const timeEl = document.getElementById('clock-time');
    const dateEl = document.getElementById('clock-date');
    const widgetEl = document.getElementById('clock-widget');

    function render() {
      const now = new Date();
      let hours = now.getHours();
      let suffix = '';
      if (!getUse24Hour()) {
        suffix = hours >= 12 ? ' PM' : ' AM';
        hours = hours % 12 || 12;
      }
      timeEl.textContent = `${pad2(hours)}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}${suffix}`;
      dateEl.textContent = `${now.getFullYear()}.${pad2(now.getMonth() + 1)}.${pad2(now.getDate())} ${WEEKDAYS[now.getDay()]}`;
    }

    render();
    if (clockTimer) clearInterval(clockTimer);
    clockTimer = setInterval(render, 1000);

    widgetEl.addEventListener('click', () => {
      onToggle24Hour();
      render();
    });
  }

  function renderWeatherUI(data, fallbackCity) {
    const iconEl = document.getElementById('weather-icon');
    const tempEl = document.getElementById('weather-temp');
    const cityEl = document.getElementById('weather-city');

    if (!data) {
      iconEl.textContent = '◈';
      tempEl.textContent = '--°C';
      cityEl.textContent = fallbackCity || '设置城市';
      return;
    }

    const mapped = mapWeatherCode(data.weatherCode);
    iconEl.textContent = mapped.icon;
    tempEl.textContent = `${Math.round(data.temp)}°C`;
    cityEl.textContent = `${data.city} · ${mapped.label}`;
  }

  async function fetchWeatherForCity(cityName, forceRefresh) {
    const cleanCity = (cityName || '').trim();
    if (!cleanCity) {
      renderWeatherUI(null, '设置城市');
      return null;
    }

    const cached = window.OnePageStorage.loadWeatherCache();
    if (
      !forceRefresh &&
      cached &&
      cached.query &&
      cached.query.toLowerCase() === cleanCity.toLowerCase() &&
      Date.now() - cached.fetchedAt < WEATHER_TTL_MS
    ) {
      renderWeatherUI(cached, cleanCity);
      return cached;
    }

    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanCity)}&count=1&language=zh&format=json`
    );
    if (!geoRes.ok) {
      throw new Error('地理编码请求失败');
    }
    const geoJson = await geoRes.json();
    const place = geoJson && Array.isArray(geoJson.results) && geoJson.results[0];
    if (!place) {
      throw new Error(`未找到城市：${cleanCity}`);
    }

    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code&timezone=auto`
    );
    if (!weatherRes.ok) {
      throw new Error('天气接口请求失败');
    }
    const weatherJson = await weatherRes.json();
    const current = weatherJson && weatherJson.current;
    if (!current) {
      throw new Error('天气数据格式异常');
    }

    const payload = {
      query: cleanCity,
      city: place.name || cleanCity,
      temp: current.temperature_2m,
      weatherCode: current.weather_code,
      fetchedAt: Date.now()
    };

    window.OnePageStorage.saveWeatherCache(payload);
    renderWeatherUI(payload, cleanCity);
    return payload;
  }

  function initNotes(initialText, onSaveNotes, notify) {
    const drawer = document.getElementById('notes-drawer');
    const textarea = document.getElementById('notes-textarea');
    const badge = document.getElementById('notes-badge');
    const statusEl = document.getElementById('notes-status');
    const countEl = document.getElementById('notes-count');
    const btnToggle = document.getElementById('btn-notes');
    const btnClose = document.getElementById('notes-close');
    const btnCopy = document.getElementById('notes-copy');
    const btnClear = document.getElementById('notes-clear');

    function updateMeta() {
      const len = textarea.value.length;
      countEl.textContent = `${len} 字符`;
      badge.hidden = textarea.value.trim().length === 0;
    }

    function setNotesValue(text) {
      textarea.value = text || '';
      updateMeta();
    }

    function openDrawer() {
      drawer.hidden = false;
      textarea.focus();
    }

    function closeDrawer() {
      drawer.hidden = true;
    }

    function toggleDrawer() {
      if (drawer.hidden) {
        openDrawer();
      } else {
        closeDrawer();
      }
    }

    setNotesValue(initialText);

    btnToggle.addEventListener('click', toggleDrawer);
    btnClose.addEventListener('click', closeDrawer);

    textarea.addEventListener('input', () => {
      updateMeta();
      statusEl.textContent = 'SAVING...';
      if (notesSaveTimer) clearTimeout(notesSaveTimer);
      notesSaveTimer = setTimeout(async () => {
        await onSaveNotes(textarea.value);
        statusEl.textContent = 'SAVED · 自动保存';
      }, 320);
    });

    btnCopy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(textarea.value);
        notify('便签内容已复制到剪贴板');
      } catch (_err) {
        textarea.select();
        document.execCommand('copy');
        notify('便签内容已复制');
      }
    });

    btnClear.addEventListener('click', async () => {
      if (!textarea.value.trim()) return;
      if (!window.confirm('确认清空全部便签内容吗？')) return;
      textarea.value = '';
      updateMeta();
      await onSaveNotes('');
      statusEl.textContent = 'CLEARED';
      notify('已清空终端便签');
    });

    return {
      setNotesValue,
      toggleDrawer,
      closeDrawer,
      isOpen: () => !drawer.hidden
    };
  }

  return {
    initClock,
    fetchWeatherForCity,
    renderWeatherUI,
    initNotes
  };
})();
