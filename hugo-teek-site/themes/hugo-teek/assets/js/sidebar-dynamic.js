/**
 * 动态侧边栏加载模块
 * 从 /data/sidebar/tree.json 加载侧边栏数据并动态渲染
 * 优化方案：减少 HTML 体积 80%+
 */

(function() {
  'use strict';

  // 侧边栏数据缓存
  let sidebarDataCache = null;

  // 加载侧边栏数据（带缓存）
  async function loadSidebarData() {
    if (sidebarDataCache) {
      return sidebarDataCache;
    }

    try {
      const response = await fetch('/data/sidebar/tree.json');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      sidebarDataCache = data;
      return data;
    } catch (error) {
      console.error('[Sidebar] 加载失败:', error);
      throw error;
    }
  }

  // 渲染侧边栏节点
  function renderNode(node, currentPath, level = 0) {
    const hasChildren = node.children && node.children.length > 0;
    const isActive = node.relPermalink === currentPath;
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
      section.classList.add('active');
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

  // 查找当前页面所属的顶级分类
  function findTopSection(tree, currentPath) {
    for (const node of tree) {
      if (isDescendant(node, currentPath)) {
        return node;
      }
    }
    return null;
  }

  // 检查路径是否是节点的后代
  function isDescendant(node, path) {
    if (node.relPermalink === path) return true;
    if (!node.children || node.children.length === 0) return false;

    for (const child of node.children) {
      if (isDescendant(child, path)) {
        return true;
      }
    }
    return false;
  }

  // 展开包含当前页面的路径
  function expandActivePath(container, currentPath) {
    const activeItems = container.querySelectorAll(`[data-path="${currentPath}"]`);
    activeItems.forEach(item => {
      // 向上查找所有父节点并展开
      let parent = item.closest('.VPSidebarItem.collapsible');
      while (parent) {
        parent.classList.remove('collapsed');
        const button = parent.querySelector('.item[role="button"]');
        if (button) {
          button.setAttribute('aria-expanded', 'true');
        }
        parent = parent.parentElement.closest('.VPSidebarItem.collapsible');
      }

      // 标记为活动状态
      item.classList.add('active');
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

    // 获取当前页面路径
    const currentPath = sidebarNav.dataset.currentPath || window.location.pathname;

    console.log(`[Sidebar] 当前路径: ${currentPath}`);

    try {
      // 加载数据
      const data = await loadSidebarData();

      if (!data || !data.tree || data.tree.length === 0) {
        throw new Error('侧边栏数据为空');
      }

      console.log(`[Sidebar] 数据加载成功，共 ${data.tree.length} 个顶级分类`);

      // 查找当前页面所属的顶级分类
      const topSection = findTopSection(data.tree, currentPath);

      if (!topSection) {
        // 没有找到匹配的分类
        console.log(`[Sidebar] 未找到匹配的分类: ${currentPath}`);
        sidebarContent.innerHTML = '<p class="tk-text-muted" style="padding: 1rem;">请从导航栏选择一个技术分类查看文档。</p>';
      } else {
        console.log(`[Sidebar] 找到匹配分类: ${topSection.title}`);

        // 渲染顶级分类的树
        const fragment = document.createDocumentFragment();
        const sectionNode = renderNode(topSection, currentPath, 0);
        fragment.appendChild(sectionNode);

        // 清空并添加新内容
        sidebarContent.innerHTML = '';
        sidebarContent.appendChild(fragment);

        // 展开包含当前页面的路径
        expandActivePath(sidebarContent, currentPath);

        // 绑定事件（避免重复绑定）
        bindToggleEvents(sidebarContent);

        console.log(`[Sidebar] 渲染完成: ${navId}`);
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
