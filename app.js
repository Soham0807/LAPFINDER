/* ==========================================================================
   EDU LAP INDIA - CORE APPLICATION LOGIC
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // --- Check Database Availability ---
  if (typeof laptopsData === 'undefined') {
    console.error('Laptops database (laptopsData) is not loaded.');
    return;
  }

  // --- State Variables ---
  const state = {
    selectedMajor: 'all', // 'all', 'cs', 'ds_ai', 'mechanical', 'electrical', 'civil', 'chemical', 'medical', 'commerce', 'law', 'creative', 'business'
    budgetLimit: 200000,
    selectedTypes: [], // Deselected by default (empty means show all types)
    selectedBrands: [], // Deselected by default (empty means show all brands)
    searchQuery: '',
    sortBy: 'match', // 'match', 'price-low', 'price-high', 'name'
    priorities: {
      weight: false,   // Ultra-light < 1.6kg
      battery: false,  // Long battery 9h+
      display: false,  // OLED / Touch / high-res
      gpu: false       // Dedicated RTX GPU
    },
    comparedLaptops: [] // Array of laptop objects (max 3)
  };

  // --- DOM Elements ---
  const header = document.getElementById('main-header');
  const streamCards = document.querySelectorAll('.stream-card');
  const majorSelect = document.getElementById('major-select');
  const budgetSlider = document.getElementById('budget-slider');
  const budgetBadge = document.getElementById('budget-badge');
  const typeCheckboxes = document.querySelectorAll('input[name="type"]');
  const brandCheckboxes = document.querySelectorAll('input[name="brand"]');
  const priorityWeight = document.getElementById('priority-weight');
  const priorityBattery = document.getElementById('priority-battery');
  const priorityDisplay = document.getElementById('priority-display');
  const priorityGpu = document.getElementById('priority-gpu');
  const searchInput = document.getElementById('search-input');
  const globalSearchInput = document.getElementById('global-search-input');
  const globalSearchBtn = document.getElementById('global-search-btn');
  const sortSelect = document.getElementById('sort-select');
  const cardsContainer = document.getElementById('laptop-cards-container');
  const noResultsElement = document.getElementById('no-results');
  const resetFiltersBtn = document.getElementById('reset-filters-btn');
  const resetNoResultsBtn = document.getElementById('reset-no-results-btn');

  // Modal elements
  const detailsModal = document.getElementById('details-modal');
  const closeModalBtn = document.getElementById('close-modal-btn');
  const modalWrapper = document.getElementById('modal-content-wrapper');

  // Comparison elements
  const comparisonDrawer = document.getElementById('comparison-drawer');
  const compareCount = document.getElementById('compare-count');
  const slotsContainer = document.getElementById('drawer-slots-container');
  const compareTriggerBtn = document.getElementById('compare-trigger-btn');
  const clearCompareBtn = document.getElementById('clear-compare-btn');
  const comparisonModal = document.getElementById('comparison-modal');
  const closeComparisonBtn = document.getElementById('close-comparison-modal-btn');
  const comparisonTable = document.getElementById('comparison-table');

  // --- Sticky Header Logic ---
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });

  // --- Interactive Finder Console Event Bindings ---

  // Click on Hero Stream cards
  streamCards.forEach(card => {
    card.addEventListener('click', () => {
      const stream = card.getAttribute('data-stream');
      
      // Update Stream card UI active states
      streamCards.forEach(c => c.classList.remove('active'));
      card.classList.add('active');

      // Update state and sync values to selection selector
      state.selectedMajor = stream;
      majorSelect.value = stream;

      // Smooth scroll to finder console
      document.getElementById('finder-console').scrollIntoView({ behavior: 'smooth' });

      // Trigger recalculation and render
      updateRecommendations();
    });
  });

  // Select Major Select
  majorSelect.addEventListener('change', (e) => {
    state.selectedMajor = e.target.value;

    // Sync stream cards active state
    streamCards.forEach(c => {
      if (c.getAttribute('data-stream') === state.selectedMajor) {
        c.classList.add('active');
      } else {
        c.classList.remove('active');
      }
    });

    updateRecommendations();
  });

  // Budget Slider
  budgetSlider.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    state.budgetLimit = val;
    budgetBadge.textContent = formatINR(val);
    updateRecommendations();
  });

  // Category Types
  typeCheckboxes.forEach(cb => {
    cb.addEventListener('change', () => {
      state.selectedTypes = Array.from(typeCheckboxes)
        .filter(c => c.checked)
        .map(c => c.value);
      updateRecommendations();
    });
  });

  // Brands
  brandCheckboxes.forEach(cb => {
    cb.addEventListener('change', () => {
      state.selectedBrands = Array.from(brandCheckboxes)
        .filter(c => c.checked)
        .map(c => c.value);
      updateRecommendations();
    });
  });

  // Priorities
  priorityWeight.addEventListener('change', (e) => {
    state.priorities.weight = e.target.checked;
    updateRecommendations();
  });
  priorityBattery.addEventListener('change', (e) => {
    state.priorities.battery = e.target.checked;
    updateRecommendations();
  });
  priorityDisplay.addEventListener('change', (e) => {
    state.priorities.display = e.target.checked;
    updateRecommendations();
  });
  priorityGpu.addEventListener('change', (e) => {
    state.priorities.gpu = e.target.checked;
    updateRecommendations();
  });

  // Search Input Sync Logic (Global Search + Console Search)
  const syncSearch = (val) => {
    state.searchQuery = val.toLowerCase().trim();
    searchInput.value = val;
    globalSearchInput.value = val;
    updateRecommendations();
  };

  searchInput.addEventListener('input', (e) => {
    syncSearch(e.target.value);
  });

  globalSearchInput.addEventListener('input', (e) => {
    syncSearch(e.target.value);
  });

  globalSearchBtn.addEventListener('click', () => {
    document.getElementById('finder-console').scrollIntoView({ behavior: 'smooth' });
  });

  // Sort Selector
  sortSelect.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    updateRecommendations();
  });

  // Reset Filters
  const resetAllFilters = () => {
    state.selectedMajor = 'all';
    state.budgetLimit = 250000;
    state.selectedTypes = [];
    state.selectedBrands = [];
    state.priorities = { weight: false, battery: false, display: false, gpu: false };
    state.searchQuery = '';
    state.sortBy = 'match';

    // Reset Form UI Elements
    streamCards.forEach(c => c.classList.remove('active'));
    majorSelect.value = 'all';
    budgetSlider.value = 250000;
    budgetBadge.textContent = '₹ 2,50,000+';
    typeCheckboxes.forEach(cb => cb.checked = false);
    brandCheckboxes.forEach(cb => cb.checked = false);
    priorityWeight.checked = false;
    priorityBattery.checked = false;
    priorityDisplay.checked = false;
    priorityGpu.checked = false;
    searchInput.value = '';
    globalSearchInput.value = '';
    sortSelect.value = 'match';

    updateRecommendations();
  };

  resetFiltersBtn.addEventListener('click', resetAllFilters);
  resetNoResultsBtn.addEventListener('click', resetAllFilters);

  // --- Recommendation Engine Logic ---

  // Scoring function: calculates suitcase match % for a laptop
  const calculateMatchScore = (laptop) => {
    let score = 0;
    let baseScore = 0;

    // 1. Major Suitability (Base Score mapping for 11 specific majors)
    if (state.selectedMajor === 'all') {
      const majors = Object.values(laptop.suitability);
      baseScore = majors.reduce((a, b) => a + b, 0) / majors.length;
    } else if (['cs', 'ds_ai', 'mechanical', 'electrical', 'civil', 'chemical'].includes(state.selectedMajor)) {
      baseScore = laptop.suitability.engineering;
    } else if (state.selectedMajor === 'business') {
      baseScore = (laptop.suitability.commerce + laptop.suitability.law) / 2;
    } else {
      baseScore = laptop.suitability[state.selectedMajor] || 70;
    }
    score += baseScore;

    // Apply specific tech branches and business purpose overrides
    if (state.selectedMajor === 'cs') {
      // Computer Science: RAM capacity and compilation CPU speeds
      const ramVal = parseInt(laptop.specs.ram) || 16;
      if (ramVal >= 32) score += 6;
      else if (ramVal >= 16) score += 2;
      else if (ramVal <= 8) score -= 15; // penalty for low compilation memory

      const cpu = laptop.specs.cpu.toLowerCase();
      if (cpu.includes('ultra 7') || cpu.includes('ultra 9') || cpu.includes('i7') || cpu.includes('i9') || cpu.includes('ryzen 7') || cpu.includes('ryzen 9') || cpu.includes('m3')) {
        score += 4;
      }
    } else if (state.selectedMajor === 'ds_ai') {
      // Data Science & AI: dedicated VRAM CUDA GPU
      const gpu = laptop.specs.gpu.toLowerCase();
      if (gpu.includes('rtx 4060') || gpu.includes('rtx 4070') || gpu.includes('rtx 4080')) {
        score += 8;
      } else if (gpu.includes('rtx')) {
        score += 4;
      } else {
        score -= 22; // strict ML integrated graphics penalty
      }
      const ramVal = parseInt(laptop.specs.ram) || 16;
      if (ramVal >= 32) score += 4;
    } else if (state.selectedMajor === 'mechanical') {
      // Mechanical Eng: Dedicated high-power GPU for SolidWorks and CAD rendering
      const gpu = laptop.specs.gpu.toLowerCase();
      if (gpu.includes('rtx')) {
        score += 10;
      } else {
        score -= 22;
      }
      const cpu = laptop.specs.cpu.toLowerCase();
      if (cpu.includes('hx') || cpu.includes('h') || cpu.includes('hs')) {
        score += 4;
      }
    } else if (state.selectedMajor === 'electrical') {
      // Electrical Eng: Multicore processing speeds for circuit models (MATLAB)
      const cpu = laptop.specs.cpu.toLowerCase();
      if (cpu.includes('ultra') || cpu.includes('i7') || cpu.includes('i9') || cpu.includes('ryzen 7') || cpu.includes('ryzen 9') || cpu.includes('m3')) {
        score += 6;
      }
      const ramVal = parseInt(laptop.specs.ram) || 16;
      if (ramVal >= 16) score += 3;
    } else if (state.selectedMajor === 'civil') {
      // Civil Eng: Screen size visibility and layout GPU (AutoCAD, Revit)
      const gpu = laptop.specs.gpu.toLowerCase();
      if (gpu.includes('rtx')) score += 8;
      else score -= 15;

      const display = laptop.specs.display.toLowerCase();
      if (display.includes('15.6') || display.includes('16') || display.includes('17')) {
        score += 4; // bigger layout canvas
      }
    } else if (state.selectedMajor === 'chemical') {
      // Chemical Eng: Processing speeds for process systems (Aspen HYSYS)
      const cpu = laptop.specs.cpu.toLowerCase();
      if (cpu.includes('ultra 7') || cpu.includes('ultra 9') || cpu.includes('hx') || cpu.includes('h') || cpu.includes('ryzen 7')) {
        score += 6;
      }
    } else if (state.selectedMajor === 'business') {
      // Business Purpose: Portability weight, battery life, premium design
      const wtVal = parseFloat(laptop.specs.weight);
      if (!isNaN(wtVal)) {
        if (wtVal <= 1.3) score += 8;
        else if (wtVal <= 1.55) score += 4;
        else if (wtVal >= 2.25) score -= 15; // gaming chassis too heavy
      }
      const batText = laptop.specs.battery.toLowerCase();
      if (batText.includes('12 hr') || batText.includes('14 hr') || batText.includes('15 hr') || batText.includes('16 hr') || batText.includes('18 hr') || batText.includes('20 hr') || laptop.specs.cpu.toLowerCase().includes('apple m')) {
        score += 8;
      }
    }

    // 2. Priority adjustments (increases match percentage dynamically)
    let priorityMatches = 0;
    let priorityChecked = 0;

    // Weight priority: < 1.6kg gets positive boost, heavy laptop gets deduction
    if (state.priorities.weight) {
      priorityChecked++;
      const wtVal = parseFloat(laptop.specs.weight);
      if (!isNaN(wtVal)) {
        if (wtVal < 1.4) {
          priorityMatches += 1.0;
        } else if (wtVal < 1.6) {
          priorityMatches += 0.8;
        } else if (wtVal > 2.2) {
          priorityMatches -= 0.5; // deduction
        }
      }
    }

    // Battery priority: 9h+ runtime or >70Wh battery capacity
    if (state.priorities.battery) {
      priorityChecked++;
      const batStr = laptop.specs.battery.toLowerCase();
      const specText = (laptop.specs.battery + " " + laptop.specs.cpu).toLowerCase();
      const hasAppleSilicon = specText.includes('apple m');
      const capMatch = batStr.match(/(\d+)\s*wh/);
      const hourMatch = batStr.match(/(\d+)\s*hour|hr/);

      let isExcellent = hasAppleSilicon;
      if (capMatch && parseInt(capMatch[1]) >= 75) isExcellent = true;
      if (hourMatch && parseInt(hourMatch[1]) >= 10) isExcellent = true;

      let isDecent = false;
      if (capMatch && parseInt(capMatch[1]) >= 60) isDecent = true;
      if (hourMatch && parseInt(hourMatch[1]) >= 7) isDecent = true;

      if (isExcellent) {
        priorityMatches += 1.0;
      } else if (isDecent) {
        priorityMatches += 0.6;
      } else {
        priorityMatches -= 0.3;
      }
    }

    // Display priority: OLED, Dynamic AMOLED, High-Res (3K/4K/Liquid Retina), or touchscreen
    if (state.priorities.display) {
      priorityChecked++;
      const dispText = laptop.specs.display.toLowerCase();
      const isOled = dispText.includes('oled') || dispText.includes('amoled') || dispText.includes('retina');
      const isHighRes = dispText.includes('3k') || dispText.includes('4k') || dispText.includes('2.8k') || dispText.includes('wqxga');
      const isTouch = dispText.includes('touch') || laptop.category.toLowerCase().includes('2-in-1');

      if (isOled && (isHighRes || isTouch)) {
        priorityMatches += 1.0;
      } else if (isOled || isHighRes || isTouch) {
        priorityMatches += 0.8;
      } else {
        priorityMatches += 0.2;
      }
    }

    // Dedicated GPU Priority: Check Nvidia GeForce RTX GPU
    if (state.priorities.gpu) {
      priorityChecked++;
      const gpuStr = laptop.specs.gpu.toLowerCase();
      const hasRtx = gpuStr.includes('rtx');
      if (hasRtx) {
        priorityMatches += 1.0;
      } else if (gpuStr.includes('graphics') || gpuStr.includes('radeon')) {
        priorityMatches -= 0.5; // Penalty for integrated graphics when GPU is requested
      }
    }

    // Blend priority matches with suitability score
    if (priorityChecked > 0) {
      const priorityBoost = (priorityMatches / priorityChecked) * 15;
      score += priorityBoost;
    }

    // Clamp score between 40% and 100%
    return Math.min(100, Math.max(40, Math.round(score)));
  };

  const updateRecommendations = () => {
    // 1. Filter dataset
    let filtered = laptopsData.filter(laptop => {
      // Budget limit constraint: (Hard filter)
      if (laptop.price > state.budgetLimit) return false;

      // Brand filter: (Hard filter - active only if user selects specific brands)
      if (state.selectedBrands.length > 0) {
        if (!state.selectedBrands.includes(laptop.brand)) return false;
      }

      // Category Types: (Hard filter - active only if user selects specific categories)
      if (state.selectedTypes.length > 0) {
        const matchesType = state.selectedTypes.some(type => laptop.category.includes(type));
        if (!matchesType) return false;
      }

      // Search Query: Match name, processor, gpu, brand, unique features
      if (state.searchQuery !== '') {
        const specsText = `${laptop.name} ${laptop.brand} ${laptop.specs.cpu} ${laptop.specs.gpu} ${laptop.specs.display} ${laptop.uniqueFeatures.join(' ')}`.toLowerCase();
        if (!specsText.includes(state.searchQuery)) return false;
      }

      return true;
    });

    // 2. Map match scores to each item
    const scoredLaptops = filtered.map(laptop => {
      return {
        ...laptop,
        matchScore: calculateMatchScore(laptop)
      };
    });

    // 3. Sort recommendations
    scoredLaptops.sort((a, b) => {
      if (state.sortBy === 'match') {
        // Primary sort: Match score desc
        // Secondary sort: Price asc (value first)
        if (b.matchScore !== a.matchScore) {
          return b.matchScore - a.matchScore;
        }
        return a.price - b.price;
      } else if (state.sortBy === 'price-low') {
        return a.price - b.price;
      } else if (state.sortBy === 'price-high') {
        return b.price - a.price;
      } else if (state.sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      return 0;
    });

    // 4. Render Grid
    renderLaptopCards(scoredLaptops);
  };

  // --- Card Rendering Logic ---
  const renderLaptopCards = (laptops) => {
    cardsContainer.innerHTML = '';

    if (laptops.length === 0) {
      noResultsElement.classList.remove('hidden');
      return;
    }
    noResultsElement.classList.add('hidden');

    laptops.forEach(laptop => {
      const isCompared = state.comparedLaptops.some(item => item.id === laptop.id);
      
      const card = document.createElement('div');
      card.className = 'laptop-card animate-fade-in';
      card.setAttribute('data-id', laptop.id);

      // Determine match circle class based on score value
      const isHighMatch = laptop.matchScore >= 80;
      const circleClass = isHighMatch ? '' : 'match-circle-orange';

      card.innerHTML = `
        <!-- Checkbox for Comparison Drawer -->
        <div class="card-compare-option">
          <label class="compare-checkbox-label">
            <input type="checkbox" class="compare-cb" ${isCompared ? 'checked' : ''} data-id="${laptop.id}">
            <span>Compare</span>
          </label>
        </div>

        <div class="laptop-card-header">
          <div class="laptop-badge-row">
            <span class="brand-badge">${laptop.brand}</span>
            <span class="category-badge">${laptop.category}</span>
          </div>
          <div class="match-circle ${circleClass}">
            <span class="match-value">${laptop.matchScore}%</span>
            <span class="match-lbl">Match</span>
          </div>
        </div>

        <div class="laptop-card-title">
          <h3 title="${laptop.name}">${laptop.name}</h3>
        </div>

        <!-- Specs summary block -->
        <div class="laptop-card-specs">
          <div class="spec-item">
            <i data-lucide="cpu"></i>
            <span>${laptop.specs.cpu}</span>
          </div>
          <div class="spec-item">
            <i data-lucide="gamepad-2"></i>
            <span>${laptop.specs.gpu}</span>
          </div>
          <div class="spec-item">
            <i data-lucide="monitor"></i>
            <span>${laptop.specs.display.split(',')[0]}</span>
          </div>
          <div class="spec-item">
            <i data-lucide="battery"></i>
            <span>${laptop.specs.battery.split('(')[0]}</span>
          </div>
          <div class="spec-item">
            <i data-lucide="feather"></i>
            <span>${laptop.specs.weight}</span>
          </div>
        </div>

        <!-- Dynamic unique features listing (USP) -->
        <div class="laptop-card-usps">
          <div class="usp-title">Unique Selling Points:</div>
          <ul class="usp-list">
            <li>${laptop.uniqueFeatures[0]}</li>
            <li>${laptop.uniqueFeatures[1] || laptop.specs.ram}</li>
          </ul>
        </div>

        <!-- Student Offer Info -->
        <div class="laptop-card-offer">
          <i data-lucide="gift"></i>
          <span>${
            {
              'Apple': 'Back to School: Free AirPods or 10% Off',
              'Samsung': 'Student+: Extra 10% Off + 24m No-Cost EMI',
              'ASUS': 'Back to College: Up to ₹6,000 Off + Extended Warranty',
              'Lenovo': 'Lenovo Store: Up to ₹10,000 Off + Custom Warranty',
              'HP': 'HP Store: Up to ₹5,000 Cashback + Free Accessories',
              'Dell': 'Dell Edu: Extra ₹4,000 Off with verified Email ID',
              'Acer': 'Acer Store: Up to ₹3,000 Off + Free 3-Yr Warranty',
              'MSI': 'MSI School: Free Gaming Headset or Lootbox'
            }[laptop.brand] || 'Student Offer Available - Present Student ID'
          }</span>
        </div>

        <div class="laptop-card-footer">
          <div class="price-box">
            <span>Student Price</span>
            <div class="laptop-price">${formatPriceINR(laptop.price)}</div>
          </div>
          <button class="view-details-btn" data-id="${laptop.id}">
            View Details
          </button>
        </div>
      `;

      cardsContainer.appendChild(card);
    });

    // Re-initialize dynamic SVG icons inside grid container
    lucide.createIcons();

    // Hook events inside rendered DOM
    bindCardEvents();
  };

  const bindCardEvents = () => {
    // 1. Details Buttons click
    const detailsBtns = cardsContainer.querySelectorAll('.view-details-btn');
    detailsBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const laptop = laptopsData.find(l => l.id === id);
        if (laptop) openDetailsModal(laptop);
      });
    });

    // 2. Comparison checkboxes change
    const compareCbs = cardsContainer.querySelectorAll('.compare-cb');
    compareCbs.forEach(cb => {
      cb.addEventListener('change', (e) => {
        const id = cb.getAttribute('data-id');
        const laptop = laptopsData.find(l => l.id === id);
        
        if (e.target.checked) {
          if (state.comparedLaptops.length >= 3) {
            // Uncheck checkbox and show alert warning (limit 3 items)
            e.target.checked = false;
            alert('You can compare a maximum of 3 laptops at a time. Please remove a laptop to add this configuration.');
            return;
          }
          addLaptopToComparison(laptop);
        } else {
          removeLaptopFromComparison(laptop.id);
        }
      });
    });
  };

  // --- Modal Controllers ---
  const openDetailsModal = (laptop) => {
    // Compile dynamic match score for the selected major context
    const currentMatch = calculateMatchScore(laptop);
    
    // Extract formatted specs details for dynamic text
    const cpu = laptop.specs.cpu.split(' (')[0];
    const gpu = laptop.specs.gpu.split(' (')[0];
    const ram = laptop.specs.ram.split(' (')[0];
    const weight = laptop.specs.weight;
    const battery = laptop.specs.battery.split(' (')[0];
    const display = laptop.specs.display.split(',')[0];

    // Branch specific reasons dictionary
    const branchReasons = {
      all: "This general match rating represents a balanced performance index suitable across multiple general activities like typing, research, coding, and media consumption.",
      cs: `Ideal for Computer Science & IT: The ${cpu} processor and ${ram} RAM provide solid compilation speeds, smooth VM/docker execution, and responsive IDE multitasking.`,
      ds_ai: `Ideal for Data Science & AI: The ${gpu} graphics card provides CUDA core acceleration for neural networks, backed by fast ${ram} RAM.`,
      mechanical: `Ideal for Mechanical Engineering: The ${gpu} offers GPU-accelerated rendering for SolidWorks, Autodesk Inventor, and ANSYS fluid simulations.`,
      electrical: `Ideal for Electrical & Electronics: The fast ${cpu} handles MATLAB equations, LabVIEW, and circuit simulator scripts without bottlenecking.`,
      civil: `Ideal for Civil Engineering: The spacious ${display} display and dedicated ${gpu} run structural rendering apps like Revit and AutoCAD comfortably.`,
      chemical: `Ideal for Chemical Engineering: The multicore ${cpu} provides fast process simulation calculations in Aspen HYSYS and process layout software.`,
      medical: laptop.reasoning.medical || `Ideal for Medical students: Extremely portable at ${weight} and packing a long-lasting ${battery} for full hospital rounds and study shifts.`,
      commerce: laptop.reasoning.commerce || `Ideal for Commerce & MBA: Perfect for spreadsheet modeling, large financial databases, and intensive multitasking.`,
      law: laptop.reasoning.law || `Ideal for Law & Humanities: Features a comfortable typing keyboard, excellent reading screen, and long-lasting ${battery} for reading and essays.`,
      creative: laptop.reasoning.creative || `Ideal for Creative Design: The stunning ${display} display delivers color accuracy, while the ${gpu} handles Premiere/Photoshop rendering.`,
      business: `Ideal for Business Purpose: This professional ultrabook weighing only ${weight} features premium styling, a quiet keyboard, and a long-lasting ${battery} for all-day office tasks.`
    };

    let streamExplanation = branchReasons[state.selectedMajor] || `Highly optimized config rated ${currentMatch}% for your education stream.`;

    modalWrapper.innerHTML = `
      <div class="modal-left">
        <div class="modal-title-row">
          <h2>${laptop.name}</h2>
          <div class="modal-meta">
            <span class="brand-badge">${laptop.brand}</span>
            <span class="category-badge">${laptop.category}</span>
            <span class="filter-value-badge">${currentMatch}% Suitability Match</span>
          </div>
        </div>
        <div class="modal-action-bar">
          <div class="modal-price-tag">${formatPriceINR(laptop.price)}</div>
          <div class="modal-buy-buttons">
            <a href="https://www.amazon.in/s?k=${encodeURIComponent(laptop.brand + ' ' + laptop.name)}" target="_blank" rel="noopener" class="modal-buy-btn buy-amazon">
              <i data-lucide="shopping-cart"></i> Buy on Amazon
            </a>
            <a href="https://www.flipkart.com/search?q=${encodeURIComponent(laptop.brand + ' ' + laptop.name)}" target="_blank" rel="noopener" class="modal-buy-btn buy-flipkart">
              <i data-lucide="shopping-bag"></i> Search on Flipkart
            </a>
          </div>
        </div>

        <h3>Full Specifications</h3>
        <div class="modal-specs-block">
          <div class="modal-spec-row">
            <i data-lucide="cpu"></i>
            <div class="modal-spec-text">
              <span class="modal-spec-lbl">Processor (CPU) <i data-lucide="help-circle" class="spec-glossary-trigger" data-term="cpu"></i></span>
              <span class="modal-spec-val">${laptop.specs.cpu}</span>
            </div>
          </div>
          <div class="modal-spec-row">
            <i data-lucide="gamepad-2"></i>
            <div class="modal-spec-text">
              <span class="modal-spec-lbl">Graphics (GPU) <i data-lucide="help-circle" class="spec-glossary-trigger" data-term="gpu"></i></span>
              <span class="modal-spec-val">${laptop.specs.gpu}</span>
            </div>
          </div>
          <div class="modal-spec-row">
            <i data-lucide="binary"></i>
            <div class="modal-spec-text">
              <span class="modal-spec-lbl">Memory (RAM) <i data-lucide="help-circle" class="spec-glossary-trigger" data-term="ram"></i></span>
              <span class="modal-spec-val">${laptop.specs.ram}</span>
            </div>
          </div>
          <div class="modal-spec-row">
            <i data-lucide="hard-drive"></i>
            <div class="modal-spec-text">
              <span class="modal-spec-lbl">Storage (SSD) <i data-lucide="help-circle" class="spec-glossary-trigger" data-term="storage"></i></span>
              <span class="modal-spec-val">${laptop.specs.storage}</span>
            </div>
          </div>
          <div class="modal-spec-row">
            <i data-lucide="monitor"></i>
            <div class="modal-spec-text">
              <span class="modal-spec-lbl">Display Screen <i data-lucide="help-circle" class="spec-glossary-trigger" data-term="display"></i></span>
              <span class="modal-spec-val">${laptop.specs.display}</span>
            </div>
          </div>
          <div class="modal-spec-row">
            <i data-lucide="battery"></i>
            <div class="modal-spec-text">
              <span class="modal-spec-lbl">Battery Backup <i data-lucide="help-circle" class="spec-glossary-trigger" data-term="battery"></i></span>
              <span class="modal-spec-val">${laptop.specs.battery}</span>
            </div>
          </div>
          <div class="modal-spec-row">
            <i data-lucide="feather"></i>
            <div class="modal-spec-text">
              <span class="modal-spec-lbl">Weight</span>
              <span class="modal-spec-val">${laptop.specs.weight}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="modal-right">
        <!-- Education Specific Insights Box -->
        <div class="major-insight-box">
          <div class="insight-header">
            <i data-lucide="sparkles"></i>
            <span>Why it fits your study field (${state.selectedMajor.toUpperCase()})</span>
          </div>
          <div class="insight-content">
            <p>${streamExplanation}</p>
          </div>
        </div>

        <!-- Student Deals and Offers Banner -->
        <div class="modal-offer-box glassmorphism">
          <div class="offer-header">
            <i data-lucide="gift"></i>
            <span>Back-to-School Student Offer</span>
          </div>
          <div class="offer-content">
            <p>${
              {
                'Apple': '<strong>Apple Back to School 2026</strong>: Get year-round 10% educational pricing via UNiDAYS verification. During the summer promotion, get complimentary AirPods (or Apple Pencil) and 20% off AppleCare+ coverage.',
                'Samsung': '<strong>Samsung Student+ Program</strong>: Log in with your university .edu email to save an extra 10% on Galaxy Books. Includes No-Cost EMI options for up to 24 months, and instant exchange bonuses.',
                'ASUS': '<strong>ASUS Education Program</strong>: Tiered cash discounts up to ₹6,000 off on premium Zenbook or Zephyrus models (purchases > ₹1,00,000). Get an extended 3-year warranty upgrade for just ₹99.',
                'Lenovo': '<strong>Lenovo Student Store</strong>: Save up to ₹10,000 on ThinkPad and Legion models. Get flat 5% cashbacks on credit card transactions, and custom warranty add-ons for accidental damage.',
                'HP': '<strong>HP Student Store</strong>: Flat educational discounts + up to ₹5,000 instant bank credit card cashbacks. Select purchases bundle a free HP Wireless Mouse and carry bag.',
                'Dell': '<strong>Dell Education Advantage</strong>: Extra ₹4,000 instant discount with a verified student ID. Get 5% cashback on ICICI/HDFC bank cards, and 2-year premium support upgrades.',
                'Acer': '<strong>Acer Student discount</strong>: Save up to ₹3,000 on Swift and Predator models. Get free extended 2-year warranty and a laptop sleeve on official store registrations.',
                'MSI': '<strong>MSI Back to School</strong>: Free gaming headset or premium lootbox bundle (worth ₹4,500) on Cyborg/Katana models. Includes 10% instant card cashbacks on selected bank promotions.'
              }[laptop.brand] || 'Student Discount Available: Present your college student ID card or fee receipt at official brand stores to unlock year-round academic offers.'
            }</p>
          </div>
        </div>

        <!-- Unique Selling Points Section -->
        <div class="filter-group">
          <h3><i data-lucide="star" style="width:16px; height:16px; color:var(--accent-cyan); display:inline-block; vertical-align:middle; margin-right:6px;"></i> Unique Selling Features:</h3>
          <ul class="usp-list" style="margin-top:10px;">
            ${laptop.uniqueFeatures.map(usp => `<li>${usp}</li>`).join('')}
          </ul>
        </div>

        <!-- Pros & Cons list grid -->
        <div class="pros-cons-grid">
          <div class="pro-con-col">
            <h4 class="text-emerald"><i data-lucide="check-circle-2"></i> Pros</h4>
            <ul class="pro-list">
              ${laptop.pros.map(pro => `<li>${pro}</li>`).join('')}
            </ul>
          </div>
          <div class="pro-con-col">
            <h4 class="text-pink"><i data-lucide="x-circle"></i> Cons</h4>
            <ul class="con-list">
              ${laptop.cons.map(con => `<li>${con}</li>`).join('')}
            </ul>
          </div>
        </div>
      </div>
    `;

    // Initialize Lucide Icons in Modal
    lucide.createIcons();
    detailsModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden'; // prevent scrolling
  };

  const closeDetailsModal = () => {
    detailsModal.classList.add('hidden');
    document.body.style.overflow = ''; // restore scrolling
  };

  closeModalBtn.addEventListener('click', closeDetailsModal);
  
  // Close details modal on overlay background click
  detailsModal.addEventListener('click', (e) => {
    if (e.target === detailsModal) {
      closeDetailsModal();
    }
  });

  // --- Comparison Drawer State Handlers ---
  const updateComparisonDrawerUI = () => {
    const len = state.comparedLaptops.length;
    
    if (len === 0) {
      comparisonDrawer.classList.add('hidden');
      return;
    }

    comparisonDrawer.classList.remove('hidden');
    compareCount.textContent = len;
    slotsContainer.innerHTML = '';

    // Render 3 slots
    for (let i = 0; i < 3; i++) {
      const slot = document.createElement('div');
      
      if (i < len) {
        const item = state.comparedLaptops[i];
        slot.className = 'drawer-slot occupied';
        slot.innerHTML = `
          <span>${item.brand} ${item.name.split(' (')[0]}</span>
          <button class="drawer-slot-remove" data-id="${item.id}">
            <i data-lucide="x-circle" style="width:14px; height:14px;"></i>
          </button>
        `;
        // Hook remove trigger inside slot
        slot.querySelector('.drawer-slot-remove').addEventListener('click', () => {
          removeLaptopFromComparison(item.id);
          // Sync checkbox status back in grid cards
          const cb = cardsContainer.querySelector(`.compare-cb[data-id="${item.id}"]`);
          if (cb) cb.checked = false;
        });
      } else {
        slot.className = 'drawer-slot';
        slot.innerHTML = `<span>+ Add Laptop</span>`;
      }
      slotsContainer.appendChild(slot);
    }

    // Enable/disable compare CTA button (requires at least 2 laptops)
    if (len >= 2) {
      compareTriggerBtn.removeAttribute('disabled');
    } else {
      compareTriggerBtn.setAttribute('disabled', 'true');
    }

    lucide.createIcons();
  };

  const addLaptopToComparison = (laptop) => {
    if (!state.comparedLaptops.some(item => item.id === laptop.id)) {
      state.comparedLaptops.push(laptop);
      updateComparisonDrawerUI();
    }
  };

  const removeLaptopFromComparison = (id) => {
    state.comparedLaptops = state.comparedLaptops.filter(item => item.id !== id);
    updateComparisonDrawerUI();

    // Check if comparison table view needs a refresh if it's currently open
    if (!comparisonModal.classList.contains('hidden')) {
      if (state.comparedLaptops.length < 2) {
        closeComparisonModal();
      } else {
        renderComparisonTable();
      }
    }
  };

  // Clear all selections
  clearCompareBtn.addEventListener('click', () => {
    state.comparedLaptops = [];
    updateComparisonDrawerUI();
    // Uncheck all active compare checkboxes in grid
    const checkboxes = cardsContainer.querySelectorAll('.compare-cb');
    checkboxes.forEach(cb => cb.checked = false);
  });

  // --- Comparison Modal Renderers ---


  const renderComparisonTable = () => {
    comparisonTable.innerHTML = '';
    const items = state.comparedLaptops;
    const len = items.length;

    // Highlights Calculations (Only highlight if comparing 2 or more laptops)
    const scores = items.map(item => calculateMatchScore(item));
    const maxScore = Math.max(...scores);

    const prices = items.map(item => item.price);
    const minPrice = Math.min(...prices);

    const weights = items.map(item => {
      const wt = parseFloat(item.specs.weight);
      return isNaN(wt) ? 9.9 : wt;
    });
    const minWeight = Math.min(...weights);

    const batteries = items.map(item => {
      const bat = item.specs.battery.toLowerCase();
      const capMatch = bat.match(/(\d+)\s*wh/);
      const hrMatch = bat.match(/(\d+)\s*hour|hr/);
      let points = 0;
      if (capMatch) points = parseInt(capMatch[1]);
      else if (hrMatch) points = parseInt(hrMatch[1]) * 6; // estimate Wh equivalent
      return points;
    });
    const maxBatteryPoints = Math.max(...batteries);

    // Head Row: Laptop Names
    let headerRow = `
      <tr>
        <th>Technical Specifications</th>
        ${items.map(item => `
          <th>
            <div>${item.name}</div>
            <div style="font-size:0.75rem; color:var(--text-muted); font-weight:normal; margin-top:4px;">${item.brand} • ${item.category}</div>
          </th>
        `).join('')}
      </tr>
    `;

    // Row: Suitability %
    let suitabilityRow = `
      <tr>
        <td>Major Suitability</td>
        ${items.map(item => {
          const score = calculateMatchScore(item);
          const badge = (score === maxScore && len >= 2) ? '<span class="table-highlight-badge badge-top-match">🏆 Top Match</span>' : '';
          return `<td class="score-value">${score}% Match ${badge}</td>`;
        }).join('')}
      </tr>
    `;

    // Specs Rows
    const specRowsList = [
      { label: 'Processor (CPU)', key: 'cpu' },
      { label: 'Graphics Card', key: 'gpu' },
      { label: 'RAM Memory', key: 'ram' },
      { label: 'Storage', key: 'storage' },
      { label: 'Display Screen', key: 'display' },
      { label: 'Battery Capacity', key: 'battery' },
      { label: 'Device Weight', key: 'weight' }
    ];

    let specRowsHtml = specRowsList.map(spec => `
      <tr>
        <td>${spec.label}</td>
        ${items.map(item => {
          let badge = '';
          if (spec.key === 'weight' && len >= 2) {
            const wtVal = parseFloat(item.specs.weight);
            if (wtVal === minWeight) badge = '<span class="table-highlight-badge badge-lightest">🪶 Lightest</span>';
          }
          if (spec.key === 'battery' && len >= 2) {
            const batVal = item.specs.battery.toLowerCase();
            const capM = batVal.match(/(\d+)\s*wh/);
            const hrM = batVal.match(/(\d+)\s*hour|hr/);
            let itemPoints = 0;
            if (capM) itemPoints = parseInt(capM[1]);
            else if (hrM) itemPoints = parseInt(hrM[1]) * 6;
            if (itemPoints === maxBatteryPoints) badge = '<span class="table-highlight-badge badge-best-battery">🔋 Best Battery</span>';
          }
          return `<td class="spec-value">${item.specs[spec.key]} ${badge}</td>`;
        }).join('')}
      </tr>
    `).join('');

    // Row: Unique Features
    let featuresRow = `
      <tr>
        <td>Unique Selling Features (USPs)</td>
        ${items.map(item => `
          <td>
            <ul class="usp-box">
              ${item.uniqueFeatures.map(usp => `<li>${usp}</li>`).join('')}
            </ul>
          </td>
        `).join('')}
      </tr>
    `;

    // Row: Pros
    let prosRow = `
      <tr>
        <td>Key Strengths (Pros)</td>
        ${items.map(item => `
          <td>
            <ul class="pro-list" style="margin-left: -8px;">
              ${item.pros.map(pro => `<li>${pro}</li>`).join('')}
            </ul>
          </td>
        `).join('')}
      </tr>
    `;

    // Row: Cons
    let consRow = `
      <tr>
        <td>Limitations (Cons)</td>
        ${items.map(item => `
          <td>
            <ul class="con-list" style="margin-left: -8px;">
              ${item.cons.map(con => `<li>${con}</li>`).join('')}
            </ul>
          </td>
        `).join('')}
      </tr>
    `;

    // Row: Price
    let priceRow = `
      <tr>
        <td>Indian Retail Price</td>
        ${items.map(item => {
          const badge = (item.price === minPrice && len >= 2) ? '<span class="table-highlight-badge badge-best-price">💲 Best Deal</span>' : '';
          return `
            <td>
              <div class="compare-price">${formatPriceINR(item.price)} ${badge}</div>
            </td>
          `;
        }).join('')}
      </tr>
    `;

    // Row: Remove actions
    let actionRow = `
      <tr>
        <td>Actions</td>
        ${items.map(item => `
          <td>
            <button class="compare-card-remove" data-id="${item.id}">
              <i data-lucide="trash-2" style="width:14px; height:14px;"></i> Remove
            </button>
          </td>
        `).join('')}
      </tr>
    `;

    comparisonTable.innerHTML = headerRow + suitabilityRow + specRowsHtml + featuresRow + prosRow + consRow + priceRow + actionRow;
    lucide.createIcons();

    // Bind remove button events inside comparison overlay
    comparisonTable.querySelectorAll('.compare-card-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        removeLaptopFromComparison(id);
        
        // Sync checkboxes status inside main cards grid
        const cb = cardsContainer.querySelector(`.compare-cb[data-id="${id}"]`);
        if (cb) cb.checked = false;
      });
    });
  };

  const openComparisonModal = () => {
    renderComparisonTable();
    comparisonModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  };

  const closeComparisonModal = () => {
    comparisonModal.classList.add('hidden');
    document.body.style.overflow = '';
  };

  compareTriggerBtn.addEventListener('click', openComparisonModal);
  closeComparisonBtn.addEventListener('click', closeComparisonModal);
  
  // Close comparison modal on overlay background click
  comparisonModal.addEventListener('click', (e) => {
    if (e.target === comparisonModal) {
      closeComparisonModal();
    }
  });

  // --- Light/Dark Theme Switcher Logic ---
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const sunIcon = themeToggleBtn.querySelector('.sun-icon');
  const moonIcon = themeToggleBtn.querySelector('.moon-icon');

  // Load stored theme or default to dark
  const currentTheme = localStorage.getItem('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', currentTheme);
  updateThemeIcons(currentTheme);

  themeToggleBtn.addEventListener('click', () => {
    const activeTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = activeTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcons(newTheme);
  });

  function updateThemeIcons(theme) {
    if (theme === 'dark') {
      sunIcon.classList.remove('hidden');
      moonIcon.classList.add('hidden');
    } else {
      sunIcon.classList.add('hidden');
      moonIcon.classList.remove('hidden');
    }
  }

  // --- Spec Glossary Tooltip Logic ---
  const glossaryTerms = {
    cpu: "<strong>Processor (CPU)</strong>: The central brain of the laptop. High-performance HX/H chips are for heavy software & gaming, while U-series or Apple M-series maximize battery life.",
    gpu: "<strong>Graphics (GPU)</strong>: Renders 3D layouts. Integrated chips are fine for document tasks, while dedicated NVIDIA RTX GPUs are essential for 3D CAD modeling, ML coding, and gaming.",
    ram: "<strong>Memory (RAM)</strong>: The workspace memory. 16GB is highly recommended for virtual machines & programming IDEs, while 8GB is standard and 32GB is for heavy multitasking.",
    storage: "<strong>Storage (SSD)</strong>: Holds your documents. Solid State Drives (SSDs) are extremely fast. 512GB fits most academic files, while 1TB+ is perfect for creator assets.",
    display: "<strong>Display screen</strong>: The visual panel. OLED and Tandem OLED deliver deep contrast & bright colors. High refresh rates (120Hz+) make viewing extremely smooth.",
    battery: "<strong>Battery backup</strong>: Run capacity. Laptops with over 70Wh or optimized processors (Apple Silicon, Intel Lunar Lake) easily last all day on a single charge."
  };

  // Tooltip element creation
  const tooltipElement = document.createElement('div');
  tooltipElement.className = 'glossary-tooltip-card hidden';
  document.body.appendChild(tooltipElement);

  document.addEventListener('mouseover', (e) => {
    const trigger = e.target.closest('.spec-glossary-trigger');
    if (trigger) {
      const term = trigger.getAttribute('data-term');
      const text = glossaryTerms[term];
      if (text) {
        tooltipElement.innerHTML = `<div class="glossary-title">Spec Guide</div>${text}`;
        tooltipElement.classList.remove('hidden');

        // Position tooltip
        const rect = trigger.getBoundingClientRect();
        tooltipElement.style.top = `${rect.top + window.scrollY - tooltipElement.offsetHeight - 8}px`;
        tooltipElement.style.left = `${rect.left + window.scrollX - tooltipElement.offsetWidth / 2 + 7}px`;
      }
    }
  });

  document.addEventListener('mouseout', (e) => {
    if (e.target.closest('.spec-glossary-trigger')) {
      tooltipElement.classList.add('hidden');
    }
  });

  // --- Smart Match Quiz Wizard Logic ---
  const quizModal = document.getElementById('quiz-modal');
  const quizTriggerBtn = document.getElementById('quiz-trigger-btn');
  const closeQuizBtn = document.getElementById('close-quiz-btn');
  const quizPrevBtn = document.getElementById('quiz-prev-btn');
  const quizNextBtn = document.getElementById('quiz-next-btn');
  const quizProgressFill = document.getElementById('quiz-progress-fill');
  const quizCurrentStep = document.getElementById('quiz-current-step');
  const quizMajorsGrid = document.getElementById('quiz-majors-grid');
  const quizBrandsGrid = document.getElementById('quiz-brands-grid');
  const quizBudgetSlider = document.getElementById('quiz-budget-slider');
  const quizBudgetDisplay = document.getElementById('quiz-budget-display');
  const quizResultsGrid = document.getElementById('quiz-results-grid');
  const quizResultsBox = document.getElementById('quiz-results-box');
  const quizProcessingBox = document.getElementById('quiz-processing-box');
  const quizApplyBtn = document.getElementById('quiz-apply-btn');

  let quizState = {
    step: 1,
    selectedMajor: '',
    budgetLimit: 200000,
    selectedBrands: [],
    priorities: {
      weight: false,
      battery: false,
      display: false,
      gpu: false
    }
  };

  // Majors list details
  const quizMajorsList = [
    { id: 'cs', label: 'Computer Science & IT', icon: 'terminal' },
    { id: 'ds_ai', label: 'Data Science & AI', icon: 'binary' },
    { id: 'mechanical', label: 'Mechanical Eng.', icon: 'wrench' },
    { id: 'electrical', label: 'Electrical Eng.', icon: 'zap' },
    { id: 'civil', label: 'Civil Engineering', icon: 'hard-hat' },
    { id: 'chemical', label: 'Chemical Eng.', icon: 'flask' },
    { id: 'medical', label: 'Medical Science', icon: 'stethoscope' },
    { id: 'commerce', label: 'Commerce & MBA', icon: 'bar-chart-3' },
    { id: 'law', label: 'Law & Humanities', icon: 'scale' },
    { id: 'creative', label: 'Creative & Design', icon: 'palette' },
    { id: 'business', label: 'Business Purpose', icon: 'briefcase' }
  ];

  const quizBrandsList = ['ASUS', 'Acer', 'MSI', 'HP', 'Dell', 'Lenovo', 'Apple', 'Samsung'];

  // Init Quiz View elements
  function initQuizDOM() {
    // Populate Step 1 Majors
    quizMajorsGrid.innerHTML = quizMajorsList.map(major => `
      <div class="quiz-option-card" data-major="${major.id}">
        <i data-lucide="${major.icon}"></i>
        <h4>${major.label}</h4>
      </div>
    `).join('');

    // Populate Step 3 Brands
    quizBrandsGrid.innerHTML = quizBrandsList.map(brand => `
      <div class="quiz-option-card" data-brand="${brand}">
        <h4>${brand}</h4>
      </div>
    `).join('');

    lucide.createIcons();

    // Bind Quiz Option clicks
    quizMajorsGrid.querySelectorAll('.quiz-option-card').forEach(card => {
      card.addEventListener('click', () => {
        quizMajorsGrid.querySelectorAll('.quiz-option-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        quizState.selectedMajor = card.getAttribute('data-major');
        quizNextBtn.removeAttribute('disabled');
      });
    });

    quizBrandsGrid.querySelectorAll('.quiz-option-card').forEach(card => {
      card.addEventListener('click', () => {
        const brand = card.getAttribute('data-brand');
        card.classList.toggle('selected');
        if (card.classList.contains('selected')) {
          quizState.selectedBrands.push(brand);
        } else {
          quizState.selectedBrands = quizState.selectedBrands.filter(b => b !== brand);
        }
      });
    });

    // Budget slider listener
    quizBudgetSlider.addEventListener('input', (e) => {
      const val = parseInt(e.target.value);
      quizState.budgetLimit = val;
      quizBudgetDisplay.textContent = formatINR(val);
    });
  }

  function updateQuizStep() {
    // Update progress bar
    const progressPercent = (quizState.step - 1) * 25;
    quizProgressFill.style.width = `${Math.max(5, progressPercent)}%`;
    quizCurrentStep.textContent = Math.min(4, quizState.step);

    // Show active step container
    const steps = quizModal.querySelectorAll('.quiz-step');
    steps.forEach(s => s.classList.remove('active'));
    
    const activeStepDiv = quizModal.querySelector(`.quiz-step[data-step="${quizState.step}"]`);
    if (activeStepDiv) activeStepDiv.classList.add('active');

    // Button states
    quizPrevBtn.disabled = quizState.step === 1 || quizState.step === 5;
    
    if (quizState.step === 1) {
      quizNextBtn.textContent = 'Next';
      if (!quizState.selectedMajor) quizNextBtn.disabled = true;
      else quizNextBtn.removeAttribute('disabled');
    } else if (quizState.step === 4) {
      quizNextBtn.textContent = 'Find Matches 🚀';
      quizNextBtn.removeAttribute('disabled');
    } else if (quizState.step === 5) {
      document.getElementById('quiz-navigation').classList.add('hidden');
    } else {
      quizNextBtn.textContent = 'Next';
      quizNextBtn.removeAttribute('disabled');
    }
  }

  // Calculate top 3 matches inside quiz
  function calculateQuizResults() {
    quizProcessingBox.classList.remove('hidden');
    quizResultsBox.classList.add('hidden');

    // Run temporary state overrides to score laptops based on quiz criteria
    const originalStateSelectedMajor = state.selectedMajor;
    state.selectedMajor = quizState.selectedMajor;

    let scored = laptopsData.map(laptop => {
      let tempMatch = calculateMatchScore(laptop);
      return { ...laptop, tempMatchScore: tempMatch };
    });

    // Restore state
    state.selectedMajor = originalStateSelectedMajor;

    // Filter results based on budget
    let filteredResults = scored.filter(item => item.price <= quizState.budgetLimit);

    // Filter by brand preferences if any are selected
    if (quizState.selectedBrands.length > 0) {
      filteredResults = filteredResults.filter(item => quizState.selectedBrands.includes(item.brand));
    }

    // Sort by tempMatchScore desc
    filteredResults.sort((a, b) => b.tempMatchScore - a.tempMatchScore || a.price - b.price);

    // Grab top 3
    const topMatches = filteredResults.slice(0, 3);

    setTimeout(() => {
      quizProcessingBox.classList.add('hidden');
      quizResultsBox.classList.remove('hidden');

      if (topMatches.length === 0) {
        quizResultsGrid.innerHTML = `
          <div style="grid-column: 1 / -1; padding: 20px; text-align: center; color: var(--text-muted);">
            No laptops fit your combination of budget and brand preferences. Try resetting filters on the main console.
          </div>
        `;
      } else {
        quizResultsGrid.innerHTML = topMatches.map((item, index) => `
          <div class="quiz-result-card">
            <div class="quiz-rank-badge">#${index + 1}</div>
            <h4>${item.brand} ${item.name.split(' (')[0]}</h4>
            <div class="quiz-result-spec">${item.specs.cpu.split(' (')[0]}</div>
            <div class="quiz-result-spec">${formatPriceINR(item.price)}</div>
            <div class="quiz-result-match">${item.tempMatchScore}% Match</div>
          </div>
        `).join('');
      }
    }, 1200);
  }

  // Quiz navigation listeners
  quizTriggerBtn.addEventListener('click', () => {
    quizState.step = 1;
    quizState.selectedMajor = '';
    quizState.selectedBrands = [];
    quizState.budgetLimit = 200000;
    quizBudgetSlider.value = 200000;
    quizBudgetDisplay.textContent = formatINR(200000);
    
    // Clear selections in DOM
    quizMajorsGrid.querySelectorAll('.quiz-option-card').forEach(c => c.classList.remove('selected'));
    quizBrandsGrid.querySelectorAll('.quiz-option-card').forEach(c => c.classList.remove('selected'));
    
    document.getElementById('quiz-pri-weight').checked = false;
    document.getElementById('quiz-pri-battery').checked = false;
    document.getElementById('quiz-pri-display').checked = false;
    document.getElementById('quiz-pri-gpu').checked = false;

    document.getElementById('quiz-navigation').classList.remove('hidden');
    
    updateQuizStep();
    quizModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  });

  closeQuizBtn.addEventListener('click', () => {
    quizModal.classList.add('hidden');
    document.body.style.overflow = '';
  });

  quizNextBtn.addEventListener('click', () => {
    if (quizState.step < 4) {
      quizState.step++;
      updateQuizStep();
    } else if (quizState.step === 4) {
      quizState.step = 5;
      updateQuizStep();
      calculateQuizResults();
    }
  });

  quizPrevBtn.addEventListener('click', () => {
    if (quizState.step > 1) {
      quizState.step--;
      updateQuizStep();
    }
  });

  quizApplyBtn.addEventListener('click', () => {
    // Pull quiz selections into dashboard state
    state.selectedMajor = quizState.selectedMajor;
    state.budgetLimit = quizState.budgetLimit;
    state.selectedBrands = quizState.selectedBrands;
    
    // Priorities
    state.priorities.weight = document.getElementById('quiz-pri-weight').checked;
    state.priorities.battery = document.getElementById('quiz-pri-battery').checked;
    state.priorities.display = document.getElementById('quiz-pri-display').checked;
    state.priorities.gpu = document.getElementById('quiz-pri-gpu').checked;

    // Synchronize Form UI Elements
    majorSelect.value = state.selectedMajor;
    
    // Sync stream cards active states
    streamCards.forEach(c => {
      if (c.getAttribute('data-stream') === state.selectedMajor) {
        c.classList.add('active');
      } else {
        c.classList.remove('active');
      }
    });

    budgetSlider.value = state.budgetLimit;
    budgetBadge.textContent = formatINR(state.budgetLimit);

    // Sync brand checkboxes
    brandCheckboxes.forEach(cb => {
      cb.checked = state.selectedBrands.includes(cb.value);
    });

    // Sync priority toggles
    priorityWeight.checked = state.priorities.weight;
    priorityBattery.checked = state.priorities.battery;
    priorityDisplay.checked = state.priorities.display;
    priorityGpu.checked = state.priorities.gpu;

    // Reset search query
    state.searchQuery = '';
    searchInput.value = '';
    globalSearchInput.value = '';

    // Run recommendations update
    updateRecommendations();

    // Close Quiz Modal and scroll
    quizModal.classList.add('hidden');
    document.body.style.overflow = '';
    document.getElementById('finder-console').scrollIntoView({ behavior: 'smooth' });
  });

  // Init DOM variables
  initQuizDOM();

  // --- Utility Functions ---

  // Formats price into standard Indian numbering system (e.g. 1,49,990)
  function formatPriceINR(price) {
    return '₹' + price.toLocaleString('en-IN');
  }

  function formatINR(price) {
    if (price >= 100000) {
      const lakhs = price / 100000;
      return `₹ ${lakhs.toFixed(2).replace('.00', '')} Lakh`;
    }
    return '₹ ' + price.toLocaleString('en-IN');
  }

  // Initial Run
  updateRecommendations();
});
