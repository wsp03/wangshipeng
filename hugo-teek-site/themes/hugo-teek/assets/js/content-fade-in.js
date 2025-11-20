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

    // 等待内容渲染完成
    // 使用 requestAnimationFrame 确保DOM渲染完成
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        // 1. 首先添加 loaded 类触发内容淡入
        contentContainer.classList.add('loaded');
        
        // 2. 稍微延迟后隐藏遮罩层，让内容先开始淡入
        setTimeout(() => {
          if (loadingOverlay) {
            loadingOverlay.classList.add('hidden');
            
            // 遮罩层淡出动画完成后移除DOM
            setTimeout(() => {
              loadingOverlay.remove();
            }, 400); // 与CSS transition时长一致
          }
        }, 150); // 让内容先淡入150ms
      });
    });
  }

  // DOM加载完成后立即执行
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initContentFadeIn);
  } else {
    initContentFadeIn();
  }
})();
