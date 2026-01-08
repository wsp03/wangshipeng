// ========================================
// Simple Sidebar - 简单的交互逻辑
// ========================================

(function() {
  'use strict';

  const sidebar = document.querySelector('.simple-sidebar');
  if (!sidebar) return;

  console.log('[SimpleSidebar] 初始化');

  // ========================================
  // 1. 初始化：展开包含当前页面的路径
  // ========================================

  function initActivePath() {
    // 🔥 直接从URL读取，无需依赖data-current-path
    let currentPath = window.location.pathname;

    // 🔥 标准化路径：移除尾部斜杠（统一格式）
    currentPath = currentPath.replace(/\/$/, '');

    console.log('[SimpleSidebar] 当前路径:', currentPath);

    // 🔥 尝试精确匹配
    let activeItem = sidebar.querySelector(`[data-path="${currentPath}"]`);

    // 🔥 如果没找到，尝试带尾部斜杠的版本
    if (!activeItem) {
      activeItem = sidebar.querySelector(`[data-path="${currentPath}/"]`);
    }

    if (activeItem) {
      console.log('[SimpleSidebar] 找到激活项:', activeItem.dataset.path);
      activeItem.classList.add('is-active');

      // 展开所有父级
      let parent = activeItem.parentElement;
      while (parent && parent !== sidebar) {
        if (parent.classList.contains('simple-sidebar__item')) {
          parent.classList.add('is-expanded');
          // 同时更新aria-expanded属性
          const itemInner = parent.querySelector(':scope > .simple-sidebar__item-inner');
          if (itemInner) {
            itemInner.setAttribute('aria-expanded', 'true');
          }
        }
        parent = parent.parentElement;
      }
    } else {
      console.warn('[SimpleSidebar] 未找到匹配项:', currentPath);
    }
  }

  // ========================================
  // 2. 文件夹整行点击折叠/展开
  // ========================================

  function bindToggleEvents() {
    sidebar.addEventListener('click', (e) => {
      // 🔥 关键改进：监听整个item-inner，不只是按钮
      const itemInner = e.target.closest('.simple-sidebar__item-inner');
      if (!itemInner) return;

      // 🔥 重要：如果点击的是链接，不处理折叠（让链接导航正常进行）
      if (e.target.closest('.simple-sidebar__link')) {
        return;
      }

      // 只有文件夹才能展开/折叠
      const item = itemInner.closest('.simple-sidebar__item');
      if (!item || !item.classList.contains('has-children')) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      // 切换展开状态
      const isExpanded = item.classList.toggle('is-expanded');
      itemInner.setAttribute('aria-expanded', isExpanded.toString());
      console.log('[SimpleSidebar] 切换展开状态:', item.dataset.path);
    });
  }

  // ========================================
  // 3. 点击链接时更新激活状态（可选，用于SPA导航）
  // ========================================

  function bindLinkEvents() {
    sidebar.addEventListener('click', (e) => {
      const link = e.target.closest('.simple-sidebar__link');
      if (!link) return;

      // 移除旧的激活状态
      sidebar.querySelectorAll('.is-active').forEach(el => {
        el.classList.remove('is-active');
      });

      // 添加新的激活状态
      const item = link.closest('.simple-sidebar__item');
      if (item) {
        item.classList.add('is-active');
        console.log('[SimpleSidebar] 更新激活状态:', item.dataset.path);
      }
    });
  }

  // ========================================
  // 初始化
  // ========================================

  initActivePath();
  bindToggleEvents();
  bindLinkEvents();

  console.log('[SimpleSidebar] 初始化完成');

  // ========================================
  // 4. Pjax支持：页面切换后重新初始化
  // ========================================

  function reinitAfterPjax() {
    console.log('[SimpleSidebar] Pjax导航，重新初始化激活状态');

    // 清除旧的激活状态
    sidebar.querySelectorAll('.is-active').forEach(el => {
      el.classList.remove('is-active');
    });

    // 重新初始化激活路径
    initActivePath();
  }

  // 暴露给Pjax钩子使用
  window.simpleSidebarReinit = reinitAfterPjax;

})();
