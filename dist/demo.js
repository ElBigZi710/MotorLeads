const byId = (id) => document.getElementById(id);
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

const examples = [
  { name: 'Porsche Panamera', price: 289900, status: 'Disponível', photo: 'showroom.jpg', alt: 'Porsche Panamera preto em uma estrada' },
  { name: 'Ferrari 488 GTB', price: 2399900, status: 'Reservado', photo: 'ferrari.webp', alt: 'Ferrari vermelha em frente a uma casa ao pôr do sol' },
];
const vehicles = examples.map((vehicle) => ({ ...vehicle }));
const notes = { Disponível: 'Disponível para consulta', Reservado: 'Reserva em andamento', Vendido: 'Veículo fora do estoque' };
const listingContent = document.querySelector('.listing-content');
const vehiclePhoto = byId('vehicle-photo');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let currentVehicle = 0;
let cardAnimation;

for (const vehicle of vehicles.slice(1)) {
  const preload = new Image();
  preload.src = vehicle.photo;
}

function renderVehicle(animateCard = false) {
  const vehicle = vehicles[currentVehicle];
  if (vehiclePhoto.getAttribute('src') !== vehicle.photo) {
    vehiclePhoto.src = vehicle.photo;
    vehiclePhoto.alt = vehicle.alt;
  }
  byId('vehicle-name').textContent = vehicle.name;
  byId('vehicle-price').textContent = currency.format(vehicle.price);
  const badge = byId('vehicle-status');
  badge.textContent = vehicle.status;
  badge.dataset.availability = vehicle.status;
  byId('listing-note').textContent = notes[vehicle.status];

  cardAnimation?.cancel();
  if (animateCard && !reducedMotion.matches) {
    cardAnimation = listingContent.animate(
      [{ opacity: .72, transform: 'translateX(8px)' }, { opacity: 1, transform: 'none' }],
      { duration: 180, easing: 'ease-out' },
    );
  }
}

function syncInventory() {
  const vehicle = vehicles[currentVehicle];
  byId('vehicle').value = vehicle.name;
  byId('price').value = vehicle.price;
  byId('availability').value = vehicle.status;
  byId('vehicle-count').textContent = (currentVehicle + 1) + ' / ' + vehicles.length;
  renderVehicle(true);
}

function changeVehicle(direction) {
  currentVehicle = (currentVehicle + direction + vehicles.length) % vehicles.length;
  syncInventory();
}

byId('vehicle-prev').addEventListener('click', () => changeVehicle(-1));
byId('vehicle-next').addEventListener('click', () => changeVehicle(1));

let swipeStart;
vehiclePhoto.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'touch' || !event.isPrimary) return;
  swipeStart = { x: event.clientX, y: event.clientY };
});
vehiclePhoto.addEventListener('pointercancel', () => { swipeStart = undefined; });
vehiclePhoto.addEventListener('pointerup', (event) => {
  if (!swipeStart || !event.isPrimary) return;
  const dx = event.clientX - swipeStart.x;
  const dy = event.clientY - swipeStart.y;
  swipeStart = undefined;
  if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    changeVehicle(dx < 0 ? 1 : -1);
  }
});

const inventory = byId('inventory');
inventory.addEventListener('submit', (event) => event.preventDefault());
inventory.addEventListener('input', (event) => {
  const vehicle = vehicles[currentVehicle];
  const field = event.target;
  if (field.id === 'vehicle') vehicle.name = field.value.trim() || examples[currentVehicle].name;
  if (field.id === 'price' && field.validity.valid) vehicle.price = field.valueAsNumber;
  if (field.id === 'availability') vehicle.status = field.value;
  renderVehicle();
  if (field.id === 'availability' && !reducedMotion.matches) {
    byId('vehicle-status').animate(
      [{ transform: 'scale(.94)' }, { transform: 'scale(1)' }],
      { duration: 160, easing: 'ease-out' },
    );
  }
});

byId('reset-vehicle').addEventListener('click', () => {
  vehicles[currentVehicle] = { ...examples[currentVehicle] };
  syncInventory();
});

byId('brief').addEventListener('submit', (event) => {
  event.preventDefault();
  const store = byId('store').value.trim();
  const goal = byId('goal').value.trim();
  const improvements = byId('improvements').value.trim();
  const stockMethod = byId('stock-method').value.trim();
  const fields = [['store', store], ['goal', goal], ['stock-method', stockMethod]];
  const missing = fields.find(([, value]) => !value);
  if (missing) {
    byId('brief-status').textContent = 'Preencha os campos obrigatórios.';
    byId(missing[0]).focus();
    return;
  }

  const number = event.currentTarget.dataset.whatsapp;
  if (!/^[1-9][0-9]{7,14}$/.test(number)) {
    byId('brief-status').textContent = 'O WhatsApp da Motor Leads está sendo configurado.';
    return;
  }

  const message = [
    'Olá, Motor Leads! Quero conversar sobre um site para a minha loja.',
    'Loja: ' + store,
    'O que imagino para o site: ' + goal,
    'O que gostaria de melhorar: ' + (improvements || 'Não informado'),
    'Como gerencio o estoque hoje: ' + stockMethod,
  ].join('\n\n');
  window.location.assign('https://wa.me/' + number + '?text=' + encodeURIComponent(message));
});
