window.OnePageDefaults = (function () {
  const SEARCH_ENGINES = [
    {
      id: 'google',
      name: 'Google',
      badge: 'GG',
      prefix: 'g',
      url: 'https://www.google.com/search?q={q}'
    },
    {
      id: 'bing',
      name: 'Bing',
      badge: 'BI',
      prefix: 'bi',
      url: 'https://www.bing.com/search?q={q}'
    },
    {
      id: 'baidu',
      name: '百度',
      badge: 'BD',
      prefix: 'bd',
      url: 'https://www.baidu.com/s?wd={q}'
    },
    {
      id: 'github',
      name: 'GitHub',
      badge: 'GH',
      prefix: 'gh',
      url: 'https://github.com/search?q={q}&type=repositories'
    },
    {
      id: 'perplexity',
      name: 'Perplexity',
      badge: 'AI',
      prefix: 'ai',
      url: 'https://www.perplexity.ai/search?q={q}'
    },
    {
      id: 'bilibili',
      name: 'Bilibili',
      badge: 'BL',
      prefix: 'bl',
      url: 'https://search.bilibili.com/all?keyword={q}'
    },
    {
      id: 'zhihu',
      name: '知乎',
      badge: 'ZH',
      prefix: 'zh',
      url: 'https://www.zhihu.com/search?type=content&q={q}'
    }
  ];

  const STYLES = [
    { id: 'geek', name: '极客终端', desc: '深邃网格、等宽字体与命令栏交互' },
    { id: 'relax', name: '轻松舒缓', desc: '柔和色调、圆润卡片与零压阅读氛围' },
    { id: 'glass', name: '琉璃毛玻璃', desc: '流体极光渐变、半透明磨砂与自定义壁纸' }
  ];

  const THEMES = [
    { id: 'cyber-cyan', name: '赛博青', swatch: '#22d3ee' },
    { id: 'phosphor-green', name: '荧光绿', swatch: '#34d399' },
    { id: 'amber-retro', name: '琥珀终端', swatch: '#f59e0b' },
    { id: 'obsidian-mono', name: '极简银灰', swatch: '#e2e8f0' }
  ];

  const RELAX_THEMES = [
    { id: 'warm-paper', name: '晨雾暖白', swatch: '#0d9488' },
    { id: 'sage-breeze', name: '鼠尾草绿', swatch: '#2f856d' },
    { id: 'sunset-peach', name: '落日暖杏', swatch: '#d97757' },
    { id: 'cozy-dusk', name: '静谧夜读', swatch: '#93c5fd' }
  ];

  const GLASS_THEMES = [
    { id: 'aurora-night', name: '极光深海', swatch: '#38bdf8' },
    { id: 'mac-sunrise', name: '晨曦霞光', swatch: '#ec4899' },
    { id: 'cyber-prism', name: '星云棱镜', swatch: '#a855f7' },
    { id: 'alpine-mist', name: '冰川晴空', swatch: '#0284c7' }
  ];

  const GROUP_COLORS = [
    '#22d3ee',
    '#34d399',
    '#a78bfa',
    '#f59e0b',
    '#fb7185',
    '#60a5fa',
    '#f97316',
    '#e2e8f0'
  ];

  function createDefaultData() {
    return {
      version: 1,
      settings: {
        style: 'geek',
        theme: 'cyber-cyan',
        relaxTheme: 'warm-paper',
        glassTheme: 'aurora-night',
        glassWallpaper: '',
        engineId: 'google',
        openMode: '_self',
        scanlines: true,
        compact: false,
        use24Hour: true,
        weatherCity: 'Shanghai'
      },
      notes: '// 欢迎使用 ONE-PAGE 极客终端新标签页\n// 按 M 快速打开/收起便签，内容实时自动保存\n\n- [ ] 整理日常 AI 与工作常用网址\n- [ ] 按 / 搜索，按 Tab 切换搜索引擎\n',
      groups: [
        {
          id: 'grp_ai',
          name: 'AI 实验室',
          code: 'AI_CORE',
          color: '#22d3ee',
          collapsed: false,
          cards: [
            {
              id: 'card_chatgpt',
              title: 'ChatGPT',
              url: 'https://chatgpt.com',
              desc: 'OpenAI 对话与智能体助手',
              tags: ['ai', 'llm', 'openai', 'chat'],
              icon: ''
            },
            {
              id: 'card_claude',
              title: 'Claude',
              url: 'https://claude.ai',
              desc: 'Anthropic 深度写作与代码推理',
              tags: ['ai', 'llm', 'code', 'anthropic'],
              icon: ''
            },
            {
              id: 'card_gemini',
              title: 'Gemini',
              url: 'https://gemini.google.com',
              desc: 'Google 多模态 AI 助手',
              tags: ['ai', 'google', 'llm'],
              icon: ''
            },
            {
              id: 'card_deepseek',
              title: 'DeepSeek',
              url: 'https://chat.deepseek.com',
              desc: '深度求索推理与编程模型',
              tags: ['ai', 'deepseek', '国产', 'code'],
              icon: ''
            },
            {
              id: 'card_perplexity',
              title: 'Perplexity',
              url: 'https://www.perplexity.ai',
              desc: 'AI 实时联网问答搜索引擎',
              tags: ['ai', 'search', '搜索'],
              icon: ''
            },
            {
              id: 'card_huggingface',
              title: 'Hugging Face',
              url: 'https://huggingface.co',
              desc: '开源模型、数据集与 AI Spaces 社区',
              tags: ['ai', 'model', 'opensource'],
              icon: ''
            }
          ]
        },
        {
          id: 'grp_work',
          name: '工作与协作',
          code: 'WORK_OPS',
          color: '#34d399',
          collapsed: false,
          cards: [
            {
              id: 'card_feishu',
              title: '飞书文档',
              url: 'https://www.feishu.cn',
              desc: '团队云文档、多维表格与协作',
              tags: ['work', 'doc', '协作', '办公'],
              icon: ''
            },
            {
              id: 'card_notion',
              title: 'Notion',
              url: 'https://www.notion.so',
              desc: '个人知识库与项目看板管理',
              tags: ['work', 'notes', 'wiki', '笔记'],
              icon: ''
            },
            {
              id: 'card_gmail',
              title: 'Gmail',
              url: 'https://mail.google.com',
              desc: '电子邮箱与日常工作沟通',
              tags: ['work', 'mail', '邮箱'],
              icon: ''
            },
            {
              id: 'card_linear',
              title: 'Linear',
              url: 'https://linear.app',
              desc: '高效敏捷研发任务与 Issue 追踪',
              tags: ['work', 'issue', '项目管理'],
              icon: ''
            },
            {
              id: 'card_excalidraw',
              title: 'Excalidraw',
              url: 'https://excalidraw.com',
              desc: '手绘风架构图与快速白板',
              tags: ['work', 'draw', '白板', '架构'],
              icon: ''
            }
          ]
        },
        {
          id: 'grp_dev',
          name: '开发与效率',
          code: 'DEV_STACK',
          color: '#a78bfa',
          collapsed: false,
          cards: [
            {
              id: 'card_github',
              title: 'GitHub',
              url: 'https://github.com',
              desc: '代码托管、开源仓库与 PR 审查',
              tags: ['dev', 'git', 'code', '开源'],
              icon: ''
            },
            {
              id: 'card_mdn',
              title: 'MDN Web Docs',
              url: 'https://developer.mozilla.org',
              desc: 'Web 标准与前端 API 权威文档',
              tags: ['dev', 'docs', 'web', 'js'],
              icon: ''
            },
            {
              id: 'card_v2ex',
              title: 'V2EX',
              url: 'https://www.v2ex.com',
              desc: '创意工作者与开发者技术社区',
              tags: ['dev', 'community', '论坛'],
              icon: ''
            },
            {
              id: 'card_vercel',
              title: 'Vercel',
              url: 'https://vercel.com',
              desc: '前端应用一键部署与边缘托管',
              tags: ['dev', 'deploy', 'cloud'],
              icon: ''
            },
            {
              id: 'card_regex',
              title: 'Regex101',
              url: 'https://regex101.com',
              desc: '在线正则表达式实时调试工具',
              tags: ['dev', 'tool', '正则'],
              icon: ''
            }
          ]
        },
        {
          id: 'grp_info',
          name: '资讯与灵感',
          code: 'FEED_HUB',
          color: '#f59e0b',
          collapsed: false,
          cards: [
            {
              id: 'card_hn',
              title: 'Hacker News',
              url: 'https://news.ycombinator.com',
              desc: '全球硬核科技与创业资讯精选',
              tags: ['news', 'tech', '极客'],
              icon: ''
            },
            {
              id: 'card_bilibili',
              title: 'Bilibili',
              url: 'https://www.bilibili.com',
              desc: '技术教程、数码评测与视频学习',
              tags: ['video', 'study', '学习'],
              icon: ''
            },
            {
              id: 'card_youtube',
              title: 'YouTube',
              url: 'https://www.youtube.com',
              desc: '全球视频教程与开发者频道',
              tags: ['video', 'tech'],
              icon: ''
            },
            {
              id: 'card_producthunt',
              title: 'Product Hunt',
              url: 'https://www.producthunt.com',
              desc: '每日发现最新 AI 与效率新产品',
              tags: ['product', 'ai', '灵感'],
              icon: ''
            }
          ]
        }
      ]
    };
  }

  return {
    STYLES,
    SEARCH_ENGINES,
    THEMES,
    RELAX_THEMES,
    GLASS_THEMES,
    GROUP_COLORS,
    createDefaultData
  };
})();
