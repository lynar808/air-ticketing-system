// Simple Air Ticketing System (client-side demo).
// - Loads flights from data/flights.sample.json
// - Filters & sorts
// - Seat selection (A-F x 10 rows)
// - Booking stored in localStorage
// - PWA install button

const state = {
  flights: [],
  filtered: [],
  selectedFlight: null,
  selectedSeats: new Set(),
};

const el = (id) => document.getElementById(id);

async function loadFlights() {
  try {
    const res = await fetch('data/flights.sample.json');
    state.flights = await res.json();
  } catch (e) {
    console.error('Failed to load flights', e);
    state.flights = [];
  }
  initDatalists();
}

function initDatalists() {
  const cities = new Set();
  state.flights.forEach(f => { cities.add(f.from); cities.add(f.to); });
  const dl = el('cityList');
  dl.innerHTML = [...cities].sort().map(c => `<option value="${c}">`).join('');

  const airlineSel = el('airlineFilter');
  const airlines = [...new Set(state.flights.map(f => f.airline))].sort();
  airlineSel.innerHTML = '<option value="">All</option>' + airlines.map(a => `<option>${a}</option>`).join('');
}

function minutes(s) {
  const [h,m] = s.split(':').map(Number);
  return h*60+m;
}

function durationMin(f){ return minutes(f.arrive) - minutes(f.depart); }

function formatMoney(n) { return new Intl.NumberFormat(undefined,{style:'currency', currency: 'USD'}).format(n); }

function search(e){
  e.preventDefault();
  const from = el('from').value.trim().toUpperCase();
  const to = el('to').value.trim().toUpperCase();
  const date = el('date').value;
  const pax = Number(el('pax').value||1);
  const cabin = el('cabin').value;

  let list = state.flights.filter(f =>
    f.from.toUpperCase().includes(from) &&
    f.to.toUpperCase().includes(to) &&
    (!date || f.date === date) &&
    (!cabin || f.cabin === cabin) &&
    (f.seatsAvailable >= pax)
  );

  const af = el('airlineFilter').value;
  if (af) list = list.filter(f => f.airline === af);

  const sortBy = el('sortBy').value;
  list.sort((a,b)=>{
    if (sortBy==='price') return a.price - b.price;
    if (sortBy==='depart') return minutes(a.depart) - minutes(b.depart);
    if (sortBy==='duration') return durationMin(a) - durationMin(b);
    return 0;
  });

  state.filtered = list;
  renderResults();
}

function renderResults(){
  const ul = el('results');
  const card = el('resultsCard');
  card.hidden = false;
  if (!state.filtered.length){ ul.innerHTML = '<li>No flights found.</li>'; return; }
  ul.innerHTML = state.filtered.map(f=>`
    <li class="item">
      <div>
        <div class="meta">
          <span class="badge">${f.airline}</span>
          <span>${f.code}</span>
          <span>${f.from} → ${f.to}</span>
          <span>${f.date}</span>
          <span>${f.depart}–${f.arrive} (${Math.floor(durationMin(f)/60)}h ${durationMin(f)%60}m)</span>
          <span class="badge">${f.cabin}</span>
        </div>
        <div class="meta">Seats left: ${f.seatsAvailable}</div>
      </div>
      <div>
        <div class="price">${formatMoney(f.price)}</div>
        <button class="btn" data-code="${f.code}">Book</button>
      </div>
    </li>
  `).join('');
  ul.querySelectorAll('button.btn').forEach(b=> b.addEventListener('click', ()=> openBook(b.dataset.code)));
}

function openBook(code){
  const f = state.flights.find(x=>x.code===code);
  state.selectedFlight = f;
  state.selectedSeats = new Set();
  el('seatMap').innerHTML = '';
  buildSeatMap(f);
  el('seatHint').textContent = `Select up to ${Math.min(5, f.seatsAvailable)} seats.`;
  el('flightSummary').innerHTML = `
    <div class="meta">
      <span class="badge">${f.airline}</span>
      <strong>${f.code}</strong>
      <span>${f.from} → ${f.to}</span>
      <span>${f.date} • ${f.depart}–${f.arrive}</span>
      <span>${f.cabin}</span>
      <span class="price">${formatMoney(f.price)}</span>
    </div>`;
  el('sheetTitle').textContent = 'Book ' + f.code;
  document.getElementById('bookDialog').showModal();
}

function buildSeatMap(f){
  const map = el('seatMap');
  const rows = 10, cols = ['A','B','C','D','E','F'];
  const taken = new Set(f.takenSeats||[]);
  for(let r=1;r<=rows;r++){
    for (let c of cols){
      const id = r + c;
      const div = document.createElement('div');
      div.className = 'seat';
      div.textContent = id;
      if (taken.has(id)) div.classList.add('taken');
      div.addEventListener('click', ()=>{
        if (div.classList.contains('taken')) return;
        if (state.selectedSeats.has(id)) { state.selectedSeats.delete(id); div.classList.remove('sel'); }
        else {
          if (state.selectedSeats.size >= 5) return;
          state.selectedSeats.add(id); div.classList.add('sel');
        }
      });
      map.appendChild(div);
    }
  }
}

function saveBooking(b){
  const all = JSON.parse(localStorage.getItem('bookings')||'[]');
  all.push(b);
  localStorage.setItem('bookings', JSON.stringify(all));
  renderBookings();
}

function renderBookings(){
  const ul = el('bookings');
  const all = JSON.parse(localStorage.getItem('bookings')||'[]');
  if (!all.length){ ul.innerHTML = '<li class="item"><div>No bookings yet.</div></li>'; return; }
  ul.innerHTML = all.map(b=>`
    <li class="item">
      <div>
        <div class="meta">
          <span class="badge">${b.airline}</span>
          <strong>${b.code}</strong>
          <span>${b.from} → ${b.to}</span>
          <span>${b.date} • ${b.depart}–${b.arrive}</span>
          <span>${b.cabin}</span>
        </div>
        <div class="meta">Passenger: ${b.name} • Seats: ${b.seats.join(', ')}</div>
      </div>
      <div>
        <div class="price">${formatMoney(b.total)}</div>
      </div>
    </li>
  `).join('');
}

function handleBookingSubmit(e){
  e.preventDefault();
  const f = state.selectedFlight;
  const name = el('passengerName').value.trim();
  const phone = el('passengerPhone').value.trim();
  const email = el('passengerEmail').value.trim();
  const seats = [...state.selectedSeats];
  if (!name || !phone) return;
  if (!seats.length) { alert('Select at least one seat'); return; }

  const total = seats.length * f.price;
  saveBooking({
    airline: f.airline, code: f.code, from: f.from, to: f.to, date: f.date,
    depart: f.depart, arrive: f.arrive, cabin: f.cabin,
    name, phone, email, seats, total
  });
  document.getElementById('bookDialog').close();
  el('bookForm').reset();
}

let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e)=>{
  e.preventDefault();
  deferredPrompt = e;
  const btn = el('installBtn');
  btn.hidden = false;
  btn.addEventListener('click', async ()=>{
    btn.hidden = true;
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
    }
  });
});

window.addEventListener('load', ()=>{
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
  loadFlights();
  el('searchForm').addEventListener('submit', search);
  el('sortBy').addEventListener('change', search);
  el('airlineFilter').addEventListener('change', search);
  el('closeSheet').addEventListener('click', ()=> document.getElementById('bookDialog').close());
  el('cancelBook').addEventListener('click', ()=> document.getElementById('bookDialog').close());
  el('bookForm').addEventListener('submit', handleBookingSubmit);
  renderBookings();
});
