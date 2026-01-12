/**
 * 动态侧边栏加载模块
 * 从 /data/sidebar/ 按需加载侧边栏数据并动态渲染
 * 优化方案：按大类拆分，减少首屏加载体积 85-90%
 */

(function() {
  'use strict';

  // 侧边栏数据缓存
  let categoriesIndex = null;           // 大类索引缓存（最终结果）
  let categoriesIndexPromise = null;    // 大类索引加载 Promise（防止重复请求）
  let categoryDataCache = {};            // 各分类数据缓存（最终结果）
  let categoryDataPromises = {};         // 各分类数据加载 Promise（防止重复请求）

  // 🆕 跟踪当前渲染的大类（用于优化页面切换）
  let currentRenderedCategory = null;   // 当前渲染的大类 slug

  // 加载侧边栏数据（按需加载当前大类）
  async function loadSidebarData(currentPath) {
    // 1. 加载索引（只加载一次，使用 Promise 缓存）
    if (!categoriesIndex) {
      // 检查是否有正在进行的请求
      if (!categoriesIndexPromise) {
        // 创建新的 Promise 并缓存
        categoriesIndexPromise = (async () => {
          try {
            const response = await fetch('/data/sidebar/categories.json');
            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            categoriesIndex = data;  // 缓存结果
            return data;
          } catch (error) {
            console.error('[Sidebar] 索引加载失败:', error);
            // 请求失败时清空 Promise 缓存，允许重试
            categoriesIndexPromise = null;
            throw error;
          }
        })();
      }

      // 等待 Promise 完成（无论是当前创建的还是之前创建的）
      await categoriesIndexPromise;
    }

    // 2. 根据 currentPath 确定大类
    const categorySlug = determineCategorySlug(currentPath, categoriesIndex);

    if (!categorySlug) {
      console.warn('[Sidebar] 无法确定大类:', currentPath);
      return { tree: [], maxDepth: 0 };
    }

    // 3. 从缓存或网络加载该大类数据（使用 Promise 缓存）
    if (categoryDataCache[categorySlug]) {
      return categoryDataCache[categorySlug];
    }

    // 检查是否有正在进行的请求
    if (!categoryDataPromises[categorySlug]) {
      // 创建新的 Promise 并缓存
      categoryDataPromises[categorySlug] = (async () => {
        try {
          const response = await fetch(`/data/sidebar/${categorySlug}.json`);
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          const data = await response.json();
          categoryDataCache[categorySlug] = data;  // 缓存结果
          return data;
        } catch (error) {
          console.error('[Sidebar] 分类数据加载失败:', categorySlug, error);
          // 请求失败时清空 Promise 缓存，允许重试
          delete categoryDataPromises[categorySlug];
          throw error;
        }
      })();
    }

    // 等待 Promise 完成（无论是当前创建的还是之前创建的）
    return categoryDataPromises[categorySlug];
  }

  // 从路径确定大类 slug
  function determineCategorySlug(currentPath, index) {
    // 从路径确定大类：/linux/docker/ -> "linux"
    // 遍历 mapping，找到匹配的前缀
    for (const [path, slug] of Object.entries(index.mapping)) {
      if (currentPath.startsWith(path)) {
        return slug;
      }
    }

    // 如果路径是根路径（如 /topic/），直接匹配
    const normalizedPath = currentPath.endsWith('/') ? currentPath : currentPath + '/';
    if (index.mapping[normalizedPath]) {
      return index.mapping[normalizedPath];
    }

    return null;
  }

  // 渲染侧边栏节点
  function renderNode(node, currentPath, level = 0) {
    const hasChildren = node.children && node.children.length > 0;
    // 🎯 标准化路径比较，忽略尾部斜杠差异
    const normalizedNodePath = (node.relPermalink || '').replace(/\/$/, '');
    const normalizedCurrentPath = currentPath.replace(/\/$/, '');
    const isActive = normalizedNodePath === normalizedCurrentPath;
    const isFolder = node.isFolder || hasChildren;

    // 创建容器
    const section = document.createElement('section');
    section.className = `VPSidebarItem level-${level}`;
    if (hasChildren) {
      section.classList.add('collapsible', 'collapsed');
    } else {
      section.classList.add('is-link');
    }
    if (isActive) {
      section.classList.add('is-active'); // 🎯 统一使用 is-active 类
    }
    section.setAttribute('data-path', node.relPermalink || '');
    section.setAttribute('data-node-path', node.path || '');

    const label = isFolder ? '文件夹' : '文档';
    section.setAttribute('aria-label', `${label}: ${node.title}`);

    // 创建项目容器
    const itemDiv = document.createElement('div');
    itemDiv.className = 'item';

    if (hasChildren) {
      itemDiv.setAttribute('role', 'button');
      itemDiv.setAttribute('tabindex', '0');
      itemDiv.setAttribute('aria-expanded', 'false');
      itemDiv.setAttribute('aria-label', `展开/折叠 ${node.title}`);
    }

    // 添加指示器
    const indicator = document.createElement('div');
    indicator.className = 'indicator';
    itemDiv.appendChild(indicator);

    // 创建内容
    if (hasChildren) {
      // 文件夹
      const iconSpan = document.createElement('span');
      iconSpan.className = 'sidebar-icon sidebar-icon--folder';
      iconSpan.setAttribute('aria-hidden', 'true');
      const iconSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#icon-folder');
      iconSvg.appendChild(use);
      iconSpan.appendChild(iconSvg);

      const textEl = level === 0
        ? document.createElement('h2')
        : level === 1
        ? document.createElement('h3')
        : document.createElement('span');
      textEl.className = 'text';
      textEl.appendChild(iconSpan);
      textEl.appendChild(document.createTextNode(node.title));

      itemDiv.appendChild(textEl);

      // 添加折叠图标
      const caret = document.createElement('div');
      caret.className = 'caret';
      caret.setAttribute('role', 'presentation');
      caret.innerHTML = '<span class="vpi-chevron-right caret-icon"></span>';
      itemDiv.appendChild(caret);
    } else {
      // 文档链接
      const link = document.createElement('a');
      link.className = 'VPLink link';
      link.href = node.relPermalink || '#';
      link.setAttribute('data-path', node.relPermalink || '');

      const iconSpan = document.createElement('span');
      iconSpan.className = `sidebar-icon sidebar-icon--${isFolder ? 'folder' : 'doc'}`;
      iconSpan.setAttribute('aria-hidden', 'true');
      const iconSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', `#icon-${isFolder ? 'folder' : 'doc'}`);
      iconSvg.appendChild(use);
      iconSpan.appendChild(iconSvg);

      const textSpan = document.createElement('span');
      textSpan.className = 'text';
      textSpan.textContent = node.title;

      link.appendChild(iconSpan);
      link.appendChild(textSpan);
      itemDiv.appendChild(link);
    }

    section.appendChild(itemDiv);

    // 渲染子节点
    if (hasChildren) {
      const itemsDiv = document.createElement('div');
      itemsDiv.className = 'items';

      node.children.forEach(child => {
        const childNode = renderNode(child, currentPath, level + 1);
        itemsDiv.appendChild(childNode);
      });

      section.appendChild(itemsDiv);
    }

    return section;
  }

  // 展开包含当前页面的路径（支持新旧两种系统）
  function expandActivePath(container, currentPath) {
    // 🎯 标准化当前路径
    const normalizedCurrentPath = currentPath.replace(/\/$/, '');

    // 查找匹配的激活项（使用 data-path 属性）
    const activeItems = container.querySelectorAll(`[data-path]`);
    let foundCount = 0;

    activeItems.forEach(item => {
      const itemPath = item.getAttribute('data-path');
      if (itemPath) {
        const normalizedItemPath = itemPath.replace(/\/$/, '');
        if (normalizedItemPath === normalizedCurrentPath) {
          foundCount++;

          // 🎯 检测是新系统还是旧系统
          const isSimpleSidebar = item.classList.contains('simple-sidebar__item');

          if (isSimpleSidebar) {
            // 新的simple-sidebar系统
            // 向上查找所有父节点并展开
            let parent = item.closest('.simple-sidebar__item.has-children');
            let expandCount = 0;

            while (parent) {
              parent.classList.add('is-expanded');
              const button = parent.querySelector('.simple-sidebar__item-inner[role="button"]');
              if (button) {
                button.setAttribute('aria-expanded', 'true');
              }

              expandCount++;
              // 继续向上查找父节点
              parent = parent.parentElement.closest('.simple-sidebar__item.has-children');
            }

            // 标记为活动状态
            item.classList.add('is-active');
          } else {
            // 旧的VP系统
            // 向上查找所有父节点并展开
            let parent = item.closest('.VPSidebarItem.collapsible');
            let expandCount = 0;

            while (parent) {
              parent.classList.remove('collapsed');
              parent.classList.add('expanded');
              const button = parent.querySelector('.item[role="button"]');
              if (button) {
                button.setAttribute('aria-expanded', 'true');
              }

              expandCount++;
              parent = parent.parentElement.closest('.VPSidebarItem.collapsible');
            }

            // 标记为活动状态（统一使用 is-active 类）
            item.classList.add('is-active');
            const itemElement = item.querySelector('.item');
            if (itemElement) {
              itemElement.classList.add('is-active');
            }
          }
        }
      }
    });
  }

  // 滚动到当前激活的侧边栏项（支持新旧两种系统）
  function scrollToActiveItem(container) {
    // 查找当前激活的项（支持新旧两种系统）
    const activeItem = container.querySelector('.simple-sidebar__item.is-active, .VPSidebarItem.is-active');

    if (!activeItem) {
      return;
    }

    // 🎯 查找滚动容器
    let scrollContainer = null;

    // 1. PC端：直接选择 .VPSidebar .nav 或 .simple-sidebar__nav
    scrollContainer = document.querySelector('.VPSidebar .nav, .simple-sidebar__nav');

    // 2. 移动端：查找 .mobile-sidebar-drawer__content
    if (!scrollContainer) {
      scrollContainer = activeItem.closest('.mobile-sidebar-drawer__content');
    }

    // 3. 备用：查找 .nav 容器
    if (!scrollContainer) {
      scrollContainer = activeItem.closest('.nav');
    }

    if (!scrollContainer) {
      return;
    }

    // 立即滚动到激活项（性能优化：移除延迟）
    requestAnimationFrame(() => {
      try {
        // 使用 scrollIntoView 瞬间跳转
        activeItem.scrollIntoView({
          block: 'center',
          behavior: 'instant',
          inline: 'nearest'
        });
      } catch (error) {
        console.error('[Sidebar] 滚动失败:', error);
        // 降级方案：直接设置 scrollTop
        try {
          const itemRect = activeItem.getBoundingClientRect();
          const containerRect = scrollContainer.getBoundingClientRect();
          const relativeTop = itemRect.top - containerRect.top + scrollContainer.scrollTop;
          const containerHeight = containerRect.height;
          const targetScrollTop = relativeTop - (containerHeight * 0.3);

          scrollContainer.scrollTop = Math.max(0, targetScrollTop);
        } catch (fallbackError) {
          console.error('[Sidebar] 降级滚动也失败:', fallbackError);
        }
      }
    });
  }

  /**
   * 检查事件绑定是否健康
   * @param {HTMLElement} container - 容器元素
   * @returns {boolean} - 是否健康
   */
  function isEventBindingHealthy(container) {
    // 检查标记是否存在
    if (container.dataset.eventsAttached !== 'true') {
      return false;
    }

    // 检查是否有可折叠元素
    const collapsibleItems = container.querySelectorAll('.VPSidebarItem.collapsible');
    if (collapsibleItems.length === 0) {
      return true; // 没有需要绑定的元素
    }

    // 检查绑定时间戳（超过5分钟认为失效）
    const bindingTimestamp = container.dataset.eventsBindingTime;
    const now = Date.now();
    if (bindingTimestamp && (now - parseInt(bindingTimestamp)) > 300000) {
      console.warn('[Sidebar] 事件绑定超时，需要重新绑定');
      return false;
    }

    return true;
  }

  /**
   * 绑定折叠/展开事件（支持强制重新绑定和健康检查）
   * @param {HTMLElement} container - 容器元素
   * @param {boolean} forceRebind - 是否强制重新绑定
   */
  function bindToggleEvents(container, forceRebind = false) {
    // 健康检查：如果事件仍然有效且不强制重新绑定，跳过
    if (!forceRebind && isEventBindingHealthy(container)) {
      console.log('[Sidebar] 事件绑定仍然有效，跳过重新绑定');
      return;
    }

    // 清理旧的事件监听器（如果存在）
    if (container._sidebarClickHandler) {
      container.removeEventListener('click', container._sidebarClickHandler);
      delete container._sidebarClickHandler;
      console.log('[Sidebar] 清理旧的事件监听器');
    }

    // 创建新的事件处理器（支持新旧两种系统）
    const clickHandler = (e) => {
      // 🎯 支持新的simple-sidebar系统和旧的VP系统
      const simpleSidebarButton = e.target.closest('.simple-sidebar__item-inner[role="button"]');
      const vpSidebarButton = e.target.closest('.item[role="button"], .VPSidebarItem.collapsible > .item');

      const button = simpleSidebarButton || vpSidebarButton;
      if (!button) return;

      // 🎯 只在必要时阻止默认行为，避免干扰正常链接点击
      if (e.target.closest('a')) {
        return; // 如果是链接，不处理折叠/展开
      }

      e.preventDefault();
      e.stopPropagation();

      // 🎯 根据不同系统使用不同的处理逻辑
      if (simpleSidebarButton) {
        // 新的simple-sidebar系统
        const item = button.parentElement; // .simple-sidebar__item
        if (!item.classList.contains('has-children')) return;

        const isExpanded = item.classList.contains('is-expanded');
        if (isExpanded) {
          item.classList.remove('is-expanded');
          button.setAttribute('aria-expanded', 'false');
        } else {
          item.classList.add('is-expanded');
          button.setAttribute('aria-expanded', 'true');
        }
      } else {
        // 旧的VP系统
        const section = button.parentElement;
        if (!section.classList.contains('collapsible')) return;

        const isCollapsed = section.classList.contains('collapsed');
        if (isCollapsed) {
          section.classList.remove('collapsed');
          section.classList.add('expanded');
          button.setAttribute('aria-expanded', 'true');
        } else {
          section.classList.add('collapsed');
          section.classList.remove('expanded');
          button.setAttribute('aria-expanded', 'false');
        }
      }
    };

    // 绑定事件
    container.addEventListener('click', clickHandler);

    // 保存处理器引用，便于清理
    container._sidebarClickHandler = clickHandler;

    // 标记已绑定 + 记录时间戳
    container.dataset.eventsAttached = 'true';
    container.dataset.eventsBindingTime = Date.now().toString();

    console.log('[Sidebar] ✅ 事件绑定成功');
  }

  /**
   * 仅更新激活状态（不重新渲染 DOM）
   * 用于同一大类内切换页面时的快速更新
   * @param {string} newPath - 新页面的路径
   */
  function updateActiveStateOnly(newPath) {
    console.log('[Sidebar] 🎯 仅更新激活状态（无DOM重新渲染）:', newPath);

    // 🆕 先隐藏加载提示
    const desktopNav = document.getElementById('VPSidebarNav');
    const mobileNav = document.getElementById('VPSidebarNav-mobile');
    if (desktopNav) {
      const loading = desktopNav.querySelector('.sidebar-loading');
      if (loading) loading.style.display = 'none';
    }
    if (mobileNav) {
      const loading = mobileNav.querySelector('.sidebar-loading');
      if (loading) loading.style.display = 'none';
    }

    const desktopContent = document.getElementById('sidebar-content');
    const mobileContent = document.getElementById('sidebar-content-mobile');

    // 标准化路径（去除尾部斜杠）
    const normalizedPath = newPath.replace(/\/$/, '');

    // 同时处理桌面端和移动端容器
    [desktopContent, mobileContent].forEach(container => {
      if (!container) return;

      // 1. 移除所有旧的激活状态（支持新旧两种系统）
      const activeItems = container.querySelectorAll('.simple-sidebar__item.is-active, .VPSidebarItem.is-active, .item.is-active');
      activeItems.forEach(item => {
        item.classList.remove('is-active');
      });

      // 2. 为新页面添加激活状态（支持新旧两种系统）
      const items = container.querySelectorAll('.simple-sidebar__item[data-path], .VPSidebarItem[data-path]');
      let foundCount = 0;

      items.forEach(item => {
        const itemPath = item.getAttribute('data-path');
        if (itemPath && itemPath.replace(/\/$/, '') === normalizedPath) {
          item.classList.add('is-active');

          // 旧系统需要额外标记 .item 元素
          if (item.classList.contains('VPSidebarItem')) {
            const itemElement = item.querySelector('.item');
            if (itemElement) {
              itemElement.classList.add('is-active');
            }
          }
          foundCount++;
        }
      });

      if (foundCount > 0) {
        console.log('[Sidebar] 🎯 找到', foundCount, '个匹配项');
      }

      // 3. 展开包含当前页面的路径
      expandActivePath(container, newPath);

      // 4. 🔧 同一大类切换时不滚动，保持侧边栏完全静止（VitePress 风格）
      // 原因：同一大类内切换时，新激活项通常就在附近，无需滚动
      // 这样可以避免侧边栏出现任何视觉变化，只有激活状态的高亮会平滑切换
      // setTimeout(() => {
      //   scrollToActiveItem(container);
      // }, 100);
    });

    // 🆕 健康检查：确保事件绑定仍然有效
    [desktopContent, mobileContent].forEach(container => {
      if (container && !isEventBindingHealthy(container)) {
        console.warn('[Sidebar] 检测到事件绑定失效，重新绑定');
        bindToggleEvents(container, true); // 强制重新绑定
      }
    });
  }

  /**
   * 初始化指定的侧边栏容器
   * @param {string} navId - 导航容器 ID
   * @param {string} contentId - 内容容器 ID
   */
  async function initSidebar(navId, contentId) {
    const sidebarContent = document.getElementById(contentId);
    const sidebarNav = document.getElementById(navId);

    if (!sidebarContent || !sidebarNav) {
      console.warn('[Sidebar] 侧边栏容器未找到:', { contentId, navId });
      return;
    }

    // 🎯 直接使用当前页面的路径，而不是依赖 data-current-path 属性
    const currentPath = window.location.pathname;

    // ✅ 检测静态渲染标记（Hugo 静态生成的 HTML）
    const isStaticRendered = sidebarContent.dataset.staticRendered === 'true';

    if (isStaticRendered) {
      // ✅ 静态HTML已存在，只需绑定事件
      console.log('[Sidebar] 检测到静态渲染HTML，跳过动态加载');

      requestAnimationFrame(() => {
        try {
          bindToggleEvents(sidebarContent);
          console.log('[Sidebar] 事件绑定完成');

          setTimeout(() => {
            try {
              expandActivePath(sidebarContent, currentPath);
              scrollToActiveItem(sidebarContent);
            } catch (error) {
              console.error('[Sidebar] 展开/滚动失败:', error);
            }
          }, 50);
        } catch (error) {
          console.error('[Sidebar] 事件绑定失败:', error);
        }
      });

      return;  // 提前返回，跳过动态渲染逻辑
    }

    // 🔄 以下是原有的动态渲染逻辑（保留，用于旧系统兼容）

    // 立即显示加载提示
    const sidebarLoading = sidebarNav.querySelector('.sidebar-loading');
    if (sidebarLoading) {
      sidebarLoading.style.display = 'block';
    }

    try {
      // 加载当前大类的数据（按需加载）
      const categoryData = await loadSidebarData(currentPath);

      // 🆕 记录当前渲染的大类
      const categorySlug = determineCategorySlug(currentPath, categoriesIndex);
      currentRenderedCategory = categorySlug;
      console.log('[Sidebar] ✅ 渲染完成，当前大类:', currentRenderedCategory);

      if (!categoryData || !categoryData.tree || categoryData.tree.length === 0) {
        sidebarContent.innerHTML = '<p class="tk-text-muted" style="padding: 1rem;">此分类暂无内容。</p>';
      } else {
        // 清空并添加新内容
        sidebarContent.innerHTML = '';
        delete sidebarContent.dataset.eventsAttached;  // ✅ 清除标记，允许重新绑定事件
        delete sidebarContent.dataset.eventsBindingTime;  // ✅ 清除时间戳
        const fragment = document.createDocumentFragment();

        // 直接渲染子节点（categoryData.tree 已经是子节点数组）
        categoryData.tree.forEach(child => {
          const childNode = renderNode(child, currentPath, 0);
          fragment.appendChild(childNode);
        });

        sidebarContent.appendChild(fragment);

        // 🎯 简化：使用单层RAF + setTimeout，更可靠
        requestAnimationFrame(() => {
          try {
            // 最高优先级：立即绑定事件
            bindToggleEvents(sidebarContent);
            console.log('[Sidebar] 事件绑定完成');

            // 次优先级：稍后执行展开和滚动
            setTimeout(() => {
              try {
                expandActivePath(sidebarContent, currentPath);
                scrollToActiveItem(sidebarContent);
              } catch (error) {
                console.error('[Sidebar] 展开/滚动失败:', error);
                // 不影响事件绑定
              }
            }, 50);

          } catch (error) {
            console.error('[Sidebar] 事件绑定失败:', error);
            // 清除标记，允许重试
            delete sidebarContent.dataset.eventsAttached;
            delete sidebarContent.dataset.eventsBindingTime;
          }
        });
      }

      // 隐藏加载提示
      if (sidebarLoading) {
        sidebarLoading.style.display = 'none';
      }
    } catch (error) {
      console.error('[Sidebar] 初始化失败:', navId, error);

      // 🆕 渲染失败时清空状态
      currentRenderedCategory = null;

      // 显示错误提示
      if (sidebarLoading) {
        sidebarLoading.innerHTML = '<p class="tk-text-muted" style="padding: 1rem;">侧边栏加载失败</p>';
      }
    }
  }

  // 初始化桌面端和移动端侧边栏
  async function initAll() {
    // 🆕 使用 Promise.allSettled 检测所有初始化结果
    const results = await Promise.allSettled([
      initSidebar('VPSidebarNav', 'sidebar-content'),
      initSidebar('VPSidebarNav-mobile', 'sidebar-content-mobile')
    ]);

    // 检查是否有失败的初始化
    const failures = results.filter(r => r.status === 'rejected');
    if (failures.length > 0) {
      console.error('[Sidebar] 部分初始化失败:', failures);
      failures.forEach((failure, idx) => {
        console.error(`  [${idx + 1}]`, failure.reason);
      });
      // 抛出错误，触发上层重试机制
      throw new Error(`${failures.length} 个侧边栏初始化失败`);
    }

    // 所有初始化成功
    const successes = results.filter(r => r.status === 'fulfilled');
    console.log(`[Sidebar] ✅ ${successes.length} 个侧边栏初始化成功`);
  }

  // 页面加载完成后初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }

  // 支持 Pjax 页面切换 - 延迟注册确保 Pjax 已初始化
  function registerPjaxHook() {
    if (window.pjax && typeof window.pjax.on === 'function') {
      // 使用 Pjax 的回调 API
      window.pjax.on('after', async ({ url }) => {
        console.log('[Sidebar] 🔄 Pjax 页面切换检测');

        const newPath = new URL(url, window.location.origin).pathname;
        console.log('[Sidebar] 📍 新页面路径:', newPath);

        // 1. 确保索引已加载
        if (!categoriesIndex) {
          console.log('[Sidebar] 📦 索引未加载，执行完整初始化');
          // 清空状态
          currentRenderedCategory = null;

          // 显示加载提示
          const desktopNav = document.getElementById('VPSidebarNav');
          const mobileNav = document.getElementById('VPSidebarNav-mobile');
          if (desktopNav) {
            const loading = desktopNav.querySelector('.sidebar-loading');
            if (loading) loading.style.display = 'block';
          }
          if (mobileNav) {
            const loading = mobileNav.querySelector('.sidebar-loading');
            if (loading) loading.style.display = 'block';
          }

          await initAll();
          return;
        }

        // 2. 判断新页面的大类
        const newCategorySlug = determineCategorySlug(newPath, categoriesIndex);
        console.log('[Sidebar] 🏷️  新页面大类:', newCategorySlug);
        console.log('[Sidebar] 🏷️  当前大类:', currentRenderedCategory);

        // 3. 关键：同一大类时，侧边栏保持静止，但需要更新激活状态
        if (newCategorySlug === currentRenderedCategory && currentRenderedCategory !== null) {
          // ✅ 同一大类 - 侧边栏保持静止，但激活状态需要更新
          console.log('[Sidebar] ✅ 同一大类，仅更新激活状态');

          // ✅ 调用 updateActiveStateOnly() 更新激活状态
          updateActiveStateOnly(newPath);
          return;
        } else {
          // 🔄 不同大类或无法识别 - 重新渲染
          console.log('[Sidebar] 🔄 切换大类或无法识别，重新渲染侧边栏');

          // 清空状态
          currentRenderedCategory = null;

          const desktopContent = document.getElementById('sidebar-content');
          const mobileContent = document.getElementById('sidebar-content-mobile');
          const desktopNav = document.getElementById('VPSidebarNav');
          const mobileNav = document.getElementById('VPSidebarNav-mobile');

          // 清空内容并清除事件标记和时间戳
          if (desktopContent) {
            desktopContent.innerHTML = '';
            delete desktopContent.dataset.eventsAttached;  // ✅ 清除桌面端标记
            delete desktopContent.dataset.eventsBindingTime;  // ✅ 清除时间戳
          }
          if (mobileContent) {
            mobileContent.innerHTML = '';
            delete mobileContent.dataset.eventsAttached;  // ✅ 清除移动端标记
            delete mobileContent.dataset.eventsBindingTime;  // ✅ 清除时间戳
          }

          // 显示加载提示
          if (desktopNav) {
            const loading = desktopNav.querySelector('.sidebar-loading');
            if (loading) loading.style.display = 'block';
          }
          if (mobileNav) {
            const loading = mobileNav.querySelector('.sidebar-loading');
            if (loading) loading.style.display = 'block';
          }

          // 🆕 带重试机制的初始化
          const maxRetries = 2;  // 更保守：2次重试
          let retryCount = 0;

          const initWithRetry = async () => {
            try {
              await initAll();

              // 验证初始化是否成功
              const desktopHealthy = !desktopContent || isEventBindingHealthy(desktopContent);
              const mobileHealthy = !mobileContent || isEventBindingHealthy(mobileContent);

              if (!desktopHealthy || !mobileHealthy) {
                throw new Error('初始化后健康检查失败');
              }

              console.log('[Sidebar] ✅ 初始化成功并通过健康检查');

              // 延迟滚动到激活项，确保DOM稳定
              setTimeout(() => {
                [desktopContent, mobileContent].forEach(container => {
                  if (container) {
                    const activeItem = container.querySelector('.VPSidebarItem.is-active');
                    if (activeItem) {
                      activeItem.scrollIntoView({
                        block: 'center',
                        behavior: 'smooth'
                      });
                    }
                  }
                });
              }, 200);

            } catch (error) {
              console.error('[Sidebar] 初始化失败:', error);

              // 重试逻辑
              if (retryCount < maxRetries) {
                retryCount++;
                const delay = 300 * (retryCount + 1); // 更保守：600ms/900ms
                console.log(`[Sidebar] 将在${delay}ms后重试 (${retryCount}/${maxRetries})`);
                setTimeout(initWithRetry, delay);
              } else {
                console.error('[Sidebar] 达到最大重试次数，初始化失败');
                // 清空状态，允许下次Pjax切换时重试
                currentRenderedCategory = null;
              }
            }
          };

          // 首次延迟初始化（更保守：从100ms增加到300ms）
          setTimeout(initWithRetry, 300);
        }
      });
      console.log('[Sidebar] ✅ Pjax 钩子已注册');
    } else {
      // Pjax 还未初始化，延迟注册
      setTimeout(registerPjaxHook, 200);
    }
  }

  // 延迟注册，确保 Pjax 已完全初始化
  setTimeout(registerPjaxHook, 500);

  // ==================== 全局健康监控（可选） ====================

  let healthCheckInterval = null;

  /**
   * 启动全局健康监控
   * 每30秒检查一次事件绑定状态，自动修复检测到的问题
   */
  function startHealthMonitoring() {
    // 防止重复启动
    if (healthCheckInterval) {
      console.log('[Sidebar] 健康监控已在运行');
      return;
    }

    console.log('[Sidebar] 启动全局健康监控（每30秒检查一次）');

    healthCheckInterval = setInterval(() => {
      const containers = [
        document.getElementById('sidebar-content'),
        document.getElementById('sidebar-content-mobile')
      ].filter(c => c);

      containers.forEach(container => {
        if (!isEventBindingHealthy(container)) {
          console.warn('[Sidebar] 健康监控检测到问题，自动修复');
          bindToggleEvents(container, true);
        }
      });
    }, 30000); // 30秒检查一次
  }

  /**
   * 停止全局健康监控
   */
  function stopHealthMonitoring() {
    if (healthCheckInterval) {
      clearInterval(healthCheckInterval);
      healthCheckInterval = null;
      console.log('[Sidebar] 停止全局健康监控');
    }
  }

  // 在页面加载完成后延迟启动监控
  if (typeof window !== 'undefined') {
    window.addEventListener('load', () => {
      // 延迟5秒启动，避免影响初始加载性能
      setTimeout(startHealthMonitoring, 5000);
    });
  }
})();
