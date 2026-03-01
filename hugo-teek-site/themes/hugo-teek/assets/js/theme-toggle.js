/* 🕊️白木 开发 🔗gl.baimu.live */
/* 🎨 主题切换动画 */
(function() {
  function initThemeToggle() {
    const themeToggle = document.getElementById('theme-toggle');
    const mobileThemeToggle = document.getElementById('mobile-theme-toggle');
    const root = document.documentElement;
    const body = document.body;

    const config = {
      transitionDuration: 520,
      isTransitioning: false
    };

    const getStoredTheme = () => {
      try {
        return localStorage.getItem('theme');
      } catch (err) {
        return null;
      }
    };

    const storeTheme = (value) => {
      try {
        localStorage.setItem('theme', value);
      } catch (err) {}
    };

    const applyThemeWithoutAnimation = (isDark) => {
      root.classList.toggle('dark-mode', isDark);
      body.classList.toggle('dark-mode', isDark);
      if (themeToggle) {
        themeToggle.setAttribute('aria-checked', isDark ? 'true' : 'false');
      }
      if (mobileThemeToggle) {
        mobileThemeToggle.setAttribute('aria-checked', isDark ? 'true' : 'false');
      }
    };

    const performThemeSwitch = (isDark) => {
      if (config.isTransitioning) return;
      config.isTransitioning = true;

      requestAnimationFrame(() => {
        root.classList.toggle('dark-mode', isDark);
        body.classList.toggle('dark-mode', isDark);
        if (themeToggle) {
          themeToggle.setAttribute('aria-checked', isDark ? 'true' : 'false');
        }
        if (mobileThemeToggle) {
          mobileThemeToggle.setAttribute('aria-checked', isDark ? 'true' : 'false');
        }
        setTimeout(() => {
          config.isTransitioning = false;
        }, config.transitionDuration);
      });
    };

    /* 🌟 创建涟漪动画效果 - 修复版 */
    const createRippleEffect = (event, isDark) => {
      if (config.isTransitioning) return;
      config.isTransitioning = true;

      try {
        const clickX = event.clientX;
        const clickY = event.clientY;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const dx = Math.max(clickX, vw - clickX);
        const dy = Math.max(clickY, vh - clickY);
        const radius = Math.ceil(Math.hypot(dx, dy));

        const isCurrentlyDark = root.classList.contains('dark-mode');
        const currentBgColor = isCurrentlyDark ? '#0f172a' : '#f9fafb';

        /* 🎨 创建涟漪层 */
        const overlay = document.createElement('div');
        overlay.id = 'theme-ripple-overlay';

        /* 🎯 设置基础样式（不使用 !important，通过其他方式确保优先级） */
        overlay.style.position = 'fixed';
        overlay.style.top = '0';
        overlay.style.left = '0';
        overlay.style.width = '100vw';
        overlay.style.height = '100vh';
        overlay.style.zIndex = '2147483647';
        overlay.style.pointerEvents = 'none';
        overlay.style.backgroundColor = currentBgColor;
        overlay.style.willChange = 'clip-path';

        /* 🎯 关键：初始状态为全屏 */
        overlay.style.clipPath = `circle(${radius}px at ${clickX}px ${clickY}px)`;

        /* ➕ 插入到 html */
        document.documentElement.appendChild(overlay);

        /* 🔄 强制重排 - 确保浏览器已经渲染了初始状态 */
        const forceReflow = overlay.offsetHeight;

        /* 🚀 使用 setTimeout 确保在下一帧触发动画 */
        setTimeout(() => {
          /* 🎯 关键：设置过渡效果 */
          overlay.style.transition = `clip-path ${config.transitionDuration}ms ease-in-out`;

          /* 🚀 触发动画：从全屏收缩到 0px */
          overlay.style.clipPath = `circle(0px at ${clickX}px ${clickY}px)`;
        }, 10);

        /* 🎨 切换主题 */
        root.classList.toggle('dark-mode', isDark);
        body.classList.toggle('dark-mode', isDark);
        if (themeToggle) {
          themeToggle.setAttribute('aria-checked', isDark ? 'true' : 'false');
        }
        if (mobileThemeToggle) {
          mobileThemeToggle.setAttribute('aria-checked', isDark ? 'true' : 'false');
        }

        /* 🗑️ 清理 */
        const cleanup = () => {
          overlay.removeEventListener('transitionend', cleanup);
          if (overlay && overlay.parentNode) {
            overlay.parentNode.removeChild(overlay);
          }
          config.isTransitioning = false;
        };

        overlay.addEventListener('transitionend', cleanup, { once: true });
        setTimeout(cleanup, config.transitionDuration + 100);

      } catch (err) {
        console.warn('涟漪动画失败:', err);
        performThemeSwitch(isDark);
      }
    };

    const handleThemeToggle = (event) => {
      const nextIsDark = !root.classList.contains('dark-mode');
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const isMobile = window.matchMedia('(pointer: coarse)').matches;

      if (prefersReducedMotion || isMobile) {
        performThemeSwitch(nextIsDark);
      } else {
        createRippleEffect(event, nextIsDark);
      }
      storeTheme(nextIsDark ? 'dark' : 'false');
    };

    const handleSchemeChange = (event) => {
      const saved = getStoredTheme();
      if (!saved) {
        performThemeSwitch(event.matches);
      }
    };

    const savedTheme = getStoredTheme();
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (savedTheme === 'dark' || (!savedTheme && prefersDark) || root.classList.contains('dark-mode')) {
      applyThemeWithoutAnimation(true);
    } else if (savedTheme === 'light') {
      applyThemeWithoutAnimation(false);
    }

    if (themeToggle) {
      themeToggle.addEventListener('click', handleThemeToggle);
    }
    if (mobileThemeToggle) {
      mobileThemeToggle.addEventListener('click', handleThemeToggle);
    }

    if (window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      if (mediaQuery.addEventListener) {
        mediaQuery.addEventListener('change', handleSchemeChange);
      } else if (mediaQuery.addListener) {
        mediaQuery.addListener(handleSchemeChange);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initThemeToggle);
  } else {
    initThemeToggle();
  }
})();
