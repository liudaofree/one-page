# 隐私政策 / Privacy Policy

**生效日期 / Effective Date:** 2026-11-26  
**适用产品 / Product:** ONE-PAGE // 极客终端新标签页 (ONE-PAGE New Tab Extension)

---

## 中文版

ONE-PAGE 非常重视您的隐私。本扩展程序坚持 **本地优先、零追踪、不收集个人身份信息** 的原则。

### 1. 数据收集与存储
- **完全本地存储**：您的分组、网站卡片、主题风格偏好、本地壁纸与便签（`SCRATCHPAD.md`）均仅保存在您浏览器的本地存储空间（`chrome.storage.local` / `localStorage`）中。
- **无后端服务器**：本扩展不会将您的任何导航数据、书签数据、搜索记录或便签内容上传至开发者服务器或任何第三方服务器。
- **不收集个人身份信息**：我们不收集、不存储、不出售也不共享任何可识别个人身份的数据，不包含任何广告或统计埋点脚本。

### 2. 权限使用说明
- `storage`：用于在浏览器本地持久化保存您的导航配置、卡片、主题设置与便签内容。
- `bookmarks`：仅在您主动点击「导入书签」功能时，读取浏览器本地书签结构，以便一键转换为导航卡片；数据仅在本地处理，不会上传。
- `favicon`：用于通过浏览器内置 `_favicon` 接口获取并展示您所添加网站的图标。
- `chrome_url_overrides (newtab)`：用于将浏览器默认新标签页替换为 ONE-PAGE 导航工作台。

### 3. 第三方服务说明
- **天气小组件（可选）**：当您启用并配置天气城市时，扩展会向公开的 [Open-Meteo](https://open-meteo.com/) API 发送您手动输入的城市名称及对应经纬度，以获取实时天气信息。该请求不包含任何个人身份信息或浏览器历史数据。
- **聚合搜索跳转**：当您在搜索框中输入关键词并触发站外搜索时，浏览器会直接跳转至您所选的搜索引擎（如 Google、Bing、百度、GitHub 等），受对应搜索引擎自身的隐私政策约束。

### 4. 数据的管理与删除
- 您可以随时在扩展设置中导出或清空所有本地数据；卸载本扩展后，浏览器将自动清除所有关联的本地存储数据。

### 5. 联系方式
如有任何隐私相关问题，欢迎通过 GitHub Issues 联系：  
https://github.com/liudaofree/one-page/issues

---

## English Version

ONE-PAGE respects your privacy. This browser extension follows a **local-first, zero-tracking** design and does not collect personally identifiable information.

### 1. Data Collection & Storage
- **Local Storage Only**: All your groups, bookmark cards, theme preferences, custom local wallpapers, and scratchpad notes (`SCRATCHPAD.md`) are stored exclusively in your browser's local storage (`chrome.storage.local` / `localStorage`).
- **No Backend Servers**: We do not transmit your navigation items, bookmarks, search inputs, or notes to any developer-owned or third-party servers.
- **No Tracking or Analytics**: We do not collect, sell, or share personal data, and we do not include any telemetry, analytics, or advertising scripts.

### 2. Permissions Explained
- `storage`: Persists your cards, groups, appearance settings, and notes locally in your browser.
- `bookmarks`: Accessed only when you explicitly click "Import Bookmarks" to convert selected local browser bookmark folders into navigation cards. All processing happens locally.
- `favicon`: Displays website favicons for your saved cards via the browser's built-in `_favicon` API.
- `chrome_url_overrides (newtab)`: Replaces the browser's default New Tab page with the ONE-PAGE dashboard.

### 3. Third-Party Services
- **Weather Widget (Optional)**: When you configure a city for the weather widget, the extension queries the public [Open-Meteo](https://open-meteo.com/) API using only the city name you entered (and its resolved coordinates) to display current weather. No personal identifiers are sent.
- **Web Search**: Submitting a web search opens the selected search engine (e.g., Google, Bing, Baidu, GitHub) directly in your browser, governed by that search engine's own privacy policy.

### 4. Data Control & Deletion
- You can export or reset your local data at any time inside the extension settings. Uninstalling the extension removes all locally stored extension data.

### 5. Contact
If you have any questions about this Privacy Policy, please open an issue at:  
https://github.com/liudaofree/one-page/issues
