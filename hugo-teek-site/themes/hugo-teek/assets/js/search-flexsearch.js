/**
 * FlexSearch 搜索提供者
 * 复刻 Rspress 的搜索架构
 */
(function() {
  'use strict';

  // 等待 FlexSearch 库加载
  function waitForFlexSearch(callback) {
    if (typeof FlexSearch !== 'undefined') {
      callback();
    } else {
      setTimeout(() => waitForFlexSearch(callback), 100);
    }
  }

  class FlexSearchProvider {
    constructor() {
      this.index = null;
      this.cjkIndex = null;
      this.indexData = [];
      this.initialized = false;
    }

    // 初始化
    async init() {
      console.log('[FlexSearch] 开始初始化...');

      try {
        // 加载索引数据
        const response = await fetch('/data/search/index.json');
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        this.indexData = await response.json();
        console.log(`[FlexSearch] 加载到 ${this.indexData.length} 个文档`);

        // 创建英文索引
        this.index = new FlexSearch.Document({
          tokenize: 'full',
          document: {
            id: 'id',
            store: true,
            index: ['normalizedTitle', 'headers', 'normalizedContent']
          },
          cache: 100
        });

        // 🔥 创建 CJK 索引（中文优化）
        const cjkRegex = /[\u4E00-\u9FFF\u3400-\u4DBF\uF900-\uFAFF]|[\u3040-\u309F]|[\u30A0-\u30FF]/g;
        this.cjkIndex = new FlexSearch.Document({
          tokenize: 'full',
          encode: str => {
            // CJK 字符单字分词
            const chars = [];
            const matches = str.match(cjkRegex);
            if (matches) {
              chars.push(...matches);
            }
            // 非 CJK 字符正常分词
            const words = str.replace(cjkRegex, ' ').split(/\s+/).filter(w => w.length > 0);
            chars.push(...words);
            return chars;
          },
          document: {
            id: 'id',
            store: true,
            index: ['normalizedTitle', 'headers', 'normalizedContent']
          },
          cache: 100
        });

        // 批量添加文档（异步避免阻塞）
        for (const item of this.indexData) {
          this.index.add(item);
          this.cjkIndex.add(item);
        }

        this.initialized = true;
        console.log('[FlexSearch] ✅ 初始化完成');

        return true;
      } catch (error) {
        console.error('[FlexSearch] 初始化失败:', error);
        return false;
      }
    }

    // 搜索
    async search(keyword, limit = 10) {
      if (!this.initialized) {
        console.warn('[FlexSearch] 尚未初始化');
        return [];
      }

      try {
        const options = {
          limit,
          enrich: true,
          index: ['normalizedTitle', 'headers', 'normalizedContent']
        };

        // 并行搜索英文和CJK索引
        const [englishResults, cjkResults] = await Promise.all([
          this.index.searchAsync(keyword, options),
          this.cjkIndex.searchAsync(keyword, options)
        ]);

        // 合并结果并去重
        const combined = this.mergeResults(englishResults, cjkResults);

        console.log(`[FlexSearch] 搜索 "${keyword}" 找到 ${combined.length} 个结果`);
        return combined;
      } catch (error) {
        console.error('[FlexSearch] 搜索失败:', error);
        return [];
      }
    }

    // 合并搜索结果（去重）
    mergeResults(englishResults, cjkResults) {
      const seen = new Set();
      const merged = [];

      const addResults = (results) => {
        for (const resultArray of results) {
          if (!resultArray || !resultArray.result) continue;

          for (const item of resultArray.result) {
            const id = item.doc.id;
            if (!seen.has(id)) {
              seen.add(id);
              merged.push(item.doc);
            }
          }
        }
      };

      addResults(englishResults);
      addResults(cjkResults);

      return merged;
    }

    // 获取文档详情
    getDocument(id) {
      return this.indexData.find(doc => doc.id === id);
    }
  }

  // 暴露到全局
  window.FlexSearchProvider = FlexSearchProvider;

  console.log('[FlexSearch] 模块已加载');
})();
