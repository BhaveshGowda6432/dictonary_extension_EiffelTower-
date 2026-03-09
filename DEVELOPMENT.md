# Code Documentation & Developer Guide

## 📖 File-by-File Breakdown

### 1. manifest.json - Extension Configuration

**Purpose**: Chrome Extension configuration file (Manifest V3)

**Key Sections**:
```json
{
  "manifest_version": 3,              // Required: Version 3 for modern Chrome
  "name": "Word Meaning Finder",      // Display name
  "version": "1.0.0",                 // Version number
  "permissions": [                    // What extension can access
    "activeTab",                      // Current tab
    "scripting",                      // Run scripts
    "contextMenus",                   // Context menu
    "storage"                         // Local storage
  ],
  "host_permissions": [
    "<all_urls>"                      // Run on all websites
  ],
  "background": {
    "service_worker": "background.js" // Background worker
  },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],      // Run on all pages
      "js": ["content.js"],
      "run_at": "document_end"        // Wait for page to load
    }
  ],
  "action": {
    "default_popup": "popup.html",    // Popup UI
    "default_title": "Word Meaning Finder"
  }
}
```

**What It Does**:
- Defines extension metadata
- Sets permissions for accessing web content
- Specifies which scripts run where
- Configures the popup interface

---

### 2. content.js - Text Selection & Popup (Main Script)

**Purpose**: Runs on every webpage, detects text selection and shows popup

**Key Components**:

#### a) Text Selection Detection
```javascript
document.addEventListener('mouseup', handleTextSelection);
document.addEventListener('touchend', handleTextSelection);
document.addEventListener('keyup', handleTextSelection);
```
- Listens for when user selects text
- Debounced to prevent spam (300ms)
- Works with mouse, touch, and keyboard

#### b) Floating Popup Creation
```javascript
function createPopupElement() {
  popupElement = document.createElement('div');
  popupElement.id = 'wmf-popup';
  popupElement.className = 'wmf-popup';
  document.body.appendChild(popupElement);
}
```
- Creates floating div element
- Positioned fixed to stay visible
- High z-index (999999) to appear above other elements

#### c) Communication with Background Script
```javascript
chrome.runtime.sendMessage(
  { action: 'getDefinition', text: selectedText },
  handleBackgroundResponse
);
```
- Sends selected text to background worker
- Receives definition data
- Waits for response before showing

#### d) Definition Display
```javascript
function displayDefinition(data) {
  // Build HTML with:
  // - Word and pronunciation
  // - Definition
  // - Explanation
  // - Example
  // - Synonyms
  // - Action buttons (Copy, Close)
}
```

**Flow Diagram**:
```
User selects text
    ↓
mouseup/touchend event fired
    ↓
handleTextSelection() called
    ↓
Text validated & length checked
    ↓
sendMessage to background.js
    ↓
showLoadingPopup()
    ↓
Background.js fetches from API
    ↓
handleBackgroundResponse()
    ↓
displayDefinition() shows popup
    ↓
Auto-hide after 5 seconds
```

---

### 3. background.js - API Calls & Caching (Service Worker)

**Purpose**: Backend processing - API calls, caching, error handling

**Key Features**:

#### a) Message Listener
```javascript
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getDefinition') {
    handleDefinitionRequest(request.text, sendResponse);
  }
});
```
- Always listening for messages from content script
- Returns true to keep message channel open for async operations

#### b) API Call Function
```javascript
async function fetchFromFreeDictionary(word) {
  // Calls: https://api.dictionaryapi.dev/api/v2/entries/en/{word}
  // Returns: JSON with definitions, examples, synonyms
  // Timeout: 10 seconds
  // Error handling: Falls back to generated definition
}
```

#### c) Response Parsing
```javascript
function parseFreeDictionaryResponse(entry) {
  return {
    word: entry.word,
    phonetic: entry.phonetic,
    audioUrl: entry.phonetics[0].audio,
    definition: entry.meanings[0].definitions[0].definition,
    explanation: generateExplanation(...),
    example: entry.meanings[0].definitions[0].example,
    synonyms: entry.meanings[0].synonyms
  };
}
```

#### d) Caching System
```javascript
function getCachedDefinition(word) {
  const item = JSON.parse(localStorage.getItem(`wmf_cache_${word}`));
  if (Date.now() - item.timestamp > 86400000) {
    // Older than 24 hours, remove
    localStorage.removeItem(...);
    return null;
  }
  return item.data;
}

function cacheDefinition(word, definition) {
  localStorage.setItem(
    `wmf_cache_${word}`,
    JSON.stringify({ data: definition, timestamp: Date.now() })
  );
}
```
- Caches for 24 hours
- Auto-expires old entries
- Stored in browser's localStorage
- Fallback: If API fails, cached version used

#### e) Error Handling Hierarchy
```
Try API Call
    ↓ (fails)
Try Fallback Generator
    ↓ (fails)
Return Error Message
```

**Cache Strategy**:
- **Hit**: API call avoided, instant response (best performance)
- **Miss**: API call made, result cached for 24 hours
- **Expired**: Old entry removed, fresh data fetched

---

### 4. popup.html - Extension Popup UI

**Purpose**: User interface for the extension popup

**Structure**:
```html
<div class="wmf-extension-popup">
  <!-- Header with title -->
  <!-- Search box for manual lookup -->
  <!-- Definition display area -->
  <!-- Footer with buttons -->
</div>
```

**Key Elements**:
- **Search Box**: Text input + Search button
- **Definition Container**: Where results display
- **Buttons**: Clear Cache, Theme Toggle, Help

---

### 5. popup.js - Popup Functionality

**Purpose**: Handle popup interactions and UI updates

**Key Functions**:

#### a) Search Handler
```javascript
function handleSearch() {
  const word = elements.searchInput.value.trim();
  chrome.runtime.sendMessage(
    { action: 'getDefinition', text: word },
    (response) => {
      if (response.success) {
        displayDefinitionInPopup(response.data);
      }
    }
  );
}
```

#### b) Theme Management
```javascript
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const newTheme = current === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('wmf_theme', newTheme);
}
```
- Uses CSS custom properties
- Saves preference to localStorage
- Applied on every popup open

#### c) Cache Management
```javascript
function handleClearCache() {
  const keys = Object.keys(localStorage);
  keys.filter(k => k.startsWith('wmf_cache_'))
      .forEach(k => localStorage.removeItem(k));
}
```

---

### 6. styles.css - Complete Styling

**Purpose**: Style all UI elements and popups

**Structure**:
```css
/* Root variables */
:root {
  --primary-color: #3498db;
  --text-color: #2c3e50;
  /* ... */
}

/* Dark mode override */
[data-theme="dark"] {
  --primary-color: #3498db;
  --bg-color: #2c3e50;
  /* ... */
}

/* Global styles */
body { ... }
button { ... }

/* Extension popup styles */
.wmf-extension-popup { ... }
.wmf-popup-header { ... }
.wmf-search-box { ... }

/* Floating popup styles */
#wmf-popup { ... }
.wmf-popup.visible { ... }

/* Content styles */
.wmf-definition { ... }
.wmf-example { ... }
.wmf-synonyms { ... }
```

**Key Features**:
- CSS Variables for easy theme switching
- Responsive design
- Smooth animations
- Dark/Light mode support
- Custom scrollbar styling

---

## 🔄 Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        WEBPAGE                              │
│  [User selects word] → content.js detects selection        │
└────────────────────┬──────────────────────────────────────┘
                     │
                     ↓ sendMessage()
┌────────────────────────────────────────────────────────────┐
│                  CHROME.RUNTIME                             │
│            (Message passing bridge)                         │
└────────────────────┬──────────────────────────────────────┘
                     │
                     ↓
┌────────────────────────────────────────────────────────────┐
│                  background.js                              │
│  ┌─ Check localStorage cache                              │
│  │ ├─ Cache HIT → return cached data                      │
│  │ └─ Cache MISS → continue                               │
│  │                                                          │
│  ├─ Fetch from Free Dictionary API                        │
│  │  └─ Parse response → sendResponse()                    │
│  │                                                          │
│  └─ Error → Try fallback generator                        │
└────────────────────┬──────────────────────────────────────┘
                     │
                     ↓ sendResponse()
┌────────────────────────────────────────────────────────────┐
│                  content.js                                 │
│  ┌─ displayDefinition(data)                               │
│  │  ├─ Build HTML popup                                   │
│  │  ├─ Set position near selection                        │
│  │  └─ Show popup with animation                          │
│  │                                                          │
│  └─ Auto-hide after 5 seconds                             │
└────────────────────┬──────────────────────────────────────┘
                     │
                     ↓
┌───────────────────────────────────────────────────────────┐
│                    POPUP VISIBLE                           │
│  [Definition shown with word, meaning, example, synonyms]  │
└───────────────────────────────────────────────────────────┘
```

---

## 🧪 Testing & Debugging

### Enable Extension Logging

Add console logs in your code:
```javascript
console.log('[Content Script] Text selected:', selectedText);
console.log('[Background Worker] Fetching from API:', word);
console.log('[Popup] Definition loaded:', data);
```

### View Console Logs

**For Content Script (webpage)**:
1. Open any webpage with extension installed
2. Press `Ctrl+Shift+J` (Windows) or `Cmd+Option+J` (Mac)
3. Look for `[Content Script]` logs

**For Background Service Worker**:
1. Go to `chrome://extensions/`
2. Find "Word Meaning Finder"
3. Click "background page" link
4. View logs with `[Background Worker]` prefix

**For Popup**:
1. Open extension popup
2. Right-click → "Inspect"
3. See logs with `[Popup]` prefix

### Debug Tips

```javascript
// Log function calls
console.log('[Function Name] Starting with:', parameter);

// Log API responses
console.log('[API Response]', JSON.stringify(data, null, 2));

// Check cache
console.log('[Cache]', localStorage.getItem('wmf_cache_word'));

// Test selection
window.getSelection().toString();
```

---

## 🔌 API Reference

### Free Dictionary API

**Endpoint**: `https://api.dictionaryapi.dev/api/v2/entries/en/{word}`

**Request**:
```javascript
fetch('https://api.dictionaryapi.dev/api/v2/entries/en/hello')
  .then(res => res.json())
  .then(data => console.log(data[0]));
```

**Response Structure**:
```javascript
[
  {
    word: "hello",
    phonetic: "/həˈlaʊ/",
    phonetics: [
      {
        text: "/həˈlaʊ/",
        audio: "https://audio-url.mp3"
      }
    ],
    meanings: [
      {
        partOfSpeech: "exclamation",
        definitions: [
          {
            definition: "used as a greeting",
            example: "hello there"
          }
        ],
        synonyms: ["hi", "hey"]
      },
      {
        partOfSpeech: "noun",
        definitions: [
          {
            definition: "an utterance of 'hello'",
            example: "she was greeted with a cheerful hello"
          }
        ]
      }
    ]
  }
]
```

---

## 📦 localStorage Schema

```javascript
// Cached definitions
{
  "wmf_cache_hello": {
    "data": {
      "word": "hello",
      "definition": "...",
      "example": "...",
      // ... full definition object
    },
    "timestamp": 1678800000000
  }
}

// Theme preference
{
  "wmf_theme": "light" // or "dark"
}
```

---

## 🚀 Performance Optimization

### Current Optimizations
1. **Debouncing**: 300ms delay between text selections
2. **Caching**: 24-hour localStorage cache
3. **Timeout**: 10-second API timeout
4. **GPU Acceleration**: CSS animations use transform
5. **Lazy Loading**: Only load definition on demand

### Future Improvements
```javascript
// Service Worker caching
// IndexedDB for larger cache
// Virtual scrolling for large lists
// Web Worker for heavy processing
```

---

## 🔐 Security Considerations

### XSS Prevention
```javascript
// ❌ WRONG
element.innerHTML = userInput;

// ✅ CORRECT
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
```

### CSP Compliance
- No inline scripts
- No eval()
- No onclick attributes
- All event listeners attached via JavaScript

### Data Privacy
- No external tracking
- No data sent except to Dictionary API
- No user profiling
- Cached data stored locally only

---

## 🐛 Common Bugs & Fixes

| Bug | Root Cause | Solution |
|-----|-----------|----------|
| Popup appears below viewport | calculatePosition() wrong | Check getBoundingClientRect() |
| Definition shows undefined | Missing API field | Add null checks: `data?.definition \|\| ''` |
| Cache not clearing | Wrong key pattern | Ensure key starts with 'wmf_cache_' |
| Dark mode not applying | CSS variable not set | Check setAtribute() and CSS [data-theme] |
| API timeout | Network slow | Increase timeout from 10s to 15s |

---

## 📚 Code Examples

### Example 1: Add Custom API

```javascript
async function fetchFromOpenAI(word) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: [{
        role: 'user',
        content: `Define the word: ${word}`
      }]
    })
  });
  return response.json();
}
```

### Example 2: Add Export Feature

```javascript
function exportDefinition(definition) {
  const text = `
    Word: ${definition.word}
    Definition: ${definition.definition}
    Example: ${definition.example}
  `;
  navigator.clipboard.writeText(text);
}
```

### Example 3: Add Search History

```javascript
function addToHistory(word) {
  let history = JSON.parse(localStorage.getItem('wmf_history') || '[]');
  if (!history.includes(word)) {
    history.unshift(word);
    if (history.length > 20) history.pop();
    localStorage.setItem('wmf_history', JSON.stringify(history));
  }
}
```

---

## 📊 Statistics

- **Total LOC**: ~800 lines
- **Files**: 6 core files + 4 icon files
- **Size**: ~50KB (uncompressed)
- **Load Time**: < 1 second popup
- **API Call Time**: ~500-1500ms
- **Cache Hit Time**: < 50ms

---

This documentation should help you understand every aspect of the extension. Happy developing! 🚀
