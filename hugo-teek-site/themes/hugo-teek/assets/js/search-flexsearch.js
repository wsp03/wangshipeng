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
      this.initializing = false;
    }

    // 初始化（懒加载）
    async init() {
      // 如果已经初始化，直接返回
      if (this.initialized) {
        return true;
      }

      // 如果正在初始化，等待完成
      if (this.initializing) {
        return new Promise((resolve) => {
          const checkInterval = setInterval(() => {
            if (this.initialized || !this.initializing) {
              clearInterval(checkInterval);
              resolve(this.initialized);
            }
          }, 100);
        });
      }

      this.initializing = true;
      console.log('[FlexSearch] 🔍 开始加载搜索索引...');

      try {
        // 🔥 加载 gzip 压缩索引（智能检测服务器是否已解压）
        const indexUrl = '/data/search/index.json.gz';

        console.log('[FlexSearch] 📦 加载压缩索引 (gzip, ~1.35MB)');
        const response = await fetch(indexUrl);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        let indexData;
        const contentType = response.headers.get('Content-Type');
        const contentEncoding = response.headers.get('Content-Encoding');

        // 🔥 检查服务器是否已经自动解压（Nginx/CDN 常见行为）
        if (contentEncoding === 'gzip' || contentType?.includes('application/json')) {
          // 服务器已经解压，或返回 JSON，直接解析
          console.log('[FlexSearch] 服务器已解压，直接读取 JSON');
          indexData = await response.json();
        } else {
          // 需要手动解压
          console.log('[FlexSearch] 手动解压 gzip 数据');
          const arrayBuffer = await response.arrayBuffer();
          const uint8Array = new Uint8Array(arrayBuffer);
          const decompressed = window.pako.inflate(uint8Array, { to: 'string' });
          indexData = JSON.parse(decompressed);
        }

        this.indexData = indexData;
        console.log(`[FlexSearch] ✅ 加载到 ${this.indexData.length} 个文档`);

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
        this.initializing = false;
        console.log('[FlexSearch] ✅ 初始化完成');

        return true;
      } catch (error) {
        console.error('[FlexSearch] 初始化失败:', error);
        this.initializing = false;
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
