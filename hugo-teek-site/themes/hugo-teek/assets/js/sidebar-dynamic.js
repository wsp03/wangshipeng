/**
 * 动态侧边栏加载模块
 * 从 /data/sidebar/ 按需加载侧边栏数据并动态渲染
 * 优化方案：按大类拆分，减少首屏加载体积 85-90%
 */

(function() {
  'use strict';

  // 侧边栏数据缓存
  let categoriesIndex = null;  // 大类索引缓存
  let categoryDataCache = {};   // 各分类数据缓存

  // 加载侧边栏数据（按需加载当前大类）
  async function loadSidebarData(currentPath) {
    // 1. 加载索引（只加载一次）
    if (!categoriesIndex) {
      try {
        const response = await fetch('/data/sidebar/categories.json');
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        categoriesIndex = await response.json();
        console.log('[Sidebar] 索引加载成功，共', categoriesIndex.categories.length, '个大类');
      } catch (error) {
        console.error('[Sidebar] 索引加载失败:', error);
        throw error;
      }
    }

    // 2. 根据 currentPath 确定大类
    const categorySlug = determineCategorySlug(currentPath, categoriesIndex);

    if (!categorySlug) {
      console.warn('[Sidebar] 无法确定大类:', currentPath);
      return { tree: [], maxDepth: 0 };
    }

    console.log('[Sidebar] 当前大类:', categorySlug);

    // 3. 从缓存或网络加载该大类数据
    if (categoryDataCache[categorySlug]) {
      console.log('[Sidebar] 使用缓存:', categorySlug);
      return categoryDataCache[categorySlug];
    }

    try {
      const response = await fetch(`/data/sidebar/${categorySlug}.json`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      categoryDataCache[categorySlug] = data;
      console.log('[Sidebar] 分类数据加载成功:', categorySlug, '子节点数:', data.tree.length);
      return data;
    } catch (error) {
      console.error('[Sidebar] 分类数据加载失败:', categorySlug, error);
      throw error;
    }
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

  // 展开包含当前页面的路径
  function expandActivePath(container, currentPath) {
    // 🎯 标准化当前路径
    const normalizedCurrentPath = currentPath.replace(/\/$/, '');
    
    // 查找匹配的激活项（使用 data-path 属性）
    const activeItems = container.querySelectorAll(`[data-path]`);
    let foundCount = 0;
    
    console.log('[Sidebar] 🎯 查找激活项:', normalizedCurrentPath, '总共有', activeItems.length, '个带 data-path 的元素');

    activeItems.forEach(item => {
      const itemPath = item.getAttribute('data-path');
      if (itemPath) {
        const normalizedItemPath = itemPath.replace(/\/$/, '');
        if (normalizedItemPath === normalizedCurrentPath) {
          console.log('[Sidebar] ✅ 找到匹配项:', itemPath);
          foundCount++;
          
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

            // 确保子容器展开
            const itemsContainer = parent.querySelector('.items');
            if (itemsContainer) {
              itemsContainer.style.maxHeight = '9999px';
            }

            expandCount++;
            console.log(`[Sidebar] 📂 展开父级 [${expandCount}]:`, parent.dataset.path || '(未知路径)');

            parent = parent.parentElement.closest('.VPSidebarItem.collapsible');
          }

          // 标记为活动状态（统一使用 is-active 类）
          item.classList.add('is-active');
          const itemElement = item.querySelector('.item');
          if (itemElement) {
            itemElement.classList.add('is-active');
          }

          console.log('[Sidebar] ✅ 激活项设置完成');
        }
      }
    });
    
    console.log('[Sidebar] 📊 共找到', foundCount, '个匹配的激活项');
  }

  // 滚动到当前激活的侧边栏项
  function scrollToActiveItem(container) {
    // 查找当前激活的项（可能是链接或父容器）
    const activeItem = container.querySelector('.VPSidebarItem.is-active');

    if (!activeItem) {
      console.log('[Sidebar] ⚠️ 未找到激活的项，跳过滚动');
      return;
    }

    console.log('[Sidebar] 🎯 找到激活项:', activeItem.dataset.path);

    // 查找滚动容器 - 尝试多个可能的容器
    let scrollContainer = null;

    // 1. PC端：查找最外层的 .VPSidebar
    scrollContainer = activeItem.closest('.VPSidebar');

    // 2. 移动端：查找 .mobile-sidebar-drawer__content
    if (!scrollContainer) {
      scrollContainer = activeItem.closest('.mobile-sidebar-drawer__content');
    }

    // 3. 备用：查找 .nav 容器
    if (!scrollContainer) {
      scrollContainer = activeItem.closest('.nav');
    }

    if (!scrollContainer) {
      console.log('[Sidebar] ⚠️ 未找到滚动容器，跳过滚动');
      return;
    }

    console.log('[Sidebar] ✅ 找到滚动容器:', scrollContainer.className);

    // 🎯 延迟滚动，等待DOM完全准备好
    // 使用 requestAnimationFrame 确保在下一帧执行
    requestAnimationFrame(() => {
      // 再次延迟，确保所有展开动画完成
      requestAnimationFrame(() => {
        setTimeout(() => {
          try {
            const containerRect = scrollContainer.getBoundingClientRect();
            const itemRect = activeItem.getBoundingClientRect();

            // 计算激活项相对于容器的偏移
            const relativeTop = itemRect.top - containerRect.top + scrollContainer.scrollTop;

            // 目标滚动位置：让激活项显示在容器中间偏上位置（30%）
            const containerHeight = containerRect.height;
            const targetScrollTop = relativeTop - (containerHeight * 0.3);

            console.log('[Sidebar] 📊 滚动计算:', {
              containerHeight: containerHeight,
              itemHeight: itemRect.height,
              relativeTop: relativeTop,
              targetScrollTop: targetScrollTop,
              currentScrollTop: scrollContainer.scrollTop
            });

            // 计算滚动差距
            const scrollDiff = Math.abs(targetScrollTop - scrollContainer.scrollTop);

            // 只有当目标位置与当前位置相差超过20px时才滚动
            if (scrollDiff > 20) {
              // 平滑滚动到目标位置
              scrollContainer.scrollTo({
                top: Math.max(0, targetScrollTop),
                behavior: 'smooth'
              });
              console.log('[Sidebar] ✅ 已滚动到激活项 (差距: ' + scrollDiff + 'px)');
            } else {
              console.log('[Sidebar] ✅ 激活项已在理想位置，无需滚动 (差距: ' + scrollDiff + 'px)');
            }
          } catch (error) {
            console.error('[Sidebar] ❌ 滚动失败:', error);
            // 降级方案：使用 scrollIntoView
            try {
              activeItem.scrollIntoView({
                block: 'center',
                behavior: 'smooth'
              });
              console.log('[Sidebar] ✅ 使用降级方案滚动成功');
            } catch (fallbackError) {
              console.error('[Sidebar] ❌ 降级滚动也失败:', fallbackError);
            }
          }
        }, 100); // 100ms 延迟，确保展开动画完成
      });
    });
  }

  // 绑定折叠/展开事件（使用标记避免重复绑定）
  function bindToggleEvents(container) {
    // 检查是否已经绑定过事件
    if (container.dataset.eventsAttached === 'true') {
      return;
    }

    container.addEventListener('click', (e) => {
      const button = e.target.closest('.item[role="button"]');
      if (!button) return;

      const section = button.parentElement;
      if (!section.classList.contains('collapsible')) return;

      e.preventDefault();
      e.stopPropagation();

      const isCollapsed = section.classList.toggle('collapsed');
      button.setAttribute('aria-expanded', !isCollapsed);
    });

    // 标记已绑定事件
    container.dataset.eventsAttached = 'true';
  }

  /**
   * 初始化指定的侧边栏容器
   * @param {string} navId - 导航容器 ID
   * @param {string} contentId - 内容容器 ID
   */
  async function initSidebar(navId, contentId) {
    console.log(`[Sidebar] 开始初始化: ${navId}`);

    const sidebarContent = document.getElementById(contentId);
    const sidebarNav = document.getElementById(navId);

    if (!sidebarContent || !sidebarNav) {
      console.warn('[Sidebar] 侧边栏容器未找到:', { contentId, navId });
      return;
    }

    // 立即显示加载提示
    const sidebarLoading = sidebarNav.querySelector('.sidebar-loading');
    if (sidebarLoading) {
      sidebarLoading.style.display = 'block';
    }

    // 🎯 直接使用当前页面的路径，而不是依赖 data-current-path 属性
    const currentPath = window.location.pathname;
    console.log(`[Sidebar] 当前路径: ${currentPath}`);

    try {
      // 加载当前大类的数据（按需加载）
      const categoryData = await loadSidebarData(currentPath);

      if (!categoryData || !categoryData.tree || categoryData.tree.length === 0) {
        sidebarContent.innerHTML = '<p class="tk-text-muted" style="padding: 1rem;">此分类暂无内容。</p>';
      } else {
        console.log(`[Sidebar] 渲染 ${categoryData.tree.length} 个子分类`);

        // 清空并添加新内容
        sidebarContent.innerHTML = '';
        const fragment = document.createDocumentFragment();

        // 直接渲染子节点（categoryData.tree 已经是子节点数组）
        categoryData.tree.forEach(child => {
          const childNode = renderNode(child, currentPath, 0);
          fragment.appendChild(childNode);
        });

        sidebarContent.appendChild(fragment);

        // 🎯 等待DOM完全准备好后再展开和滚动
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            // 展开包含当前页面的路径
            expandActivePath(sidebarContent, currentPath);

            // 绑定事件（避免重复绑定）
            bindToggleEvents(sidebarContent);

            // 滚动到当前激活的项
            scrollToActiveItem(sidebarContent);

            console.log(`[Sidebar] 渲染完成: ${navId}`);
          });
        });
      }

      // 隐藏加载提示
      if (sidebarLoading) {
        sidebarLoading.style.display = 'none';
      }

      console.log('[Sidebar] 动态加载完成:', navId);
    } catch (error) {
      console.error('[Sidebar] 初始化失败:', navId, error);

      // 显示错误提示
      if (sidebarLoading) {
        sidebarLoading.innerHTML = '<p class="tk-text-muted" style="padding: 1rem;">侧边栏加载失败</p>';
      }
    }
  }

  // 初始化桌面端和移动端侧边栏
  function initAll() {
    initSidebar('VPSidebarNav', 'sidebar-content');
    initSidebar('VPSidebarNav-mobile', 'sidebar-content-mobile');
  }

  // 页面加载完成后初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }

  // 支持 Swup 页面切换 - 延迟注册确保 Swup 已初始化
  function registerSwupHook() {
    if (window.swup && window.swup.hooks && typeof window.swup.hooks.on === 'function') {
      // 使用 Swup 的 hooks API
      window.swup.hooks.on('page:view', () => {
        console.log('[Sidebar] Swup 页面切换，重新初始化侧边栏');

        // 清空内容并显示加载提示
        const desktopContent = document.getElementById('sidebar-content');
        const mobileContent = document.getElementById('sidebar-content-mobile');
        const desktopNav = document.getElementById('VPSidebarNav');
        const mobileNav = document.getElementById('VPSidebarNav-mobile');

        if (desktopContent) {
          desktopContent.innerHTML = '';
          desktopContent.dataset.eventsAttached = 'false'; // 重置事件绑定标记
        }
        if (mobileContent) {
          mobileContent.innerHTML = '';
          mobileContent.dataset.eventsAttached = 'false'; // 重置事件绑定标记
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

        // 重新初始化
        initAll();
      });
      console.log('[Sidebar] Swup 钩子已注册');
    } else {
      // Swup 还未初始化，延迟注册
      setTimeout(registerSwupHook, 200);
    }
  }

  // 延迟注册，确保 Swup 已完全初始化
  setTimeout(registerSwupHook, 500);
})();
