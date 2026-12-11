import { createApp } from 'vue';
import App from './App.vue';
import './index.css';

function mountCosmeCoutContainers() {
  const targets = document.querySelectorAll<HTMLElement>('[data-cosmecout-mount]');
  targets.forEach((el) => {
    if (el.dataset.cosmecoutMounted === 'true') return;
    el.dataset.cosmecoutMounted = 'true';
    createApp(App, { embedded: true }).mount(el);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountCosmeCoutContainers);
} else {
  mountCosmeCoutContainers();
}
