(function () {
  document.addEventListener('DOMContentLoaded', function () {
    initShareButton();
    initSidebarToggle();
    initSidebarGlobalToggle();
    initTocHighlight();
    // initSidebarMarker();  // 暂时禁用，调试中
  });

  window.initShareButton = initShareButton;
  window.initSidebarToggle = initSidebarToggle;
  window.initSidebarGlobalToggle = initSidebarGlobalToggle;
  window.initTocHighlight = initTocHighlight;

  function initShareButton() {
    const shareBtn = document.querySelector('[data-doc-share]');
    if (!shareBtn) return;

    const shareText = shareBtn.getAttribute('data-share-text') || '分享 / 复制链接';
    const copiedText = shareBtn.getAttribute('data-copied-text') || '链接已复制';

    shareBtn.addEventListener('click', function () {
      const url = window.location.href;
      const title = document.title;

      const onSuccess = (message) => {
        shareBtn.classList.add('copied');
        shareBtn.setAttribute('aria-label', copiedText);
        setTimeout(() => {
          shareBtn.classList.remove('copied');
          shareBtn.setAttribute('aria-label', shareText);
        }, 1800);
        showToast(message || copiedText, 'success');
      };

      const onError = (err) => {
        console.error('分享失败:', err);
        showToast('分享失败，请稍后再试。', 'error');
      };

      if (navigator.share) {
        navigator.share({ title, url })
          .then(() => onSuccess('分享成功！'))
          .catch((error) => {
            if (error.name === 'AbortError') {
              return;
            }
            copyToClipboard(url).then(() => onSuccess()).catch(onError);
          });
      } else {
        copyToClipboard(url).then(() => onSuccess()).catch(onError);
      }
    });
  }

  function initSidebarToggle() {
    const items = document.querySelectorAll('.VPSidebarItem.collapsible > .item');
    if (!items.length) return;

    // 防抖函数
    const debounce = (func, wait) => {
      let timeout;
      return function executedFunction(...args) {
        const later = () => {
          clearTimeout(timeout);
          func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
      };
    };

    // 递归计算实际高度（使用 scrollHeight 获取真实高度）
    const calculateActualHeight = (element) => {
      // 使用 scrollHeight 直接获取，避免临时修改样式
      return element.scrollHeight;
    };

    // 更新元素的最大高度
    const updateMaxHeight = (parent, children) => {
      if (parent.classList.contains('expanded')) {
        // 使用一个足够大的值来避免计算
        children.style.maxHeight = '9999px';
      } else {
        children.style.maxHeight = '0';
      }
    };

    // 向上级联更新所有父级的高度
    const updateParentMaxHeight = (element) => {
      let current = element.parentElement;
      while (current) {
        if (current.classList.contains('VPSidebarItem') && current.classList.contains('expanded')) {
          const itemsContainer = current.querySelector('.items');
          if (itemsContainer) {
            // 使用一个足够大的值
            itemsContainer.style.maxHeight = '9999px';
          }
        }
        current = current.parentElement;
      }
    };

    // 滚动到当前激活项
    const scrollToActiveItem = () => {
      const activeItem = document.querySelector('.VPSidebarItem.is-active');
      if (activeItem) {
        const sidebar = document.querySelector('.VPSidebar');
        if (sidebar) {
          const itemTop = activeItem.offsetTop;
          const sidebarHeight = sidebar.clientHeight;
          const scrollTop = sidebar.scrollTop;

          // 如果激活项不在可视区域内，平滑滚动到该位置
          if (itemTop < scrollTop || itemTop > scrollTop + sidebarHeight - 100) {
            sidebar.scrollTo({
              top: Math.max(0, itemTop - sidebarHeight / 2),
              behavior: 'smooth'
            });
          }
        }
      }
    };

    items.forEach((item) => {
      // 防止重复初始化（Swup替换侧边栏后会重新调用此函数）
      if (item.dataset.sidebarToggleInitialized) {
        return;
      }
      item.dataset.sidebarToggleInitialized = 'true';

      const parent = item.parentElement;
      const children = parent.querySelector('.items');
      if (!children) return;

      // 初始化高度和 aria 属性
      const isExpanded = parent.classList.contains('expanded');
      updateMaxHeight(parent, children);
      item.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');

      // 确保初始状态正确
      if (!isExpanded && !parent.classList.contains('collapsed')) {
        parent.classList.add('collapsed');
      }

      const toggle = () => {
        const wasExpanded = parent.classList.contains('expanded');
        const expanded = parent.classList.toggle('expanded');
        parent.classList.toggle('collapsed', !expanded);
        item.setAttribute('aria-expanded', expanded ? 'true' : 'false');

        // 使用requestAnimationFrame确保平滑动画
        requestAnimationFrame(() => {
          updateMaxHeight(parent, children);
          // 级联更新所有父级的高度
          updateParentMaxHeight(parent);
        });

        // 保存展开状态到localStorage
        const sectionTitle = item.querySelector('.text')?.textContent?.trim();
        if (sectionTitle) {
          try {
            const expandedSections = JSON.parse(localStorage.getItem('sidebar-expanded') || '{}');
            expandedSections[sectionTitle] = expanded;
            localStorage.setItem('sidebar-expanded', JSON.stringify(expandedSections));
          } catch (e) {
            console.warn('无法保存侧边栏状态:', e);
          }
        }
      };

      // 恢复保存的展开状态
      const sectionTitle = item.querySelector('.text')?.textContent?.trim();
      if (sectionTitle) {
        try {
          const expandedSections = JSON.parse(localStorage.getItem('sidebar-expanded') || '{}');
          if (expandedSections[sectionTitle] && !parent.classList.contains('has-active')) {
            parent.classList.add('expanded');
            parent.classList.remove('collapsed');
            updateMaxHeight(parent, children);
            // 恢复状态时也要级联更新父级
            updateParentMaxHeight(parent);
          }
        } catch (e) {
          console.warn('无法恢复侧边栏状态:', e);
        }
      }

      item.addEventListener('click', (event) => {
        if (event.target.closest('a')) {
          return;
        }
        toggle();
      });

      item.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          toggle();
        }
      });
    });

    // 窗口大小改变时重新计算高度（包括级联更新）
    window.addEventListener('resize', debounce(() => {
      items.forEach((item) => {
        const parent = item.parentElement;
        const children = parent.querySelector('.items');
        if (children && parent.classList.contains('expanded')) {
          updateMaxHeight(parent, children);
          updateParentMaxHeight(parent);
        }
      });
    }, 150));

    // 页面加载后，对所有展开项进行一次高度更新（从下往上）
    setTimeout(() => {
      // 先收集所有展开的项目
      const expandedItems = Array.from(document.querySelectorAll('.VPSidebarItem.collapsible.expanded'));

      // 按层级从深到浅排序（深层的先更新）
      expandedItems.sort((a, b) => {
        const getDepth = (element) => {
          let depth = 0;
          let current = element;
          while (current) {
            if (current.classList && current.classList.contains('VPSidebarItem')) {
              depth++;
            }
            current = current.parentElement;
          }
          return depth;
        };
        return getDepth(b) - getDepth(a);
      });

      // 更新所有展开项的高度
      expandedItems.forEach((parent) => {
        const children = parent.querySelector('.items');
        if (children) {
          updateMaxHeight(parent, children);
        }
      });

      // 滚动到当前激活项
      scrollToActiveItem();
    }, 150);
  }

  function initSidebarGlobalToggle() {
    const toggleBtn = document.getElementById('sidebar-toggle');
    if (!toggleBtn) return;

    const body = document.body;

    // 不再从 localStorage 恢复折叠状态，默认始终展开
    // 确保移除可能存在的折叠类
    body.classList.remove('sidebar-collapsed');

    // 点击折叠/展开（临时效果，刷新后恢复展开）
    toggleBtn.addEventListener('click', () => {
      // 只切换类，不保存到 localStorage
      body.classList.toggle('sidebar-collapsed');

      // 添加动画提示
      toggleBtn.classList.add('active');
      setTimeout(() => toggleBtn.classList.remove('active'), 300);
    });

    // 键盘快捷键：Ctrl+B 或 Cmd+B 切换侧边栏
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
        e.preventDefault();
        toggleBtn.click();
      }
    });

    console.log('[Sidebar] Global toggle initialized (always expanded on refresh)');
  }

  function initTocHighlight() {
    const toc = document.querySelector('.VPDocAsideOutline');
    if (!toc) return;

    const links = toc.querySelectorAll('.outline-link');
    if (!links.length) return;

    const scrollContainer = toc.querySelector('[data-outline-scroll]');
    const marker = toc.querySelector('.outline-marker');

    const linkMap = new Map();
    links.forEach((link) => {
      const hash = decodeURIComponent(link.getAttribute('href') || '').replace(/^#/, '');
      if (!hash) return;
      const heading = document.getElementById(hash);
      if (heading) {
        linkMap.set(heading, link);
      }
    });

    if (!linkMap.size) return;

    const scrollTarget = scrollContainer || toc;
    let activeLink = null;

    const updateMarker = (link) => {
      if (!marker) return;

      if (!link) {
        marker.classList.remove('visible');
        marker.style.top = '32px';
        marker.style.opacity = '0';
        return;
      }

      marker.style.top = link.offsetTop + 39 + 'px';
      marker.style.opacity = '1';
      marker.classList.add('visible');
    };

    const setActive = (link, options = {}) => {
      const shouldScroll = options.scrollIntoView !== false;

      if (activeLink === link) {
        updateMarker(link);
        return;
      }

      links.forEach((node) => node.classList.remove('active'));
      if (link) {
        activeLink = link;
        link.classList.add('active');

        // 改进的自动滚动逻辑
        if (shouldScroll) {
          // 查找实际的滚动容器 - .aside-container 才是真正滚动的容器
          const scrollContainer = document.querySelector('.aside .aside-container');

          console.log('[TOC] 滚动检测:', {
            找到滚动容器: !!scrollContainer,
            容器类名: scrollContainer?.className,
            scrollHeight: scrollContainer?.scrollHeight,
            clientHeight: scrollContainer?.clientHeight,
            当前scrollTop: scrollContainer?.scrollTop
          });

          if (scrollContainer) {
            const isScrollable = scrollContainer.scrollHeight > scrollContainer.clientHeight + 8;

            console.log('[TOC] 可滚动性:', {
              可以滚动: isScrollable,
              内容高度: scrollContainer.scrollHeight,
              容器高度: scrollContainer.clientHeight,
              差值: scrollContainer.scrollHeight - scrollContainer.clientHeight
            });

            if (isScrollable) {
              // 计算链接在滚动容器中的位置
              const containerRect = scrollContainer.getBoundingClientRect();
              const linkRect = link.getBoundingClientRect();

              // 链接在视口中的绝对位置 - 容器在视口中的绝对位置 + 当前滚动偏移
              const linkRelativeTop = linkRect.top - containerRect.top + scrollContainer.scrollTop;
              const containerHeight = scrollContainer.clientHeight;
              const currentScrollTop = scrollContainer.scrollTop;

              // 检查链接是否在可见区域的中间部分（25%-75%）
              const visibleTop = currentScrollTop;
              const visibleBottom = currentScrollTop + containerHeight;
              const targetTop = visibleTop + containerHeight * 0.25;
              const targetBottom = visibleTop + containerHeight * 0.75;

              const needScroll = linkRelativeTop < targetTop || linkRelativeTop > targetBottom;

              console.log('[TOC] 位置检查:', {
                链接文本: link.textContent?.trim(),
                链接相对位置: linkRelativeTop,
                可见区域顶部: visibleTop,
                可见区域底部: visibleBottom,
                目标区域上限: targetTop,
                目标区域下限: targetBottom,
                需要滚动: needScroll
              });

              if (needScroll) {
                // 计算目标滚动位置：让链接出现在容器的 35% 位置
                const targetScrollTop = Math.max(0, linkRelativeTop - containerHeight * 0.35);

                console.log('[TOC] 🚀 执行滚动!', {
                  从: currentScrollTop,
                  到: targetScrollTop,
                  链接: link.textContent?.trim()
                });

                scrollContainer.scrollTo({
                  top: targetScrollTop,
                  behavior: 'smooth'
                });

                setTimeout(() => updateMarker(link), 250);
                return;
              }
            } else {
              console.log('[TOC] ⚠️ 内容不够长，无需滚动');
            }
          } else {
            console.warn('[TOC] ❌ 未找到 [data-outline-scroll] 容器');
          }
        }

        updateMarker(link);
      } else {
        activeLink = null;
        updateMarker(null);
      }
    };

    let activeHeading = null;

    const observer = new IntersectionObserver((entries) => {
      // 收集所有可见的标题
      const visibleHeadings = [];

      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          visibleHeadings.push({
            heading: entry.target,
            top: entry.boundingClientRect.top
          });
        }
      });

      // 如果有可见标题，选择最靠近顶部的那个
      if (visibleHeadings.length > 0) {
        visibleHeadings.sort((a, b) => a.top - b.top);
        const topHeading = visibleHeadings[0].heading;

        if (topHeading !== activeHeading) {
          activeHeading = topHeading;
          const link = linkMap.get(topHeading);
          if (link) {
            setActive(link);
          }
        }
      }
    }, {
      rootMargin: '-80px 0px -66% 0px',
      threshold: [0, 0.5, 1]
    });

    linkMap.forEach((_, heading) => observer.observe(heading));

    // 滚动时手动检测最近的标题（防抖优化）
    let scrollTimeout;
    const updateActiveOnScroll = () => {
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        const headings = Array.from(linkMap.keys());
        let closestHeading = null;
        let closestDistance = Infinity;

        headings.forEach((heading) => {
          const rect = heading.getBoundingClientRect();
          // 计算标题到导航栏下方的距离（80px 是导航栏高度 + 偏移）
          const distance = Math.abs(rect.top - 80);

          if (rect.top < window.innerHeight && rect.top > -rect.height) {
            // 标题在视口内
            if (distance < closestDistance) {
              closestDistance = distance;
              closestHeading = heading;
            }
          }
        });

        if (closestHeading && closestHeading !== activeHeading) {
          activeHeading = closestHeading;
          const link = linkMap.get(closestHeading);
          if (link) {
            setActive(link);
          }
        }
      }, 50);
    };

    window.addEventListener('scroll', updateActiveOnScroll, { passive: true });

    const syncMarker = () => {
      if (activeLink) {
        updateMarker(activeLink);
      }
    };

    if (scrollContainer) {
      scrollContainer.addEventListener('scroll', syncMarker, { passive: true });
    }

    window.addEventListener('resize', syncMarker, { passive: true });

    links.forEach((link) => {
      // 防止重复绑定：检查是否已经绑定过
      if (link.hasAttribute('data-toc-initialized')) {
        return;
      }
      link.setAttribute('data-toc-initialized', 'true');

      link.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation(); // 阻止事件冒泡

        const hash = decodeURIComponent(link.getAttribute('href') || '').replace(/^#/, '');
        if (!hash) return;
        const heading = document.getElementById(hash);
        if (heading) {
          // 计算导航栏高度和额外偏移量
          const navHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--vp-nav-height')) || 64;
          const layoutTopHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--vp-layout-top-height')) || 0;
          const offset = navHeight + layoutTopHeight + 120; // 额外120px间距，确保标题有足够呼吸空间

          const targetPosition = heading.getBoundingClientRect().top + window.pageYOffset - offset;

          window.scrollTo({
            top: targetPosition,
            behavior: 'smooth'
          });

          history.replaceState(null, '', `#${hash}`);
          setActive(link);
        }
      }, { passive: false }); // 明确设置为非被动模式，确保可以preventDefault
    });

    // Initialize on page load - check current hash or first visible heading
    setTimeout(() => {
      const currentHash = location.hash.replace(/^#/, '');
      if (currentHash) {
        const currentLink = toc.querySelector(`a[href="#${currentHash}"]`);
        if (currentLink) {
          setActive(currentLink, { scrollIntoView: false });
          return;
        }
      }
      // If no hash, activate first link
      if (links.length > 0) {
        setActive(links[0], { scrollIntoView: false });
      }
    }, 100);
  }

  function initSidebarMarker() {
    const sidebar = document.querySelector('.VPSidebar');
    if (!sidebar) return;

    const marker = sidebar.querySelector('.sidebar-marker');
    if (!marker) return;

    const updateMarker = (activeLink) => {
      if (!activeLink) {
        marker.classList.remove('visible');
        marker.style.top = '32px';
        marker.style.opacity = '0';
        return;
      }

      marker.style.top = activeLink.offsetTop + 'px';
      marker.style.opacity = '1';
      marker.classList.add('visible');
    };

    // 初始化：查找当前激活的链接
    const activeLink = sidebar.querySelector('.VPSidebarItem.is-active a.link');
    if (activeLink) {
      setTimeout(() => updateMarker(activeLink), 100);
    }

    // 监听折叠/展开事件，重新计算 marker 位置
    const observer = new MutationObserver((mutations) => {
      // 忽略 marker 自身的变化，避免无限循环
      const shouldUpdate = mutations.some(mutation =>
        mutation.target !== marker && !marker.contains(mutation.target)
      );

      if (shouldUpdate) {
        const currentActive = sidebar.querySelector('.VPSidebarItem.is-active a.link');
        if (currentActive) {
          updateMarker(currentActive);
        }
      }
    });

    observer.observe(sidebar, {
      attributes: true,
      subtree: true,
      attributeFilter: ['class', 'style']
    });

    // 窗口大小改变时重新计算
    window.addEventListener('resize', () => {
      const currentActive = sidebar.querySelector('.VPSidebarItem.is-active a.link');
      if (currentActive) {
        updateMarker(currentActive);
      }
    }, { passive: true });
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }

    return new Promise((resolve, reject) => {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      textarea.style.top = '-9999px';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();

      try {
        const successful = document.execCommand('copy');
        textarea.remove();
        if (successful) {
          resolve();
        } else {
          reject(new Error('execCommand 复制失败'));
        }
      } catch (err) {
        textarea.remove();
        reject(err);
      }
    });
  }

  function showToast(message, type) {
    const existingToast = document.querySelector('.docs-toast');
    if (existingToast) {
      existingToast.remove();
    }

    const toast = document.createElement('div');
    toast.className = `docs-toast docs-toast--${type || 'info'}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.add('docs-toast--show');
    });

    setTimeout(() => {
      toast.classList.remove('docs-toast--show');
      setTimeout(() => toast.remove(), 280);
    }, 2600);
  }

  // ========================================
  // Swup 页面过渡状态管理
  // ========================================

  // 保存侧边栏状态到 sessionStorage（用于 Swup 页面切换）
  function saveSidebarState() {
    try {
      const expandedItems = [];
      const scrollTop = document.querySelector('.VPSidebar')?.scrollTop || 0;

      document.querySelectorAll('.VPSidebarItem.expanded').forEach(item => {
        const link = item.querySelector('.item .text');
        if (link) {
          expandedItems.push(link.textContent.trim());
        }
      });

      const state = {
        expanded: expandedItems,
        scrollTop: scrollTop,
        timestamp: Date.now()
      };

      sessionStorage.setItem('sidebarSwupState', JSON.stringify(state));
      console.log('[Sidebar] 状态已保存 (Swup):', state);
    } catch (e) {
      console.warn('[Sidebar] 无法保存状态:', e);
    }
  }

  // 恢复侧边栏状态（用于 Swup 页面切换后）
  function restoreSidebarState() {
    try {
      const stateStr = sessionStorage.getItem('sidebarSwupState');
      if (!stateStr) return;

      const state = JSON.parse(stateStr);
      const now = Date.now();

      // 状态有效期 5 分钟
      if (now - state.timestamp > 300000) {
        sessionStorage.removeItem('sidebarSwupState');
        return;
      }

      console.log('[Sidebar] 恢复状态 (Swup):', state);

      // 恢复展开状态
      if (state.expanded && state.expanded.length > 0) {
        state.expanded.forEach(title => {
          const item = Array.from(document.querySelectorAll('.VPSidebarItem.collapsible > .item'))
            .find(el => el.querySelector('.text')?.textContent.trim() === title);

          if (item) {
            const parent = item.parentElement;
            const children = parent.querySelector('.items');

            if (children && !parent.classList.contains('expanded')) {
              parent.classList.add('expanded');
              parent.classList.remove('collapsed');

              // 计算并设置高度
              const height = children.scrollHeight;
              children.style.maxHeight = `${height + 50}px`;
            }
          }
        });
      }

      // 恢复滚动位置
      if (state.scrollTop) {
        const sidebar = document.querySelector('.VPSidebar');
        if (sidebar) {
          // 延迟恢复滚动位置，确保 DOM 已更新
          setTimeout(() => {
            sidebar.scrollTop = state.scrollTop;
          }, 100);
        }
      }
    } catch (e) {
      console.warn('[Sidebar] 无法恢复状态:', e);
    }
  }

  // 在点击折叠/展开时保存状态
  document.addEventListener('click', (e) => {
    if (e.target.closest('.VPSidebarItem.collapsible > .item')) {
      // 延迟保存，确保状态已更新
      setTimeout(saveSidebarState, 100);
    }
  });

  // 页面加载时恢复状态
  document.addEventListener('DOMContentLoaded', () => {
    // 给现有的初始化一些时间完成
    setTimeout(restoreSidebarState, 200);
  });

  // Swup 页面切换后恢复状态
  function registerSwupHooks() {
    if (window.swup && window.swup.hooks) {
      // 避免重复注册
      if (window.swup._docsHooksRegistered) return;
      window.swup._docsHooksRegistered = true;

      window.swup.hooks.on('page:view', () => {
        console.log('[Sidebar] Swup 页面切换，恢复状态');
        // 等待新页面的 DOMContentLoaded
        setTimeout(restoreSidebarState, 300);
      });
      console.log('[Docs] Swup hooks registered');
    }
  }

  // 尝试注册 hooks
  if (window.swup) {
    registerSwupHooks();
  }

  // 如果 Swup 还未初始化，监听 load 事件再次尝试
  window.addEventListener('load', () => {
    registerSwupHooks();
    // 双重保险：如果 swup-init.js 在 load 之后才执行
    if (!window.swup) {
      let checkCount = 0;
      const checkSwup = setInterval(() => {
        checkCount++;
        if (window.swup) {
          registerSwupHooks();
          clearInterval(checkSwup);
        } else if (checkCount > 50) { // 5秒后放弃
          clearInterval(checkSwup);
        }
      }, 100);
    }
  });

  // 导出函数供 swup-init.js 使用
  window.initTocHighlight = initTocHighlight;
  window.initSidebarToggle = initSidebarToggle;
  window.saveSidebarState = saveSidebarState;
  window.restoreSidebarState = restoreSidebarState;
})();
