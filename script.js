const body = document.body;
const menuButton = document.querySelector('.menu-toggle');
const repairDialog = document.querySelector('#repair-dialog');
const repairDevice = document.querySelector('#repair-device');
const repairService = document.querySelector('#repair-service');
const storageKey = 'service-center-content-v1';
const numberFormat = new Intl.NumberFormat('ru-RU');
let content;
let selectedDevice = 'smartphones';
let selectedService = 'screen';

const formatPrice = (value) => `${numberFormat.format(Number(value) || 0)} ₽`;
const cleanPhone = (value) => String(value || '').replace(/[^+\d]/g, '');
const cleanWhatsapp = (value) => String(value || '').replace(/\D/g, '');

function appendTextElement(parent, tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

function telegramLink(message) {
  const username = content.contacts.telegram.replace(/^@/, '').trim();
  if (username && username !== 'example_service') return `https://t.me/${username}?text=${encodeURIComponent(message)}`;
  return `https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(message)}`;
}

function whatsappLink(message) {
  const number = cleanWhatsapp(content.contacts.whatsapp);
  const recipient = number && number !== '79991234567' ? number : '';
  return `https://wa.me/${recipient}?text=${encodeURIComponent(message)}`;
}

function closeMenu() {
  body.classList.remove('menu-open');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Открыть меню');
}

menuButton.addEventListener('click', () => {
  const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
  body.classList.toggle('menu-open', !isOpen);
  menuButton.setAttribute('aria-expanded', String(!isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Открыть меню' : 'Закрыть меню');
});

document.querySelectorAll('.nav-links a').forEach((link) => link.addEventListener('click', closeMenu));

function getService(deviceKey = selectedDevice, serviceKey = selectedService) {
  const services = content.devices[deviceKey].services;
  return services.find((service) => service.id === serviceKey) || services[0];
}

function renderContacts() {
  const { contacts } = content;
  document.querySelectorAll('[data-telegram-link]').forEach((link) => {
    link.href = telegramLink('Здравствуйте! Хочу узнать стоимость ремонта техники.');
  });
  document.querySelectorAll('[data-whatsapp-link]').forEach((link) => {
    link.href = whatsappLink('Здравствуйте! Хочу узнать стоимость ремонта техники.');
  });
  document.querySelectorAll('[data-contact-phone]').forEach((element) => {
    element.textContent = contacts.phone;
    if (element.hasAttribute('data-phone-link')) element.href = `tel:${cleanPhone(contacts.phone)}`;
  });
  document.querySelectorAll('[data-contact-hours]').forEach((element) => { element.textContent = contacts.hours; });
  document.querySelectorAll('[data-contact-address]').forEach((element) => { element.textContent = contacts.address; });
}

function renderDeviceButtons() {
  document.querySelectorAll('[data-device]').forEach((button) => {
    const isActive = button.dataset.device === selectedDevice;
    button.classList.toggle('is-active', isActive);
    button.classList.toggle('is-selected', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });
}

function renderCatalog() {
  const device = content.devices[selectedDevice];
  document.querySelector('[data-catalog-device]').textContent = device.label;
  const container = document.querySelector('[data-service-list]');
  container.replaceChildren();

  device.services.forEach((service) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'catalog-service';
    const serviceContent = document.createElement('span');
    appendTextElement(serviceContent, 'strong', service.name);
    appendTextElement(serviceContent, 'small', service.duration);
    button.append(serviceContent);
    appendTextElement(button, 'b', `от ${formatPrice(service.price)}`);
    const arrow = appendTextElement(button, 'i', '›');
    arrow.setAttribute('aria-hidden', 'true');
    button.addEventListener('click', () => {
      selectedService = service.id;
      openRepairDialog();
    });
    container.append(button);
  });
}

function selectDevice(deviceKey) {
  if (!content.devices[deviceKey]) return;
  selectedDevice = deviceKey;
  if (!getService(deviceKey, selectedService)) selectedService = 'screen';
  renderDeviceButtons();
  renderCatalog();
}

document.querySelectorAll('[data-device]').forEach((button) => {
  button.addEventListener('click', () => selectDevice(button.dataset.device));
});

function updateRepairServices() {
  const device = content.devices[repairDevice.value];
  repairService.replaceChildren();
  device.services.forEach((service) => {
    const option = document.createElement('option');
    option.value = service.id;
    option.textContent = service.name;
    repairService.append(option);
  });
  repairService.value = device.services.some((service) => service.id === selectedService) ? selectedService : device.services[0].id;
  updateEstimate();
}

function updateEstimate() {
  const service = getService(repairDevice.value, repairService.value);
  const device = content.devices[repairDevice.value];
  const priceElement = document.querySelector('[data-estimate-price]');
  priceElement.textContent = `от ${formatPrice(service.price)}`;
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    priceElement.animate([
      { opacity: .35, transform: 'translateY(5px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ], { duration: 320, easing: 'cubic-bezier(.2, .7, .2, 1)' });
  }
  document.querySelector('[data-estimate-duration]').textContent = `Срок: ${service.duration} · Диагностика: 0 ₽`;
  const message = `Здравствуйте! Нужен расчёт ремонта.\nУстройство: ${device.label}\nУслуга: ${service.name}\nПредварительная цена: от ${formatPrice(service.price)}`;
  document.querySelector('[data-estimate-link]').href = whatsappLink(message);
  document.querySelector('[data-estimate-telegram]').href = telegramLink(message);
}

function openRepairDialog() {
  if (!content) {
    const toast = document.querySelector('.toast');
    toast.textContent = 'Загружаем цены. Попробуйте ещё раз через секунду.';
    toast.classList.add('is-visible');
    return;
  }
  closeMenu();
  repairDevice.value = selectedDevice;
  updateRepairServices();
  repairDialog.showModal();
  body.classList.add('dialog-open');
}

document.querySelectorAll('[data-repair-open]').forEach((button) => button.addEventListener('click', openRepairDialog));
repairDevice.addEventListener('change', () => {
  selectedDevice = repairDevice.value;
  selectedService = 'screen';
  renderDeviceButtons();
  renderCatalog();
  updateRepairServices();
});
repairService.addEventListener('change', () => {
  selectedService = repairService.value;
  updateEstimate();
});

function closeDialog() {
  repairDialog.close();
  body.classList.remove('dialog-open');
}

document.querySelector('[data-close]').addEventListener('click', closeDialog);
repairDialog.addEventListener('click', (event) => {
  if (event.target !== repairDialog) return;
  const bounds = repairDialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeDialog();
});
repairDialog.addEventListener('close', () => body.classList.remove('dialog-open'));

const revealElements = [...document.querySelectorAll('.reveal')];

function revealVisibleElements() {
  const viewportHeight = window.innerHeight;
  revealElements.forEach((element) => {
    if (element.classList.contains('is-visible')) return;
    const bounds = element.getBoundingClientRect();
    if (bounds.top < viewportHeight * 0.94 && bounds.bottom > 0) {
      element.classList.add('is-visible');
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        element.animate([
          { transform: 'translateY(24px)' },
          { transform: 'translateY(0)' }
        ], { duration: 800, easing: 'cubic-bezier(.2, .7, .2, 1)', fill: 'none' });
      }
    }
  });
}

window.addEventListener('scroll', revealVisibleElements, { passive: true });
window.addEventListener('resize', revealVisibleElements);
revealVisibleElements();
requestAnimationFrame(revealVisibleElements);

async function loadContent() {
  const response = await fetch('content.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('Не удалось загрузить цены');
  const publishedContent = await response.json();
  try {
    const savedContent = localStorage.getItem(storageKey);
    content = savedContent ? JSON.parse(savedContent) : publishedContent;
  } catch {
    content = publishedContent;
  }
  renderContacts();
  renderDeviceButtons();
  renderCatalog();
  updateRepairServices();
}

loadContent().catch((error) => {
  const toast = document.querySelector('.toast');
  toast.textContent = `Ошибка загрузки цен: ${error.message}`;
  toast.classList.add('is-visible');
});

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const deviceStage = document.querySelector('[data-device-stage]');
const canHoverDevices = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

if (deviceStage && canHoverDevices && !prefersReducedMotion) {
  const target = { rx: 0, ry: 0, x: 0, y: 0 };
  const current = { rx: 0, ry: 0, x: 0, y: 0 };
  let animationFrame = null;
  let dragStart = null;

  function renderScene() {
    let stillMoving = false;
    Object.keys(target).forEach((key) => {
      const difference = target[key] - current[key];
      current[key] += difference * 0.09;
      if (Math.abs(difference) > 0.015) stillMoving = true;
    });
    deviceStage.style.setProperty('--scene-rx', current.rx.toFixed(3));
    deviceStage.style.setProperty('--scene-ry', current.ry.toFixed(3));
    deviceStage.style.setProperty('--scene-x', current.x.toFixed(3));
    deviceStage.style.setProperty('--scene-y', current.y.toFixed(3));
    animationFrame = stillMoving || dragStart ? requestAnimationFrame(renderScene) : null;
  }

  function requestSceneRender() {
    if (animationFrame === null) animationFrame = requestAnimationFrame(renderScene);
  }

  function resetScene() {
    target.rx = 0;
    target.ry = 0;
    target.x = 0;
    target.y = 0;
    requestSceneRender();
  }

  deviceStage.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || activeDeviceFlip) return;
    dragStart = { x: event.clientX, y: event.clientY };
    deviceStage.classList.add('is-dragging');
    if (event.pointerType === 'mouse' || !event.target.closest('[data-flip]')) deviceStage.setPointerCapture(event.pointerId);
    requestSceneRender();
  });

  deviceStage.addEventListener('pointermove', (event) => {
    if (activeDeviceFlip) {
      resetScene();
      return;
    }
    if (event.pointerType === 'touch' && !dragStart) return;
    const bounds = deviceStage.getBoundingClientRect();
    const originX = dragStart ? dragStart.x : bounds.left + bounds.width / 2;
    const originY = dragStart ? dragStart.y : bounds.top + bounds.height / 2;
    const rangeX = dragStart ? 150 : bounds.width / 2;
    const rangeY = dragStart ? 120 : bounds.height / 2;
    const horizontal = Math.max(-1, Math.min(1, (event.clientX - originX) / rangeX));
    const vertical = Math.max(-1, Math.min(1, (event.clientY - originY) / rangeY));
    target.ry = horizontal * 9;
    target.rx = vertical * -6;
    target.x = horizontal * 9;
    target.y = vertical * 6;
    requestSceneRender();
  });

  function endSceneDrag() {
    dragStart = null;
    deviceStage.classList.remove('is-dragging');
    resetScene();
  }

  deviceStage.addEventListener('pointerup', endSceneDrag);
  deviceStage.addEventListener('pointercancel', endSceneDrag);
  deviceStage.addEventListener('pointerleave', (event) => {
    if (!dragStart && event.pointerType !== 'touch') resetScene();
  });
}

const counterElement = document.querySelector('[data-counter]');
const counterOrbit = document.querySelector('[data-counter-orbit]');
let counterPlayed = false;

function finishCounter() {
  counterElement.textContent = counterElement.dataset.counter;
  counterOrbit.style.setProperty('--progress', '360deg');
  counterOrbit.classList.add('counter-finished');
}

function animateCounter() {
  if (counterPlayed) return;
  counterPlayed = true;
  if (prefersReducedMotion) {
    finishCounter();
    return;
  }
  const targetNumber = Number(counterElement.dataset.counter);
  const startTime = performance.now();
  const duration = 1650;

  function tick(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 4);
    counterElement.textContent = String(Math.round(targetNumber * eased));
    counterOrbit.style.setProperty('--progress', `${(360 * eased).toFixed(1)}deg`);
    if (progress < 1) requestAnimationFrame(tick);
    else finishCounter();
  }

  requestAnimationFrame(tick);
}

if (counterElement && counterOrbit) {
  const counterObserver = new IntersectionObserver((entries, observer) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      animateCounter();
      observer.disconnect();
    }
  }, { threshold: 0.35 });
  counterObserver.observe(counterOrbit);
}

const deviceOrder = ['smartphones', 'laptops', 'tablets'];

document.querySelectorAll('.device-picker').forEach((group) => {
  let swipeStart = null;
  let swipeHandled = false;
  group.style.touchAction = 'pan-y';

  group.addEventListener('pointerdown', (event) => {
    swipeStart = { x: event.clientX, y: event.clientY };
    swipeHandled = false;
  });

  group.addEventListener('pointerup', (event) => {
    if (!swipeStart) return;
    const deltaX = event.clientX - swipeStart.x;
    const deltaY = event.clientY - swipeStart.y;
    if (Math.abs(deltaX) > 42 && Math.abs(deltaX) > Math.abs(deltaY) * 1.25) {
      const currentIndex = deviceOrder.indexOf(selectedDevice);
      const direction = deltaX < 0 ? 1 : -1;
      const nextIndex = (currentIndex + direction + deviceOrder.length) % deviceOrder.length;
      selectDevice(deviceOrder[nextIndex]);
      swipeHandled = true;
      setTimeout(() => { swipeHandled = false; }, 120);
    }
    swipeStart = null;
  });

  group.addEventListener('pointercancel', () => { swipeStart = null; });
  group.addEventListener('click', (event) => {
    if (swipeHandled) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
});

const flipDevices = [...document.querySelectorAll('[data-flip]')];
let activeDeviceFlip = null;
let flipEnterTimer;
let flipLeaveTimer;
const sceneHint = document.querySelector('.scene-hint');
if (sceneHint && !canHoverDevices) sceneHint.textContent = 'Нажмите для переворота';

function setDeviceFlip(nextFlip) {
  activeDeviceFlip = nextFlip;
  flipDevices.forEach((flip) => {
    const isActive = flip === nextFlip;
    flip.classList.toggle('is-flipped', isActive);
    flip.setAttribute('aria-pressed', String(isActive));
  });
  deviceStage?.classList.toggle('has-flipped', Boolean(nextFlip));
  const deviceScene = document.querySelector('.device-scene');
  deviceScene?.classList.toggle('has-flipped', Boolean(nextFlip));
  deviceScene?.classList.toggle('has-phone-flipped', Boolean(nextFlip?.classList.contains('iphone-model')));
  document.querySelector('[data-device-contact-panel]')?.setAttribute('aria-hidden', String(!nextFlip));
}

flipDevices.forEach((flip) => {
  let touchStart = null;

  flip.addEventListener('pointerenter', (event) => {
    if (!canHoverDevices || event.pointerType !== 'mouse') return;
    clearTimeout(flipLeaveTimer);
    clearTimeout(flipEnterTimer);
    flipEnterTimer = setTimeout(() => setDeviceFlip(flip), 90);
  });

  flip.addEventListener('pointerleave', (event) => {
    if (!canHoverDevices || event.pointerType !== 'mouse') return;
    clearTimeout(flipEnterTimer);
    flipLeaveTimer = setTimeout(() => {
      if (activeDeviceFlip === flip) setDeviceFlip(null);
    }, 110);
  });

  flip.addEventListener('pointerdown', (event) => {
    touchStart = { x: event.clientX, y: event.clientY };
  });

  flip.addEventListener('click', (event) => {
    if (canHoverDevices) return;
    const moved = touchStart ? Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y) : 0;
    if (moved > 12) return;
    setDeviceFlip(activeDeviceFlip === flip ? null : flip);
  });

  flip.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    setDeviceFlip(activeDeviceFlip === flip ? null : flip);
  });
});

const pageIndexCurrent = document.querySelector('[data-page-current]');
const pageSections = [...document.querySelectorAll('[data-page-section]')];
let activePage = '01';

function updatePageIndex() {
  let nextPage = '01';
  const readingLine = window.innerHeight * 0.45;
  pageSections.forEach((section) => {
    if (section.getBoundingClientRect().top <= readingLine) nextPage = section.dataset.pageSection;
  });
  if (nextPage === activePage) return;
  activePage = nextPage;
  pageIndexCurrent.textContent = nextPage;
  if (!prefersReducedMotion) {
    pageIndexCurrent.animate([
      { opacity: .25, transform: 'translateY(4px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ], { duration: 260, easing: 'ease-out' });
  }
  document.querySelectorAll('.nav-links a').forEach((link) => {
    const target = document.querySelector(link.getAttribute('href'));
    link.classList.toggle('is-current', target?.dataset.pageSection === nextPage);
  });
}

window.addEventListener('scroll', updatePageIndex, { passive: true });
window.addEventListener('resize', updatePageIndex);
updatePageIndex();

