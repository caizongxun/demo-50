/* ==========================================================================
   KALTENHORN ALPINE RESORT — Interactive Engine
   - Cross-page persistent themes (alpine / timber / alpenglow)
   - Mobile navigation drawer (a11y + Escape + scroll lock)
   - Mountain Sector live telemetry switcher
   - Trail Difficulty Filter & My Ski Day Route builder
   - Alpine Pass, Rental & Lesson Trip Builder with cross-page localStorage sync
   - Lodge & Pass Reservation Desk with validation & KH-XXXX confirmation
   ========================================================================== */

(function () {
  'use strict';

  var THEME_KEY = 'kaltenhorn_theme';
  var PLAN_KEY = 'kaltenhorn_trip_plan_v1';
  var ROUTE_KEY = 'kaltenhorn_day_route_v1';

  /* ---------- 1. Persistent Theme Engine ---------- */
  function applyTheme(theme) {
    var valid = theme === 'timber' || theme === 'alpenglow' ? theme : 'alpine';
    document.documentElement.setAttribute('data-theme', valid);
    try {
      localStorage.setItem(THEME_KEY, valid);
    } catch (e) {}
    var btns = document.querySelectorAll('[data-theme-set]');
    for (var i = 0; i < btns.length; i++) {
      var isMatch = btns[i].getAttribute('data-theme-set') === valid;
      btns[i].setAttribute('aria-pressed', isMatch ? 'true' : 'false');
    }
  }

  function initThemes() {
    var saved = 'alpine';
    try {
      saved = localStorage.getItem(THEME_KEY) || 'alpine';
    } catch (e) {}
    applyTheme(saved);

    document.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-theme-set]');
      if (!btn) return;
      applyTheme(btn.getAttribute('data-theme-set'));
    });
  }

  /* ---------- 2. Mobile Drawer ---------- */
  function initDrawer() {
    var toggle = document.getElementById('menu-toggle');
    var drawer = document.getElementById('mobile-drawer');
    var closeBtn = document.getElementById('drawer-close');
    if (!toggle || !drawer || !closeBtn) return;

    function openDrawer() {
      drawer.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      closeBtn.focus();
    }

    function closeDrawer() {
      drawer.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }

    toggle.addEventListener('click', openDrawer);
    closeBtn.addEventListener('click', closeDrawer);
    drawer.addEventListener('click', function (ev) {
      if (ev.target === drawer) closeDrawer();
      if (ev.target.closest('.nav-link')) closeDrawer();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && drawer.classList.contains('is-open')) {
        closeDrawer();
        toggle.focus();
      }
    });
  }

  /* ---------- 3. Mountain Sector Telemetry (index.html) ---------- */
  var SECTORS = {
    glacier: {
      title: 'North Glacier Bowl',
      elevation: '2,650m – 3,240m',
      snow: '210 cm dry powder',
      lifts: '4 / 4 Open',
      wind: '14 km/h NW',
      desc: 'High-alpine glacial pitches with consistent dry snow from November through late April. Direct access via the Kaltenhorn Red Cableway with unobstructed views across the Valais ridge.',
      tags: ['Wide Red Cruisers', 'Steep Chutes', 'Avalanche Controlled', '08:15 First Chair']
    },
    timberline: {
      title: 'Timberline Larch Trees',
      elevation: '1,920m – 2,650m',
      snow: '165 cm packed powder',
      lifts: '5 / 5 Open',
      wind: '8 km/h Sheltered',
      desc: 'Sheltered larch glades and undulating fall-line pistes ideal for storm days. Protected visibility when upper bowls are socked in, with direct run-outs to the Mid-Mountain Hearth.',
      tags: ['Storm-Day Shelter', 'Gladed Powder', 'Carving Corduroy', 'Mid-Station Dining']
    },
    sunridge: {
      title: 'Sun Ridge Panorama',
      elevation: '2,100m – 2,840m',
      snow: '148 cm spring-firm',
      lifts: '3 / 4 Open',
      wind: '11 km/h SW',
      desc: 'South-facing panoramic cruising terrain bathed in morning and midday sun. Broad groomed boulevards built for rhythmic carving and relaxed multi-generational ski laps.',
      tags: ['South Exposure', 'Blue & Red Boulevards', 'Sun Terrace', 'Photo Ridge']
    },
    village: {
      title: 'Village Meadow & Nursery',
      elevation: '1,720m – 1,980m',
      snow: '120 cm groomed',
      lifts: '2 / 2 Open',
      wind: '5 km/h Calm',
      desc: 'Gentle rolling progression slopes directly beside the ski school plaza and boot room. Covered magic carpets and wide green return trails keep first-timers comfortable all day.',
      tags: ['Covered Carpets', 'Ski School Hub', 'Ski-In Chalet Return', 'Night Floodlights Thu']
    }
  };

  function initSectorTelemetry() {
    var tabs = document.querySelectorAll('[data-sector-tab]');
    if (!tabs.length) return;

    function renderSector(key) {
      var s = SECTORS[key] || SECTORS.glacier;
      var elTitle = document.getElementById('sector-title');
      var elDesc = document.getElementById('sector-desc');
      var elElev = document.getElementById('sector-elev');
      var elSnow = document.getElementById('sector-snow');
      var elLifts = document.getElementById('sector-lifts');
      var elWind = document.getElementById('sector-wind');
      var elTags = document.getElementById('sector-tags');

      if (elTitle) elTitle.textContent = s.title;
      if (elDesc) elDesc.textContent = s.desc;
      if (elElev) elElev.textContent = s.elevation;
      if (elSnow) elSnow.textContent = s.snow;
      if (elLifts) elLifts.textContent = s.lifts;
      if (elWind) elWind.textContent = s.wind;
      if (elTags) {
        elTags.innerHTML = '';
        s.tags.forEach(function (t) {
          var span = document.createElement('span');
          span.className = 'chip';
          span.textContent = t;
          elTags.appendChild(span);
        });
      }
      tabs.forEach(function (btn) {
        var active = btn.getAttribute('data-sector-tab') === key;
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }

    tabs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        renderSector(btn.getAttribute('data-sector-tab'));
      });
    });
    renderSector('glacier');
  }

  /* ---------- 4. Trail Difficulty Filter & My Day Route (runs.html) ---------- */
  var TRAILS = [
    { id: 't1', name: '01 · Edelweiss Promenade', diff: 'blue', label: 'Blue', sector: 'Village Meadow', length: '3.4 km', drop: '260 m', lift: 'Meadow Quad', status: 'Groomed 06:10' },
    { id: 't2', name: '04 · Sun Ridge Boulevard', diff: 'blue', label: 'Blue', sector: 'Sun Ridge', length: '5.1 km', drop: '580 m', lift: 'Panorama 6-Chair', status: 'Groomed 06:25' },
    { id: 't3', name: '09 · Larchwood Fall-Line', diff: 'red', label: 'Red', sector: 'Timberline', length: '4.6 km', drop: '710 m', lift: 'Timber Gondola', status: 'Fresh Corduroy' },
    { id: 't4', name: '12 · Glacier Crest Run', diff: 'red', label: 'Red', sector: 'North Glacier', length: '6.2 km', drop: '920 m', lift: 'Red Cableway', status: 'Packed Powder' },
    { id: 't5', name: '17 · Kaltenhorn Direct', diff: 'black', label: 'Black', sector: 'North Glacier', length: '2.9 km', drop: '840 m', lift: 'Summit T-Bar', status: 'Chalky Steep' },
    { id: 't6', name: '21 · Nordwand Bowl Route', diff: 'offpiste', label: 'Off-Piste', sector: 'North Glacier', length: '3.8 km', drop: '980 m', lift: 'Red Cableway', status: 'Guide Advised' }
  ];

  function loadRouteIds() {
    try {
      var raw = localStorage.getItem(ROUTE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveRouteIds(ids) {
    try {
      localStorage.setItem(ROUTE_KEY, JSON.stringify(ids));
    } catch (e) {}
  }

  function initTrailMatrix() {
    var grid = document.getElementById('trail-grid');
    if (!grid) return;
    var activeFilter = 'all';
    var savedIds = loadRouteIds();

    function updateRouteTray() {
      var countEl = document.getElementById('route-count');
      var vertEl = document.getElementById('route-vertical');
      var listEl = document.getElementById('route-names');
      var chosen = TRAILS.filter(function (t) { return savedIds.indexOf(t.id) !== -1; });
      var totalVert = chosen.reduce(function (acc, t) {
        return acc + parseInt(t.drop, 10);
      }, 0);
      if (countEl) countEl.textContent = String(chosen.length);
      if (vertEl) vertEl.textContent = totalVert.toLocaleString('en-US') + ' m';
      if (listEl) {
        listEl.textContent = chosen.length
          ? chosen.map(function (t) { return t.name.split('·')[1].trim(); }).join('  ->  ')
          : 'Select any trail above to assemble your morning lap list.';
      }
    }

    function renderTrails() {
      grid.innerHTML = '';
      var filtered = TRAILS.filter(function (t) {
        return activeFilter === 'all' || t.diff === activeFilter;
      });
      filtered.forEach(function (t) {
        var added = savedIds.indexOf(t.id) !== -1;
        var card = document.createElement('article');
        card.className = 'trail-card';
        card.innerHTML =
          '<div class="trail-top">' +
            '<strong>' + t.name + '</strong>' +
            '<span class="diff-badge diff-' + t.diff + '">' + t.label + '</span>' +
          '</div>' +
          '<div class="trail-specs mono">' +
            '<span>' + t.sector + '</span>' +
            '<span>Len: ' + t.length + '</span>' +
            '<span>Drop: ' + t.drop + '</span>' +
            '<span>Lift: ' + t.lift + '</span>' +
          '</div>' +
          '<div class="trail-top">' +
            '<span class="badge-open">' + t.status + '</span>' +
            '<button type="button" class="btn ' + (added ? 'btn-primary' : 'btn-ghost') + '" data-route-toggle="' + t.id + '">' +
              (added ? 'In My Day Route' : '+ Add to Route') +
            '</button>' +
          '</div>';
        grid.appendChild(card);
      });
      updateRouteTray();
    }

    document.querySelectorAll('[data-trail-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeFilter = btn.getAttribute('data-trail-filter');
        document.querySelectorAll('[data-trail-filter]').forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderTrails();
      });
    });

    grid.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-route-toggle]');
      if (!btn) return;
      var id = btn.getAttribute('data-route-toggle');
      var idx = savedIds.indexOf(id);
      if (idx === -1) savedIds.push(id);
      else savedIds.splice(idx, 1);
      saveRouteIds(savedIds);
      renderTrails();
    });

    var clearBtn = document.getElementById('route-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        savedIds = [];
        saveRouteIds(savedIds);
        renderTrails();
      });
    }

    renderTrails();
  }

  /* ---------- 5. Alpine Pass, Rental & Lesson Trip Builder (runs.html) ---------- */
  var PASS_RATES = {
    all_mountain: { name: 'All-Mountain Pass', adult: 78, youth: 54, child: 36 },
    glacier_fast: { name: 'Glacier Express Fast-Track', adult: 98, youth: 68, child: 46 },
    half_day: { name: 'Morning Half-Day Pass', adult: 52, youth: 36, child: 24 }
  };

  var RENTAL_RATES = {
    none: { name: 'Bringing Own Gear', perDay: 0 },
    carve: { name: 'All-Mountain Carve Kit', perDay: 42 },
    freeride: { name: 'Powder Freeride + Boots', perDay: 56 },
    kids_pack: { name: 'Junior Progression Kit', perDay: 26 }
  };

  var LESSON_RATES = {
    none: { name: 'No Instruction', flat: 0 },
    group_clinic: { name: 'Small-Group Technique Clinic (2h)', flat: 95 },
    private_half: { name: 'Private Instructor (Half Day)', flat: 260 },
    alpine_guide: { name: 'Certified Off-Piste Mountain Guide', flat: 390 }
  };

  function computePlan(state) {
    var pass = PASS_RATES[state.passTier] || PASS_RATES.all_mountain;
    var rental = RENTAL_RATES[state.rentalTier] || RENTAL_RATES.none;
    var lesson = LESSON_RATES[state.lessonTier] || LESSON_RATES.none;

    var totalSkiers = Math.max(1, state.adults + state.youth + state.children);
    var days = Math.max(1, Math.min(7, state.days));

    // Multi-day pass multiplier (4-5 days: 8% off passes; 6-7 days: 14% off passes)
    var multiDayPct = days >= 6 ? 0.14 : (days >= 4 ? 0.08 : 0);
    var rawPassTotal = days * (state.adults * pass.adult + state.youth * pass.youth + state.children * pass.child);
    var multiDayDisc = Math.round(rawPassTotal * multiDayPct);
    var passSubtotal = rawPassTotal - multiDayDisc;

    var rentalSubtotal = days * totalSkiers * rental.perDay;
    var lessonSubtotal = lesson.flat;

    var addonsSubtotal = 0;
    var addonNames = [];
    if (state.addonLocker) {
      addonsSubtotal += days * 14;
      addonNames.push('Heated Boot Locker');
    }
    if (state.addonThermal) {
      addonsSubtotal += totalSkiers * 48;
      addonNames.push('Thermal Spa Entry');
    }
    if (state.addonTransfer) {
      addonsSubtotal += 90;
      addonNames.push('Valley Rail Shuttle');
    }

    var preFamily = passSubtotal + rentalSubtotal + lessonSubtotal + addonsSubtotal;
    var familyDisc = totalSkiers >= 4 ? Math.round(preFamily * 0.08) : 0;
    var netBeforeTax = preFamily - familyDisc;
    var visitorTax = Math.round(days * totalSkiers * 4.5);
    var grandTotal = netBeforeTax + visitorTax;
    var perSkierDay = Math.round(grandTotal / (totalSkiers * days));

    var advice = 'Recommended sector: Timberline Larch Trees & Sun Ridge for balanced cruising.';
    if (state.passTier === 'glacier_fast' || state.lessonTier === 'alpine_guide') {
      advice = 'Priority Gondola boarding unlocked — start at North Glacier Bowl (3,240m) before 09:00 for fresh chalk.';
    } else if (state.children > 0) {
      advice = 'Family group detected — start at Village Meadow Nursery with ski-school check-in at 08:45.';
    }

    return {
      state: state,
      passName: pass.name,
      rentalName: rental.name,
      lessonName: lesson.name,
      addonNames: addonNames,
      totalSkiers: totalSkiers,
      days: days,
      rawPassTotal: rawPassTotal,
      multiDayDisc: multiDayDisc,
      passSubtotal: passSubtotal,
      rentalSubtotal: rentalSubtotal,
      lessonSubtotal: lessonSubtotal,
      addonsSubtotal: addonsSubtotal,
      familyDisc: familyDisc,
      visitorTax: visitorTax,
      grandTotal: grandTotal,
      perSkierDay: perSkierDay,
      advice: advice
    };
  }

  function initTripBuilder() {
    var form = document.getElementById('trip-builder-form');
    if (!form) return;

    var state = {
      days: 3,
      adults: 2,
      youth: 0,
      children: 0,
      passTier: 'all_mountain',
      rentalTier: 'carve',
      lessonTier: 'none',
      addonLocker: true,
      addonThermal: false,
      addonTransfer: false
    };

    try {
      var prev = JSON.parse(localStorage.getItem(PLAN_KEY) || 'null');
      if (prev && prev.state) {
        Object.assign(state, prev.state);
      }
    } catch (e) {}

    var elDays = document.getElementById('tb-days');
    var elPass = document.getElementById('tb-pass');
    var elRental = document.getElementById('tb-rental');
    var elLesson = document.getElementById('tb-lesson');
    var elLocker = document.getElementById('addon-locker');
    var elThermal = document.getElementById('addon-thermal');
    var elTransfer = document.getElementById('addon-transfer');

    if (elDays) elDays.value = String(state.days);
    if (elPass) elPass.value = state.passTier;
    if (elRental) elRental.value = state.rentalTier;
    if (elLesson) elLesson.value = state.lessonTier;
    if (elLocker) elLocker.checked = !!state.addonLocker;
    if (elThermal) elThermal.checked = !!state.addonThermal;
    if (elTransfer) elTransfer.checked = !!state.addonTransfer;

    function syncDisplay() {
      var calc = computePlan(state);
      var map = {
        'val-adults': String(state.adults),
        'val-youth': String(state.youth),
        'val-children': String(state.children),
        'out-days-label': calc.days + (calc.days === 1 ? ' Ski Day' : ' Ski Days') + ' · ' + calc.totalSkiers + (calc.totalSkiers === 1 ? ' Skier' : ' Skiers'),
        'out-pass-line': 'CHF ' + calc.passSubtotal.toLocaleString('en-US'),
        'out-rental-line': 'CHF ' + calc.rentalSubtotal.toLocaleString('en-US'),
        'out-lesson-line': 'CHF ' + calc.lessonSubtotal.toLocaleString('en-US'),
        'out-addons-line': 'CHF ' + calc.addonsSubtotal.toLocaleString('en-US'),
        'out-tax-line': 'CHF ' + calc.visitorTax.toLocaleString('en-US'),
        'out-grand-total': 'CHF ' + calc.grandTotal.toLocaleString('en-US'),
        'out-per-day': 'CHF ' + calc.perSkierDay.toLocaleString('en-US') + ' / skier / day',
        'out-advice': calc.advice
      };
      Object.keys(map).forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.textContent = map[id];
      });

      var discRow = document.getElementById('out-discount-row');
      var discVal = document.getElementById('out-discount-line');
      var totalDisc = calc.multiDayDisc + calc.familyDisc;
      if (discRow && discVal) {
        discRow.style.display = totalDisc > 0 ? 'flex' : 'none';
        discVal.textContent = '-CHF ' + totalDisc.toLocaleString('en-US');
      }

      try {
        localStorage.setItem(PLAN_KEY, JSON.stringify(calc));
      } catch (e) {}

      // If running inside demo_standalone.html, also refresh stay desk live
      if (typeof window.__refreshStayDesk === 'function') {
        window.__refreshStayDesk();
      }
    }

    form.addEventListener('click', function (ev) {
      var stepBtn = ev.target.closest('[data-step-target]');
      if (!stepBtn) return;
      var target = stepBtn.getAttribute('data-step-target');
      var delta = parseInt(stepBtn.getAttribute('data-step-delta'), 10);
      var minVal = target === 'adults' ? 1 : 0;
      var nextVal = Math.max(minVal, Math.min(8, (state[target] || 0) + delta));
      state[target] = nextVal;
      syncDisplay();
    });

    form.addEventListener('change', function () {
      if (elDays) state.days = parseInt(elDays.value, 10) || 3;
      if (elPass) state.passTier = elPass.value;
      if (elRental) state.rentalTier = elRental.value;
      if (elLesson) state.lessonTier = elLesson.value;
      if (elLocker) state.addonLocker = elLocker.checked;
      if (elThermal) state.addonThermal = elThermal.checked;
      if (elTransfer) state.addonTransfer = elTransfer.checked;
      syncDisplay();
    });

    var sendBtn = document.getElementById('send-to-stay-btn');
    if (sendBtn) {
      sendBtn.addEventListener('click', function () {
        syncDisplay();
        var standaloneStayTab = document.querySelector('[data-standalone-view="stay"]');
        if (standaloneStayTab) {
          standaloneStayTab.click();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          window.location.href = 'stay.html#reservation-desk';
        }
      });
    }

    syncDisplay();
  }

  /* ---------- 6. Chalet Selection & Reservation Desk (stay.html) ---------- */
  var CHALETS = {
    timber_ridge: { name: 'Timber Ridge Chalet (Ski-In)', nightly: 490, sleeps: 'Up to 6 guests' },
    glacier_suite: { name: 'Glacier View Alpine Suite', nightly: 340, sleeps: 'Up to 3 guests' },
    hearthside: { name: 'Hearthside Family Duplex', nightly: 410, sleeps: 'Up to 5 guests' }
  };

  function initStayDesk() {
    var form = document.getElementById('reservation-form');
    if (!form) return;

    var selectedChalet = 'timber_ridge';
    var elChaletSelect = document.getElementById('res-chalet');
    var elNights = document.getElementById('res-nights');
    var elBoard = document.getElementById('res-board');

    function getSavedPlan() {
      try {
        return JSON.parse(localStorage.getItem(PLAN_KEY) || 'null');
      } catch (e) {
        return null;
      }
    }

    function updateChaletCards() {
      document.querySelectorAll('[data-chalet-pick]').forEach(function (card) {
        var isSel = card.getAttribute('data-chalet-pick') === selectedChalet;
        card.classList.toggle('is-selected', isSel);
        var btn = card.querySelector('.chalet-pick-btn');
        if (btn) {
          btn.textContent = isSel ? 'Selected for Stay' : 'Select This Chalet';
          btn.className = 'btn chalet-pick-btn ' + (isSel ? 'btn-primary' : 'btn-secondary');
        }
      });
      if (elChaletSelect) elChaletSelect.value = selectedChalet;
    }

    function refreshTotals() {
      var chalet = CHALETS[selectedChalet] || CHALETS.timber_ridge;
      var nights = Math.max(1, Math.min(14, parseInt(elNights ? elNights.value : '4', 10) || 4));
      var halfBoard = elBoard && elBoard.value === 'half_board';
      var lodgeSubtotal = nights * chalet.nightly + (halfBoard ? nights * 85 : 0);

      var plan = getSavedPlan();
      var passTotal = plan && typeof plan.grandTotal === 'number' ? plan.grandTotal : 0;

      var bannerText = document.getElementById('linked-pass-text');
      var clearPlanBtn = document.getElementById('clear-linked-pass');
      if (bannerText) {
        if (plan && passTotal > 0) {
          bannerText.textContent =
            plan.passName + ' · ' + plan.days + 'd / ' + plan.totalSkiers + ' skier(s) · ' +
            plan.rentalName + ' (CHF ' + passTotal.toLocaleString('en-US') + ' linked from Terrain & Passes)';
          if (clearPlanBtn) clearPlanBtn.style.display = 'inline-flex';
        } else {
          bannerText.textContent = 'No lift pass bundle linked yet. Lodging-only estimate shown — build a pass on Terrain & Passes anytime.';
          if (clearPlanBtn) clearPlanBtn.style.display = 'none';
        }
      }

      var elLodgeOut = document.getElementById('res-lodge-total');
      var elPassOut = document.getElementById('res-pass-total');
      var elCombinedOut = document.getElementById('res-combined-total');
      if (elLodgeOut) elLodgeOut.textContent = 'CHF ' + lodgeSubtotal.toLocaleString('en-US');
      if (elPassOut) elPassOut.textContent = 'CHF ' + passTotal.toLocaleString('en-US');
      if (elCombinedOut) elCombinedOut.textContent = 'CHF ' + (lodgeSubtotal + passTotal).toLocaleString('en-US');
    }

    window.__refreshStayDesk = refreshTotals;

    document.querySelectorAll('[data-chalet-pick]').forEach(function (card) {
      var btn = card.querySelector('.chalet-pick-btn');
      if (!btn) return;
      btn.addEventListener('click', function () {
        selectedChalet = card.getAttribute('data-chalet-pick');
        updateChaletCards();
        refreshTotals();
      });
    });

    if (elChaletSelect) {
      elChaletSelect.addEventListener('change', function () {
        selectedChalet = elChaletSelect.value;
        updateChaletCards();
        refreshTotals();
      });
    }
    if (elNights) elNights.addEventListener('change', refreshTotals);
    if (elBoard) elBoard.addEventListener('change', refreshTotals);

    var clearBtn = document.getElementById('clear-linked-pass');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        try { localStorage.removeItem(PLAN_KEY); } catch (e) {}
        refreshTotals();
      });
    }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var nameInput = document.getElementById('res-name');
      var emailInput = document.getElementById('res-email');
      var dateInput = document.getElementById('res-checkin');
      var errEl = document.getElementById('res-error');
      var confCard = document.getElementById('res-confirmation');

      var guestName = nameInput ? nameInput.value.trim() : '';
      var guestEmail = emailInput ? emailInput.value.trim() : '';
      var checkin = dateInput ? dateInput.value.trim() : '';

      if (guestName.length < 2) {
        if (errEl) errEl.textContent = 'Please enter the primary guest full name.';
        if (nameInput) nameInput.focus();
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)) {
        if (errEl) errEl.textContent = 'Please provide a valid email address for your dossier.';
        if (emailInput) emailInput.focus();
        return;
      }
      if (!checkin) {
        if (errEl) errEl.textContent = 'Please choose an arrival date.';
        if (dateInput) dateInput.focus();
        return;
      }
      if (errEl) errEl.textContent = '';

      var codeNum = 1000 + ((guestName.length * 379 + checkin.length * 149 + Date.now()) % 8999);
      var code = 'KH-' + codeNum;
      var chalet = CHALETS[selectedChalet] || CHALETS.timber_ridge;
      var combined = document.getElementById('res-combined-total');

      var elCode = document.getElementById('conf-code');
      var elDetails = document.getElementById('conf-details');
      if (elCode) elCode.textContent = code;
      if (elDetails) {
        elDetails.textContent =
          'Held for ' + guestName + ' (' + guestEmail + ') · ' + chalet.name +
          ' arriving ' + checkin + ' for ' + (elNights ? elNights.value : '4') + ' nights · Estimated Total: ' +
          (combined ? combined.textContent : 'CHF 0') + '. Our alpine concierge replies within 2 hours with snow-transfer timing.';
      }
      if (confCard) {
        confCard.classList.add('is-visible');
        confCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });

    updateChaletCards();
    refreshTotals();
  }

  /* ---------- 7. Standalone 3-View Switcher (demo_standalone.html) ---------- */
  function initStandaloneViews() {
    var btns = document.querySelectorAll('[data-standalone-view]');
    if (!btns.length) return;
    var panels = document.querySelectorAll('[data-view-panel]');

    function showView(viewId) {
      panels.forEach(function (p) {
        p.hidden = p.getAttribute('data-view-panel') !== viewId;
      });
      btns.forEach(function (b) {
        var active = b.getAttribute('data-standalone-view') === viewId;
        b.setAttribute('aria-current', active ? 'page' : 'false');
      });
      if (viewId === 'stay' && typeof window.__refreshStayDesk === 'function') {
        window.__refreshStayDesk();
      }
    }

    btns.forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.preventDefault();
        showView(b.getAttribute('data-standalone-view'));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    showView('home');
  }

  document.addEventListener('DOMContentLoaded', function () {
    initThemes();
    initDrawer();
    initSectorTelemetry();
    initTrailMatrix();
    initTripBuilder();
    initStayDesk();
    initStandaloneViews();
  });
})();
