// TOC Enhanced - Rspress 风格优化版本
// 核心特性：
// 1. 发布-订阅模式 (共享 TOC 数据，左右侧栏同步)
// 2. MutationObserver (监听动态内容变化)
// 3. 批量计算 (减少 reflow)
// 4. 高效滚动 (requestAnimationFrame + 缓存)

(function() {
  'use strict';

  // ============================================================
  // 1. 全局 TOC 状态管理 (发布-订阅模式)
  // ============================================================
  const TOCState = {
    headers: [],  // 当前页面的所有标题
    activeId: null,  // 当前激活的标题 ID
    subscribers: new Set(),  // 订阅者集合

    // 订阅更新
    subscribe(callback) {
      this.subscribers.add(callback);
      // 返回取消订阅函数
      return () => this.subscribers.delete(callback);
    },

    // 通知所有订阅者
    notify(data) {
      this.subscribers.forEach(callback => {
        try {
          callback(data);
        } catch (e) {
          console.error('[TOC] Subscriber error:', e);
        }
      });
    },

    // 更新标题列表
    updateHeaders(headers) {
      this.headers = headers;
      this.notify({ type: 'headers', headers });
    },

    // 更新激活项
    updateActive(id) {
      if (this.activeId !== id) {
        this.activeId = id;
        this.notify({ type: 'active', id });
      }
    }
  };

  // ============================================================
  // 2. TOC 数据提取器 (类似 Rspress 的 parseToc)
  // ============================================================
  class TOCExtractor {
    constructor(container) {
      this.container = container;
      this.observer = null;
    }

    // 提取标题数据
    extract() {
      if (!this.container) return [];

      const headers = [];
      const headings = this.container.querySelectorAll('h2, h3, h4');

      headings.forEach(heading => {
        // 跳过隐藏元素
        if (!this.isVisible(heading)) return;

        // 跳过被排除的元素
        if (heading.closest('.rp-toc-exclude, .rspress-toc-exclude')) return;

        headers.push({
          id: heading.id,
          text: this.extractText(heading),
          depth: parseInt(heading.tagName[1]),
          element: heading
        });
      });

      return headers;
    }

    // 检查元素是否可见
    isVisible(element) {
      const style = window.getComputedStyle(element);
      return (
        style.display !== 'none' &&
        style.opacity !== '0' &&
        style.visibility !== 'hidden'
      );
    }

    // 提取文本内容
    extractText(heading) {
      // 克隆节点以避免修改 DOM
      const clone = heading.cloneNode(true);

      // 移除锚点图标等辅助元素
      clone.querySelectorAll('.header-anchor, .anchor-icon').forEach(el => el.remove());

      return clone.textContent.trim();
    }

    // 启动 MutationObserver (监听动态内容)
    watch(callback) {
      if (!this.container) return;

      this.observer = new MutationObserver(mutations => {
        let needUpdate = false;

        // 智能检测：只关心标题的增删
        for (const mutation of mutations) {
          for (const node of [...mutation.addedNodes, ...mutation.removedNodes]) {
            if (node.nodeType === 1) {  // Element node
              const tagName = node.tagName;
              if (tagName === 'H2' || tagName === 'H3' || tagName === 'H4') {
                needUpdate = true;
                break;
              }
              // 检查子节点
              if (node.querySelector && node.querySelector('h2, h3, h4')) {
                needUpdate = true;
                break;
              }
            }
          }
          if (needUpdate) break;
        }

        if (needUpdate) {
          console.log('[TOC] 🔄 检测到标题变化，重新提取...');
          callback();
        }
      });

      this.observer.observe(this.container, {
        childList: true,
        subtree: true
      });
    }

    // 停止监听
    disconnect() {
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }
    }
  }

  // ============================================================
  // 3. 高效滚动高亮管理器
  // ============================================================
  class ScrollHighlightManager {
    constructor() {
      this.ticking = false;
      this.cache = {
        offsets: null,
        timestamp: 0,
        ttl: 200  // 缓存有效期 200ms
      };
    }

    // 批量计算所有标题位置
    calculateOffsets(headers) {
      const now = performance.now();

      // 使用缓存 (200ms 内)
      if (this.cache.offsets && (now - this.cache.timestamp) < this.cache.ttl) {
        return this.cache.offsets;
      }

      // 批量获取位置 (一次 reflow)
      const offsets = headers.map(header => {
        const el = document.getElementById(header.id);
        if (!el) return { id: header.id, top: Infinity };

        const rect = el.getBoundingClientRect();
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;

        return {
          id: header.id,
          top: rect.top + scrollTop,
          bottom: rect.bottom + scrollTop
        };
      });

      // 更新缓存
      this.cache.offsets = offsets;
      this.cache.timestamp = now;

      return offsets;
    }

    // 查找当前激活的标题
    findActiveHeader(headers) {
      if (!headers.length) return null;

      const offsets = this.calculateOffsets(headers);
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const viewportOffset = 100;  // 导航栏高度 + 容差

      // 查找已滚动过的标题
      const scrolledIds = offsets
        .filter(offset => offset.top < scrollTop + viewportOffset)
        .map(offset => offset.id);

      // 返回最后一个已滚动的标题
      return scrolledIds.length > 0 ? scrolledIds[scrolledIds.length - 1] : null;
    }

    // 启动滚动监听
    start(onScroll) {
      const handleScroll = () => {
        if (this.ticking) return;
        this.ticking = true;

        requestAnimationFrame(() => {
          onScroll();
          this.ticking = false;
        });
      };

      window.addEventListener('scroll', handleScroll, { passive: true });

      // 滚动停止时清理缓存
      window.addEventListener('scrollend', () => {
        this.cache.offsets = null;
      }, { passive: true });

      // 返回清理函数
      return () => {
        window.removeEventListener('scroll', handleScroll);
        this.cache.offsets = null;
      };
    }

    // 清理缓存
    clearCache() {
      this.cache.offsets = null;
      this.cache.timestamp = 0;
    }
  }

  // ============================================================
  // 4. TOC UI 更新器
  // ============================================================
  class TOCUIManager {
    constructor(tocContainer) {
      this.container = tocContainer;
      this.links = new Map();  // id -> link element
      this.marker = null;
      this.activeLink = null;
      this.init();
    }

    init() {
      if (!this.container) return;

      // 收集所有 TOC 链接
      const linkElements = this.container.querySelectorAll('.outline-link');
      linkElements.forEach(link => {
        const href = link.getAttribute('href');
        if (href && href.startsWith('#')) {
          const id = decodeURIComponent(href.slice(1));
          this.links.set(id, link);
        }
      });

      // 查找 marker 元素
      this.marker = this.container.querySelector('.outline-marker');
    }

    // 更新激活项
    updateActive(id) {
      const newLink = this.links.get(id);

      // 移除旧的激活状态
      if (this.activeLink && this.activeLink !== newLink) {
        this.activeLink.classList.remove('active');
      }

      // 添加新的激活状态
      if (newLink) {
        this.activeLink = newLink;
        newLink.classList.add('active');
        this.updateMarker(newLink);
        this.scrollIntoView(newLink);
      }
    }

    // 更新 marker 位置
    updateMarker(link) {
      if (!this.marker || !link) return;

      requestAnimationFrame(() => {
        const top = link.offsetTop + 39;  // 固定偏移
        this.marker.style.top = `${top}px`;
        this.marker.style.opacity = '1';
        this.marker.classList.add('visible');
      });
    }

    // 滚动到可见区域
    scrollIntoView(link) {
      const scrollContainer = this.container.closest('.aside-container');
      if (!scrollContainer) return;

      const isScrollable = scrollContainer.scrollHeight > scrollContainer.clientHeight + 8;
      if (!isScrollable) return;

      requestAnimationFrame(() => {
        const containerRect = scrollContainer.getBoundingClientRect();
        const linkRect = link.getBoundingClientRect();

        const linkRelativeTop = linkRect.top - containerRect.top + scrollContainer.scrollTop;
        const containerHeight = scrollContainer.clientHeight;
        const currentScrollTop = scrollContainer.scrollTop;

        // 检查是否在可见区域 (25%-75%)
        const visibleTop = currentScrollTop;
        const targetTop = visibleTop + containerHeight * 0.25;
        const targetBottom = visibleTop + containerHeight * 0.75;

        const needScroll = linkRelativeTop < targetTop || linkRelativeTop > targetBottom;

        if (needScroll) {
          const targetScrollTop = Math.max(0, linkRelativeTop - containerHeight * 0.35);
          scrollContainer.scrollTo({
            top: targetScrollTop,
            behavior: 'smooth'
          });
        }
      });
    }
  }

  // ============================================================
  // 5. 主控制器 (整合所有功能)
  // ============================================================
  class TOCController {
    constructor() {
      this.extractor = null;
      this.scrollManager = null;
      this.uiManager = null;
      this.cleanup = [];
    }

    init() {
      // 查找容器
      const docContainer = document.querySelector('.vp-doc, .rspress-doc, .tk-doc-content');
      const tocContainer = document.querySelector('.VPDocAsideOutline, .rp-outline__toc');

      if (!docContainer || !tocContainer) {
        console.log('[TOC] 容器未找到，跳过初始化');
        return;
      }

      console.log('[TOC] ✅ 初始化增强版 TOC');

      // 初始化组件
      this.extractor = new TOCExtractor(docContainer);
      this.scrollManager = new ScrollHighlightManager();
      this.uiManager = new TOCUIManager(tocContainer);

      // 提取标题
      const headers = this.extractor.extract();
      TOCState.updateHeaders(headers);

      console.log(`[TOC] 📋 提取到 ${headers.length} 个标题`);

      // 监听动态内容
      this.extractor.watch(() => {
        const newHeaders = this.extractor.extract();
        TOCState.updateHeaders(newHeaders);
        this.scrollManager.clearCache();
      });

      // 启动滚动监听
      const cleanupScroll = this.scrollManager.start(() => {
        const activeId = this.scrollManager.findActiveHeader(TOCState.headers);
        if (activeId) {
          TOCState.updateActive(activeId);
        }
      });
      this.cleanup.push(cleanupScroll);

      // 订阅状态更新
      const unsubscribe = TOCState.subscribe(data => {
        if (data.type === 'active' && data.id) {
          this.uiManager.updateActive(data.id);
        }
      });
      this.cleanup.push(unsubscribe);

      // 初始化激活项
      const initialActive = this.scrollManager.findActiveHeader(headers);
      if (initialActive) {
        TOCState.updateActive(initialActive);
      }

      // 性能监控
      if (window.performance && window.performance.mark) {
        performance.mark('toc-init-complete');
        console.log('[TOC] ⚡ 初始化完成');
      }
    }

    // 清理资源
    destroy() {
      console.log('[TOC] 🧹 清理资源...');

      if (this.extractor) {
        this.extractor.disconnect();
      }

      if (this.scrollManager) {
        this.scrollManager.clearCache();
      }

      this.cleanup.forEach(fn => fn());
      this.cleanup = [];

      TOCState.headers = [];
      TOCState.activeId = null;
      TOCState.subscribers.clear();
    }
  }

  // ============================================================
  // 6. 全局初始化
  // ============================================================
  let controller = null;

  function initTOCEnhanced() {
    // 清理旧实例
    if (controller) {
      controller.destroy();
    }

    // 创建新实例
    controller = new TOCController();
    controller.init();
  }

  // DOM 加载完成后初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTOCEnhanced);
  } else {
    initTOCEnhanced();
  }

  // Swup 页面切换后重新初始化
  function registerSwupHook() {
    if (window.swup && window.swup.hooks && typeof window.swup.hooks.on === 'function') {
      window.swup.hooks.on('page:view', () => {
        console.log('[TOC] 🔄 Swup 页面切换，重新初始化...');
        setTimeout(initTOCEnhanced, 100);
      });
      console.log('[TOC] ✅ Swup 钩子已注册');
    } else {
      // Swup 还未初始化，延迟注册
      setTimeout(registerSwupHook, 200);
    }
  }

  // 延迟注册，确保 Swup 已完全初始化
  setTimeout(registerSwupHook, 500);

  // 暴露 API
  window.TOCEnhanced = {
    getState: () => TOCState,
    reinit: initTOCEnhanced,
    destroy: () => controller && controller.destroy()
  };

  // 🔥 覆盖旧的 initTocHighlight 函数，避免冲突
  window.initTocHighlight = function() {
    console.log('[TOC] ⚠️ 使用增强版 TOC，忽略旧版 initTocHighlight 调用');
    // 如果增强版未初始化，则初始化
    if (!controller || !controller.extractor) {
      initTOCEnhanced();
    }
  };

  console.log('[TOC] 📦 增强版 TOC 模块已加载');
})();
