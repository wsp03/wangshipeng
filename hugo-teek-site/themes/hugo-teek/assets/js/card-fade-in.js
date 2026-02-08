// ========================================
// 🎭 首页文章卡片和侧边栏卡片向上渐显动画
// 当首次访问页面、刷新页面时触发
// 由 白木开发 🔗https://gl.baimu.live/
// ========================================

(function () {
  'use strict';

  // 🎯 配置项
  const CONFIG = {
    articleCards: {
      staggerDelay: 80,      // ◀️ 每张卡片之间的延迟（毫秒）
      batchSize: 3,          // ◀️ 每批同时动画的卡片数量
      maxDuration: 2000,     // ◀️ 最大动画总时长（毫秒）
    },
    sidebarCards: {
      staggerDelay: 100,     // ◀️ 侧边栏卡片延迟稍长，形成错落感
      batchSize: 1,          // ◀️ 侧边栏卡片逐个显示
      maxDuration: 1500,     // ◀️ 侧边栏最大动画时长
    }
  };

  // 🚀 初始化文章卡片渐显动画
  function initArticleCardFadeIn() {
    // 获取所有文章卡片
    const cards = document.querySelectorAll('.article-card-compact');

    if (cards.length === 0) return;

    const config = CONFIG.articleCards;

    // 📊 计算实际延迟，确保总时长不超过最大值
    const totalCards = cards.length;
    const batches = Math.ceil(totalCards / config.batchSize);
    const actualDelay = Math.min(
      config.staggerDelay,
      config.maxDuration / batches
    );

    // 🎬 为每张卡片设置初始状态
    cards.forEach((card, index) => {
      // 添加初始状态类
      card.classList.add('card-fade-init');

      // 计算延迟时间
      const batchIndex = Math.floor(index / config.batchSize);
      const delay = batchIndex * actualDelay;

      // 使用 setTimeout 触发动画
      setTimeout(() => {
        // 移除初始状态类，添加动画类
        card.classList.remove('card-fade-init');
        card.classList.add('card-fade-in');

        // 动画完成后清理类
        card.addEventListener('animationend', function handler() {
          card.classList.remove('card-fade-in');
          card.removeEventListener('animationend', handler);
        }, { once: true });
      }, delay);
    });
  }

  // 🚀 初始化侧边栏卡片渐显动画
  function initSidebarCardFadeIn() {
    // 获取所有侧边栏卡片
    const sidebarCards = document.querySelectorAll([
      '.sidebar-card-base',
      '.sidebar-widget',
      '.blogger-card',
      '.tk-page-card',
      '.featured-posts-card',
      '.wechat-official-card-wrapper',
      '.tk-sponsors-card',
      '.tk-widget-card'
    ].join(', '));

    if (sidebarCards.length === 0) return;

    const config = CONFIG.sidebarCards;

    // 📊 计算实际延迟
    const totalCards = sidebarCards.length;
    const batches = Math.ceil(totalCards / config.batchSize);
    const actualDelay = Math.min(
      config.staggerDelay,
      config.maxDuration / batches
    );

    // 🎬 为每张侧边栏卡片设置初始状态
    sidebarCards.forEach((card, index) => {
      // 添加初始状态类
      card.classList.add('sidebar-card-fade-init');

      // 计算延迟时间（侧边栏卡片稍微错开）
      const batchIndex = Math.floor(index / config.batchSize);
      const delay = batchIndex * actualDelay;

      // 使用 setTimeout 触发动画
      setTimeout(() => {
        // 移除初始状态类，添加动画类
        card.classList.remove('sidebar-card-fade-init');
        card.classList.add('sidebar-card-fade-in');

        // 动画完成后清理类
        card.addEventListener('animationend', function handler() {
          card.classList.remove('sidebar-card-fade-in');
          card.removeEventListener('animationend', handler);
        }, { once: true });
      }, delay);
    });
  }

  // 🔄 检查是否是页面刷新
  function isPageRefresh() {
    // 使用 performance API 检测导航类型
    if (window.performance && window.performance.navigation) {
      return window.performance.navigation.type === 1; // 1 = TYPE_RELOAD
    }
    // 降级方案：使用 Navigation Timing API v2
    if (window.performance && window.performance.getEntriesByType) {
      const navEntries = window.performance.getEntriesByType('navigation');
      if (navEntries.length > 0) {
        return navEntries[0].type === 'reload';
      }
    }
    return false;
  }

  // 🎬 启动动画
  function startAnimation() {
    // 使用 requestAnimationFrame 确保在下一帧开始动画
    // 这样可以避免与页面其他渲染冲突
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        // 同时启动文章卡片和侧边栏卡片动画
        initArticleCardFadeIn();
        initSidebarCardFadeIn();
      });
    });
  }

  // 📱 检测减少动画偏好
  function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // 🚀 主入口
  function main() {
    // 如果用户偏好减少动画，直接显示卡片
    if (prefersReducedMotion()) {
      return;
    }

    // 启动动画
    startAnimation();
  }

  // 🎯 导出函数供外部使用（如 PJAX/Swup 等页面切换库）
  window.initCardFadeIn = main;

  // 📡 页面加载完成后执行
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', main);
  } else {
    // DOM 已加载，直接执行
    main();
  }

  // 🔄 监听减少动画偏好变化
  if (window.matchMedia) {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    motionQuery.addEventListener('change', (e) => {
      if (e.matches) {
        // 用户开启减少动画，显示所有文章卡片
        const cards = document.querySelectorAll('.article-card-compact');
        cards.forEach(card => {
          card.classList.remove('card-fade-init', 'card-fade-in');
          card.style.opacity = '1';
          card.style.transform = 'none';
        });

        // 显示所有侧边栏卡片
        const sidebarCards = document.querySelectorAll([
          '.sidebar-card-base',
          '.sidebar-widget',
          '.blogger-card',
          '.tk-page-card',
          '.featured-posts-card',
          '.wechat-official-card-wrapper',
          '.tk-sponsors-card',
          '.tk-widget-card'
        ].join(', '));
        sidebarCards.forEach(card => {
          card.classList.remove('sidebar-card-fade-init', 'sidebar-card-fade-in');
          card.style.opacity = '1';
          card.style.transform = 'none';
        });
      }
    });
  }
})();
