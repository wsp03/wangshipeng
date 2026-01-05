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

    // 初始化 Swup - 全站 SPA 优化配置
    const swup = new Swup({
      // 🆕 智能容器选择 - 只替换主内容区域
      // #swup: docs 页面的内容容器
      // 🔧 移除 #VPSidebarContainer：侧边栏由 sidebar-dynamic.js 独立管理，避免页面切换时被 Swup 替换
      containers: ['#swup'],

      plugins: [
        new SwupPreloadPlugin({
          // 🆕 鼠标悬停 200ms 后预加载 (平衡性能与网络开销)
          preloadHoverDelay: 200,
          // 🆕 同时预加载 3 个链接
          throttle: 3
        }),
        new SwupFadeTheme({
          mainElement: '#swup',
          // 🆕 快速过渡 150ms (接近 Rspress 体验)
          duration: 150
        })
      ],

      cache: true,  // 启用缓存

      // 🆕 忽略外部链接、锚点、特殊链接、下载链接
      linkSelector: 'a[href^="/"]:not([data-no-swup]):not([href^="#"]):not([target]):not([href*="admin-center"]):not([href*=".pdf"]):not([href*=".zip"]):not([download])',

      animationSelector: '[class*="transition-"]',

      // 🆕 浏览器前进后退也有平滑动画
      animateHistoryBrowsing: true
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
        // ⚠️ 不再调用 docs.js 的 setActiveSidebarItem，因为 sidebar-dynamic.js 已经负责
        // if (window.setActiveSidebarItem) {
        //   console.log('[Swup] 🎯 重新设置激活状态');
        //   const found = window.setActiveSidebarItem();
        //   if (found) {
        //     console.log('[Swup] 📂 展开父级目录并滚动到激活项');
        //     // 使用优化的展开和滚动函数
        //     if (window.expandToActiveItem) {
        //       window.expandToActiveItem();
        //     }
        //   } else {
        //     console.warn('[Swup] ⚠️ 未找到匹配项');
        //   }
        // }
        console.log('[Swup] ✅ 侧边栏激活由 sidebar-dynamic.js 处理');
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

    // 🔧 侧边栏高亮由 sidebar-dynamic.js 统一管理，避免重复操作导致闪烁
    // 注释原因：content:replace 钩子会在 page:view 之前触发，导致侧边栏状态被操作两次
    // swup.hooks.on('content:replace', () => {
    //   updateSidebarActiveState();
    // });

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

    // 🆕 性能监控
    let navigationStart = 0;
    swup.hooks.on('visit:start', () => {
      navigationStart = Date.now();
      if (window.performance && window.performance.mark) {
        performance.mark('swup-navigation-start');
      }
    });

    swup.hooks.on('page:view', () => {
      const duration = Date.now() - navigationStart;
      if (window.performance && window.performance.mark) {
        performance.mark('swup-navigation-end');
        performance.measure('swup-navigation', 'swup-navigation-start', 'swup-navigation-end');
      }
      console.log(`[Swup] ⚡ 页面切换耗时: ${duration}ms`);

      // 发送到 Google Analytics (如果可用)
      if (window.gtag) {
        gtag('event', 'page_transition', {
          event_category: 'Navigation',
          event_label: window.location.pathname,
          value: duration
        });
      }
    });

    console.log('[Swup] ✅ 全站 SPA 初始化完成');
  }

  // 更新侧边栏当前页面高亮（性能优化版）
  function updateSidebarActiveState() {
    const currentPath = window.location.pathname;
    // 🎯 标准化当前路径，忽略尾部斜杠
    const normalizedCurrentPath = currentPath.replace(/\/$/, '');

    // 1. 快速清理旧状态：仅针对已知有 active 类的元素操作，避免全量遍历
    const activeItems = document.querySelectorAll('.VPSidebarItem.is-active, .VPSidebarItem .item.is-active');
    activeItems.forEach(el => el.classList.remove('is-active'));

    // 2. 查找新激活项
    // 🎯 标准化路径比较，忽略尾部斜杠差异
    // 尝试精确匹配
    let activeLink = document.querySelector(`.VPSidebarItem a[href="${normalizedCurrentPath}"]`);
    
    // 如果没找到，尝试匹配带斜杠的版本
    if (!activeLink) {
        const altPath = normalizedCurrentPath + '/';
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
        let expandCount = 0;
        while (parent) {
          if (parent.classList.contains('VPSidebarItem')) {
             // 检查是否已经是展开状态，避免重复操作 classList 导致重排
             if (!parent.classList.contains('expanded')) {
                parent.classList.add('expanded');
                parent.classList.remove('collapsed');
                
                // 确保子容器展开
                const itemsContainer = parent.querySelector('.items');
                if (itemsContainer) {
                  itemsContainer.style.maxHeight = '9999px';
                }
                
                expandCount++;
                console.log(`[Swup] 📂 展开父级 [${expandCount}]:`, parent.dataset.path || '(未知路径)');
             }
          }
          parent = parent.parentElement;
        }
        
        console.log(`[Swup] ✅ 展开完成 - 共展开 ${expandCount} 个父级目录`);
        
        // 4. 滚动侧边栏到可见区域
        // 延迟执行以确保 DOM 稳定
        setTimeout(() => {
            const scrollContainer = document.querySelector('.VPSidebar .nav') || document.querySelector('.VPSidebar');
            if (scrollContainer) {
              const containerRect = scrollContainer.getBoundingClientRect();
              const itemRect = parentItem.getBoundingClientRect();
              
              // 计算激活项在滚动容器中的相对位置
              const itemRelativeTop = itemRect.top - containerRect.top + scrollContainer.scrollTop;
              const containerHeight = scrollContainer.clientHeight;
              
              // 计算居中位置：让激活项出现在容器的35%位置
              const targetScrollTop = Math.max(0, itemRelativeTop - containerHeight * 0.35);
              
              // 检查是否需要滚动
              const currentScrollTop = scrollContainer.scrollTop;
              const visibleTop = itemRelativeTop - currentScrollTop;
              const isInComfortZone = visibleTop > containerHeight * 0.2 && visibleTop < containerHeight * 0.6;
              
              if (!isInComfortZone) {
                scrollContainer.scrollTo({
                  top: targetScrollTop,
                  behavior: 'smooth'
                });
                console.log('[Swup] ✅ 已滚动到激活项');
              } else {
                console.log('[Swup] ✅ 激活项已在理想位置，无需滚动');
              }
            }
        }, 150);
      }
    } else {
      console.warn('[Swup] ⚠️ 未找到匹配的侧边栏项:', normalizedCurrentPath);
    }
  }

  // DOM 加载完成后初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSwup);
  } else {
    initSwup();
  }
})();
