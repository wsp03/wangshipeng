/**
 * Sidebar Resize Functionality
 * 左侧侧边栏宽度拖拽调整功能
 *
 * ✅ 完全镜像右侧TOC的实现（toc-resize.js）
 * ✅ 只设置CSS变量，依赖CSS的fixed定位
 * ✅ 不动态更新left，硬编码为left: 0（依赖容器padding: 0）
 */
(function() {
  'use strict';

  const STORAGE_KEY = 'sidebar-width';
  const DEFAULT_WIDTH = 300;
  const MIN_WIDTH = 200;
  const MAX_WIDTH = 600;

  let isDragging = false;
  let startX = 0;
  let startWidth = 0;
  let handle = null;
  let sidebar = null;

  /**
   * 初始化
   */
  function init() {
    // 只在文档页面初始化
    if (!document.querySelector('.VPDoc')) {
      return;
    }

    sidebar = document.querySelector('.VPSidebar');
    if (!sidebar) {
      return;
    }

    // 创建拖拽手柄
    createHandle();

    // 恢复保存的宽度
    restoreSavedWidth();

    // 绑定事件
    bindEvents();
  }

  /**
   * 创建拖拽手柄元素（插入到 .nav 元素）
   */
  function createHandle() {
    handle = document.createElement('div');
    handle.className = 'sidebar-resize-handle';
    handle.setAttribute('aria-label', '拖拽调整侧边栏宽度');

    // 将手柄插入到 .nav 元素（镜像右侧TOC插入到 .aside-container）
    const navContainer = sidebar.querySelector('.nav');
    if (navContainer) {
      navContainer.appendChild(handle);
    }
  }

  /**
   * 绑定事件
   */
  function bindEvents() {
    if (!handle) return;

    handle.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    // 防止拖拽时选中文本
    handle.addEventListener('selectstart', function(e) {
      e.preventDefault();
    });
  }

  /**
   * 鼠标按下
   */
  function handleMouseDown(e) {
    isDragging = true;
    startX = e.clientX;
    startWidth = sidebar.offsetWidth;

    handle.classList.add('dragging');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    e.preventDefault();
  }

  /**
   * 鼠标移动
   */
  function handleMouseMove(e) {
    if (!isDragging) return;

    // 计算新宽度（向右拖动增大，向左拖动减小）
    const deltaX = e.clientX - startX;
    let newWidth = startWidth + deltaX;

    // 限制宽度范围
    newWidth = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, newWidth));

    // 应用新宽度
    setSidebarWidth(newWidth);

    e.preventDefault();
  }

  /**
   * 鼠标松开
   */
  function handleMouseUp() {
    if (!isDragging) return;

    isDragging = false;
    handle.classList.remove('dragging');
    document.body.style.cursor = '';
    document.body.style.userSelect = '';

    // 保存宽度到 localStorage
    const currentWidth = sidebar.offsetWidth;
    localStorage.setItem(STORAGE_KEY, currentWidth);
  }

  /**
   * 设置侧边栏宽度
   * ✅ 完全镜像右侧TOC的实现：只设置CSS变量
   * ✅ 不设置left（硬编码在CSS中为left: 0）
   * ✅ 不监听scroll或resize事件
   */
  function setSidebarWidth(width) {
    // 设置CSS变量（让CSS自动调整外层容器和fixed元素的宽度）
    document.documentElement.style.setProperty('--sidebar-width', width + 'px');
  }

  /**
   * 恢复保存的宽度
   */
  function restoreSavedWidth() {
    const savedWidth = localStorage.getItem(STORAGE_KEY);
    if (savedWidth) {
      const width = parseInt(savedWidth, 10);
      if (!isNaN(width) && width >= MIN_WIDTH && width <= MAX_WIDTH) {
        setSidebarWidth(width);
      }
    }
  }

  // 页面加载完成后初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
