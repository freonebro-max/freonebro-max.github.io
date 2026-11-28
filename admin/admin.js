const storageKey = 'service-center-content-v1';
const form = document.querySelector('#content-form');
const servicesEditor = document.querySelector('#services-editor');
const toast = document.querySelector('.toast');
const deviceOrder = ['smartphones', 'laptops', 'tablets'];
let content;
let publishedContent;
let activeDevice = 'smartphones';
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 4000);
}

function isValidContent(value) {
  return value && value.contacts && value.devices && deviceOrder.every((deviceKey) => {
    const device = value.devices[deviceKey];
    return device && typeof device.label === 'string' && Array.isArray(device.services) && device.services.length > 0 && device.services.every((service) =>
      typeof service.id === 'string' && typeof service.name === 'string' && Number.isFinite(Number(service.price)) && Number(service.price) >= 0 && typeof service.duration === 'string'
    );
  });
}

function fillContacts() {
  Object.entries(content.contacts).forEach(([key, value]) => {
    const input = form.elements.namedItem(key);
    if (input) input.value = value;
  });
}

function renderServices() {
  servicesEditor.replaceChildren();
  content.devices[activeDevice].services.forEach((service, index) => {
    const row = document.createElement('div');
    row.className = 'editor-row';
    const createField = (labelText, fieldName, type, value, attributes = {}) => {
      const label = document.createElement('label');
      label.className = 'field';
      const caption = document.createElement('span');
      caption.textContent = labelText;
      const input = document.createElement('input');
      input.type = type;
      input.dataset.serviceField = fieldName;
      input.required = true;
      Object.assign(input, attributes);
      input.value = value;
      label.append(caption, input);
      return label;
    };
    row.append(
      createField('Название услуги', 'name', 'text', service.name),
      createField('Цена от, ₽', 'price', 'number', service.price, { min: '0', step: '10' }),
      createField('Срок ремонта', 'duration', 'text', service.duration)
    );
    row.querySelectorAll('[data-service-field]').forEach((input) => {
      input.addEventListener('input', () => {
        const field = input.dataset.serviceField;
        service[field] = field === 'price' ? Number(input.value) : input.value;
      });
    });
    row.dataset.serviceIndex = String(index);
    servicesEditor.append(row);
  });
}

function collectForm() {
  deviceOrder.forEach((deviceKey) => {
    content.devices[deviceKey].services.forEach((service) => {
      service.price = Number(service.price) || 0;
    });
  });
  return content;
}

form.addEventListener('input', (event) => {
  const input = event.target;
  if (input.name && Object.hasOwn(content.contacts, input.name)) content.contacts[input.name] = input.value;
});

document.querySelectorAll('[data-admin-device]').forEach((button) => {
  button.addEventListener('click', () => {
    activeDevice = button.dataset.adminDevice;
    document.querySelectorAll('[data-admin-device]').forEach((tab) => {
      const isActive = tab === button;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-selected', String(isActive));
    });
    renderServices();
  });
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  localStorage.setItem(storageKey, JSON.stringify(collectForm()));
  showToast('Сохранено. Цены и контакты обновлены в этом браузере.');
});

document.querySelector('#reset-content').addEventListener('click', () => {
  content = structuredClone(publishedContent);
  localStorage.removeItem(storageKey);
  fillContacts();
  renderServices();
  showToast('Восстановлены значения из опубликованного content.json.');
});

document.querySelector('#export-content').addEventListener('click', () => {
  if (!form.reportValidity()) return;
  const data = JSON.stringify(collectForm(), null, 2);
  const url = URL.createObjectURL(new Blob([`${data}\n`], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'content.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Файл content.json скачан. Замените им файл сайта и повторите деплой.');
});

document.querySelector('#import-content').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const imported = JSON.parse(await file.text());
    if (!isValidContent(imported)) throw new Error('Invalid content');
    content = imported;
    fillContacts();
    renderServices();
    showToast('Конфигурация загружена. Нажмите «Сохранить», чтобы применить её.');
  } catch {
    showToast('Не удалось загрузить файл: проверьте структуру JSON.');
  }
  event.target.value = '';
});

async function init() {
  const response = await fetch('../content.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('Content load failed');
  publishedContent = await response.json();
  try {
    const saved = localStorage.getItem(storageKey);
    const savedContent = saved ? JSON.parse(saved) : null;
    content = savedContent && isValidContent(savedContent) ? savedContent : structuredClone(publishedContent);
  } catch {
    content = structuredClone(publishedContent);
  }
  fillContacts();
  renderServices();
}

init().catch(() => showToast('Не удалось загрузить content.json. Обновите страницу.'));
