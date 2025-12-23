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
      // 将侧边栏容器 #VPSidebarContainer 加入到替换列表
      // 这样在切换大分类（如从运维 -> 专题）时，侧边栏内容会随之更新
      containers: ['#swup', '#VPSidebarContainer'],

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
      console.log('[Swup] 🔄 页面切换事件 - 重新初始化侧边栏');
      console.log('[Swup] 📍 新页面URL:', window.location.pathname);

      // ============================================================
      // 优先级1：立即执行 - 关键路径脚本（阻塞主线程）
      // ============================================================
      // 侧边栏折叠交互：必须尽快绑定事件，否则用户点击无反应
      if (window.initSidebarToggle) {
        console.log('[Swup] 🔧 重新初始化侧边栏折叠功能');
        window.initSidebarToggle();
      }

      // 重新设置激活状态（延迟以确保DOM准备好）
      setTimeout(() => {
        if (window.setActiveSidebarItem) {
          console.log('[Swup] 🎯 重新设置激活状态');
          const found = window.setActiveSidebarItem();
          if (found && window.expandToActiveItem) {
            console.log('[Swup] 📂 展开父级目录');
            window.expandToActiveItem();
          } else {
            console.warn('[Swup] ⚠️ 未找到匹配项');
          }
        }
      }, 100);

      // 分享按钮初始化：必须尽快绑定，否则点击无反应
      if (window.initShareButton) {
        window.initShareButton();
      }

      // 折叠所有导航下拉框 (修复切换分类时下拉框不收起的问题)
      const dropdownButtons = document.querySelectorAll('.VPFlyout .button[aria-expanded="true"]');
      dropdownButtons.forEach(button => {
        button.setAttribute('aria-expanded', 'false');
        // 下拉框内容由 CSS :hover 或 aria-expanded 控制显示，重置状态即可
        // 注意：VPFlyout 主要靠 :hover 触发，但 aria-expanded 用于点击触发或无障碍
      });

      // TOC 高亮：给一点时间让 DOM 布局稳定，确保能正确获取元素高度
      if (window.initTocHighlight) {
        setTimeout(() => {
          console.log('[Swup] 📝 重新初始化TOC高亮');
          window.initTocHighlight();
        }, 150);
      }

      // ============================================================
      // 优先级2：异步执行 - 代码高亮（requestIdleCallback优化）
      // ============================================================
      // 使用requestIdleCallback延迟高亮，避免阻塞主线程
      const highlightCode = () => {
          if (window.Prism) {
            const swupContainer = document.querySelector('#swup');
            if (swupContainer) {
              Prism.highlightAllUnder(swupContainer);
            }
          }
      };

      if ('requestIdleCallback' in window) {
        requestIdleCallback(highlightCode, { timeout: 2000 });
      } else {
        setTimeout(highlightCode, 50);
      }

      // ============================================================
      // 优先级3：延迟执行 - 低优先级脚本（分批执行，避免长任务）
      // ============================================================
      const lowPriorityTasks = [
        () => window.initSearch && window.initSearch(),
        () => window.initMobileFab && window.initMobileFab(),
        () => window.initCodeBlocksVitePress && window.initCodeBlocksVitePress(),
        () => window.initTocTooltip && window.initTocTooltip(),
        () => window.initTocResize && window.initTocResize(),
        () => window.initAppreciation && window.initAppreciation(),
        () => window.initInlineToc && window.initInlineToc(),
        () => window.initWechatUnlock && window.initWechatUnlock()
      ];

      // 使用简单的任务队列分批执行
      const processTask = () => {
          if (lowPriorityTasks.length > 0) {
              const task = lowPriorityTasks.shift();
              task();
              // 再次调度下一个任务，留出时间给主线程处理 UI 响应
              setTimeout(processTask, 10);
          }
      };

      // 启动低优先级任务队列
      setTimeout(processTask, 100);

      // 评论系统单独处理 - 确保在 DOM 稳定后初始化
      // 延迟稍长一点，让其他关键内容先加载
      setTimeout(() => {
        if (window.initTwikoo && document.getElementById('tcomment')) {
          console.log('[Swup] 准备初始化评论系统');
          window.initTwikoo();
        }
      }, 300);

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
      // 双重保险：动画结束后再次初始化 TOC，确保位置计算准确
      if (window.initTocHighlight) {
         window.initTocHighlight();
      }
    });

    // 将 swup 实例挂载到 window，供其他脚本使用
    window.swup = swup;

    console.log('[Swup] 初始化完成');
  }

  // 更新侧边栏当前页面高亮（性能优化版）
  function updateSidebarActiveState() {
    const currentPath = window.location.pathname;

    // 1. 快速清理旧状态：仅针对已知有 active 类的元素操作，避免全量遍历
    const activeItems = document.querySelectorAll('.VPSidebarItem.is-active, .VPSidebarItem .item.is-active');
    activeItems.forEach(el => el.classList.remove('is-active'));

    // 2. 查找新激活项
    // 注意：Hugo 生成的链接可能包含也可能不包含尾部斜杠，做简单适配
    // 尝试精确匹配
    let activeLink = document.querySelector(`.VPSidebarItem a[href="${currentPath}"]`);
    
    // 如果没找到，尝试匹配带/不带斜杠的版本
    if (!activeLink) {
        const altPath = currentPath.endsWith('/') ? currentPath.slice(0, -1) : currentPath + '/';
        activeLink = document.querySelector(`.VPSidebarItem a[href="${altPath}"]`);
    }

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

        // 3. 展开父级目录
        // 仅在父级未展开时操作 DOM
        let parent = parentItem.parentElement;
        while (parent) {
          if (parent.classList.contains('VPSidebarItem')) {
             // 检查是否已经是展开状态，避免重复操作 classList 导致重排
             if (!parent.classList.contains('expanded')) {
                parent.classList.add('expanded');
                parent.classList.remove('collapsed');
             }
          }
          parent = parent.parentElement;
        }
        
        // 4. 滚动侧边栏到可见区域
        // 使用 scrollIntoView 的 smooth 模式可能会在页面切换时造成视觉干扰，改用 auto
        // 延迟执行以确保 DOM 稳定
        setTimeout(() => {
            activeLink.scrollIntoView({ block: 'center', behavior: 'auto' });
        }, 100);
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
