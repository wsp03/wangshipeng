// Hero Fullscreen Screensaver
class HeroFullscreen {
  constructor() {
    this.heroSection = document.querySelector('.hero-section-fullscreen');
    this.isFullscreen = false;

    if (!this.heroSection) {
      return;
    }

    this.init();
  }

  init() {
    // 监听F11键
    document.addEventListener('keydown', (e) => {
      if (e.key === 'F11') {
        e.preventDefault();
        this.toggleFullscreen();
      }
    });

    // 监听ESC键
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isFullscreen) {
        this.exitFullscreen();
      }
    });

    // 监听全屏状态变化
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement) {
        this.isFullscreen = false;
        document.body.classList.remove('hero-fullscreen-mode');
      }
    });

    // 监听全屏按钮点击
    const fullscreenBtn = document.querySelector('.hero-fullscreen-btn');
    if (fullscreenBtn) {
      fullscreenBtn.addEventListener('click', () => {
        this.toggleFullscreen();
      });
    }
  }

  async toggleFullscreen() {
    if (!this.isFullscreen) {
      await this.enterFullscreen();
    } else {
      await this.exitFullscreen();
    }
  }

  async enterFullscreen() {
    try {
      if (this.heroSection.requestFullscreen) {
        await this.heroSection.requestFullscreen();
      } else if (this.heroSection.webkitRequestFullscreen) {
        await this.heroSection.webkitRequestFullscreen();
      } else if (this.heroSection.msRequestFullscreen) {
        await this.heroSection.msRequestFullscreen();
      }

      this.isFullscreen = true;
      document.body.classList.add('hero-fullscreen-mode');
      console.log('✅ 进入全屏屏保模式');
    } catch (error) {
      console.error('❌ 进入全屏失败:', error);
    }
  }

  async exitFullscreen() {
    try {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        await document.webkitExitFullscreen();
      } else if (document.msExitFullscreen) {
        await document.msExitFullscreen();
      }

      this.isFullscreen = false;
      document.body.classList.remove('hero-fullscreen-mode');
      console.log('✅ 退出全屏屏保模式');
    } catch (error) {
      console.error('❌ 退出全屏失败:', error);
    }
  }
}

// 初始化
document.addEventListener('DOMContentLoaded', () => {
  new HeroFullscreen();
});
