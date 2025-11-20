// Back to Top Button with Reading Progress
(function() {
  const backToTopBtn = document.getElementById('back-to-top');
  if (!backToTopBtn) return;

  const progressRing = backToTopBtn.querySelector('.progress-ring-progress');
  const radius = 20;
  const circumference = 2 * Math.PI * radius;

  // Set initial stroke dash array
  progressRing.style.strokeDasharray = `${circumference} ${circumference}`;
  progressRing.style.strokeDashoffset = circumference;

  let ticking = false;

  // Update progress ring based on scroll position
  function updateProgress() {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrollPercent = (scrollTop / scrollHeight) * 100;

    // Update progress ring
    const offset = circumference - (scrollPercent / 100) * circumference;
    progressRing.style.strokeDashoffset = offset;

    // Show/hide button based on scroll position
    if (scrollTop > 300) {
      backToTopBtn.classList.add('visible');
    } else {
      backToTopBtn.classList.remove('visible');
    }

    ticking = false;
  }

  // Smooth scroll to top
  function scrollToTop() {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  // Event listeners with requestAnimationFrame optimization
  window.addEventListener('scroll', function() {
    if (!ticking) {
      window.requestAnimationFrame(updateProgress);
      ticking = true;
    }
  }, { passive: true });

  backToTopBtn.addEventListener('click', scrollToTop);

  // Initial call
  updateProgress();
})();

// Scroll to Comment Button
(function() {
  const commentBtn = document.getElementById('scroll-to-comment');
  if (!commentBtn) {
    console.log('[评论按钮] 未找到 #scroll-to-comment 元素');
    return;
  }

  // Twikoo 会把 #tcomment 替换成 #twikoo，所以需要等待其加载完成
  let commentSection = document.querySelector('.tk-doc-comment');
  if (!commentSection) {
    console.log('[评论按钮] 未找到 .tk-doc-comment 评论区容器');
    return;
  }

  // 尝试获取更精确的位置（Twikoo 渲染后的容器）
  const twikooContainer = document.getElementById('twikoo');
  if (twikooContainer) {
    commentSection = twikooContainer;
  }

  console.log('[评论按钮] 初始化成功', {
    按钮: commentBtn,
    评论区: commentSection
  });

  let ticking = false;

  // Show/hide button based on scroll position
  function updateCommentBtnVisibility() {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const commentPosition = commentSection.getBoundingClientRect().top + scrollTop;
    const windowHeight = window.innerHeight;

    const shouldShow = scrollTop > 300 && scrollTop + windowHeight < commentPosition;

    console.log('[评论按钮] 可见性检查:', {
      滚动位置: scrollTop,
      评论区位置: commentPosition,
      窗口高度: windowHeight,
      滚动到底部: scrollTop + windowHeight,
      应该显示: shouldShow
    });

    // 显示按钮：滚动超过300px 且 还没到达评论区
    if (shouldShow) {
      commentBtn.classList.add('visible');
      console.log('[评论按钮] 显示按钮');
    } else {
      commentBtn.classList.remove('visible');
      console.log('[评论按钮] 隐藏按钮');
    }

    ticking = false;
  }

  // Smooth scroll to comment section
  function scrollToComment() {
    const navHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--vp-nav-height')) || 64;
    const offset = navHeight + 20; // 额外20px间距

    const commentPosition = commentSection.getBoundingClientRect().top + window.pageYOffset - offset;

    window.scrollTo({
      top: commentPosition,
      behavior: 'smooth'
    });
  }

  // Event listeners with requestAnimationFrame optimization
  window.addEventListener('scroll', function() {
    if (!ticking) {
      window.requestAnimationFrame(updateCommentBtnVisibility);
      ticking = true;
    }
  }, { passive: true });

  commentBtn.addEventListener('click', scrollToComment);

  // Initial call
  updateCommentBtnVisibility();
})();
