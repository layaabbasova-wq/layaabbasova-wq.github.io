(() => {
  'use strict';
  const links = [...document.querySelectorAll('.research-jump a')];
  if (!links.length) return;

  const setCurrent = id => links.forEach(link => {
    if (link.hash === '#' + id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  setCurrent(location.hash.slice(1) || 'context');
  links.forEach(link => link.addEventListener('click', () => setCurrent(link.hash.slice(1))));

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setCurrent(entry.target.id);
      });
    }, { rootMargin: '-70px 0px -55% 0px', threshold: 0 });
    links.forEach(link => observer.observe(document.querySelector(link.hash)));
  }
})();
