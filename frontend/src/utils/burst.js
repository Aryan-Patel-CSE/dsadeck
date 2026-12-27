import { animate } from 'animejs';

export function triggerTopicBurst(originX, originY) {
  if (typeof window === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const layer = document.createElement('div');
  layer.className = 'particle-layer';
  document.body.appendChild(layer);

  const count = 24;
  const nodes = [];

  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'burst-node';
    el.style.left = `${originX}px`;
    el.style.top = `${originY}px`;
    el.style.opacity = i % 3 === 0 ? '0.65' : '1';
    el.style.width = `${i % 4 === 0 ? 8 : 5}px`;
    el.style.height = `${i % 4 === 0 ? 8 : 5}px`;
    layer.appendChild(el);
    nodes.push(el);
  }

  let finished = 0;
  nodes.forEach((el, idx) => {
    const angle = (Math.PI * 2 * idx) / count + (Math.random() - 0.5) * 0.28;
    const distance = 58 + Math.random() * 110;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance - 24;
    const rotation = (Math.random() - 0.5) * 260;

    animate(el, {
      translateX: dx,
      translateY: dy,
      rotate: rotation,
      scale: [1, 0.2],
      opacity: [1, 0],
      duration: 720 + Math.random() * 260,
      ease: 'outExpo',
      onComplete: () => {
        finished += 1;
        if (finished === count) {
          layer.remove();
        }
      },
    });
  });
}
