// Global State
let services = [];
let departments = {};
let activeService = null;
let searchTimeout = null;
let currentLanguage = 'en'; // Default language state

// Bilingual UI Text Matrix
const TRANSLATIONS = {
  en: {
    greeting: "Namaste! I am the **Sewa Setu Assistant**. I can help you search for government services in Chhattisgarh, check document requirements, application fees, eligibility criteria, and step-by-step instructions. What are you looking to apply for today?",
    noMatch: "I couldn't find any services matching \"{query}\". Try simple keywords like \"caste\", \"land\", \"birth\", or explore departments on the right.",
    suggestQuickReplies: ["Caste Certificate", "Birth Certificate", "Income Certificate"],
    defaultQuickReplies: ["Ration Card documents", "Income Certificate fee", "Kisan Samridhi Yojana"],
    oneMatch: "I found **{service_name}** under the **{department}** department. Details are now loaded on the right detail panel!\n\nWould you like to know about the document checklist, processing timeline, or fees?",
    multiMatch: "I found {count} matching services. Click on one of the top matches below to load details:",
    selectedText: "Selected: **{service_name}**. Details are shown on the right.",
    exploreDepts: "Explore departments",
    docIntent: "📋 Documents required",
    feeIntent: "💰 What is the application fee?",
    timeIntent: "⏱️ Processing time limit",
    instructionsIntent: "🚀 Step-by-step instructions",
    visitWeb: "🚀 Visit website",
    noDocsListed: "No specific documents are listed for **{service_name}**.",
    docListHeader: "Here are the required documents for **{service_name}**:\n\n",
    mandatory: "*(Mandatory)*",
    optional: "*(Optional)*",
    alternativeOpts: "  *(Alternative options: {options})*\n",
    feeHeader: "The application fee for **{service_name}** is:\n\n💰 **{fee}**",
    feeFree: "Free of charge",
    timelineHeader: "The target time limit to process the application for **{service_name}** is **{days} working days**.",
    timelineNotMAPPED: "The timeline is not explicitly restricted in our records for **{service_name}**.",
    applyHeader: "Here are the application instructions for **{service_name}**:\n\n",
    applyRedirect: "To apply for this service, you need to visit the external portal: \n🔗 [{url}]({url})",
    applyFallback: "1. Register or log in to the Sewa Setu portal at [{url}]({url}).\n2. Locate the service and fill out the details online.\n3. Upload required documents and pay any applicable fees.",
    searchNoMatchHeader: "No services found",
    searchNoMatchText: "We couldn't find matches for \"{query}\". Try spelling differently or exploring other keywords.",
    searchTitle: "Search Results ({count})",
    showAllToast: "Showing all services",
    showAllDeptToast: "Showing all departments",
    allServicesHeader: "All Services ({count})",
    allServicesSub: "Select any service to view its documents checklist, processing time limit, and application guidelines.",
    allDeptsHeader: "All Departments ({count})",
    allDeptsSub: "Select a department to browse its catalog of services in the chatbot window.",
    activeSelTitle: "Selected: **{service_name}**. Details loaded on the right.",
    showingDeptServices: "Here are the services under the **{dept_name}** department. Select a service to inspect detail:"
  },
  hi: {
    greeting: "नमस्ते! मैं **सेवा सेतु सहायक** हूँ। मैं छत्तीसगढ़ में सरकारी सेवाओं की खोज करने, दस्तावेज़ों की सूची, आवेदन शुल्क, पात्रता मानदंड और आवेदन प्रक्रिया जानने में आपकी मदद कर सकता हूँ। आज आप किस सेवा के लिए आवेदन करना चाहते हैं?",
    noMatch: "मुझे \"{query}\" से मेल खाती कोई सेवा नहीं मिली। कृपया सरल कीवर्ड जैसे 'जाति' (caste), 'भूमि' (land), 'जन्म' (birth) लिखकर खोजें या दाईं ओर विभागों की सूची देखें।",
    suggestQuickReplies: ["जाति प्रमाण पत्र", "जन्म प्रमाण पत्र", "आय प्रमाण पत्र"],
    defaultQuickReplies: ["राशन कार्ड के लिए दस्तावेज", "आय प्रमाण पत्र शुल्क", "किसान समृद्धि योजना"],
    oneMatch: "मुझे **{department}** विभाग के अंतर्गत **{service_name}** सेवा मिली है। विवरण दाईं ओर लोड कर दिए गए हैं!\n\nक्या आप दस्तावेज़ सूची, प्रसंस्करण समय सीमा या शुल्क के बारे में जानना चाहते हैं?",
    multiMatch: "मुझे {count} संबंधित सेवाएं मिली हैं। विवरण देखने के लिए नीचे दिए गए विकल्पों में से किसी एक पर क्लिक करें:",
    selectedText: "चयनित सेवा: **{service_name}**। विवरण दाईं ओर दर्शाए गए हैं।",
    exploreDepts: "विभागों की खोज करें",
    docIntent: "📋 आवश्यक दस्तावेज़",
    feeIntent: "💰 आवेदन शुल्क कितना है?",
    timeIntent: "⏱️ प्रसंस्करण समय सीमा",
    instructionsIntent: "🚀 आवेदन करने की प्रक्रिया",
    visitWeb: "🚀 वेबसाइट पर जाएं",
    noDocsListed: "**{service_name}** के लिए कोई विशिष्ट दस्तावेज़ सूचीबद्ध नहीं हैं।",
    docListHeader: "**{service_name}** के लिए आवश्यक दस्तावेज़ निम्नलिखित हैं:\n\n",
    mandatory: "*(अनिवार्य)*",
    optional: "*(वैकल्पिक)*",
    alternativeOpts: "  *(वैकल्पिक विकल्प: {options})*\n",
    feeHeader: "**{service_name}** के लिए आवेदन शुल्क निम्नलिखित है:\n\n💰 **{fee}**",
    feeFree: "निःशुल्क (Free)",
    timelineHeader: "**{service_name}** के लिए आवेदन संसाधित करने की समय सीमा **{days} कार्य दिवस** है।",
    timelineNotMAPPED: "हमारे रिकॉर्ड में **{service_name}** के लिए कोई विशिष्ट समय सीमा निर्धारित नहीं है।",
    applyHeader: "**{service_name}** के लिए आवेदन की प्रक्रिया निम्नलिखित है:\n\n",
    applyRedirect: "इस सेवा के लिए आवेदन करने के लिए, आपको बाहरी पोर्टल पर जाना होगा: \n🔗 [{url}]({url})",
    applyFallback: "1. [{url}]({url}) पर सेवा सेतु पोर्टल में लॉग इन या पंजीकरण करें।\n2. सेवा खोजें और ऑनलाइन फॉर्म भरें।\n3. आवश्यक दस्तावेज़ अपलोड करें और आवेदन शुल्क का भुगतान करें।",
    searchNoMatchHeader: "कोई सेवा नहीं मिली",
    searchNoMatchText: "\"{query}\" के लिए कोई परिणाम नहीं मिला। कृपया सरल कीवर्ड का उपयोग करें।",
    searchTitle: "खोज परिणाम ({count})",
    showAllToast: "सभी सेवाएं दिखाई जा रही हैं",
    showAllDeptToast: "सभी विभाग दिखाए जा रहे हैं",
    allServicesHeader: "सभी सेवाएं ({count})",
    allServicesSub: "दस्तावेज़ सूची, प्रसंस्करण समय सीमा और दिशानिर्देश देखने के लिए किसी भी सेवा का चयन करें।",
    allDeptsHeader: "सभी विभाग ({count})",
    allDeptsSub: "चैट विंडो में संबंधित सेवाओं की सूची देखने के लिए किसी विभाग का चयन करें।",
    activeSelTitle: "चयनित सेवा: **{service_name}**। विवरण दाईं ओर लोड कर दिए गए हैं।",
    showingDeptServices: "**{dept_name}** विभाग के अंतर्गत सेवाएं निम्नलिखित हैं। विवरण देखने के लिए किसी सेवा पर क्लिक करें:"
  }
};

// Retrieve parameterized translations
function getTranslation(key, params = {}) {
  let text = TRANSLATIONS[currentLanguage][key] || TRANSLATIONS['en'][key] || '';
  Object.entries(params).forEach(([k, v]) => {
    text = text.replace(new RegExp(`{${k}}`, 'g'), v);
  });
  return text;
}

// Detect language from user text
function detectLanguage(query) {
  // Check Devanagari script
  if (/[\u0900-\u097F]/.test(query)) {
    return 'hi';
  }
  // Check Romanized Hindi keywords (Hinglish)
  const hinglishKeywords = [
    'chahiye', 'chahie', 'kitna', 'kaise', 'lagenga', 'lagga', 'kya', 'kaun', 'konsa', 'din',
    'shulk', 'fees', 'bharna', 'paisa', 'karu', 'karna', 'hai', 'tha', 'pata', 'bataye', 'batao'
  ];
  const words = query.toLowerCase().split(/\s+/);
  if (words.some(w => hinglishKeywords.includes(w))) {
    return 'hi';
  }
  return 'en';
}

// Switch current active language state
function setLanguage(lang, triggerBanner = true) {
  if (lang !== 'en' && lang !== 'hi') return;
  currentLanguage = lang;
  
  // Toggle UI buttons state
  const btnEn = document.getElementById('lang-btn-en');
  const btnHi = document.getElementById('lang-btn-hi');
  if (btnEn && btnHi) {
    btnEn.classList.toggle('active', lang === 'en');
    btnHi.classList.toggle('active', lang === 'hi');
  }
  
  if (triggerBanner) {
    showToast(lang === 'en' ? "Language: English" : "भाषा: हिंदी");
  }
}

// DOM Elements
const elements = {
  themeToggle: document.getElementById('theme-toggle'),
  searchInput: document.getElementById('search-input'),
  searchClear: document.getElementById('search-clear'),
  messagesContainer: document.getElementById('messages-container'),
  quickReplies: document.getElementById('quick-replies'),
  chatForm: document.getElementById('chat-form'),
  chatInput: document.getElementById('chat-input'),
  detailPanel: document.getElementById('detail-panel'),
  statusBanner: document.getElementById('status-banner'),
  bannerText: document.getElementById('banner-text'),
  totalServicesCount: document.getElementById('total-services-count'),
  departmentsCount: document.getElementById('departments-count'),
  totalServicesBtn: document.getElementById('total-services-btn'),
  departmentsBtn: document.getElementById('departments-btn'),
};

// SVG Icons Constants
const ICONS = {
  document: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>`,
  fee: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
  time: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  apply: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`,
  info: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
  sun: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
  moon: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  bot: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8.01" y2="16"/><line x1="16" y1="16" x2="16.01" y2="16"/></svg>`,
  user: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  check: `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`
};

// Initialize Application
async function init() {
  setupTheme();
  showToast("Connecting to Sewa Setu database...");
  await loadData();
  setupEventListeners();
  addBotMessage(getTranslation('greeting'));
  setQuickReplies(getTranslation('defaultQuickReplies'));
  showDefaultInfoPanel();
}

// Theme handling (Light / Dark)
function setupTheme() {
  const savedTheme = localStorage.getItem('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
  renderThemeToggleIcon(savedTheme);
}

function renderThemeToggleIcon(theme) {
  elements.themeToggle.innerHTML = theme === 'light' ? ICONS.moon : ICONS.sun;
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const newTheme = currentTheme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('theme', newTheme);
  renderThemeToggleIcon(newTheme);
  showToast(`Switched to ${newTheme} mode`);
}

// Toast status banner
function showToast(message) {
  elements.bannerText.textContent = message;
  elements.statusBanner.classList.add('visible');
  setTimeout(() => {
    elements.statusBanner.classList.remove('visible');
  }, 3000);
}

// Load services_data.json
async function loadData() {
  try {
    const response = await fetch('services_data.json');
    if (!response.ok) throw new Error("Failed to load JSON file");
    services = await response.json();
    
    // Sort services by name
    services.sort((a, b) => a.service_name.localeCompare(b.service_name));
    
    // Process departments and counts
    services.forEach(s => {
      const dept = s.department || 'Other';
      departments[dept] = (departments[dept] || 0) + 1;
    });
    
    // Render Stats
    elements.totalServicesCount.textContent = services.length;
    elements.departmentsCount.textContent = Object.keys(departments).length;
    
    showToast(`Loaded ${services.length} services successfully!`);
  } catch (error) {
    console.error("Error loading service data:", error);
    showToast("Error loading services database!");
    addBotMessage("⚠️ System Error: Unable to load the services data. Please ensure the `services_data.json` file is present in the server root.");
  }
}

// Event Listeners
function setupEventListeners() {
  elements.themeToggle.addEventListener('click', toggleTheme);
  
  // Real-time search indexing
  elements.searchInput.addEventListener('input', (e) => {
    const val = e.target.value.trim();
    elements.searchClear.style.display = val ? 'block' : 'none';
    
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      handleSearch(val);
    }, 300);
  });
  
  elements.searchClear.addEventListener('click', () => {
    elements.searchInput.value = '';
    elements.searchClear.style.display = 'none';
    handleSearch('');
  });
  
  // Chat submit form
  elements.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = elements.chatInput.value.trim();
    if (!query) return;
    
    elements.chatInput.value = '';
    handleUserMessage(query);
  });

  // Stats controls click events
  elements.totalServicesBtn.addEventListener('click', showAllServicesList);
  elements.departmentsBtn.addEventListener('click', showAllDepartmentsList);

  // Language buttons
  const btnEn = document.getElementById('lang-btn-en');
  const btnHi = document.getElementById('lang-btn-hi');
  if (btnEn && btnHi) {
    btnEn.addEventListener('click', () => {
      setLanguage('en');
      addBotMessage(getTranslation('greeting'));
      setQuickReplies(getTranslation('defaultQuickReplies'));
    });
    btnHi.addEventListener('click', () => {
      setLanguage('hi');
      addBotMessage(getTranslation('greeting'));
      setQuickReplies(getTranslation('defaultQuickReplies'));
    });
  }
}

// Render all services list on right panel
function showAllServicesList() {
  let servicesHTML = '';
  services.forEach(s => {
    const sName = currentLanguage === 'hi' && s.service_name_hi ? s.service_name_hi : s.service_name;
    servicesHTML += `
      <button class="dept-btn" onclick="selectServiceIndex('${escapeHtml(s.service_id)}')">
        <span style="font-size:0.82rem;font-weight:500;max-width:80%;text-align:left;">${escapeHtml(sName)}</span>
        <span class="service-chip-badge ${s.service_type === 'direct_apply' ? 'badge-direct' : 'badge-redirect'}">
          ${s.service_type === 'direct_apply' ? (currentLanguage === 'hi' ? 'सीधा' : 'Direct') : (currentLanguage === 'hi' ? 'रीडायरेक्ट' : 'Redirect')}
        </span>
      </button>
    `;
  });
  
  elements.detailPanel.innerHTML = `
    <div class="panel-detail-view" style="height: 100%;">
      <div class="detail-header">
        <div class="detail-title" style="font-size:1.15rem;">${getTranslation('allServicesHeader', { count: services.length })}</div>
        <p style="font-size:0.8rem;color:var(--text-secondary);">${getTranslation('allServicesSub')}</p>
      </div>
      <div class="detail-body" style="padding: 20px 24px; gap: 8px;">
        <div class="dept-list-wrapper">
          ${servicesHTML}
        </div>
      </div>
    </div>
  `;
  showToast(getTranslation('showAllToast'));
}

// Render all departments list on right panel
function showAllDepartmentsList() {
  let deptRowsHTML = '';
  const sortedDepts = Object.entries(departments)
    .sort((a, b) => b[1] - a[1]);
    
  sortedDepts.forEach(([name, count]) => {
    deptRowsHTML += `
      <button class="dept-btn" onclick="filterByDept('${escapeHtml(name)}')">
        <span>${escapeHtml(name)}</span>
        <span class="dept-count">${count}</span>
      </button>
    `;
  });
  
  elements.detailPanel.innerHTML = `
    <div class="panel-detail-view" style="height: 100%;">
      <div class="detail-header">
        <div class="detail-title" style="font-size:1.15rem;">${getTranslation('allDeptsHeader', { count: Object.keys(departments).length })}</div>
        <p style="font-size:0.8rem;color:var(--text-secondary);">${getTranslation('allDeptsSub')}</p>
      </div>
      <div class="detail-body" style="padding: 20px 24px; gap: 8px;">
        <div class="dept-list-wrapper">
          ${deptRowsHTML}
        </div>
      </div>
    </div>
  `;
  showToast(getTranslation('showAllDeptToast'));
}

// Guided Explorer Empty Panel
function showDefaultInfoPanel() {
  let deptRowsHTML = '';
  
  // Take top 6 departments by service count
  const sortedDepts = Object.entries(departments)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7);
    
  sortedDepts.forEach(([name, count]) => {
    deptRowsHTML += `
      <button class="dept-btn" onclick="filterByDept('${escapeHtml(name)}')">
        <span>${escapeHtml(name)}</span>
        <span class="dept-count">${count}</span>
      </button>
    `;
  });

  elements.detailPanel.innerHTML = `
    <div class="panel-empty-state">
      <div class="empty-state-icon">
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
      </div>
      <h3>Sewa Setu Service Details</h3>
      <p>Select a service from the chat results, type your query, or explore a department below to display document lists, fees, and instructions.</p>
      
      <div class="dept-explorer-title">Explore Departments</div>
      <div class="dept-list-wrapper">
        ${deptRowsHTML}
      </div>
    </div>
  `;
}

// Escape HTML utility helper
function escapeHtml(text) {
  if (!text) return '';
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Render Bot Message
function addBotMessage(text, callback = null) {
  const msgDiv = document.createElement('div');
  msgDiv.className = 'message bot';
  
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  
  msgDiv.innerHTML = `
    <div class="avatar">${ICONS.bot}</div>
    <div class="message-content-wrapper">
      <div class="message-bubble">
        <div class="bot-text">${formatMarkdown(text)}</div>
      </div>
      <span class="message-time">${time}</span>
    </div>
  `;
  
  elements.messagesContainer.appendChild(msgDiv);
  scrollToBottom();
  if (callback) callback(msgDiv);
}

// Render User Message
function addOriginalUserMessage(text) {
  const msgDiv = document.createElement('div');
  msgDiv.className = 'message user';
  
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  
  msgDiv.innerHTML = `
    <div class="avatar">${ICONS.user}</div>
    <div class="message-content-wrapper">
      <div class="message-bubble">${escapeHtml(text)}</div>
      <span class="message-time">${time}</span>
    </div>
  `;
  
  elements.messagesContainer.appendChild(msgDiv);
  scrollToBottom();
}

// Simple Markdown Formatter
function formatMarkdown(text) {
  let formatted = escapeHtml(text);
  // Bold formatting **text**
  formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  // New line formats
  formatted = formatted.replace(/\n/g, '<br>');
  return formatted;
}

// Scroll messages pane to bottom
function scrollToBottom() {
  elements.messagesContainer.scrollTop = elements.messagesContainer.scrollHeight;
}

// Typing Indicator Manager
function showTypingIndicator() {
  const indicator = document.createElement('div');
  indicator.className = 'message bot typing-indicator-wrapper';
  indicator.innerHTML = `
    <div class="avatar">${ICONS.bot}</div>
    <div class="message-content-wrapper">
      <div class="message-bubble" style="padding: 10px 18px;">
        <div class="typing-indicator">
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
        </div>
      </div>
    </div>
  `;
  elements.messagesContainer.appendChild(indicator);
  scrollToBottom();
  return indicator;
}

// Handle User Input Flow
function handleUserMessage(query) {
  addOriginalUserMessage(query);
  const typing = showTypingIndicator();
  
  setTimeout(() => {
    typing.remove();
    processBotQuery(query);
  }, 600);
}

// Intent Classification & Search Processing
function processBotQuery(query) {
  // Automatically detect query language
  const detectedLang = detectLanguage(query);
  setLanguage(detectedLang, false); // Update state silently without trigger banner

  const normalizedQuery = query.toLowerCase().trim();
  
  // Check if user is asking for general help/greeting
  const greetings = ['hello', 'hi', 'hey', 'namaste', 'start', 'help', 'good morning', 'good afternoon', 'नमस्ते', 'मदद', 'शुरू', 'सुप्रभात'];
  if (greetings.includes(normalizedQuery)) {
    addBotMessage(getTranslation('greeting'));
    setQuickReplies(getTranslation('defaultQuickReplies'));
    return;
  }

  // Detect specific service intent checks on the active/selected service
  if (activeService) {
    // Check if query is about documents
    if (hasKeyword(normalizedQuery, ['document', 'docs', 'required', 'papertwork', 'certificate', 'दस्तावेज', 'कागज', 'कागजात', 'प्रमाण पत्र'])) {
      replyWithDocuments(activeService);
      return;
    }
    
    // Check if query is about fees
    if (hasKeyword(normalizedQuery, ['fee', 'charge', 'cost', 'rupees', 'price', 'money', 'payment', 'फीस', 'शुल्क', 'पैसे', 'कितना'])) {
      replyWithFees(activeService);
      return;
    }
    
    // Check if query is about timeline
    if (hasKeyword(normalizedQuery, ['day', 'time', 'duration', 'limit', 'process', 'timeline', 'दिन', 'समय', 'समय सीमा', 'कितने दिन'])) {
      replyWithProcessingTime(activeService);
      return;
    }
    
    // Check if query is about how to apply
    if (hasKeyword(normalizedQuery, ['how to', 'step', 'apply', 'procedure', 'link', 'website', 'आवेदन', 'भरना', 'कैसे'])) {
      replyWithApplyInstructions(activeService);
      return;
    }
  }

  // Regular service keyword search
  const matches = performFuzzySearch(normalizedQuery);
  
  if (matches.length === 0) {
    addBotMessage(getTranslation('noMatch', { query: query }));
    setQuickReplies(getTranslation('suggestQuickReplies'));
  } else if (matches.length === 1) {
    const service = matches[0];
    selectService(service);
    
    const serviceName = currentLanguage === 'hi' && service.service_name_hi ? service.service_name_hi : service.service_name;
    addBotMessage(getTranslation('oneMatch', { service_name: serviceName, department: service.department }));
    setQuickRepliesForActiveService(service);
  } else {
    // Multiple matches found
    const displayLimit = 5;
    const topMatches = matches.slice(0, displayLimit);
    
    let botReplyText = getTranslation('multiMatch', { count: matches.length });
    
    addBotMessage(botReplyText, (bubbleEl) => {
      const listDiv = document.createElement('div');
      listDiv.className = 'service-list-reply';
      
      topMatches.forEach(s => {
        const chip = document.createElement('div');
        chip.className = 'service-item-chip';
        chip.onclick = () => {
          selectService(s);
          const sName = currentLanguage === 'hi' && s.service_name_hi ? s.service_name_hi : s.service_name;
          addBotMessage(getTranslation('selectedText', { service_name: sName }));
          setQuickRepliesForActiveService(s);
        };
        
        const displayName = currentLanguage === 'hi' && s.service_name_hi ? s.service_name_hi : s.service_name;
        chip.innerHTML = `
          <div class="service-chip-title">${escapeHtml(displayName)}</div>
          <div class="service-chip-badge ${s.service_type === 'direct_apply' ? 'badge-direct' : 'badge-redirect'}">
            ${s.service_type === 'direct_apply' ? (currentLanguage === 'hi' ? 'सीधा आवेदन' : 'Direct Apply') : (currentLanguage === 'hi' ? 'रीडायरेक्ट' : 'Redirect')}
          </div>
        `;
        listDiv.appendChild(chip);
      });
      
      bubbleEl.querySelector('.message-content-wrapper').appendChild(listDiv);
    });
    
    setQuickReplies(getTranslation('suggestQuickReplies'));
  }
}

// Keyword checker helper
function hasKeyword(query, keywords) {
  return keywords.some(k => query.includes(k));
}

// Multi-keyword Search algorithm
function performFuzzySearch(query) {
  const terms = query.toLowerCase().split(/\s+/).filter(t => t.length > 1);
  if (terms.length === 0) return [];
  
  return services.map(s => {
    let score = 0;
    const nameLower = (s.service_name || '').toLowerCase();
    const nameHiLower = (s.service_name_hi || '').toLowerCase();
    const deptLower = (s.department || '').toLowerCase();
    const eligibilityLower = (s.eligibility || '').toLowerCase();
    
    terms.forEach(term => {
      if (nameLower.includes(term)) score += 10;
      if (nameHiLower.includes(term)) score += 10; // High score match for Hindi typing
      if (deptLower.includes(term)) score += 4;
      if (eligibilityLower.includes(term)) score += 2;
      
      // Exact matches on words boost score
      if (nameLower.startsWith(term)) score += 5;
    });
    
    return { service: s, score };
  })
  .filter(item => item.score > 0)
  .sort((a, b) => b.score - a.score)
  .map(item => item.service);
}

// Filter services by Department click
window.filterByDept = function(deptName) {
  const matchedServices = services.filter(s => s.department === deptName);
  
  addBotMessage(getTranslation('showingDeptServices', { dept_name: deptName }), (bubbleEl) => {
    const listDiv = document.createElement('div');
    listDiv.className = 'service-list-reply';
    
    matchedServices.slice(0, 10).forEach(s => {
      const chip = document.createElement('div');
      chip.className = 'service-item-chip';
      chip.onclick = () => {
        selectService(s);
        const sName = currentLanguage === 'hi' && s.service_name_hi ? s.service_name_hi : s.service_name;
        addBotMessage(getTranslation('selectedText', { service_name: sName }));
        setQuickRepliesForActiveService(s);
      };
      
      const displayName = currentLanguage === 'hi' && s.service_name_hi ? s.service_name_hi : s.service_name;
      chip.innerHTML = `
        <div class="service-chip-title">${escapeHtml(displayName)}</div>
        <span class="service-chip-badge ${s.service_type === 'direct_apply' ? 'badge-direct' : 'badge-redirect'}">
          ${s.service_type === 'direct_apply' ? (currentLanguage === 'hi' ? 'सीधा' : 'Direct') : (currentLanguage === 'hi' ? 'रीडायरेक्ट' : 'Redirect')}
        </span>
      `;
      listDiv.appendChild(chip);
    });
    
    bubbleEl.querySelector('.message-content-wrapper').appendChild(listDiv);
  });
};

// Search inputs trigger standard processing
function handleSearch(val) {
  if (!val) {
    showDefaultInfoPanel();
    return;
  }
  
  const matches = performFuzzySearch(val);
  
  if (matches.length > 0) {
    let matchesHTML = '';
    matches.slice(0, 8).forEach(s => {
      const sName = currentLanguage === 'hi' && s.service_name_hi ? s.service_name_hi : s.service_name;
      matchesHTML += `
        <button class="dept-btn" onclick="selectServiceIndex('${escapeHtml(s.service_id)}')">
          <span style="font-size:0.82rem;font-weight:500;">${escapeHtml(sName)}</span>
          <span class="service-chip-badge ${s.service_type === 'direct_apply' ? 'badge-direct' : 'badge-redirect'}">
            ${s.service_type === 'direct_apply' ? (currentLanguage === 'hi' ? 'सीधा' : 'Direct') : (currentLanguage === 'hi' ? 'रीडायरेक्ट' : 'Redirect')}
          </span>
        </button>
      `;
    });
    
    elements.detailPanel.innerHTML = `
      <div class="panel-empty-state" style="justify-content: flex-start; padding: 24px;">
        <div class="dept-explorer-title" style="margin-top: 10px;">${getTranslation('searchTitle', { count: matches.length })}</div>
        <div class="dept-list-wrapper">
          ${matchesHTML}
        </div>
      </div>
    `;
  } else {
    elements.detailPanel.innerHTML = `
      <div class="panel-empty-state">
        <div class="empty-state-icon" style="background: rgba(239, 68, 68, 0.1); color: var(--accent-error);">
          <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        </div>
        <h3>${getTranslation('searchNoMatchHeader')}</h3>
        <p>${getTranslation('searchNoMatchText', { query: escapeHtml(val) })}</p>
      </div>
    `;
  }
}

// Select a Service by ID
window.selectServiceIndex = function(serviceId) {
  const service = services.find(s => s.service_id === serviceId);
  if (service) {
    selectService(service);
    const sName = currentLanguage === 'hi' && service.service_name_hi ? service.service_name_hi : service.service_name;
    addBotMessage(getTranslation('activeSelTitle', { service_name: sName }));
    setQuickRepliesForActiveService(service);
  }
};

// Select a Service
window.selectService = function(service) {
  activeService = service;
  renderServiceDetail(service);
};

// Update Quick Replies UI
function setQuickReplies(options) {
  elements.quickReplies.innerHTML = '';
  options.forEach(opt => {
    const pill = document.createElement('div');
    pill.className = 'quick-reply-pill';
    pill.textContent = opt;
    pill.onclick = () => {
      handleUserMessage(opt);
    };
    elements.quickReplies.appendChild(pill);
  });
}

// Guided buttons for active services
function setQuickRepliesForActiveService(service) {
  const options = [];
  
  if (service.service_type === 'direct_apply') {
    if (service.documents && service.documents.length > 0) options.push("📋 Documents required");
    if (service.application_fee) options.push("💰 What is the application fee?");
    if (service.processing_time_days) options.push("⏱️ Processing time limit");
    if (service.how_to_apply && service.how_to_apply.length > 0) options.push("🚀 Step-by-step instructions");
  } else {
    options.push("🚀 Visit website");
  }
  
  options.push("Explore departments");
  setQuickReplies(options);
}

// Chatbot replies formatting
function replyWithDocuments(service) {
  if (!service.documents || service.documents.length === 0) {
    addBotMessage(`No specific documents are listed for **${service.service_name}**.`);
    return;
  }
  
  let reply = `Here are the required documents for **${service.service_name}**:\n\n`;
  service.documents.forEach(doc => {
    const mandatoryStr = doc.mandatory ? '*(Mandatory)*' : '*(Optional)*';
    reply += `* **${doc.document_type}** ${mandatoryStr}\n`;
    if (doc.options && doc.options.length > 1) {
      reply += `  *(Alternative options: ${doc.options.join(' / ')})*\n`;
    }
  });
  
  addBotMessage(reply);
}

function replyWithFees(service) {
  const serviceName = currentLanguage === 'hi' && service.service_name_hi ? service.service_name_hi : service.service_name;
  let fee = service.application_fee || getTranslation('feeFree');
  if (fee.toLowerCase().includes("free")) {
    fee = getTranslation('feeFree');
  } else if (currentLanguage === 'hi') {
    fee = fee.replace(/Sewa Setu Kendra/g, "सेवा सेतु केंद्र").replace(/Online/g, "ऑनलाइन");
  }
  addBotMessage(getTranslation('feeHeader', { service_name: serviceName, fee: fee }));
}

function replyWithProcessingTime(service) {
  const serviceName = currentLanguage === 'hi' && service.service_name_hi ? service.service_name_hi : service.service_name;
  const days = service.processing_time_days;
  if (days) {
    addBotMessage(getTranslation('timelineHeader', { service_name: serviceName, days: days }));
  } else {
    addBotMessage(getTranslation('timelineNotMAPPED', { service_name: serviceName }));
  }
}

// Format instructions
function replyWithApplyInstructions(service) {
  const serviceName = currentLanguage === 'hi' && service.service_name_hi ? service.service_name_hi : service.service_name;
  if (service.service_type === 'redirect') {
    addBotMessage(getTranslation('applyRedirect', { service_name: serviceName, url: service.apply_url }));
  } else {
    let reply = getTranslation('applyHeader', { service_name: serviceName });
    if (service.how_to_apply && service.how_to_apply.length > 0) {
      if (currentLanguage === 'hi') {
        reply += `1. **लॉगिन:** [${service.apply_url}](${service.apply_url}) पर सेवा सेतु पोर्टल खोलें और अपनी आईडी से लॉगिन करें।\n`;
        reply += `2. **आवेदन भरें:** पोर्टल पर सेवा का चयन करें, आवश्यक विवरण भरें और संबंधित दस्तावेज़ अपलोड करें।\n`;
        reply += `3. **शुल्क भुगतान:** यदि लागू हो, तो निर्धारित शुल्क का ऑनलाइन भुगतान करके अपना आवेदन जमा करें।`;
      } else {
        service.how_to_apply.forEach((step, idx) => {
          reply += `${idx + 1}. ${step}\n`;
        });
      }
    } else {
      reply += getTranslation('applyFallback', { url: service.apply_url });
    }
    addBotMessage(reply);
  }
}

// Render the Detail Panel layout
function renderServiceDetail(service) {
  const isDirect = service.service_type === 'direct_apply';
  
  // Setup Fees text
  const feeText = service.application_fee || (isDirect ? "Free" : "Not Mapped");
  
  // Setup Timeline Text
  const timeText = service.processing_time_days 
    ? `${service.processing_time_days} Days` 
    : (isDirect ? "Not Mapped" : "Varies");
    
  // Documents checklist HTML
  let docsHTML = '';
  if (isDirect && service.documents && service.documents.length > 0) {
    service.documents.forEach(doc => {
      const badgeHTML = doc.mandatory 
        ? `<span class="doc-badge mandatory">Mandatory</span>`
        : `<span class="doc-badge optional">Optional</span>`;
        
      const formatHTML = doc.format
        ? `<span class="doc-badge format">${escapeHtml(doc.format)}</span>`
        : '';
        
      let optionsHTML = '';
      if (doc.options && doc.options.length > 1) {
        optionsHTML = `
          <div class="doc-item-options">
            <div class="doc-option-label">Provide any one of:</div>
            ${doc.options.map(opt => `<div class="doc-option">${escapeHtml(opt)}</div>`).join('')}
          </div>
        `;
      }
      
      docsHTML += `
        <div class="doc-item">
          <div class="doc-item-header">
            <div class="doc-item-name">${escapeHtml(doc.document_type)}</div>
            <div class="doc-badge-row">
              ${badgeHTML}
              ${formatHTML}
            </div>
          </div>
          ${optionsHTML}
        </div>
      `;
    });
  } else if (!isDirect) {
    docsHTML = `<div class="eligibility-box" style="border-left-color: var(--accent-warning)">External redirect service. Document requirements are listed directly on the landing page of the external department website.</div>`;
  } else {
    docsHTML = `<div class="eligibility-box">No documents are required for online application.</div>`;
  }
  
  // How to Apply / Redirect chain list HTML
  let stepsHTML = '';
  if (isDirect) {
    const steps = service.how_to_apply && service.how_to_apply.length > 0
      ? service.how_to_apply
      : ["Apply online via Sewa Setu portal or visit nearest Sewa Setu Kendra."];
      
    steps.forEach((step, idx) => {
      stepsHTML += `
        <div class="step-item">
          <div class="step-number">${idx + 1}</div>
          <div class="step-text">${escapeHtml(step)}</div>
        </div>
      `;
    });
  } else {
    stepsHTML += `
      <div class="step-item">
        <div class="step-number">1</div>
        <div class="step-text">Click the <strong>Visit External Website</strong> button below.</div>
      </div>
      <div class="step-item">
        <div class="step-number">2</div>
        <div class="step-text">You will be redirected via: <code>${escapeHtml(service.apply_url)}</code></div>
      </div>
    `;
    if (service.pre_login_text) {
      stepsHTML += `
        <div class="step-item" style="margin-top: 8px;">
          <div class="step-number">3</div>
          <div class="step-text"><em>Landing Page Metadata:</em> <span style="font-size:0.75rem;color:var(--text-muted);">${escapeHtml(service.pre_login_text.substring(0, 150))}...</span></div>
        </div>
      `;
    }
  }
  
  elements.detailPanel.innerHTML = `
    <div class="panel-detail-view">
      <div class="detail-header">
        <div class="detail-meta">
          <span class="detail-dept-badge">${escapeHtml(service.department_code || 'DEPT')}</span>
          <span class="detail-id-badge">ID: ${escapeHtml(service.service_id)}</span>
        </div>
        <div class="detail-title">${escapeHtml(service.service_name)}</div>
        ${service.service_name_hi ? `<div class="detail-title-hi">${escapeHtml(service.service_name_hi)}</div>` : ''}
      </div>
      
      <div class="detail-body">
        <!-- Section: Core Metrics -->
        <div>
          <div class="detail-section-title">
            ${ICONS.info} Core Details
          </div>
          <div class="metrics-grid">
            <div class="metric-card">
              <div class="metric-icon" style="color:var(--accent-warning);">${ICONS.fee}</div>
              <div class="metric-info">
                <span class="metric-label">Application Fee</span>
                <span class="metric-value">${escapeHtml(feeText)}</span>
              </div>
            </div>
            
            <div class="metric-card">
              <div class="metric-icon" style="color:var(--accent-success);">${ICONS.time}</div>
              <div class="metric-info">
                <span class="metric-label">Time Limit</span>
                <span class="metric-value">${escapeHtml(timeText)}</span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Section: Eligibility -->
        ${service.eligibility ? `
          <div>
            <div class="detail-section-title">${ICONS.info} Eligibility Criteria</div>
            <div class="eligibility-box">${escapeHtml(service.eligibility)}</div>
          </div>
        ` : ''}
        
        <!-- Section: Documents -->
        <div>
          <div class="detail-section-title">${ICONS.document} Required Documents</div>
          <div class="doc-group-box">
            ${docsHTML}
          </div>
        </div>
        
        <!-- Section: Instructions -->
        <div>
          <div class="detail-section-title">${ICONS.apply} How To Apply</div>
          <div class="apply-stepper">
            ${stepsHTML}
          </div>
        </div>
        
        <!-- Section: Grievance -->
        ${service.grievance_officer ? `
          <div style="margin-top: 8px; font-size: 0.8rem; color: var(--text-muted); border-top: 1px solid var(--border-color); padding-top: 16px;">
            <strong>Grievance Nodal Officer:</strong> ${escapeHtml(service.grievance_officer)}
          </div>
        ` : ''}
      </div>
      
      <div class="detail-footer">
        <a href="${escapeHtml(service.apply_url)}" target="_blank" class="apply-now-btn">
          <span>${isDirect ? 'Apply Online (Sewa Setu)' : 'Visit External Website'}</span>
          ${ICONS.apply}
        </a>
        ${!isDirect ? `<div class="redirect-warn">This link redirects to an external department site.</div>` : ''}
      </div>
    </div>
  `;
}

// Load initialization
window.onload = init;
