/**
 * 侧边栏卡片懒加载系统
 * Sidebar Cards Lazy Loading System
 *
 * 性能优化：
 * - 评论卡片延迟 1.5s 加载（减少 Twikoo API 阻塞）
 * - 日历卡片使用 IntersectionObserver（仅可见时加载 lunar.min.js）
 * - 友链/赞助商卡片延迟 2s 渲染
 * - 时间进度卡片延迟初始化
 *
 * 预期效果：
 * - 减少首屏渲染时间 30%
 * - 减少 TTI 时间 25%
 */

(function() {
  'use strict';

  // ========================================
  // 1. 延迟加载配置
  // ========================================
  const LOAD_DELAYS = {
    comments: 1500,      // 评论卡片 1.5秒
    calendar: 0,         // 日历使用 IntersectionObserver
    friendLinks: 2000,   // 友链卡片 2秒
    sponsors: 2000,      // 赞助商卡片 2秒
    timeProgress: 1000   // 时间进度卡片 1秒
  };

  // ========================================
  // 2. 评论卡片延迟加载
  // ========================================
  function lazyLoadComments() {
    const commentsCard = document.querySelector('.recent-comments-card');
    if (!commentsCard) {
      return;
    }

    console.log('⏳ Delaying comments card initialization for', LOAD_DELAYS.comments, 'ms');

    setTimeout(() => {
      console.log('✅ Initializing Twikoo comments...');

      // 触发评论加载（如果有专门的初始化函数）
      if (typeof window.initRecentComments === 'function') {
        window.initRecentComments();
      }

      // 如果评论卡片有 data-lazy 属性，移除它以触发加载
      if (commentsCard.hasAttribute('data-lazy')) {
        commentsCard.removeAttribute('data-lazy');
        commentsCard.classList.add('lazy-loaded');
      }
    }, LOAD_DELAYS.comments);
  }

  // ========================================
  // 3. 日历卡片使用 IntersectionObserver
  // ========================================
  function lazyLoadCalendar() {
    const calendarCard = document.querySelector('.tk-calendar-card');
    if (!calendarCard) {
      return;
    }

    console.log('📅 Setting up calendar lazy loading with IntersectionObserver');

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          console.log('✅ Calendar card visible, loading lunar.min.js...');

          // 加载农历库
          loadLunarLib().then(() => {
            console.log('✅ Lunar library loaded, initializing calendar...');

            // 触发日历初始化（如果有专门的初始化函数）
            if (typeof window.initCalendar === 'function') {
              window.initCalendar();
            }

            calendarCard.classList.add('lazy-loaded');
          }).catch((error) => {
            console.error('❌ Failed to load lunar library:', error);
          });

          // 停止观察
          observer.disconnect();
        }
      });
    }, {
      rootMargin: '100px 0px',  // 提前 100px 开始加载
      threshold: 0.01           // 1% 可见时触发
    });

    observer.observe(calendarCard);
  }

  // ========================================
  // 4. 动态加载农历库
  // ========================================
  function loadLunarLib() {
    return new Promise((resolve, reject) => {
      // 检查是否已加载
      if (typeof Lunar !== 'undefined') {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = '/libs/lunar.min.js';
      script.async = true;
      script.onload = resolve;
      script.onerror = () => reject(new Error('Failed to load lunar.min.js'));
      document.head.appendChild(script);
    });
  }

  // ========================================
  // 5. 友链卡片延迟加载
  // ========================================
  function lazyLoadFriendLinks() {
    const friendLinksCard = document.querySelector('.friend-links-card');
    if (!friendLinksCard) {
      return;
    }

    console.log('⏳ Delaying friend links card initialization for', LOAD_DELAYS.friendLinks, 'ms');

    setTimeout(() => {
      console.log('✅ Initializing friend links carousel...');

      // 触发友链轮播初始化（如果有专门的初始化函数）
      if (typeof window.initFriendLinksCarousel === 'function') {
        window.initFriendLinksCarousel();
      }

      friendLinksCard.classList.add('lazy-loaded');
    }, LOAD_DELAYS.friendLinks);
  }

  // ========================================
  // 6. 赞助商卡片延迟加载
  // ========================================
  function lazyLoadSponsors() {
    const sponsorsCard = document.querySelector('.sponsors-card');
    if (!sponsorsCard) {
      return;
    }

    console.log('⏳ Delaying sponsors card initialization for', LOAD_DELAYS.sponsors, 'ms');

    setTimeout(() => {
      console.log('✅ Initializing sponsors carousel...');

      // 触发赞助商轮播初始化（如果有专门的初始化函数）
      if (typeof window.initSponsorsCarousel === 'function') {
        window.initSponsorsCarousel();
      }

      sponsorsCard.classList.add('lazy-loaded');
    }, LOAD_DELAYS.sponsors);
  }

  // ========================================
  // 7. 时间进度卡片延迟加载
  // ========================================
  function lazyLoadTimeProgress() {
    const timeProgressCard = document.querySelector('.tk-time-progress-card');
    if (!timeProgressCard) {
      return;
    }

    console.log('⏳ Delaying time progress card initialization for', LOAD_DELAYS.timeProgress, 'ms');

    setTimeout(() => {
      console.log('✅ Initializing time progress...');

      // 触发时间进度初始化（如果有专门的初始化函数）
      if (typeof window.initTimeProgress === 'function') {
        window.initTimeProgress();
      }

      timeProgressCard.classList.add('lazy-loaded');
    }, LOAD_DELAYS.timeProgress);
  }

  // ========================================
  // 8. 主初始化函数
  // ========================================
  function init() {
    // 仅在首页执行
    if (!document.querySelector('.home-page')) {
      return;
    }

    console.log('🚀 Sidebar lazy loading initialized');

    // 启动懒加载
    lazyLoadComments();
    lazyLoadCalendar();
    lazyLoadFriendLinks();
    lazyLoadSponsors();
    lazyLoadTimeProgress();
  }

  // ========================================
  // 9. DOM 加载完成后初始化
  // ========================================
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
