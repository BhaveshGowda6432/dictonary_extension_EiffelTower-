/**
 * Popup Script - Word Meaning Finder Extension
 *
 * This script handles:
 * - Popup UI interactions
 * - Search box functionality
 * - Theme switching (dark/light mode)
 * - Cache management
 * - Displaying definitions in popup
 */

// Configuration
const STORAGE_KEYS = {
  THEME: "wmf_theme",
  CACHE_PREFIX: "wmf_cache_",
};

// DOM Elements
let elements = {};

/**
 * Initialize popup script
 */
function initializePopup() {
  cacheElements();
  attachEventListeners();
  loadThemePreference();

  console.log("[Popup Script] Popup initialized");
}

/**
 * Cache frequently used DOM elements
 */
function cacheElements() {
  elements = {
    searchInput: document.getElementById("searchInput"),
    searchBtn: document.getElementById("searchBtn"),
    definitionContainer: document.getElementById("definitionContainer"),
    clearCacheBtn: document.getElementById("clearCacheBtn"),
    themeToggleBtn: document.getElementById("themeToggleBtn"),
  };
}

/**
 * Attach event listeners to UI elements
 */
function attachEventListeners() {
  // Search functionality
  elements.searchBtn?.addEventListener("click", handleSearch);
  elements.searchInput?.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  });

  // Theme toggle
  elements.themeToggleBtn?.addEventListener("click", toggleTheme);

  // Clear cache
  elements.clearCacheBtn?.addEventListener("click", handleClearCache);
}

/**
 * Handle search button click
 */
function handleSearch() {
  const word = elements.searchInput?.value.trim();

  if (!word || word.length === 0) {
    showError("Please enter a word to search");
    return;
  }

  if (word.length > 100) {
    showError("Word too long. Please enter a shorter search term.");
    return;
  }

  displaySearching();

  // Send message to background script
  chrome.runtime.sendMessage(
    {
      action: "getDefinition",
      text: word,
    },
    (response) => {
      if (chrome.runtime.lastError) {
        showError("Connection error. Please try again.");
        console.error("[Popup] Runtime error:", chrome.runtime.lastError);
        return;
      }

      if (response?.success) {
        displayDefinitionInPopup(response.data);
      } else {
        showError(response?.error || "Definition not found");
      }
    },
  );
}

/**
 * Display loading state
 */
function displaySearching() {
  if (elements.definitionContainer) {
    elements.definitionContainer.innerHTML = `
      <div class="wmf-loading">
        <div class="wmf-spinner"></div>
        <p>Searching definition...</p>
      </div>
    `;
  }
}

/**
 * Display definition in popup
 * @param {Object} data - Definition data
 */
function displayDefinitionInPopup(data) {
  if (!elements.definitionContainer) return;

  let html = `
    <div class="wmf-popup-definition">
      <div class="wmf-definition-header">
        <div class="wmf-word-main">${escapeHtml(data.word)}</div>
  `;

  if (data.phonetic) {
    html += `<div class="wmf-phonetic-popup">${escapeHtml(data.phonetic)}</div>`;
  }

  if (data.partOfSpeech) {
    html += `<div class="wmf-part-of-speech"><em>${escapeHtml(data.partOfSpeech)}</em></div>`;
  }

  html += `</div>`;

  // Audio button
  if (data.audioUrl) {
    html += `
      <button class="wmf-audio-popup" data-audio="${escapeHtml(data.audioUrl)}">
        <span>🔊 Listen</span>
      </button>
    `;
  }

  // Meaning
  if (data.definition) {
    html += `
      <div class="wmf-meaning-section">
        <h3 class="wmf-section-title">Meaning</h3>
        <p class="wmf-definition-text">${escapeHtml(data.definition)}</p>
      </div>
    `;
  }

  // Explanation
  if (data.explanation) {
    html += `
      <div class="wmf-explanation-section">
        <h3 class="wmf-section-title">Explanation</h3>
        <p>${escapeHtml(data.explanation)}</p>
      </div>
    `;
  }

  // Example
  if (data.example) {
    html += `
      <div class="wmf-example-section">
        <h3 class="wmf-section-title">Example</h3>
        <p class="wmf-example-text"><em>"${escapeHtml(data.example)}"</em></p>
      </div>
    `;
  }

  // Synonyms
  if (data.synonyms && data.synonyms.length > 0) {
    html += `
      <div class="wmf-synonyms-section">
        <h3 class="wmf-section-title">Synonyms</h3>
        <div class="wmf-synonyms-list">
          ${data.synonyms.map((syn) => `<span class="wmf-synonym-tag">${escapeHtml(syn)}</span>`).join("")}
        </div>
      </div>
    `;
  }

  // Action buttons
  html += `
    <div class="wmf-popup-actions">
      <button class="wmf-copy-popup-btn" data-text="${escapeHtml(data.definition)}">
        📋 Copy Definition
      </button>
    </div>
  `;

  elements.definitionContainer.innerHTML = html;

  // Attach listeners to interactive elements
  attachDefinitionListeners();
}

/**
 * Attach listeners to definition elements
 */
function attachDefinitionListeners() {
  // Audio playback
  const audioBtn =
    elements.definitionContainer?.querySelector(".wmf-audio-popup");
  if (audioBtn) {
    audioBtn.addEventListener("click", () => {
      const audioUrl = audioBtn.dataset.audio;
      if (audioUrl) {
        const audio = new Audio(audioUrl);
        audio.play().catch((err) => {
          console.error("[Popup] Audio play error:", err);
          showError("Unable to play audio");
        });
      }
    });
  }

  // Copy definition
  const copyBtn = elements.definitionContainer?.querySelector(
    ".wmf-copy-popup-btn",
  );
  if (copyBtn) {
    copyBtn.addEventListener("click", () => {
      const textToCopy = copyBtn.dataset.text;
      navigator.clipboard
        .writeText(textToCopy)
        .then(() => {
          const originalText = copyBtn.textContent;
          copyBtn.textContent = "✅ Copied!";
          setTimeout(() => {
            copyBtn.textContent = originalText;
          }, 2000);
        })
        .catch(() => {
          showError("Failed to copy");
        });
    });
  }
}

/**
 * Show error message
 * @param {string} message - Error message
 */
function showError(message) {
  if (elements.definitionContainer) {
    elements.definitionContainer.innerHTML = `
      <div class="wmf-error-message">
        <p>⚠️ ${escapeHtml(message)}</p>
      </div>
    `;
  }
}

/**
 * Handle clear cache action
 */
function handleClearCache() {
  try {
    // Use background script to clear cache
    chrome.runtime.sendMessage({ action: "clearCache" }, (response) => {
      if (response?.success) {
        showNotification("Cache cleared!");
        console.log("[Popup] Cache cleared");
      } else {
        showError("Failed to clear cache");
      }
    });
  } catch (error) {
    showError("Failed to clear cache");
    console.error("[Popup] Cache error:", error);
  }
}

/**
 * Show notification
 * @param {string} message - Notification message
 */
function showNotification(message) {
  const originalText = elements.clearCacheBtn?.textContent;
  if (elements.clearCacheBtn) {
    elements.clearCacheBtn.textContent = message;
    setTimeout(() => {
      if (elements.clearCacheBtn) {
        elements.clearCacheBtn.textContent = originalText || "🗑️ Clear Cache";
      }
    }, 3000);
  }
}

/**
 * Load theme preference from storage
 */
function loadThemePreference() {
  try {
    chrome.storage.local.get([STORAGE_KEYS.THEME], (result) => {
      const savedTheme = result[STORAGE_KEYS.THEME] || "light";
      applyTheme(savedTheme);
    });
  } catch (error) {
    console.error("[Popup] Error loading theme:", error);
    applyTheme("light");
  }
}

/**
 * Toggle between dark and light theme
 */
function toggleTheme() {
  const current =
    document.documentElement.getAttribute("data-theme") || "light";
  const newTheme = current === "light" ? "dark" : "light";
  applyTheme(newTheme);

  try {
    const storageObj = {};
    storageObj[STORAGE_KEYS.THEME] = newTheme;
    chrome.storage.local.set(storageObj, () => {
      if (chrome.runtime.lastError) {
        console.error("[Popup] Error saving theme:", chrome.runtime.lastError);
      }
    });
  } catch (error) {
    console.error("[Popup] Error saving theme:", error);
  }
}

/**
 * Apply theme to the popup
 * @param {string} theme - 'light' or 'dark'
 */
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);

  // Update button text
  if (elements.themeToggleBtn) {
    elements.themeToggleBtn.textContent =
      theme === "light" ? "🌙 Dark Mode" : "☀️ Light Mode";
  }
}

/**
 * Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Initialize popup when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializePopup);
} else {
  initializePopup();
}
