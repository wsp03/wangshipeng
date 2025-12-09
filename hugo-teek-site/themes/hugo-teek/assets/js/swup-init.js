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
      containers: ['#swup'],  // 只替换主内容区域（侧边栏手动更新激活状态）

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

    // 页面切换后重新初始化 JavaScript（三级优先级，异步优化）
    swup.hooks.on('page:view', () => {
      console.log('[Swup] 页面即时切换完成');

      // ============================================================
      // 优先级1：立即执行 - 关键路径脚本（阻塞主线程）
      // ============================================================
      if (window.initTocHighlight) {
        window.initTocHighlight();
      }

      // ============================================================
      // 优先级2：异步执行 - 代码高亮（requestIdleCallback优化）
      // ============================================================
      // 使用requestIdleCallback延迟高亮，避免阻塞主线程
      if ('requestIdleCallback' in window) {
        requestIdleCallback(() => {
          if (window.Prism) {
            const swupContainer = document.querySelector('#swup');
            if (swupContainer) {
              Prism.highlightAllUnder(swupContainer);
            }
          }
        }, { timeout: 2000 });
      } else {
        // 降级方案：使用setTimeout
        setTimeout(() => {
          if (window.Prism) {
            const swupContainer = document.querySelector('#swup');
            if (swupContainer) {
              Prism.highlightAllUnder(swupContainer);
            }
          }
        }, 100);
      }

      // ============================================================
      // 优先级3：延迟执行 - 低优先级脚本（宏任务队列）
      // ============================================================
      setTimeout(() => {
        if (window.initSearch) window.initSearch();
        if (window.initMobileFab) window.initMobileFab();
        if (window.initCodeBlocksVitePress) window.initCodeBlocksVitePress();
        if (window.initTocTooltip) window.initTocTooltip();
        if (window.initTocResize) window.initTocResize();
        if (window.initAppreciation) window.initAppreciation();
        if (window.initTwikoo) window.initTwikoo();
        if (window.initInlineToc) window.initInlineToc(); // 重新渲染内嵌目录 [[toc]]
        // initSidebarToggle 已移除：侧边栏不再被Swup替换，无需重新初始化
      }, 0);

      // ============================================================
      // 滚动处理（即时执行）
      // ============================================================
      if (window.location.hash) {
        const target = document.querySelector(window.location.hash);
        if (target) {
          setTimeout(() => target.scrollIntoView({ behavior: 'smooth' }), 50);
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
      // 关闭所有移动端抽屉（sidebar和TOC drawer）
      if (window.closeMobileDrawers) {
        window.closeMobileDrawers();
      }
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

    // 移除所有 active 类（外层和内层）
    document.querySelectorAll('.VPSidebarItem').forEach(item => {
      item.classList.remove('is-active');
      // 同时移除内层 .item 的 is-active 类
      const innerItem = item.querySelector('.item');
      if (innerItem) {
        innerItem.classList.remove('is-active');
      }
    });

    // 添加当前页面的 active 类
    const activeLink = document.querySelector(`.VPSidebarItem a[href="${currentPath}"]`);
    if (activeLink) {
      const parentItem = activeLink.closest('.VPSidebarItem');
      if (parentItem) {
        // 添加外层 is-active
        parentItem.classList.add('is-active');

        // 添加内层 .item 的 is-active 类（显示蓝色指示条）
        const innerItem = parentItem.querySelector('.item');
        if (innerItem) {
          innerItem.classList.add('is-active');
        }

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
