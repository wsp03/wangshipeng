// ======================================================
// 公众号引流解锁功能 (WeChat Unlock Feature)
// ======================================================
// 功能: 文章内容解锁，引流微信公众号
// 安全措施: 限制验证次数、验证延迟、本地存储防篡改
// ======================================================

(function() {
  'use strict';

  // ============ 配置读取 ============
  const CONFIG = {
    SALT: window.siteConfig?.wechatUnlock?.salt || 'default-salt-2025',
    MAX_ATTEMPTS: window.siteConfig?.wechatUnlock?.maxAttempts || 5,
    LOCK_TIME: (window.siteConfig?.wechatUnlock?.lockTime || 3600) * 1000, // 转为毫秒
    VERIFY_DELAY: window.siteConfig?.wechatUnlock?.verifyDelay || 500
  };

  // ============ 解锁码生成与验证 ============

  /**
   * 使用SubtleCrypto生成解锁码（SHA-256）
   * @param {string} permalink - 文章URL
   * @returns {Promise<string>} - 6位解锁码
   */
  async function generateUnlockCode(permalink) {
    const text = permalink + CONFIG.SALT;
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex.substring(0, 6).toUpperCase();
  }

  /**
   * 生成手动解锁码的哈希值（与Hugo模板保持一致）
   * @param {string} code - 原始解锁码
   * @returns {Promise<string>} - 6位哈希值
   */
  async function generateManualCodeHash(code) {
    const text = code + CONFIG.SALT;
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex.substring(0, 6).toUpperCase();
  }

  /**
   * 验证解锁码
   * @param {string} permalink - 文章URL
   * @param {string} inputCode - 用户输入的解锁码
   * @param {string} codeHash - 手动指定解锁码的哈希值（可选）
   * @returns {Promise<boolean>} - 是否正确
   */
  async function verifyUnlockCode(permalink, inputCode, codeHash = null) {
    // 添加延迟防止暴力破解
    await new Promise(resolve => setTimeout(resolve, CONFIG.VERIFY_DELAY));

    // 如果指定了手动解锁码的哈希值，对用户输入进行哈希后比对
    if (codeHash) {
      const inputHash = await generateManualCodeHash(inputCode);
      return inputHash === codeHash;
    }

    // 否则使用自动生成的解锁码
    const correctCode = await generateUnlockCode(permalink);
    return inputCode.toUpperCase() === correctCode;
  }

  // ============ 本地存储管理 ============

  /**
   * 获取已解锁文章列表
   * @returns {Array} - 已解锁文章列表
   */
  function getUnlockedArticles() {
    try {
      const data = localStorage.getItem('unlockedArticles');
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('[WechatUnlock] 读取存储失败:', e);
      return [];
    }
  }

  /**
   * 检查文章是否已解锁（带验证）
   * @param {string} permalink - 文章URL
   * @param {string} codeHash - 手动指定解锁码的哈希值（可选）
   * @returns {Promise<boolean>} - 是否已解锁
   */
  async function isArticleUnlocked(permalink, codeHash = null) {
    const articles = getUnlockedArticles();
    const record = articles.find(a => a.permalink === permalink);

    if (!record) return false;

    // 验证存储的解锁码是否正确（防止篡改）
    const isValid = await verifyUnlockCode(permalink, record.unlockCode, codeHash);
    if (!isValid) {
      removeUnlockedArticle(permalink);
      return false;
    }

    return true;
  }

  /**
   * 标记文章为已解锁
   * @param {string} permalink - 文章URL
   * @param {string} unlockCode - 解锁码
   */
  function markAsUnlocked(permalink, unlockCode) {
    try {
      const articles = getUnlockedArticles();
      // 去重
      const filtered = articles.filter(a => a.permalink !== permalink);
      filtered.push({
        permalink,
        unlockCode,
        unlockedAt: new Date().toISOString()
      });
      localStorage.setItem('unlockedArticles', JSON.stringify(filtered));
    } catch (e) {
      console.error('[WechatUnlock] 保存失败:', e);
    }
  }

  /**
   * 移除已解锁记录
   * @param {string} permalink - 文章URL
   */
  function removeUnlockedArticle(permalink) {
    try {
      const articles = getUnlockedArticles();
      const filtered = articles.filter(a => a.permalink !== permalink);
      localStorage.setItem('unlockedArticles', JSON.stringify(filtered));
    } catch (e) {
      console.error('[WechatUnlock] 移除失败:', e);
    }
  }

  // ============ 验证次数限制 ============

  /**
   * 检查验证次数限制
   * @param {string} permalink - 文章URL
   * @returns {Object} - {allowed: boolean, reason: string, remainingAttempts: number}
   */
  function checkRateLimit(permalink) {
    const key = `unlock_attempts_${permalink}`;
    try {
      const data = JSON.parse(localStorage.getItem(key) || '{}');

      // 检查是否已锁定
      if (data.lockedUntil && Date.now() < data.lockedUntil) {
        const remainingTime = Math.ceil((data.lockedUntil - Date.now()) / 1000 / 60);
        return {
          allowed: false,
          reason: `尝试次数过多，请 ${remainingTime} 分钟后再试`,
          remainingAttempts: 0
        };
      }

      // 重置过期的锁定
      if (data.lockedUntil && Date.now() >= data.lockedUntil) {
        data.attempts = 0;
        data.lockedUntil = null;
      }

      const attempts = data.attempts || 0;
      const remainingAttempts = CONFIG.MAX_ATTEMPTS - attempts;

      if (attempts >= CONFIG.MAX_ATTEMPTS) {
        data.lockedUntil = Date.now() + CONFIG.LOCK_TIME;
        localStorage.setItem(key, JSON.stringify(data));
        return {
          allowed: false,
          reason: `尝试次数已达上限，已锁定 ${CONFIG.LOCK_TIME / 1000 / 60} 分钟`,
          remainingAttempts: 0
        };
      }

      return { allowed: true, reason: '', remainingAttempts };
    } catch (e) {
      console.error('[WechatUnlock] 检查限制失败:', e);
      return { allowed: true, reason: '', remainingAttempts: CONFIG.MAX_ATTEMPTS };
    }
  }

  /**
   * 记录验证尝试
   * @param {string} permalink - 文章URL
   */
  function recordAttempt(permalink) {
    const key = `unlock_attempts_${permalink}`;
    try {
      const data = JSON.parse(localStorage.getItem(key) || '{}');
      data.attempts = (data.attempts || 0) + 1;
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error('[WechatUnlock] 记录尝试失败:', e);
    }
  }

  /**
   * 重置验证次数
   * @param {string} permalink - 文章URL
   */
  function resetAttempts(permalink) {
    const key = `unlock_attempts_${permalink}`;
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.error('[WechatUnlock] 重置失败:', e);
    }
  }

  // ============ 内容加载 ============

  /**
   * 从服务器加载完整内容
   * @param {string} contentUrl - content.json的URL
   * @returns {Promise<Object>} - 内容对象
   */
  async function loadFullContent(contentUrl) {
    try {
      const response = await fetch(contentUrl);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      return data;
    } catch (e) {
      console.error('[WechatUnlock] 加载内容失败:', e);
      throw new Error('无法加载完整内容，请稍后重试');
    }
  }

  // ============ UI 控制 ============

  /**
   * 创建解锁弹窗
   * @param {HTMLElement} gateElement - 解锁门元素
   * @returns {HTMLElement} - 弹窗元素
   */
  function createUnlockModal(gateElement) {
    const keyword = gateElement.dataset.keyword;
    const qrcode = gateElement.dataset.qrcode;
    const permalink = gateElement.dataset.permalink;
    const codeHash = gateElement.dataset.codeHash || null; // 获取手动指定解锁码的哈希值

    const modal = document.createElement('div');
    modal.className = 'wechat-unlock-modal';
    modal.innerHTML = `
      <div class="modal-overlay"></div>
      <div class="modal-content">
        <button class="modal-close" type="button" aria-label="关闭">×</button>

        <h2 class="modal-title">关注公众号解锁全文</h2>

        <div class="modal-steps">
          <div class="step">
            <div class="step-number">1</div>
            <div class="step-content">
              <h3>扫码关注公众号</h3>
              <div class="qrcode-container">
                <img src="${qrcode}" alt="公众号二维码" class="qrcode-image">
              </div>
              <p class="step-hint">长按识别二维码</p>
            </div>
          </div>

          <div class="step">
            <div class="step-number">2</div>
            <div class="step-content">
              <h3>发送关键字</h3>
              <p>在公众号对话框输入：</p>
              <div class="keyword-box">${keyword}</div>
              <p class="step-hint">复制后发送给公众号</p>
            </div>
          </div>

          <div class="step">
            <div class="step-number">3</div>
            <div class="step-content">
              <h3>输入解锁码</h3>
              <p>公众号会回复6位解锁码</p>
              <div class="code-input-container">
                <input type="text"
                       class="unlock-code-input"
                       placeholder="请输入解锁码"
                       maxlength="6"
                       autocomplete="off">
              </div>
              <div class="error-message"></div>
              <div class="remaining-attempts"></div>
              <button type="button" class="unlock-submit-btn">解锁</button>
            </div>
          </div>
        </div>
      </div>
    `;

    // 绑定事件
    const closeBtn = modal.querySelector('.modal-close');
    const overlay = modal.querySelector('.modal-overlay');
    const submitBtn = modal.querySelector('.unlock-submit-btn');
    const input = modal.querySelector('.unlock-code-input');
    const errorMsg = modal.querySelector('.error-message');
    const attemptsMsg = modal.querySelector('.remaining-attempts');

    const closeModal = () => {
      modal.remove();
      document.body.style.overflow = '';
    };

    closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', closeModal);

    // 回车提交
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        submitBtn.click();
      }
    });

    // 提交解锁码
    submitBtn.addEventListener('click', async () => {
      const code = input.value.trim();
      errorMsg.textContent = '';
      errorMsg.style.display = 'none';

      if (!code) {
        errorMsg.textContent = '请输入解锁码';
        errorMsg.style.display = 'block';
        return;
      }

      // 检查次数限制
      const rateLimit = checkRateLimit(permalink);
      if (!rateLimit.allowed) {
        errorMsg.textContent = rateLimit.reason;
        errorMsg.style.display = 'block';
        return;
      }

      // 显示剩余次数
      if (rateLimit.remainingAttempts > 0 && rateLimit.remainingAttempts <= 3) {
        attemptsMsg.textContent = `剩余尝试次数: ${rateLimit.remainingAttempts}`;
        attemptsMsg.style.display = 'block';
      }

      // 禁用按钮
      submitBtn.disabled = true;
      submitBtn.textContent = '验证中...';

      try {
        const isValid = await verifyUnlockCode(permalink, code, codeHash);

        if (isValid) {
          // 验证成功
          markAsUnlocked(permalink, code.toUpperCase());
          resetAttempts(permalink);
          closeModal();

          // 加载完整内容
          const contentUrl = gateElement.dataset.contentUrl;
          await unlockContent(gateElement, contentUrl);
        } else {
          // 验证失败
          recordAttempt(permalink);
          const newLimit = checkRateLimit(permalink);

          if (!newLimit.allowed) {
            errorMsg.textContent = newLimit.reason;
          } else {
            errorMsg.textContent = `解锁码错误，剩余尝试次数: ${newLimit.remainingAttempts}`;
          }
          errorMsg.style.display = 'block';

          if (newLimit.remainingAttempts > 0) {
            attemptsMsg.textContent = `剩余尝试次数: ${newLimit.remainingAttempts}`;
            attemptsMsg.style.display = 'block';
          }

          input.value = '';
          input.focus();
        }
      } catch (e) {
        errorMsg.textContent = '验证失败，请稍后重试';
        errorMsg.style.display = 'block';
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = '解锁';
      }
    });

    return modal;
  }

  /**
   * 解锁内容（从服务器异步加载）
   * @param {HTMLElement} gateElement - 解锁门元素
   * @param {string} contentUrl - 内容URL
   */
  async function unlockContent(gateElement, contentUrl) {
    try {
      console.log('[WechatUnlock] 开始加载完整内容...');

      // 从服务器加载完整内容JSON
      const data = await loadFullContent(contentUrl);

      if (!data || !data.content) {
        throw new Error('加载的内容为空');
      }

      // 创建临时容器解析HTML
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = data.content;

      // 找到解锁门元素
      const tempGate = tempDiv.querySelector('.wechat-unlock-gate');
      if (!tempGate) {
        console.warn('[WechatUnlock] 未找到解锁门标记，加载全部内容');
        // 如果没有找到解锁门，说明内容格式异常，直接插入所有内容
        const fragment = document.createDocumentFragment();
        while (tempDiv.firstChild) {
          fragment.appendChild(tempDiv.firstChild);
        }
        gateElement.parentNode.insertBefore(fragment, gateElement.nextSibling);
      } else {
        // 获取解锁门之后的所有内容
        const fragment = document.createDocumentFragment();
        let next = tempGate.nextElementSibling;
        while (next) {
          const node = next;
          next = next.nextElementSibling;
          fragment.appendChild(node);
        }

        // 插入到实际页面的解锁门后面
        gateElement.parentNode.insertBefore(fragment, gateElement.nextSibling);
      }

      // 添加已解锁标记（隐藏解锁门）
      document.documentElement.classList.add('wechat-unlocked');

      console.log('[WechatUnlock] 内容加载完成');
    } catch (e) {
      console.error('[WechatUnlock] 解锁失败:', e);
      // 显示错误提示
      const errorDiv = document.createElement('div');
      errorDiv.className = 'unlock-error';
      errorDiv.innerHTML = `
        <p>内容加载失败，请刷新页面重试</p>
        <button onclick="location.reload()">刷新页面</button>
      `;
      gateElement.parentNode.insertBefore(errorDiv, gateElement.nextSibling);
    }
  }

  // ============ 初始化 ============

  /**
   * 初始化解锁功能
   */
  async function initWechatUnlock() {
    const gates = document.querySelectorAll('.wechat-unlock-gate');
    if (gates.length === 0) return;

    // 如果页面已解锁（head中的script已添加class），直接返回
    if (document.documentElement.classList.contains('wechat-unlocked')) {
      console.log('[WechatUnlock] 页面已解锁，跳过初始化');
      return;
    }

    // 未解锁：绑定解锁按钮
    for (const gate of gates) {
      const unlockBtn = gate.querySelector('.unlock-button');
      if (unlockBtn) {
        unlockBtn.addEventListener('click', () => {
          const modal = createUnlockModal(gate);
          document.body.appendChild(modal);
          document.body.style.overflow = 'hidden';

          // 聚焦输入框
          setTimeout(() => {
            const input = modal.querySelector('.unlock-code-input');
            if (input) input.focus();
          }, 100);
        });
      }
    }

    console.log('[WechatUnlock] 已初始化');
  }

  // 导出到全局（供Swup调用）
  window.initWechatUnlock = initWechatUnlock;

  // 页面加载完成后初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWechatUnlock);
  } else {
    initWechatUnlock();
  }
})();
