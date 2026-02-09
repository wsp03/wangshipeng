/* 🚀 火箭导航轮盘 - 滚动控制与交互功能 */
/* 🕊️ 白木开发 火箭导航轮盘功能 🔗https://gl.baimu.live/ */
(function() {
  const rocketWheel = document.getElementById('rocket-wheel');
  const backToTopBtn = document.getElementById('back-to-top');
  if (!rocketWheel || !backToTopBtn) return;

  const progressBar = backToTopBtn.querySelector('.progress-circle-bar');
  const radius = 30; /* ◀️ VP使用r=30 */
  const circumference = 2 * Math.PI * radius; /* ◀️ 188.5 */

  let ticking = false;
  let isLaunching = false;
  let isWheelOpen = false;

  /* 🔘 轮盘按钮元素 */
  const wheelScrollTopBtn = document.getElementById('wheel-scroll-top');
  const wheelScrollBottomBtn = document.getElementById('wheel-scroll-bottom');

  /* 📊 更新进度圆环和按钮可见性 */
  function updateProgress() {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrollPercent = scrollHeight <= 0 ? 0 : Math.min(Math.max(scrollTop / scrollHeight, 0), 1);

    /* ◀️ 更新进度圆环（VP样式：从188.5减少到0） */
    const offset = circumference * (1 - scrollPercent);
    if (progressBar) {
      progressBar.style.strokeDashoffset = offset;
    }

    /* ◀️ 根据滚动位置显示/隐藏按钮 */
    if (scrollTop > 100) { /* ◀️ VP使用100px阈值 */
      rocketWheel.classList.add('visible');
    } else {
      rocketWheel.classList.remove('visible');
      /* ◀️ 隐藏时关闭轮盘 */
      closeWheel();
    }

    ticking = false;
  }

  /* 🎯 切换轮盘显示状态 */
  function toggleWheel() {
    if (isWheelOpen) {
      closeWheel();
    } else {
      openWheel();
    }
  }

  /* 📂 打开轮盘 */
  function openWheel() {
    isWheelOpen = true;
    rocketWheel.classList.add('wheel-open');
    backToTopBtn.setAttribute('aria-label', '关闭导航');
    backToTopBtn.setAttribute('title', '关闭导航');
  }

  /* 📁 关闭轮盘 */
  function closeWheel() {
    isWheelOpen = false;
    rocketWheel.classList.remove('wheel-open');
    backToTopBtn.setAttribute('aria-label', '打开导航');
    backToTopBtn.setAttribute('title', '打开导航');
  }

  /* ⬆️ 平滑滚动到顶部 */
  function scrollToTop() {
    if (isLaunching) return;

    /* ◀️ 设置发射状态 */
    isLaunching = true;
    backToTopBtn.classList.add('launching');

    /* ◀️ 关闭轮盘 */
    closeWheel();

    /* ◀️ 立即开始滚动 */
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });

    /* ◀️ 监听滚动结束，重置发射状态 */
    const checkScrollEnd = () => {
      if (window.scrollY <= 0) {
        setTimeout(() => {
          isLaunching = false;
          backToTopBtn.classList.remove('launching');
        }, 300);
        window.removeEventListener('scroll', checkScrollEnd);
      }
    };

    window.addEventListener('scroll', checkScrollEnd);
  }

  /* ⬇️ 平滑滚动到底部 */
  function scrollToBottom() {
    /* ◀️ 关闭轮盘 */
    closeWheel();

    /* ◀️ 获取页面最大滚动高度 */
    const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;

    window.scrollTo({
      top: scrollHeight,
      behavior: 'smooth'
    });
  }

  /* 🖱️ 事件监听器 - 使用requestAnimationFrame优化 */
  window.addEventListener('scroll', function() {
    if (!ticking) {
      window.requestAnimationFrame(updateProgress);
      ticking = true;
    }
  }, { passive: true });

  /* 🚀 火箭按钮点击 - 切换轮盘 */
  backToTopBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    toggleWheel();
  });

  /* 🔝 轮盘顶部按钮 */
  if (wheelScrollTopBtn) {
    wheelScrollTopBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      scrollToTop();
    });
  }

  /* 🔚 轮盘底部按钮 */
  if (wheelScrollBottomBtn) {
    wheelScrollBottomBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      scrollToBottom();
    });
  }

  /* 🌐 点击页面其他地方关闭轮盘 */
  document.addEventListener('click', function(e) {
    if (isWheelOpen && !rocketWheel.contains(e.target)) {
      closeWheel();
    }
  });

  /* ⌨️ 按ESC键关闭轮盘 */
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && isWheelOpen) {
      closeWheel();
    }
  });

  /* 🔄 初始调用 */
  updateProgress();
})();

/* 💬 跳转到评论区按钮功能 */
(function() {
  const commentBtn = document.getElementById('scroll-to-comment');
  if (!commentBtn) {
    console.log('[评论按钮] 未找到 #scroll-to-comment 元素');
    return;
  }

  /* 🔍 查找评论区容器（多种方式尝试） */
  function findCommentSection() {
    /* ◀️ 优先查找包裹容器 */
    let section = document.querySelector('.tk-doc-comment');
    if (section) return section;

    /* ◀️ 查找Twikoo渲染后的容器 */
    section = document.getElementById('twikoo');
    if (section) return section;

    /* ◀️ 查找初始容器 */
    section = document.getElementById('tcomment');
    if (section) return section;

    return null;
  }

  let commentSection = findCommentSection();

  /* ◀️ 如果一开始找不到，等待一段时间后重试（Twikoo可能还在加载） */
  if (!commentSection) {
    console.log('[评论按钮] 评论区还未加载，等待重试...');
    setTimeout(() => {
      commentSection = findCommentSection();
      if (commentSection) {
        console.log('[评论按钮] 评论区加载完成，初始化成功');
        initCommentButton();
      } else {
        console.log('[评论按钮] 未找到评论区容器，按钮将保持隐藏');
      }
    }, 1000);
    return;
  }

  console.log('[评论按钮] 初始化成功', {
    按钮: commentBtn,
    评论区: commentSection
  });

  initCommentButton();

  function initCommentButton() {
    if (!commentSection) {
      commentSection = findCommentSection();
      if (!commentSection) return;
    }

    let ticking = false;

    /* ◀️ 根据滚动位置显示/隐藏按钮 */
    function updateCommentBtnVisibility() {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const commentPosition = commentSection.getBoundingClientRect().top + scrollTop;
      const windowHeight = window.innerHeight;

      const shouldShow = scrollTop > 300 && scrollTop + windowHeight < commentPosition;

      /* ◀️ 显示按钮：滚动超过300px 且 还没到达评论区 */
      if (shouldShow) {
        commentBtn.classList.add('visible');
      } else {
        commentBtn.classList.remove('visible');
      }

      ticking = false;
    }

    /* ◀️ 平滑滚动到评论区 */
    function scrollToComment() {
      const navHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--vp-nav-height')) || 64;
      const offset = navHeight + 20; /* ◀️ 额外20px间距 */

      const commentPosition = commentSection.getBoundingClientRect().top + window.pageYOffset - offset;

      window.scrollTo({
        top: commentPosition,
        behavior: 'smooth'
      });
    }

    /* 🖱️ 事件监听器 - 使用requestAnimationFrame优化 */
    window.addEventListener('scroll', function() {
      if (!ticking) {
        window.requestAnimationFrame(updateCommentBtnVisibility);
        ticking = true;
      }
    }, { passive: true });

    commentBtn.addEventListener('click', scrollToComment);

    /* 🔄 初始调用 */
    updateCommentBtnVisibility();
  }
})();
