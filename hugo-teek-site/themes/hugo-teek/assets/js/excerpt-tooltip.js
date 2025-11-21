/**
 * 文章卡片描述 Tooltip
 * 当描述被截断时，鼠标悬浮显示完整内容
 */

(function() {
  'use strict';

  // 初始化函数
  function initExcerptTooltips() {
    // 获取所有带有完整描述的摘要元素
    const excerpts = document.querySelectorAll('.card-excerpt-compact[data-full-desc]');

    console.log('[Excerpt Tooltip] 找到', excerpts.length, '个描述元素');

    excerpts.forEach((excerpt, index) => {
      const fullDesc = excerpt.getAttribute('data-full-desc');
      const truncatedText = excerpt.textContent.trim();

      // 只有在描述被截断时才添加 tooltip
      if (fullDesc && fullDesc.trim() !== truncatedText) {
        console.log('[Excerpt Tooltip] 初始化 tooltip #' + (index + 1), {
          truncated: truncatedText,
          full: fullDesc
        });
        setupTooltip(excerpt, fullDesc);
      }
    });
  }

  // 设置单个 tooltip
  function setupTooltip(excerptElement, fullDesc) {
    const wrapper = excerptElement.closest('.card-excerpt-wrapper');
    if (!wrapper) {
      console.warn('[Excerpt Tooltip] 找不到 wrapper 元素');
      return;
    }

    const tooltip = wrapper.querySelector('.excerpt-tooltip');
    if (!tooltip) {
      console.warn('[Excerpt Tooltip] 找不到 tooltip 元素');
      return;
    }

    console.log('[Excerpt Tooltip] 成功设置 tooltip');

    let hideTimeout = null;

    // 鼠标移入整个 wrapper 容器
    wrapper.addEventListener('mouseenter', function(e) {
      clearTimeout(hideTimeout);
      showTooltip(excerptElement, tooltip, fullDesc);
    });

    // 鼠标移出整个 wrapper 容器
    wrapper.addEventListener('mouseleave', function(e) {
      // 延迟隐藏，给用户时间移动到 tooltip 上
      hideTimeout = setTimeout(() => {
        if (!tooltip.matches(':hover')) {
          hideTooltip(tooltip);
        }
      }, 100);
    });

    // 鼠标移入 tooltip
    tooltip.addEventListener('mouseenter', function() {
      clearTimeout(hideTimeout);
    });

    // 鼠标移出 tooltip
    tooltip.addEventListener('mouseleave', function() {
      hideTimeout = setTimeout(() => {
        hideTooltip(tooltip);
      }, 100);
    });

    // 页面滚动时隐藏 tooltip（因为用了 fixed 定位）
    const handleScroll = () => {
      if (tooltip.classList.contains('show')) {
        hideTooltip(tooltip);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
  }

  // 显示 tooltip
  function showTooltip(excerptElement, tooltip, fullDesc) {
    console.log('[Excerpt Tooltip] 显示 tooltip:', fullDesc.substring(0, 50) + '...');

    // 设置内容
    tooltip.textContent = fullDesc;

    // 获取描述元素的位置（相对于视口）
    const rect = excerptElement.getBoundingClientRect();
    const spaceAbove = rect.top;
    const spaceBelow = window.innerHeight - rect.bottom;

    console.log('[Excerpt Tooltip] 空间检查:', {
      spaceAbove,
      spaceBelow,
      rectTop: rect.top,
      rectBottom: rect.bottom
    });

    // 计算 tooltip 位置
    let top;
    let isBelow = false;

    // 如果上方空间不足 200px，显示在下方
    if (spaceAbove < 200 && spaceBelow > spaceAbove) {
      // 显示在描述下方
      top = rect.bottom + 12;
      isBelow = true;
      tooltip.classList.add('position-below');
      console.log('[Excerpt Tooltip] 显示在下方, top:', top);
    } else {
      // 显示在描述上方
      // 先显示 tooltip 以获取其高度
      tooltip.style.opacity = '0';
      tooltip.style.visibility = 'visible';
      const tooltipHeight = tooltip.offsetHeight;
      tooltip.style.opacity = '';
      tooltip.style.visibility = '';

      top = rect.top - tooltipHeight - 12;
      tooltip.classList.remove('position-below');
      console.log('[Excerpt Tooltip] 显示在上方, top:', top, 'height:', tooltipHeight);
    }

    // 设置 tooltip 的位置
    tooltip.style.top = top + 'px';
    tooltip.style.left = (rect.left + rect.width / 2) + 'px';

    // 显示 tooltip
    requestAnimationFrame(() => {
      tooltip.classList.add('show');
      console.log('[Excerpt Tooltip] 已添加 show 类, 最终位置:', tooltip.style.top, tooltip.style.left);
    });
  }

  // 隐藏 tooltip
  function hideTooltip(tooltip) {
    tooltip.classList.remove('show');
  }

  // 页面加载完成后初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initExcerptTooltips);
  } else {
    initExcerptTooltips();
  }

  // 支持动态加载的内容（如分页加载）
  // 监听自定义事件，在内容更新后重新初始化
  document.addEventListener('articlesLoaded', initExcerptTooltips);

  // 暴露到全局供其他脚本调用
  window.initExcerptTooltips = initExcerptTooltips;

})();
