/**
 * 搜索模态框功能 - Pagefind 版本
 * - Ctrl+K 快捷键打开
 * - Pagefind 本地搜索集成
 * - 搜索历史记录
 * - 键盘导航支持
 */
(function() {
  'use strict';

  const STORAGE_KEY = 'tk-search-history';
  const MAX_HISTORY = 5;
  let pagefind = null;
  let searchTimeout = null;
  let currentSelectedIndex = -1;
  let currentResults = [];

  // DOM 元素
  let modal, overlay, input, contentArea, historySection, historyList;
  let emptyState, resultsSection, resultsList, loadingState, noResultsState;

  // 初始化
  function init() {
    // 等待 DOM 加载
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initDOMElements);
    } else {
      initDOMElements();
    }
  }

  // 初始化 DOM 元素和事件
  async function initDOMElements() {
    modal = document.getElementById('search-modal');
    overlay = document.getElementById('search-overlay');
    input = document.getElementById('search-modal-input');
    contentArea = document.getElementById('search-content');
    historySection = document.getElementById('search-history');
    historyList = document.getElementById('search-history-list');
    emptyState = document.getElementById('search-empty');
    resultsSection = document.getElementById('search-results');
    resultsList = document.getElementById('search-results-list');
    loadingState = document.getElementById('search-loading');
    noResultsState = document.getElementById('search-no-results');

    if (!modal) {
      console.warn('[Search] Required elements not found');
      return;
    }

    // 延迟加载 Pagefind
    try {
      pagefind = await import('/_pagefind/pagefind.js');
      console.log('[Search] Pagefind loaded successfully');
    } catch (err) {
      console.error('[Search] Failed to load Pagefind:', err);
      return;
    }

    // 绑定事件
    bindEvents();

    // 初始化显示历史记录
    loadSearchHistory();

    console.log('[Search] Search modal initialized');
  }

  // 绑定所有事件
  function bindEvents() {
    // Ctrl+K 快捷键
    document.addEventListener('keydown', handleGlobalKeydown);

    // 点击 header 搜索按钮打开模态框
    const headerSearchBtn = document.getElementById('header-search-input');
    if (headerSearchBtn) {
      headerSearchBtn.addEventListener('click', openModal);
    }

    // 点击遮罩关闭
    overlay.addEventListener('click', closeModal);

    // 输入框事件
    input.addEventListener('input', handleInput);
    input.addEventListener('keydown', handleInputKeydown);

    // 阻止模态框内部点击事件冒泡
    const dialog = modal.querySelector('.tk-search-dialog');
    if (dialog) {
      dialog.addEventListener('click', (e) => e.stopPropagation());
    }
  }

  // 全局键盘事件处理
  function handleGlobalKeydown(e) {
    // Ctrl+K 或 Cmd+K 打开搜索
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      openModal();
    }
  }

  // 输入框键盘事件处理
  function handleInputKeydown(e) {
    const key = e.key;

    // ESC 关闭模态框
    if (key === 'Escape') {
      e.preventDefault();
      closeModal();
      return;
    }

    // 有结果时的键盘导航
    if (currentResults.length > 0 || historySection.style.display !== 'none') {
      const items = currentResults.length > 0
        ? resultsList.querySelectorAll('.tk-search-result-item')
        : historyList.querySelectorAll('.tk-search-history-item');

      if (items.length === 0) return;

      // 向下箭头
      if (key === 'ArrowDown') {
        e.preventDefault();
        currentSelectedIndex = Math.min(currentSelectedIndex + 1, items.length - 1);
        updateSelection(items);
      }
      // 向上箭头
      else if (key === 'ArrowUp') {
        e.preventDefault();
        currentSelectedIndex = Math.max(currentSelectedIndex - 1, -1);
        updateSelection(items);
      }
      // 回车键
      else if (key === 'Enter' && currentSelectedIndex >= 0) {
        e.preventDefault();
        const selectedItem = items[currentSelectedIndex];
        if (selectedItem) {
          const link = selectedItem.tagName === 'A' ? selectedItem : selectedItem.querySelector('a');
          if (link) {
            // 如果是历史记录，执行搜索
            if (selectedItem.classList.contains('tk-search-history-item')) {
              const query = selectedItem.dataset.query;
              if (query) {
                input.value = query;
                performSearch(query);
              }
            } else {
              // 如果是搜索结果，跳转
              window.location.href = link.href;
            }
          }
        }
      }
    }
  }

  // 输入事件处理
  function handleInput(e) {
    const query = e.target.value.trim();

    // 清除之前的定时器
    clearTimeout(searchTimeout);

    // 重置选中索引
    currentSelectedIndex = -1;

    // 如果输入为空，显示历史记录
    if (query.length === 0) {
      showHistoryOrEmpty();
      return;
    }

    // 如果输入少于 2 个字符，不搜索
    if (query.length < 2) {
      hideAllStates();
      return;
    }

    // 显示加载状态
    showLoading();

    // 防抖搜索
    searchTimeout = setTimeout(() => {
      performSearch(query);
    }, 300);
  }

  // 执行搜索
  async function performSearch(query) {
    if (!pagefind) {
      console.error('[Search] Pagefind not initialized');
      showError();
      return;
    }

    try {
      const search = await pagefind.search(query);

      if (!search.results || search.results.length === 0) {
        currentResults = [];
        showNoResults();
        return;
      }

      // 获取完整的搜索结果数据
      const results = await Promise.all(
        search.results.slice(0, 10).map(r => r.data())
      );

      currentResults = results;
      showResults(results);

      // 保存搜索历史
      saveSearchHistory(query);
    } catch (err) {
      console.error('[Search] Search error:', err);
      showError();
    }
  }

  // 显示搜索结果
  function showResults(results) {
    hideAllStates();

    resultsList.innerHTML = results.map((result, index) => {
      const title = result.meta?.title || result.url || '无标题';
      const excerpt = result.excerpt || '';
      const url = result.url || '#';

      return `
        <a href="${url}" class="tk-search-result-item" data-index="${index}">
          <div class="tk-search-result-title">${title}</div>
          ${excerpt ? `<div class="tk-search-result-excerpt">${excerpt}</div>` : ''}
        </a>
      `;
    }).join('');

    resultsSection.style.display = 'block';

    // 绑定结果项的鼠标事件
    bindResultItemEvents();
  }

  // 绑定结果项事件
  function bindResultItemEvents() {
    const items = resultsList.querySelectorAll('.tk-search-result-item');
    items.forEach((item, index) => {
      item.addEventListener('mouseenter', () => {
        currentSelectedIndex = index;
        updateSelection(items);
      });
    });
  }

  // 更新选中状态
  function updateSelection(items) {
    items.forEach((item, index) => {
      if (index === currentSelectedIndex) {
        item.classList.add('selected');
        item.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } else {
        item.classList.remove('selected');
      }
    });
  }

  // 加载搜索历史
  function loadSearchHistory() {
    const history = getSearchHistory();

    if (history.length === 0) {
      emptyState.style.display = 'flex';
      historySection.style.display = 'none';
      return;
    }

    historyList.innerHTML = history.map(query => `
      <div class="tk-search-history-item" data-query="${escapeHTML(query)}">
        <svg class="tk-history-icon" width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <span class="tk-history-text">${escapeHTML(query)}</span>
        <button class="tk-history-remove" data-query="${escapeHTML(query)}" title="删除">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </button>
      </div>
    `).join('');

    emptyState.style.display = 'none';
    historySection.style.display = 'block';

    // 绑定历史记录点击事件
    bindHistoryEvents();
  }

  // 绑定历史记录事件
  function bindHistoryEvents() {
    const items = historyList.querySelectorAll('.tk-search-history-item');
    items.forEach((item, index) => {
      // 点击历史记录搜索
      item.addEventListener('click', (e) => {
        if (e.target.closest('.tk-history-remove')) {
          return; // 如果点击的是删除按钮，不触发搜索
        }
        const query = item.dataset.query;
        if (query) {
          input.value = query;
          performSearch(query);
        }
      });

      // 鼠标悬停
      item.addEventListener('mouseenter', () => {
        currentSelectedIndex = index;
        updateSelection(items);
      });

      // 删除按钮
      const removeBtn = item.querySelector('.tk-history-remove');
      if (removeBtn) {
        removeBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const query = removeBtn.dataset.query;
          removeSearchHistory(query);
          loadSearchHistory();
        });
      }
    });
  }

  // 显示历史记录或空状态
  function showHistoryOrEmpty() {
    hideAllStates();
    currentResults = [];
    currentSelectedIndex = -1;
    loadSearchHistory();
  }

  // 显示加载状态
  function showLoading() {
    hideAllStates();
    loadingState.style.display = 'flex';
  }

  // 显示无结果
  function showNoResults() {
    hideAllStates();
    noResultsState.style.display = 'flex';
  }

  // 显示错误
  function showError() {
    hideAllStates();
    noResultsState.style.display = 'flex';
    const text = noResultsState.querySelector('.tk-search-empty-text');
    if (text) {
      text.textContent = '搜索出错，请稍后再试';
    }
  }

  // 隐藏所有状态
  function hideAllStates() {
    emptyState.style.display = 'none';
    historySection.style.display = 'none';
    resultsSection.style.display = 'none';
    loadingState.style.display = 'none';
    noResultsState.style.display = 'none';
  }

  // 打开模态框
  function openModal() {
    if (!modal) return;

    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';

    // 延迟聚焦，确保模态框已显示
    setTimeout(() => {
      if (input) {
        input.focus();
      }
    }, 100);

    // 显示历史记录或空状态
    showHistoryOrEmpty();

    console.log('[Search] Modal opened');
  }

  // 关闭模态框
  function closeModal() {
    if (!modal) return;

    modal.style.display = 'none';
    document.body.style.overflow = '';

    // 清空输入
    if (input) {
      input.value = '';
    }

    // 重置状态
    hideAllStates();
    currentResults = [];
    currentSelectedIndex = -1;

    console.log('[Search] Modal closed');
  }

  // 获取搜索历史
  function getSearchHistory() {
    try {
      const history = localStorage.getItem(STORAGE_KEY);
      return history ? JSON.parse(history) : [];
    } catch (e) {
      console.error('[Search] Failed to load search history:', e);
      return [];
    }
  }

  // 保存搜索历史
  function saveSearchHistory(query) {
    try {
      let history = getSearchHistory();

      // 移除重复项
      history = history.filter(q => q !== query);

      // 添加到开头
      history.unshift(query);

      // 限制数量
      if (history.length > MAX_HISTORY) {
        history = history.slice(0, MAX_HISTORY);
      }

      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch (e) {
      console.error('[Search] Failed to save search history:', e);
    }
  }

  // 删除搜索历史项
  function removeSearchHistory(query) {
    try {
      let history = getSearchHistory();
      history = history.filter(q => q !== query);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch (e) {
      console.error('[Search] Failed to remove search history:', e);
    }
  }

  // 工具函数：转义 HTML
  function escapeHTML(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // 初始化
  init();
})();
