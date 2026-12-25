// 새 버전을 뒤에서 받아 두고, 다 받으면 첫 화면에 버튼을 보여준다
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', {updateViaCache: 'none'}).then(reg => {
  const b = document.querySelector('#newer'); let go = false;
  const ready = () => { if (reg.waiting && navigator.serviceWorker.controller) b.hidden = false };
  const watch = () => reg.installing?.addEventListener('statechange', ready);
  b.onclick = () => { go = true; b.textContent = '바꾸고 있어요'; if (reg.waiting) reg.waiting.postMessage('go'); else location.reload() };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (go) location.reload() });
  reg.addEventListener('updatefound', watch); watch(); ready();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}) });
}).catch(console.error);
