// Theme toggle
(function() {
  document.addEventListener('DOMContentLoaded', function() {
    const themeToggle = document.getElementById('theme-toggle');
    const root = document.documentElement;
    const body = document.body;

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
      } catch (err) {
        // ignore storage errors
      }
    };

    const applyTheme = (isDark, skipTransition = false) => {
      // 使用 View Transitions API (如果浏览器支持)
      if (!skipTransition && document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.startViewTransition(() => {
          root.classList.toggle('dark-mode', isDark);
          body.classList.toggle('dark-mode', isDark);
        });
      } else {
        root.classList.toggle('dark-mode', isDark);
        body.classList.toggle('dark-mode', isDark);
      }

      // 更新 aria-checked 属性以提升可访问性
      if (themeToggle) {
        themeToggle.setAttribute('aria-checked', isDark ? 'true' : 'false');
      }
    };

    const savedTheme = getStoredTheme();
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

    // 初始加载时跳过过渡效果，避免页面加载闪烁
    if (savedTheme === 'dark' || (!savedTheme && prefersDark) || root.classList.contains('dark-mode')) {
      applyTheme(true, true);
    } else if (savedTheme === 'light') {
      applyTheme(false, true);
    }

    if (themeToggle) {
      themeToggle.addEventListener('click', function() {
        const nextIsDark = !root.classList.contains('dark-mode');
        applyTheme(nextIsDark);
        storeTheme(nextIsDark ? 'dark' : 'light');
      });
    }

    if (window.matchMedia) {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleSchemeChange = (event) => {
        const saved = getStoredTheme();
        if (!saved) {
          applyTheme(event.matches);
        }
      };

      if (mediaQuery.addEventListener) {
        mediaQuery.addEventListener('change', handleSchemeChange);
      } else if (mediaQuery.addListener) {
        mediaQuery.addListener(handleSchemeChange);
      }
    }
  });
})();
