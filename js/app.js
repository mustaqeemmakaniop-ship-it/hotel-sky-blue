/**
 * Hotel Sky Blue - Clean, Lightweight JavaScript
 * Powered by standard Bootstrap 5 components
 */

const CURRENCIES = {
  INR: { symbol: '₹', rate: 1.0 },
  USD: { symbol: '$', rate: 0.012 },
  EUR: { symbol: '€', rate: 0.011 },
  AED: { symbol: 'AED ', rate: 0.044 }
};

let activeCurrency = 'INR';

document.addEventListener('DOMContentLoaded', () => {
  setupDefaultDates();
  calculateBookingPrice();
  updateQuickBarEstimate();
  setupMobileNavAutoClose();
  setupScrollInteractions();
  setupRevealAnimations();
});

// Safe Bootstrap Modal & Collapse helpers (work even if CDN fails/slow)
function openModalById(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
    bootstrap.Modal.getOrCreateInstance(el).show();
  } else {
    el.classList.add('show');
    el.style.display = 'block';
    el.removeAttribute('aria-hidden');
    document.body.classList.add('modal-open');
  }
}

function closeModalById(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
    const inst = bootstrap.Modal.getInstance(el) || bootstrap.Modal.getOrCreateInstance(el);
    inst.hide();
  } else {
    el.classList.remove('show');
    el.style.display = 'none';
    el.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  }
}

// Auto-close mobile navbar when a link is clicked
function setupMobileNavAutoClose() {
  const navCollapse = document.getElementById('navbarNav');
  if (!navCollapse) return;
  const navItems = navCollapse.querySelectorAll('.nav-link, .btn');
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      if (navCollapse.classList.contains('show')) {
        if (typeof bootstrap !== 'undefined' && bootstrap.Collapse) {
          const bsCollapse = bootstrap.Collapse.getInstance(navCollapse) || new bootstrap.Collapse(navCollapse);
          bsCollapse.hide();
        } else {
          navCollapse.classList.remove('show');
        }
      }
    });
  });
}

// Setup default check-in and check-out dates
function setupDefaultDates() {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const checkout = new Date(tomorrow);
  checkout.setDate(checkout.getDate() + 2);

  const toDateInputString = (d) => d.toISOString().split('T')[0];

  const inStr = toDateInputString(tomorrow);
  const outStr = toDateInputString(checkout);

  ['quickCheckin', 'modalCheckin'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.value = inStr; el.min = toDateInputString(today); }
  });

  ['quickCheckout', 'modalCheckout'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.value = outStr; el.min = inStr; }
  });
}

// Currency Switcher
function changeCurrency(currCode) {
  if (!CURRENCIES[currCode]) return;
  activeCurrency = currCode;
  const { symbol, rate } = CURRENCIES[currCode];

  // Update room cards
  document.querySelectorAll('.room-card-price[data-price]').forEach(el => {
    const baseInr = parseFloat(el.getAttribute('data-price'));
    const converted = Math.round(baseInr * rate);
    el.innerHTML = `${symbol}${converted.toLocaleString('en-IN')} <span class="fs-6 text-muted fw-normal">/ night</span>`;
  });

  calculateBookingPrice();
}

function formatPrice(inrAmount) {
  const { symbol, rate } = CURRENCIES[activeCurrency] || CURRENCIES.INR;
  const val = Math.round(inrAmount * rate);
  return `${symbol}${val.toLocaleString('en-IN')}`;
}

// Calculate Price for Booking
function calculateBookingPrice() {
  const inVal = document.getElementById('modalCheckin')?.value;
  const outVal = document.getElementById('modalCheckout')?.value;
  const roomSelect = document.getElementById('modalRoom');

  if (!roomSelect) return;

  const selectedOption = roomSelect.options[roomSelect.selectedIndex];
  const roomPriceINR = parseFloat(selectedOption?.value || 2000);
  const roomName = selectedOption?.getAttribute('data-name') || 'Standard Double';

  // Sync & sanitize modal check-out when check-in changes
  const modalIn = document.getElementById('modalCheckin');
  const modalOut = document.getElementById('modalCheckout');
  if (inVal && outVal && modalOut) {
    const dIn = new Date(inVal);
    const minOut = new Date(dIn);
    minOut.setDate(minOut.getDate() + 1);
    const minOutStr = minOut.toISOString().split('T')[0];
    modalOut.min = minOutStr;
    if (new Date(outVal) <= dIn) {
      modalOut.value = minOutStr;
    }
  }

  const finalOutVal = modalOut?.value || outVal;
  let nights = 1;
  if (inVal && finalOutVal) {
    const dIn = new Date(inVal);
    const dOut = new Date(finalOutVal);
    const diff = Math.ceil((dOut - dIn) / (1000 * 60 * 60 * 24));
    if (diff > 0) nights = diff;
  }

  const grandTotal = roomPriceINR * nights;

  // Update modal summary elements
  const labelEl = document.getElementById('modalRoomLabel');
  const roomCostEl = document.getElementById('modalRoomCost');
  const totalCostEl = document.getElementById('modalTotalCost');

  if (labelEl) labelEl.innerText = `${roomName} (${nights} night${nights > 1 ? 's' : ''})`;
  if (roomCostEl) roomCostEl.innerText = formatPrice(grandTotal);
  if (totalCostEl) totalCostEl.innerText = formatPrice(grandTotal);

  return { nights, roomName, grandTotal };
}

// Open booking modal pre-selecting a room from the card
function openBookingWithRoom(roomValue) {
  const select = document.getElementById('modalRoom');
  if (select) {
    select.value = roomValue;
  }
  calculateBookingPrice();
  openModalById('bookingModal');
}

// Sync from Quick Bar on Hero
function syncQuickBarAndOpen() {
  const qIn = document.getElementById('quickCheckin')?.value;
  const qOut = document.getElementById('quickCheckout')?.value;
  const qRoom = document.getElementById('quickRoom')?.value;
  const qGuests = document.getElementById('quickGuests')?.value;

  if (qIn) document.getElementById('modalCheckin').value = qIn;
  if (qOut) document.getElementById('modalCheckout').value = qOut;
  if (qRoom) document.getElementById('modalRoom').value = qRoom;
  if (qGuests) document.getElementById('modalGuests').value = qGuests;

  calculateBookingPrice();
  openModalById('bookingModal');
}

// Format dates to human-friendly format (e.g. 25 Oct 2026)
function formatHumanDate(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    }
  }
  return dateStr;
}

// Format clean, simple, and easy-to-read voucher for Hotel WhatsApp
function formatVoucherMessage(res) {
  const inDate = formatHumanDate(res.checkIn);
  const outDate = formatHumanDate(res.checkOut);

  return (
    `🏨 *Hotel Sky Blue, Surat* — New Room Booking Request\n` +
    `-----------------------------------------\n` +
    `📋 *Booking Ref:* #${res.ref}\n` +
    `👤 *Guest Name:* ${res.guestName}\n` +
    (res.guestPhone ? `📞 *Customer Phone:* ${res.guestPhone}\n` : '') +
    `🛏️ *Room Type:* ${res.roomName}\n` +
    `👥 *Guests:* ${res.guests || '2'} Person(s)\n` +
    `📅 *Check-In:* ${inDate} (From 12:00 PM)\n` +
    `📅 *Check-Out:* ${outDate} (Until 11:30 AM)\n` +
    `🌙 *Total Stay:* ${res.nights} Night${res.nights > 1 ? 's' : ''}\n` +
    `💰 *Total Amount:* ${res.total}\n` +
    `💳 *Payment:* Pay at Hotel (Cash / UPI)\n` +
    `-----------------------------------------\n` +
    `⚠️ *Hotel Policy:* Unmarried couples are strictly not allowed. Valid Govt Photo ID required at check-in.\n` +
    `-----------------------------------------\n` +
    `📍 *Hotel Address:*\n` +
    `4th Floor, Scarlet Mall, Anand Mahal Road,\n` +
    `Adajan, Surat, Gujarat - 395009\n` +
    `-----------------------------------------\n` +
    `Hello Hotel Sky Blue, please confirm my room booking. Thank you!`
  );
}

// Handle Booking Form Submission - Direct WhatsApp Booking & Voucher
function handleBookingSubmit(event) {
  event.preventDefault();

  const name = document.getElementById('modalName')?.value.trim() || 'Guest';
  const rawPhone = document.getElementById('modalPhone')?.value.trim() || '';
  const inVal = document.getElementById('modalCheckin')?.value;
  const outVal = document.getElementById('modalCheckout')?.value;
  const guests = document.getElementById('modalGuests')?.value || '2';

  // Sanitize phone number (remove non-digits)
  let cleanPhone = rawPhone.replace(/\D/g, '');
  if (cleanPhone.length === 12 && cleanPhone.startsWith('91')) {
    cleanPhone = cleanPhone.slice(2);
  } else if (cleanPhone.length === 11 && cleanPhone.startsWith('0')) {
    cleanPhone = cleanPhone.slice(1);
  }

  const formattedPhone = cleanPhone.length === 10 ? `+91 ${cleanPhone}` : rawPhone;

  if (!inVal || !outVal) {
    alert('Please select Check-In and Check-Out dates.');
    return;
  }

  if (new Date(outVal) <= new Date(inVal)) {
    alert('Check-out date must be after check-in date.');
    return;
  }

  const p = calculateBookingPrice();
  const bookingRef = 'SB-' + Math.floor(100000 + Math.random() * 900000);

  const reservation = {
    ref: bookingRef,
    guestName: name,
    guestPhone: formattedPhone,
    cleanPhone: cleanPhone,
    guests: guests,
    roomName: p.roomName,
    checkIn: inVal,
    checkOut: outVal,
    nights: p.nights,
    total: formatPrice(p.grandTotal),
    bookingDate: new Date().toLocaleDateString()
  };

  // Build official voucher message for WhatsApp
  const voucherMsg = formatVoucherMessage(reservation);
  const waHotelUrl = `https://wa.me/919824121554?text=${encodeURIComponent(voucherMsg)}`;

  // Save to localStorage
  try {
    const list = JSON.parse(localStorage.getItem('sky_blue_bookings') || '[]');
    list.unshift(reservation);
    localStorage.setItem('sky_blue_bookings', JSON.stringify(list));
  } catch (err) {
    console.error('Storage error:', err);
  }

  // Populate voucher view
  if (document.getElementById('voucherRef')) document.getElementById('voucherRef').innerText = '#' + reservation.ref;
  if (document.getElementById('voucherName')) document.getElementById('voucherName').innerText = reservation.guestName;
  if (document.getElementById('voucherPhone')) document.getElementById('voucherPhone').innerText = formattedPhone || 'N/A';
  if (document.getElementById('voucherRoom')) document.getElementById('voucherRoom').innerText = reservation.roomName;
  if (document.getElementById('voucherGuests')) document.getElementById('voucherGuests').innerText = `${reservation.guests || '2'} Person(s)`;
  if (document.getElementById('voucherCheckin')) document.getElementById('voucherCheckin').innerText = formatHumanDate(reservation.checkIn);
  if (document.getElementById('voucherCheckout')) document.getElementById('voucherCheckout').innerText = formatHumanDate(reservation.checkOut);
  if (document.getElementById('voucherTotal')) document.getElementById('voucherTotal').innerText = reservation.total;

  const fallbackLink = document.getElementById('waDirectFallback');
  if (fallbackLink) {
    fallbackLink.href = waHotelUrl;
  }

  // Toggle views inside modal
  document.getElementById('bookingFormPane').style.display = 'none';
  document.getElementById('bookingSuccessPane').style.display = 'block';

  // Automatically open WhatsApp with Hotel Sky Blue (+91 98241 21554) containing the complete voucher!
  window.open(waHotelUrl, '_blank');
}

// Reset booking form when modal closes
document.addEventListener('hidden.bs.modal', function(event) {
  if (event.target.id === 'bookingModal') {
    document.getElementById('bookingFormPane').style.display = 'block';
    document.getElementById('bookingSuccessPane').style.display = 'none';
  }
});

// Search Booking from Storage
function handleSearchBooking(event) {
  event.preventDefault();
  const query = document.getElementById('searchQuery')?.value.trim().toUpperCase();
  const resultsDiv = document.getElementById('searchResults');
  if (!query || !resultsDiv) return;

  let list = [];
  try {
    list = JSON.parse(localStorage.getItem('sky_blue_bookings') || '[]');
  } catch (e) {
    list = [];
  }

  const matches = list.filter(b => 
    b.ref.toUpperCase().includes(query) || 
    (b.guestPhone && b.guestPhone.includes(query)) ||
    (b.guestName && b.guestName.toUpperCase().includes(query))
  );

  if (matches.length === 0) {
    resultsDiv.innerHTML = `
      <div class="alert alert-secondary text-center my-3">
        No booking found matching "${query}". Please check your Reference or Email.
      </div>
    `;
    return;
  }

  resultsDiv.innerHTML = matches.map(b => `
    <div class="card mb-3 border shadow-sm">
      <div class="card-body">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <span class="fw-bold font-monospace text-primary fs-5">#${b.ref}</span>
          <span class="badge bg-primary">Confirmed</span>
        </div>
        <h6 class="card-title fw-bold mb-1">${b.roomName}</h6>
        <p class="text-muted small mb-2">Dates: ${b.checkIn} to ${b.checkOut} (${b.nights} nights)</p>
        <div class="d-flex justify-content-between pt-2 border-top small mb-3">
          <span>Guest: <strong>${b.guestName}</strong></span>
          <span class="fw-bold text-primary">${b.total}</span>
        </div>
        <div class="d-grid gap-2">
          ${b.cleanPhone && b.cleanPhone.length === 10 ? `
            <a href="https://wa.me/91${b.cleanPhone}?text=${encodeURIComponent(formatVoucherMessage(b))}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm fw-semibold d-flex align-items-center justify-content-center gap-1">
              <i class="fa-brands fa-whatsapp fs-6 text-primary"></i>
              <span>Send Voucher to Customer (+91 ${b.cleanPhone})</span>
            </a>
          ` : ''}
          <a href="https://wa.me/919824121554?text=${encodeURIComponent(formatVoucherMessage(b))}" target="_blank" rel="noopener" class="btn btn-primary btn-sm fw-semibold d-flex align-items-center justify-content-center gap-1">
            <i class="fa-solid fa-hotel fs-6"></i>
            <span>Send to Hotel Sky Blue Desk</span>
          </a>
        </div>
      </div>
    </div>
  `).join('');
}

// ==========================================================================
// Interactive Photo Gallery (Category Filter + Lightbox Tour)
// ==========================================================================
let currentGalleryIndex = 0;

function getVisibleGalleryCards() {
  const items = Array.from(document.querySelectorAll('#galleryGrid .gallery-item'));
  return items
    .filter(item => item.style.display !== 'none')
    .map(item => item.querySelector('.gallery-card'))
    .filter(Boolean);
}

function filterGallery(category, btnEl) {
  document.querySelectorAll('#gallery .gallery-filter-btn').forEach(btn => btn.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');

  document.querySelectorAll('#galleryGrid .gallery-item').forEach(item => {
    const matches = category === 'all' || item.getAttribute('data-category') === category;
    item.style.display = matches ? '' : 'none';
    if (matches) {
      item.classList.remove('fade-in-soft');
      void item.offsetWidth;
      item.classList.add('fade-in-soft');
    }
  });
}

function renderLightboxCard(cards, index) {
  if (!cards.length) return;
  currentGalleryIndex = ((index % cards.length) + cards.length) % cards.length;
  const card = cards[currentGalleryIndex];

  const imgEl = document.getElementById('lightboxImage');
  const titleEl = document.getElementById('lightboxTitle');
  const counterEl = document.getElementById('lightboxCounter');
  const bookBtn = document.getElementById('lightboxBookBtn');

  const src = card.getAttribute('data-src') || '';
  const title = card.getAttribute('data-title') || 'Hotel Photo';
  const roomVal = card.getAttribute('data-room') || '';

  if (imgEl) {
    imgEl.classList.remove('lightbox-pop');
    void imgEl.offsetWidth;
    imgEl.src = src;
    imgEl.alt = title;
    imgEl.classList.add('lightbox-pop');
  }
  if (titleEl) titleEl.innerText = title;
  if (counterEl) counterEl.innerText = `${currentGalleryIndex + 1} / ${cards.length}`;

  if (bookBtn) {
    bookBtn.setAttribute('data-room', roomVal || '2000');
    bookBtn.innerHTML = roomVal
      ? '<i class="fa-brands fa-whatsapp me-1"></i> Book This Room'
      : '<i class="fa-brands fa-whatsapp me-1"></i> Book Now';
  }
}

function openGalleryLightbox(cardEl) {
  const cards = getVisibleGalleryCards();
  const idx = cards.indexOf(cardEl);
  if (idx === -1) return;

  renderLightboxCard(cards, idx);
  openModalById('galleryLightboxModal');
}

function navigateGallery(step) {
  const cards = getVisibleGalleryCards();
  if (!cards.length) return;
  renderLightboxCard(cards, currentGalleryIndex + step);
}

function bookFromLightbox() {
  const bookBtn = document.getElementById('lightboxBookBtn');
  const roomVal = bookBtn?.getAttribute('data-room') || '2000';

  closeModalById('galleryLightboxModal');
  openBookingWithRoom(roomVal);
}

document.addEventListener('DOMContentLoaded', () => {
  // Keyboard support for gallery cards (Enter / Space) & lightbox (Left / Right)
  document.querySelectorAll('#galleryGrid .gallery-card, .facility-card').forEach(card => {
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.click();
      }
    });
  });

  document.addEventListener('keydown', e => {
    const lightboxEl = document.getElementById('galleryLightboxModal');
    if (!lightboxEl || !lightboxEl.classList.contains('show')) return;
    if (e.key === 'ArrowLeft') navigateGallery(-1);
    if (e.key === 'ArrowRight') navigateGallery(1);
  });

  // Mobile touch swipe support inside Lightbox
  const stage = document.querySelector('.lightbox-stage');
  let touchStartX = 0;
  if (stage) {
    stage.addEventListener('touchstart', e => {
      touchStartX = e.changedTouches[0]?.screenX || 0;
    }, { passive: true });
    stage.addEventListener('touchend', e => {
      const diff = (e.changedTouches[0]?.screenX || 0) - touchStartX;
      if (Math.abs(diff) > 45) {
        navigateGallery(diff < 0 ? 1 : -1);
      }
    }, { passive: true });
  }
});

// ==========================================================================
// Website-Wide Interactive Controls (Quick Bar, About, Rooms, Facilities, Copy, Scroll)
// ==========================================================================
function updateQuickBarEstimate() {
  const qInEl = document.getElementById('quickCheckin');
  const qOutEl = document.getElementById('quickCheckout');
  const qRoomEl = document.getElementById('quickRoom');
  const badgeEl = document.getElementById('quickEstimateBadge');
  if (!qInEl || !qOutEl || !qRoomEl || !badgeEl) return;

  const dIn = new Date(qInEl.value);
  if (!isNaN(dIn.getTime())) {
    const minOut = new Date(dIn);
    minOut.setDate(minOut.getDate() + 1);
    const minStr = minOut.toISOString().split('T')[0];
    qOutEl.min = minStr;
    if (!qOutEl.value || new Date(qOutEl.value) <= dIn) {
      qOutEl.value = minStr;
    }
  }

  let nights = 1;
  const dOut = new Date(qOutEl.value);
  if (!isNaN(dIn.getTime()) && !isNaN(dOut.getTime())) {
    const diff = Math.ceil((dOut - dIn) / (1000 * 60 * 60 * 24));
    if (diff > 0) nights = diff;
  }

  const rate = parseFloat(qRoomEl.value || 2000);
  const total = rate * nights;
  badgeEl.innerText = `${nights} Night${nights > 1 ? 's' : ''} • ${formatPrice(total)}`;
}

function switchAboutTab(tabKey, btnEl) {
  const map = {
    overview: 'aboutTabOverview',
    rules: 'aboutTabRules',
    nearby: 'aboutTabNearby'
  };
  Object.values(map).forEach(id => {
    const p = document.getElementById(id);
    if (p) {
      p.classList.add('d-none');
      p.classList.remove('fade-in-soft');
    }
  });
  const activePane = document.getElementById(map[tabKey]);
  if (activePane) {
    activePane.classList.remove('d-none');
    activePane.classList.add('fade-in-soft');
  }

  if (btnEl && btnEl.parentElement) {
    btnEl.parentElement.querySelectorAll('button').forEach(b => b.classList.remove('active'));
    btnEl.classList.add('active');
  }
}

function setModalNights(nights) {
  const modalIn = document.getElementById('modalCheckin');
  const modalOut = document.getElementById('modalCheckout');
  if (!modalIn || !modalOut) return;

  let dIn = modalIn.value ? new Date(modalIn.value) : new Date();
  if (isNaN(dIn.getTime())) dIn = new Date();
  if (!modalIn.value) {
    modalIn.value = dIn.toISOString().split('T')[0];
  }

  const dOut = new Date(dIn);
  dOut.setDate(dOut.getDate() + nights);
  modalOut.value = dOut.toISOString().split('T')[0];
  calculateBookingPrice();
}

let selectedStayNights = 1;

function filterRooms(type, btnEl) {
  if (btnEl && btnEl.parentElement) {
    btnEl.parentElement.querySelectorAll('button').forEach(b => b.classList.remove('active'));
    btnEl.classList.add('active');
  }

  document.querySelectorAll('#roomsGrid .room-item').forEach(item => {
    const matches = type === 'all' || item.getAttribute('data-room-type') === type;
    item.style.display = matches ? '' : 'none';
    if (matches) {
      item.classList.remove('fade-in-soft');
      void item.offsetWidth;
      item.classList.add('fade-in-soft');
    }
  });
}

function adjustStayNights(delta) {
  selectedStayNights = Math.max(1, Math.min(30, selectedStayNights + delta));
  const label = document.getElementById('roomStayNightsLabel');
  if (label) {
    label.innerText = `${selectedStayNights} Night${selectedStayNights > 1 ? 's' : ''}`;
  }

  document.querySelectorAll('.room-stay-total[data-unit-price]').forEach(el => {
    const unit = parseFloat(el.getAttribute('data-unit-price') || 2000);
    const total = unit * selectedStayNights;
    el.innerText = `${selectedStayNights} Night${selectedStayNights > 1 ? 's' : ''} Stay: ${formatPrice(total)}`;
  });
}

function openBookingWithStay(roomValue) {
  const modalIn = document.getElementById('modalCheckin');
  const modalOut = document.getElementById('modalCheckout');
  if (modalIn && modalOut && modalIn.value) {
    const dIn = new Date(modalIn.value);
    if (!isNaN(dIn.getTime())) {
      const dOut = new Date(dIn);
      dOut.setDate(dOut.getDate() + selectedStayNights);
      modalOut.value = dOut.toISOString().split('T')[0];
    }
  }
  openBookingWithRoom(roomValue);
}

function openSingleImageLightbox(src, title, roomVal) {
  const allBtn = document.querySelector('#gallery .gallery-filter-btn');
  const matchingCard = Array.from(document.querySelectorAll('#galleryGrid .gallery-card'))
    .find(c => c.getAttribute('data-src') === src);

  if (matchingCard) {
    filterGallery('all', allBtn);
    openGalleryLightbox(matchingCard);
    return;
  }

  const imgEl = document.getElementById('lightboxImage');
  const titleEl = document.getElementById('lightboxTitle');
  const counterEl = document.getElementById('lightboxCounter');
  const bookBtn = document.getElementById('lightboxBookBtn');

  if (imgEl) { imgEl.src = src; imgEl.alt = title; }
  if (titleEl) titleEl.innerText = title;
  if (counterEl) counterEl.innerText = 'Photo';
  if (bookBtn) bookBtn.setAttribute('data-room', roomVal || '2000');

  openModalById('galleryLightboxModal');
}

const FACILITY_DETAILS = {
  terrace: {
    icon: 'fa-solid fa-mountain-sun',
    title: 'Open Terrace — Fresh Air & Evening Sit-Out',
    desc: 'Enjoy peaceful mornings and breezy evenings on our 4th-floor open terrace overlooking Anand Mahal Road, Adajan — great for families and tea breaks.'
  },
  desk: {
    icon: 'fa-solid fa-bell-concierge',
    title: '24/7 Front Desk & Daily Housekeeping',
    desc: 'Friendly reception staff available around the clock for late-night arrivals, early check-outs, travel tips, and daily room cleaning.'
  },
  ac: {
    icon: 'fa-solid fa-snowflake',
    title: 'Split AC Rooms, Smart TV & Free High-Speed Wi-Fi',
    desc: 'Stay cool in Surat weather with individual AC controls, clean fresh linen, and complimentary high-speed Wi-Fi across all rooms.'
  },
  parking: {
    icon: 'fa-solid fa-square-parking',
    title: 'Free On-Site Private Parking & Lift Access',
    desc: 'Convenient private parking space at Scarlet Mall for cars, SUVs, and two-wheelers along with easy elevator access to the 4th floor.'
  }
};

function selectFacility(key, cardEl) {
  const info = FACILITY_DETAILS[key];
  if (!info) return;

  document.querySelectorAll('.facility-card').forEach(c => c.classList.remove('active'));
  if (cardEl) cardEl.classList.add('active');

  const iconEl = document.getElementById('facilityDetailIcon');
  const titleEl = document.getElementById('facilityDetailTitle');
  const descEl = document.getElementById('facilityDetailDesc');

  if (iconEl) iconEl.className = info.icon;
  if (titleEl) titleEl.innerText = info.title;
  if (descEl) descEl.innerText = info.desc;

  const panel = document.getElementById('facilityDetailPanel');
  if (panel) {
    panel.classList.remove('fade-in-soft');
    void panel.offsetWidth;
    panel.classList.add('fade-in-soft');
  }
}

function copyHotelText(text, btnEl) {
  const onCopied = () => {
    if (!btnEl) return;
    const origHtml = btnEl.innerHTML;
    btnEl.innerHTML = '<i class="fa-solid fa-check me-1"></i> Copied!';
    setTimeout(() => { btnEl.innerHTML = origHtml; }, 1800);
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(onCopied).catch(() => {});
  } else {
    const temp = document.createElement('textarea');
    temp.value = text;
    document.body.appendChild(temp);
    temp.select();
    try { document.execCommand('copy'); onCopied(); } catch (e) {}
    document.body.removeChild(temp);
  }
}

function setupScrollInteractions() {
  const backBtn = document.getElementById('backToTopBtn');
  const sections = Array.from(document.querySelectorAll('section[id]'));
  const navLinks = Array.from(document.querySelectorAll('#navbarNav .nav-link[href^="#"]'));

  const onScroll = () => {
    const y = window.scrollY || window.pageYOffset;
    if (backBtn) {
      backBtn.style.display = y > 350 ? 'flex' : 'none';
    }

    let currentId = 'home';
    sections.forEach(sec => {
      if (y + 130 >= sec.offsetTop) {
        currentId = sec.id;
      }
    });

    navLinks.forEach(link => {
      const target = link.getAttribute('href')?.slice(1);
      link.classList.toggle('active', target === currentId);
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function setupRevealAnimations() {
  const aboutCols = Array.from(document.querySelectorAll('#about .row.align-items-center > .col-lg-6'));
  aboutCols.forEach((col, i) => {
    col.classList.add('reveal-item', i % 2 === 0 ? 'reveal-left' : 'reveal-right');
  });

  const staggeredGroups = [
    document.querySelectorAll('#roomsGrid .room-card'),
    document.querySelectorAll('#facilities .facility-card'),
    document.querySelectorAll('#galleryGrid .gallery-card'),
    document.querySelectorAll('#contact .card')
  ];

  staggeredGroups.forEach(group => {
    Array.from(group).forEach((el, idx) => {
      el.classList.add('reveal-item');
      el.style.transitionDelay = `${(idx % 3) * 95}ms`;
    });
  });

  const singleTargets = Array.from(document.querySelectorAll('section:not(#home) .text-center, #facilityDetailPanel, #faq .accordion'));
  singleTargets.forEach(el => el.classList.add('reveal-item'));

  const allTargets = Array.from(document.querySelectorAll('.reveal-item'));
  if (!allTargets.length) return;

  if (typeof IntersectionObserver === 'undefined') {
    allTargets.forEach(el => el.classList.add('reveal-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('reveal-visible');
        setTimeout(() => { entry.target.style.transitionDelay = ''; }, 700);
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });

  allTargets.forEach(el => observer.observe(el));
}
