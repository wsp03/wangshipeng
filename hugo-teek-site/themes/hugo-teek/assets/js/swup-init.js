// Swup.js 初始化 - SPA式页面过渡
// 等待 Swup 库加载完成
(function() {
  function initSwup() {
    // 检查 Swup 是否已加载
    if (typeof Swup === 'undefined') {
      console.warn('Swup 未加载，等待中...');
      setTimeout(initSwup, 100);
      return;
    }

    // 初始化 Swup
    const swup = new Swup({
      containers: ['#swup'],  // 只替换主内容区域

      plugins: [
        new SwupPreloadPlugin(),  // 鼠标悬停时预加载
        new SwupFadeTheme({
          mainElement: '#swup'
        })
      ],

      cache: true,  // 启用缓存

      // 忽略外部链接和特定链接
      linkSelector: 'a[href^="/"]:not([data-no-swup]):not([href^="#"]):not([target]):not([href*="admin-center"])',

      animationSelector: '[class*="transition-"]'
    });

    // 页面切换后重新初始化 JavaScript
    swup.hooks.on('page:view', () => {
      console.log('[Swup] 页面切换完成，重新初始化脚本');

      // 重新初始化代码高亮
      if (window.Prism) {
        Prism.highlightAll();
      }

      // 重新初始化搜索
      if (window.initSearch) {
        window.initSearch();
      }

      // 重新初始化 TOC 高亮
      if (window.initTocHighlight) {
        window.initTocHighlight();
      }

      // 重新初始化 TOC 悬浮提示
      if (window.initTocTooltip) {
        window.initTocTooltip();
      }

      // 重新初始化移动端 FAB 按钮
      if (window.initMobileFab) {
        window.initMobileFab();
      }

      // 重新初始化内容淡入动画
      if (window.initContentFadeIn) {
        window.initContentFadeIn();
      }

      // 重新初始化代码块功能
      if (window.initCodeBlocksVitePress) {
        window.initCodeBlocksVitePress();
      }

      // 滚动到顶部或锚点
      if (window.location.hash) {
        const target = document.querySelector(window.location.hash);
        if (target) {
          setTimeout(() => {
            target.scrollIntoView({ behavior: 'smooth' });
          }, 100);
        }
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    });

    // 侧边栏高亮当前页面
    swup.hooks.on('content:replace', () => {
      updateSidebarActiveState();
    });

    // 页面切换开始时的处理
    swup.hooks.on('animation:out:start', () => {
      console.log('[Swup] 页面切换开始');
    });

    // 页面切换结束时的处理
    swup.hooks.on('animation:in:end', () => {
      console.log('[Swup] 页面动画结束');
    });

    // 将 swup 实例挂载到 window，供其他脚本使用
    window.swup = swup;

    console.log('[Swup] 初始化完成');
  }

  // 更新侧边栏当前页面高亮
  function updateSidebarActiveState() {
    const currentPath = window.location.pathname;

    // 移除所有 active 类
    document.querySelectorAll('.VPSidebarItem').forEach(item => {
      item.classList.remove('is-active');
    });

    // 添加当前页面的 active 类
    const activeLink = document.querySelector(`.VPSidebarItem a[href="${currentPath}"]`);
    if (activeLink) {
      const parentItem = activeLink.closest('.VPSidebarItem');
      if (parentItem) {
        parentItem.classList.add('is-active');

        // 展开所有父级目录
        let parent = parentItem.parentElement;
        while (parent) {
          if (parent.classList.contains('VPSidebarItem')) {
            parent.classList.add('expanded');
            parent.classList.remove('collapsed');
          }
          parent = parent.parentElement;
        }
      }
    }
  }

  // DOM 加载完成后初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSwup);
  } else {
    initSwup();
  }
})();
