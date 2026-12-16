(() => {
  'use strict';
  document.querySelectorAll('[data-theme-preview]').forEach(preview => {
    preview.querySelectorAll('[data-theme]').forEach(button => {
      button.addEventListener('click', () => {
        const theme = button.dataset.theme;
        preview.dataset.themePreview = theme;
        preview.querySelectorAll('[data-theme]').forEach(item => {
          const selected = item === button;
          item.classList.toggle('is-active', selected);
          item.setAttribute('aria-pressed', String(selected));
        });
        preview.querySelectorAll('[data-screen]').forEach(screen => {
          screen.src = `assets/${screen.dataset.screen}-${theme}.webp`;
        });
      });
    });
  });

  const toast = document.querySelector('.toast');
  let toastTimer;
  const showToast = message => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 4200);
  };
  document.querySelectorAll('[data-copy-link]').forEach(button => {
    button.addEventListener('click', async () => {
      const url = new URL('index.html', window.location.href);
      try {
        await navigator.clipboard.writeText(url.href);
        showToast('Portfolio link copied. Ready to share.');
      } catch {
        window.prompt('Copy this portfolio link:', url.href);
      }
    });
  });

  const lightbox = document.querySelector('.lightbox');
  if (lightbox) {
    const image = lightbox.querySelector('img');
    const caption = document.querySelector('#lightbox-caption');
    const media = lightbox.querySelector('.viewer-media');
    const original = lightbox.querySelector('[data-view-original]');
    const resetView = () => { if (media) media.classList.remove('original-size'); if (original) { original.setAttribute('aria-pressed', 'false'); original.textContent = 'Original size'; } };
    if (original) original.addEventListener('click', () => { const active = media.classList.toggle('original-size'); original.setAttribute('aria-pressed', String(active)); original.textContent = active ? 'Fit to view' : 'Original size'; });
    image.addEventListener('load', () => { if (media) media.style.setProperty('--natural-width', Math.max(1,image.naturalWidth - Number(media.dataset.trim || 0)) + 'px'); });
    let trigger;
    const close = () => lightbox.close();
    document.querySelectorAll('[data-lightbox]').forEach(button => {
      button.addEventListener('click', () => {
        trigger = button;
        resetView();
        if (media) { media.dataset.kind = button.dataset.mediaKind || 'document'; media.dataset.trim = button.dataset.trim || '0'; }
        image.src = button.dataset.lightbox;
        image.alt = button.dataset.caption || 'Original project documentation';
        caption.textContent = button.dataset.caption || '';
        lightbox.showModal();
        document.body.classList.add('dialog-open');
        lightbox.querySelector('.lightbox-body').scrollTop = 0;
      });
    });
    lightbox.querySelector('[data-close-lightbox]').addEventListener('click', close);
    lightbox.addEventListener('click', event => { if (event.target === lightbox) close(); });
    lightbox.addEventListener('close', () => {
      document.body.classList.remove('dialog-open');
      if (trigger) trigger.focus();
    });
  }
})();
