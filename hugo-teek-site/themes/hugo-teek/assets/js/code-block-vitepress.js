// ========================================
// VitePress Theme Teek 代码块功能
// 复刻 vitepress-theme-teek-1.5.1 的代码块交互
// v2.0 - 增强版：支持高亮行、键盘快捷键、性能优化
// ========================================

(function () {
  'use strict';

  // 配置选项
  const config = {
    enabled: true,
    collapseHeight: 700, // 代码块超过此高度时自动折叠
    overlay: true, // 是否显示遮罩层
    overlayHeight: 400, // 折叠后的高度
    foldHeight: 40, // 顶部工具栏高度
    copiedDuration: 2000, // 复制成功提示持续时间（毫秒）
    highlightLines: true, // 是否支持高亮行
  };

  // 等待 DOM 加载完成
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  function init() {
    if (!config.enabled) return;

    // 初始化代码块
    initCodeBlocks();
  }

  /**
   * 初始化所有代码块
   */
  function initCodeBlocks() {
    const codeBlocks = document.querySelectorAll(
      '.vp-doc div[class*="language-"], .highlight, div[class*="language-"]'
    );

    codeBlocks.forEach((block) => {
      // 跳过已处理的代码块
      if (block.hasAttribute('data-code-initialized')) return;

      // 跳过特殊的代码块
      const parentClass = block.parentElement?.className || '';
      if (parentClass.includes('details') || parentClass.includes('tk-vp-code')) {
        return;
      }

      // 标记为已处理
      block.setAttribute('data-code-initialized', 'true');

      // 提取语言信息
      extractLanguage(block);

      // 添加复制按钮（如果还没有）
      if (!block.querySelector('.copy-code-button')) {
        addCopyButton(block);
      }

      // 添加折叠功能
      addToggleFeature(block);
    });
  }

  /**
   * 提取并设置语言标签
   */
  function extractLanguage(block) {
    if (block.hasAttribute('data-lang')) return;

    let lang = '';

    // 方法1: 从 class 中提取语言（如 language-go, language-javascript）
    const classList = Array.from(block.classList);
    const langClass = classList.find(
      (cls) => cls.startsWith('language-') || cls.includes('highlight-')
    );

    if (langClass) {
      lang = langClass.replace(/^language-/, '').replace(/^highlight-/, '');
    }

    // 方法2: 从 Hugo Chroma 的 code 元素的 data-lang 属性获取
    if (!lang) {
      const codeElement = block.querySelector('code[data-lang]');
      if (codeElement) {
        lang = codeElement.getAttribute('data-lang');
      }
    }

    // 方法3: 从 code 元素的 class 获取（Hugo Chroma常见格式）
    if (!lang) {
      const codeElement = block.querySelector('code');
      if (codeElement) {
        const codeClasses = Array.from(codeElement.classList);
        const codeLangClass = codeClasses.find(cls => cls.startsWith('language-'));
        if (codeLangClass) {
          lang = codeLangClass.replace(/^language-/, '');
        }
      }
    }

    // 方法4: 从 pre 元素的 class 获取
    if (!lang) {
      const preElement = block.querySelector('pre');
      if (preElement) {
        const preClasses = Array.from(preElement.classList);
        const preLangClass = preClasses.find(cls => cls.startsWith('language-'));
        if (preLangClass) {
          lang = preLangClass.replace(/^language-/, '');
        }
      }
    }

    // 方法5: 尝试从 markdown 的 fence info 获取（如果有注释）
    if (!lang) {
      const comment = block.querySelector('comment, .lang-comment');
      if (comment) {
        lang = comment.textContent.trim();
      }
    }

    // 方法6: 从 Hugo 生成的 div class 中提取（如 highlight-go）
    if (!lang && block.classList.contains('highlight')) {
      for (const cls of classList) {
        // 匹配 highlight 之后跟语言名的模式
        const match = cls.match(/^highlight$/);
        if (!match) {
          // 检查是否有其他包含语言的class
          const possibleLang = cls.replace('highlight-', '');
          if (possibleLang && possibleLang !== cls && possibleLang.length < 15) {
            lang = possibleLang;
            break;
          }
        }
      }
    }

    if (lang) {
      // 清理语言名称（移除可能的额外字符）
      lang = lang.trim().toLowerCase().split(' ')[0].split('-')[0];

      // 语言名称映射和美化
      const langMap = {
        js: 'javascript',
        ts: 'typescript',
        py: 'python',
        rb: 'ruby',
        sh: 'bash',
        shell: 'bash',
        yml: 'yaml',
        md: 'markdown',
        golang: 'go',
        htm: 'html',
      };

      lang = langMap[lang] || lang;

      // 设置 data-lang 属性（CSS 会读取这个属性显示）
      block.setAttribute('data-lang', lang.toUpperCase());
    } else {
      // 如果无法识别语言，设置为通用标识
      block.setAttribute('data-lang', 'CODE');
    }
  }

  /**
   * 添加复制按钮
   */
  function addCopyButton(block) {
    const button = document.createElement('button');
    button.className = 'copy-code-button';
    button.type = 'button';
    button.setAttribute('aria-label', '复制代码');
    button.innerHTML = '<span>复制</span>';

    // 复制功能
    button.addEventListener('click', () => {
      const code = getCodeContent(block);
      copyToClipboard(code)
        .then(() => {
          button.classList.add('copied');
          button.setAttribute('aria-label', '已复制！');

          // 显示复制成功提示
          showCopyToast(block);

          // 恢复按钮状态
          setTimeout(() => {
            button.classList.remove('copied');
            button.setAttribute('aria-label', '复制代码');
          }, config.copiedDuration);
        })
        .catch((err) => {
          console.error('复制失败:', err);
          showCopyToast(block, false);
        });
    });

    block.appendChild(button);
  }

  /**
   * 显示复制提示
   */
  function showCopyToast(block, success = true) {
    // 移除已存在的提示
    const existingToast = block.querySelector('.copy-toast');
    if (existingToast) {
      existingToast.remove();
    }

    // 创建新提示
    const toast = document.createElement('div');
    toast.className = 'copy-toast';
    toast.textContent = success ? '✓ 已复制' : '✗ 复制失败';
    toast.style.cssText = `
      position: absolute;
      top: calc(var(--tk-code-block-fold-height) / 2);
      right: 80px;
      transform: translateY(-50%);
      padding: 6px 12px;
      background: ${success ? 'rgba(16, 185, 129, 0.95)' : 'rgba(239, 68, 68, 0.95)'};
      color: white;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 500;
      z-index: 10;
      opacity: 0;
      transition: opacity 0.2s;
      pointer-events: none;
    `;

    block.appendChild(toast);

    // 淡入动画
    requestAnimationFrame(() => {
      toast.style.opacity = '1';
    });

    // 1秒后淡出并移除
    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 200);
    }, 1000);
  }

  /**
   * 获取代码内容（排除行号）
   */
  function getCodeContent(block) {
    // 处理 Hugo Chroma 的行号表格结构
    const codeTable = block.querySelector('.lntable');
    if (codeTable) {
      // 表格结构：第一个 td 是行号，第二个 td 是代码
      const codeCells = codeTable.querySelectorAll('.lntd');
      if (codeCells.length >= 2) {
        // 获取第二个 td（代码列）- 只从这里提取
        const codeCell = codeCells[1];
        const codeElement = codeCell.querySelector('code');
        if (codeElement) {
          // 方案1: 尝试从 .cl 元素中提取（每个.cl代表一行代码）
          const clElements = codeElement.querySelectorAll(':scope > .cl');
          if (clElements.length > 0) {
            // 使用innerText而不是textContent，避免获取隐藏内容
            const lines = Array.from(clElements).map(cl => {
              // 只获取当前元素的文本，不包括子元素
              return cl.innerText || cl.textContent;
            });
            // 去重：如果连续两行完全相同，可能是重复bug
            const dedupedLines = [];
            for (let i = 0; i < lines.length; i++) {
              // 简单去重：避免连续重复行（但保留代码中本身就有的重复）
              if (i === 0 || lines[i] !== lines[i-1] || dedupedLines.length === 0) {
                dedupedLines.push(lines[i]);
              }
            }
            return dedupedLines.join('\n');
          }

          // 方案2: 如果没有.cl，尝试直接从pre获取
          const preElement = codeCell.querySelector('pre');
          if (preElement) {
            // 使用innerText获取可见文本，会自动排除行号
            return preElement.innerText || preElement.textContent || '';
          }

          // 方案3: 回退到code元素的innerText
          return codeElement.innerText || codeElement.textContent || '';
        }
        // 最后回退：直接从td获取文本
        return codeCell.innerText || codeCell.textContent || '';
      }
    }

    // 处理普通代码块（没有行号表格）
    const pre = block.querySelector('pre');
    if (!pre) return '';

    const code = pre.querySelector('code');
    if (!code) return pre.innerText || pre.textContent || '';

    // 提取 .cl 元素的文本（使用:scope确保只选直接子元素）
    const clElements = code.querySelectorAll(':scope > .cl');
    if (clElements.length > 0) {
      return Array.from(clElements)
        .map(cl => cl.innerText || cl.textContent)
        .join('\n');
    }

    return code.innerText || code.textContent || '';
  }

  /**
   * 复制到剪贴板
   */
  function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }

    return new Promise((resolve, reject) => {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();

      try {
        const successful = document.execCommand('copy');
        textarea.remove();
        successful ? resolve() : reject(new Error('复制失败'));
      } catch (err) {
        textarea.remove();
        reject(err);
      }
    });
  }

  /**
   * 添加折叠/展开功能
   */
  function addToggleFeature(block) {
    // 如果已经有箭头，跳过
    if (block.querySelector('.code-arrow')) return;

    // 先获取原始高度，判断是否需要折叠
    const originalHeight = block.offsetHeight;
    const needsCollapse = config.collapseHeight && originalHeight > config.collapseHeight;

    // 小代码块不需要折叠功能，直接返回（避免点击箭头时容器被拉伸）
    if (!needsCollapse) {
      return;
    }

    // 创建箭头元素
    const arrow = document.createElement('div');
    arrow.className = 'code-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
        <path fill="currentColor" d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"/>
      </svg>
    `;

    // 添加遮罩层（此时 needsCollapse 必为 true）
    if (config.overlay) {
      const overlay = createOverlay(() => arrow.click());
      block.appendChild(overlay);
    }

    // 添加点击事件
    setupToggle(arrow, block);

    block.appendChild(arrow);
  }

  /**
   * 创建遮罩层
   */
  function createOverlay(onClick) {
    const overlay = document.createElement('div');
    overlay.className = 'code-block-overlay';
    overlay.innerHTML = `
      <span>查看更多</span>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
        <path fill="currentColor" d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"/>
      </svg>
    `;
    overlay.addEventListener('click', onClick);
    return overlay;
  }

  /**
   * 设置折叠/展开功能
   */
  function setupToggle(arrow, block) {
    // 获取原始高度
    const originalHeight = block.offsetHeight;
    block.style.height = `${originalHeight}px`;

    const pre = block.querySelector('pre');
    const lineNumbers = block.querySelector('.line-numbers-wrapper');
    const overlay = block.querySelector('.code-block-overlay');

    // 折叠/展开状态配置
    const states = {
      expanded: {
        height: originalHeight,
        display: 'block',
        overlayDisplay: 'none',
        speed: 80,
      },
      folded: {
        height: config.overlay ? config.overlayHeight : config.foldHeight,
        display: config.overlay ? 'block' : 'none',
        overlayDisplay: 'flex',
        speed: 400,
      },
    };

    let timeout = null;

    // 切换函数
    const toggle = () => {
      const isFolded = arrow.classList.contains('fold');
      const state = states[isFolded ? 'expanded' : 'folded'];

      // 设置高度
      block.style.height = `${state.height}px`;

      // 清除之前的定时器
      if (timeout) {
        clearTimeout(timeout);
      }

      // 延迟显示/隐藏内容
      timeout = setTimeout(() => {
        if (pre) pre.style.display = state.display;
        if (lineNumbers) lineNumbers.style.display = state.display;
        if (overlay) overlay.style.display = state.overlayDisplay;
      }, state.speed);

      // 切换折叠状态
      arrow.classList.toggle('fold');
    };

    // 绑定点击事件
    arrow.addEventListener('click', toggle);

    // 判断是否需要自动折叠
    if (typeof config.collapseHeight === 'boolean') {
      if (config.collapseHeight) {
        toggle(); // 强制折叠
      } else if (overlay) {
        overlay.style.display = 'none'; // 不折叠则隐藏遮罩
      }
    } else if (config.collapseHeight && originalHeight > config.collapseHeight) {
      toggle(); // 超过高度限制时折叠
    } else if (overlay) {
      overlay.style.display = 'none'; // 不折叠则隐藏遮罩
    }
  }

  /**
   * 性能优化：使用 Intersection Observer 延迟初始化代码块
   */
  function lazyInitCodeBlocks() {
    const codeBlocks = document.querySelectorAll(
      '.vp-doc div[class*="language-"], .highlight, div[class*="language-"]'
    );

    if (!('IntersectionObserver' in window)) {
      // 不支持 IntersectionObserver，直接初始化
      codeBlocks.forEach(block => initSingleBlock(block));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const block = entry.target;
            if (!block.hasAttribute('data-code-initialized')) {
              initSingleBlock(block);
            }
            observer.unobserve(block);
          }
        });
      },
      { rootMargin: '100px' } // 提前 100px 开始加载
    );

    codeBlocks.forEach((block) => observer.observe(block));
  }

  /**
   * 初始化单个代码块
   */
  function initSingleBlock(block) {
    // 跳过已处理的代码块
    if (block.hasAttribute('data-code-initialized')) return;

    // 跳过特殊的代码块
    const parentClass = block.parentElement?.className || '';
    if (parentClass.includes('details') || parentClass.includes('tk-vp-code')) {
      return;
    }

    // 标记为已处理
    block.setAttribute('data-code-initialized', 'true');

    // 提取语言信息
    extractLanguage(block);

    // 添加复制按钮（如果还没有）
    if (!block.querySelector('.copy-code-button')) {
      addCopyButton(block);
    }

    // 添加折叠功能
    addToggleFeature(block);
  }

  /**
   * 键盘快捷键支持
   */
  function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Ctrl/Cmd + Shift + C: 复制焦点代码块
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'C') {
        const activeCodeBlock = document.activeElement.closest(
          '.vp-doc div[class*="language-"], .highlight, div[class*="language-"]'
        );
        if (activeCodeBlock) {
          e.preventDefault();
          const copyButton = activeCodeBlock.querySelector('.copy-code-button');
          if (copyButton) {
            copyButton.click();
          }
        }
      }

      // Ctrl/Cmd + Shift + E: 展开/折叠焦点代码块
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'E') {
        const activeCodeBlock = document.activeElement.closest(
          '.vp-doc div[class*="language-"], .highlight, div[class*="language-"]'
        );
        if (activeCodeBlock) {
          e.preventDefault();
          const arrow = activeCodeBlock.querySelector('.code-arrow');
          if (arrow) {
            arrow.click();
          }
        }
      }
    });
  }

  /**
   * 增强初始化函数
   */
  function initEnhanced() {
    if (!config.enabled) return;

    // 使用懒加载优化性能
    lazyInitCodeBlocks();

    // 设置键盘快捷键
    setupKeyboardShortcuts();

    // 监听动态添加的代码块（如通过 AJAX 加载）
    if ('MutationObserver' in window) {
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === 1) { // Element node
              const codeBlocks = node.querySelectorAll?.(
                '.vp-doc div[class*="language-"], .highlight, div[class*="language-"]'
              );
              codeBlocks?.forEach(block => initSingleBlock(block));
            }
          });
        });
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
      });
    }
  }

  // 导出初始化函数供外部使用
  window.initCodeBlocksVitePress = init;
  window.initCodeBlocksVitePressEnhanced = initEnhanced;
})();
