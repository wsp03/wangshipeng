// ========================================
// 文章内容丝滑淡入效果 + 加载遮罩层
// 只在页面加载时触发，轻微而自然
// ========================================

(function () {
  'use strict';

  // 页面加载完成后触发淡入
  function initContentFadeIn() {
    // 查找内容容器
    const contentContainer = document.querySelector('.content-container');
    const loadingOverlay = document.getElementById('pageLoadingOverlay');

    if (!contentContainer) return;

    // 激进优化：直接执行，移除RAF延迟
    // 1. 内容和遮罩层同时开始淡入/淡出（0ms延迟）
    contentContainer.classList.add('loaded');

    if (loadingOverlay) {
      loadingOverlay.classList.add('hidden');

      // 遮罩层淡出动画完成后移除DOM
      setTimeout(() => {
        loadingOverlay.remove();
      }, 150); // 与CSS transition时长一致
    }
  }

  // DOM加载完成后立即执行
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initContentFadeIn);
  } else {
    initContentFadeIn();
  }
})();
