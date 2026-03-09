/**
 * Content Script - Word Meaning Finder Extension
 *
 * This script runs on every webpage and handles:
 * - Detecting text selection
 * - Creating a floating popup with definition
 * - Sending selected text to background script for API processing
 * - Handling user interactions with the popup
 */

// Configuration
const CONFIG = {
  POPUP_OFFSET_X: 10,
  POPUP_OFFSET_Y: 10,
  FADE_OUT_DELAY: 5000, // Auto hide after 5 seconds
  DEBOUNCE_DELAY: 300,
};

// Global variables
let selectedText = "";
let popupElement = null;
let shadowRoot = null;
let lastSelectionTime = 0;
let isProcessing = false;
let containerElement = null;

/**
 * Initialize content script - listen for selection events
 */
function initializeContentScript() {
  console.log("[Content Script] Word Meaning Finder initialized");

  try {
    // Check if chrome.runtime is available
    if (!chrome || !chrome.runtime) {
      console.error("[Content Script] Chrome runtime not available");
      return;
    }

    // Create shadow DOM container for better isolation
    createShadowDOMContainer();

    // Listen for text selection - multiple methods for compatibility
    document.addEventListener("mouseup", handleTextSelection, true); // Capture phase
    document.addEventListener("touchend", handleTextSelection, true);
    document.addEventListener("keyup", handleTextSelection, true);

    // Also listen on document for text selection changes
    if (document.onselectionchange !== undefined) {
      document.addEventListener("selectionchange", () => {
        console.log(
          "[Content Script] Selection changed (selectionchange event)",
        );
        handleTextSelection();
      });
    }

    // Add a backup: listen on window too
    window.addEventListener("mouseup", handleTextSelection, true);
    window.addEventListener("touchend", handleTextSelection, true);

    console.log(
      "[Content Script] Event listeners registered for text selection",
    );

    // Listen for messages from background script
    try {
      chrome.runtime.onMessage.addListener(handleMessageFromBackground);
      console.log("[Content Script] Message listener registered");
    } catch (err) {
      console.error(
        "[Content Script] Failed to register message listener:",
        err,
      );
    }

    // Handle dynamically loaded content
    handleDynamicContent();
  } catch (error) {
    console.error("[Content Script] Initialization error:", error);
  }
}

/**
 * Create Shadow DOM container for popup isolation
 */
function createShadowDOMContainer() {
  console.log("[Content Script] createShadowDOMContainer() START");

  try {
    // Create host element for shadow DOM
    console.log("[Content Script] Creating container element...");
    containerElement = document.createElement("div");
    containerElement.id = "wmf-shadow-host";
    containerElement.style.position = "fixed";
    containerElement.style.top = "0";
    containerElement.style.left = "0";
    containerElement.style.zIndex = "2147483647";
    containerElement.style.pointerEvents = "none";
    console.log("[Content Script] Container element created");

    // Add to bottom of body or html
    console.log(
      "[Content Script] Looking for target (body or documentElement)...",
    );
    const target = document.body || document.documentElement;
    if (!target) {
      throw new Error("Cannot find document body or documentElement");
    }

    console.log("[Content Script] Appending container to target...");
    target.appendChild(containerElement);
    console.log("[Content Script] Shadow DOM host appended to document");

    // Attach shadow root
    console.log("[Content Script] Attaching shadow root...");
    shadowRoot = containerElement.attachShadow({ mode: "open" });
    console.log("[Content Script] Shadow root attached");

    // Add styles to shadow root (isolated from page styles)
    console.log("[Content Script] Getting shadow DOM styles...");
    const styleSheet = document.createElement("style");
    styleSheet.textContent = getShadowDOMStyles();
    shadowRoot.appendChild(styleSheet);
    console.log("[Content Script] Styles appended to shadow root");

    // Create popup element in shadow DOM
    console.log("[Content Script] Creating popup element...");
    popupElement = document.createElement("div");
    popupElement.id = "wmf-popup";
    popupElement.className = "wmf-popup";
    shadowRoot.appendChild(popupElement);
    console.log(
      "[Content Script] Popup element created and added to shadow root",
    );
    console.log(
      "[Content Script] popupElement is now available:",
      !!popupElement,
    );
  } catch (error) {
    console.error(
      "[Content Script] ERROR in createShadowDOMContainer():",
      error,
    );
    console.error(
      "[Content Script] Error details:",
      error.message,
      error.stack,
    );
    console.warn(
      "[Content Script] Shadow DOM creation failed, falling back to regular DOM...",
    );
    // Fallback: create popup in regular DOM
    createRegularPopupElement();
  }
}

/**
 * Fallback: Create popup in regular DOM if Shadow DOM fails
 */
function createRegularPopupElement() {
  try {
    popupElement = document.createElement("div");
    popupElement.id = "wmf-popup";
    popupElement.className = "wmf-popup";

    const target = document.body || document.documentElement;
    if (target) {
      target.appendChild(popupElement);
      console.log("[Content Script] Regular popup element created");
    }
  } catch (error) {
    console.error("[Content Script] Failed to create popup element:", error);
  }
}

/**
 * Get styles for Shadow DOM popup (self-contained)
 */
function getShadowDOMStyles() {
  return `
    :host {
      --primary-color: #3498db;
      --primary-dark: #2980b9;
      --text-color: #2c3e50;
      --text-light: #7f8c8d;
      --border-color: #bdc3c7;
      --error-color: #e74c3c;
      --bg-color: #ffffff;
      --shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }

    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    .wmf-popup {
      position: fixed;
      background-color: var(--bg-color);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      box-shadow: var(--shadow);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 13px;
      line-height: 1.5;
      color: var(--text-color);
      max-width: 320px;
      max-height: 400px;
      overflow-y: auto;
      z-index: 2147483647;
      pointer-events: all;
      display: none;
      padding: 0;
    }

    .wmf-popup.visible {
      display: block;
      animation: wmf-fadeIn 0.2s ease-in;
    }

    @keyframes wmf-fadeIn {
      from { opacity: 0; transform: translateY(-10px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .wmf-content,
    .wmf-loading,
    .wmf-error {
      padding: 12px 14px;
    }

    .wmf-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 10px;
      gap: 8px;
    }

    .wmf-word {
      font-size: 16px;
      font-weight: 700;
      color: var(--primary-color);
    }

    .wmf-phonetic {
      font-size: 12px;
      color: var(--text-light);
      font-style: italic;
    }

    .wmf-meaning,
    .wmf-explanation,
    .wmf-example,
    .wmf-synonyms {
      margin-bottom: 8px;
    }

    .wmf-label {
      font-weight: 600;
      font-size: 12px;
      color: var(--primary-color);
      margin-bottom: 4px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .wmf-definition,
    .wmf-explanation,
    .wmf-example {
      font-size: 12px;
      line-height: 1.5;
      margin: 0;
      color: var(--text-color);
    }

    .wmf-example {
      font-style: italic;
      color: var(--text-light);
    }

    .wmf-synonym-list {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .wmf-tag {
      background-color: var(--primary-color);
      color: white;
      padding: 3px 8px;
      border-radius: 12px;
      font-size: 11px;
      white-space: nowrap;
    }

    .wmf-actions {
      display: flex;
      gap: 8px;
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px solid var(--border-color);
    }

    .wmf-copy-btn,
    .wmf-close-btn,
    .wmf-audio-btn {
      padding: 6px 12px;
      background-color: var(--primary-color);
      color: white;
      border: none;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 0.2s ease;
      flex: 1;
    }

    .wmf-copy-btn:hover,
    .wmf-audio-btn:hover {
      background-color: var(--primary-dark);
    }

    .wmf-close-btn {
      flex: 0 0 auto;
      padding: 6px 10px;
      background-color: var(--error-color);
    }

    .wmf-close-btn:hover {
      background-color: #c0392b;
    }

    .wmf-loading,
    .wmf-error {
      text-align: center;
    }

    .wmf-spinner {
      display: inline-block;
      width: 16px;
      height: 16px;
      border: 2px solid var(--primary-color);
      border-top-color: transparent;
      border-radius: 50%;
      animation: wmf-spin 0.6s linear infinite;
      margin-bottom: 8px;
    }

    @keyframes wmf-spin {
      to { transform: rotate(360deg); }
    }

    .wmf-error {
      color: var(--error-color);
    }
  `;
}

/**
 * Handle text selection event with debouncing
 */
function handleTextSelection() {
  const now = Date.now();

  // Debounce rapid selections
  if (now - lastSelectionTime < CONFIG.DEBOUNCE_DELAY) {
    return;
  }
  lastSelectionTime = now;

  try {
    const selection = window.getSelection();
    const selected = selection ? selection.toString().trim() : "";

    console.log(
      "[Content Script] Selection detected. Text:",
      selected || "(empty)",
    );

    if (selected && selected.length > 0 && selected.length <= 500) {
      selectedText = selected;

      // Limit selection length for API
      if (selectedText.length > 500) {
        selectedText = selectedText.substring(0, 500);
      }

      console.log(
        "[Content Script] Valid text selected:",
        selectedText,
        "Length:",
        selectedText.length,
      );

      // Ensure popup is initialized
      if (!popupElement) {
        console.log("[Content Script] Popup not initialized, creating now");
        try {
          createShadowDOMContainer();
          console.log(
            "[Content Script] Popup created, popupElement is now:",
            !!popupElement,
          );
        } catch (createErr) {
          console.error(
            "[Content Script] ERROR creating popup container:",
            createErr,
          );
          showErrorPopup("Failed to create popup");
          return;
        }
      } else {
        console.log("[Content Script] Popup already initialized");
      }

      // Show loading state
      console.log("[Content Script] Calling showLoadingPopup()");
      showLoadingPopup();
      console.log("[Content Script] showLoadingPopup() completed");

      // Send selected text to background script
      try {
        console.log("[Content Script] Sending message to background");
        chrome.runtime.sendMessage(
          {
            action: "getDefinition",
            text: selectedText,
          },
          (response) => {
            try {
              console.log(
                "[Content Script] Received response:",
                response ? "success" : "null",
              );
              handleBackgroundResponse(response);
            } catch (err) {
              console.error("[Content Script] Error handling response:", err);
            }
          },
        );
      } catch (sendError) {
        console.error("[Content Script] Failed to send message:", sendError);
        showErrorPopup("Extension communication error. Please try again.");
      }
    } else {
      if (selected && selected.length > 500) {
        console.log(
          "[Content Script] Selection too long:",
          selected.length,
          "characters",
        );
      }
    }
  } catch (error) {
    console.error("[Content Script] Error in text selection:", error);
  }
}

/**
 * Show loading popup while fetching definition
 */
function showLoadingPopup() {
  console.log(
    "[Content Script] showLoadingPopup() START - popupElement:",
    !!popupElement,
  );

  if (!popupElement) {
    console.log("[Content Script] Popup element null, creating...");
    createShadowDOMContainer();
  }

  try {
    console.log("[Content Script] Getting selection...");
    const selection = window.getSelection();
    console.log(
      "[Content Script] Selection rangeCount:",
      selection ? selection.rangeCount : "null",
    );

    if (!selection || selection.rangeCount === 0) {
      console.log("[Content Script] No selection range found, returning");
      return;
    }

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    console.log(
      "[Content Script] Selection rect - left:",
      rect.left,
      "top:",
      rect.top,
      "bottom:",
      rect.bottom,
    );

    // For position: fixed, use viewport-relative coordinates directly
    // getBoundingClientRect() returns viewport-relative coordinates already
    let popupX = rect.left + CONFIG.POPUP_OFFSET_X;
    let popupY = rect.bottom + CONFIG.POPUP_OFFSET_Y;

    console.log(
      "[Content Script] Initial popup position - X:",
      popupX,
      "Y:",
      popupY,
    );

    // Ensure popup doesn't go off-screen on the right
    const maxX = window.innerWidth;
    const maxY = window.innerHeight;

    if (popupX + 320 > maxX) {
      popupX = maxX - 340; // Account for 320px width + padding
      console.log("[Content Script] Adjusted X to stay in viewport:", popupX);
    }

    // Ensure popup doesn't go off-screen on the bottom
    if (popupY + 400 > maxY) {
      // Position above the selection instead of below
      popupY = rect.top - 410;
      console.log(
        "[Content Script] Popup would go off-bottom, repositioning above:",
        popupY,
      );
    }

    // Ensure popup stays within viewport bounds on left
    if (popupX < 0) {
      popupX = 10;
    }

    // Ensure popup doesn't go off the top
    if (popupY < 10) {
      popupY = 10;
    }

    console.log(
      "[Content Script] Final popup position - X:",
      popupX,
      "Y:",
      popupY,
    );

    if (!popupElement) {
      console.error(
        "[Content Script] CRITICAL: popupElement is still null after createShadowDOMContainer!",
      );
      return;
    }

    popupElement.style.left = popupX + "px";
    popupElement.style.top = popupY + "px";
    popupElement.classList.add("visible");
    console.log("[Content Script] Popup positioned and made visible");

    // Show loading animation
    popupElement.innerHTML = `
      <div class="wmf-loading">
        <div class="wmf-spinner"></div>
        <p>Finding definition...</p>
      </div>
    `;
    console.log("[Content Script] Loading animation HTML set");
  } catch (error) {
    console.error("[Content Script] ERROR in showLoadingPopup():", error);
    console.error("[Content Script] Error stack:", error.stack);
  }
}

/**
 * Handle response from background script
 * @param {Object} response - Contains definition data or error
 */
function handleBackgroundResponse(response) {
  try {
    // Check if extension context is still valid
    if (!chrome.runtime) {
      console.error("[Content Script] Extension context no longer available");
      showErrorPopup("Extension was unloaded. Please reload the page.");
      return;
    }

    if (chrome.runtime.lastError) {
      const errorMsg = chrome.runtime.lastError.message;
      console.error("[Content Script] Runtime error:", errorMsg);

      // Check if it's a context invalidation error
      if (
        errorMsg.includes("context") ||
        errorMsg.includes("invalidated") ||
        errorMsg.includes("disconnected")
      ) {
        showErrorPopup("Extension reloaded. Please try again.");
        return;
      }

      showErrorPopup("Connection error. Please try again.");
      return;
    }

    if (!response) {
      showErrorPopup("No response received");
      return;
    }

    if (response.success) {
      displayDefinition(response.data);
    } else {
      showErrorPopup(response.error || "Unable to find definition");
    }
  } catch (error) {
    console.error("[Content Script] Error in handleBackgroundResponse:", error);
    showErrorPopup("Error processing definition. Please try again.");
  }
}

/**
 * Display definition in formatted popup
 * @param {Object} data - Definition data from API
 */
function displayDefinition(data) {
  if (!popupElement) {
    createShadowDOMContainer();
  }

  try {
    // Build HTML content
    let content = `
      <div class="wmf-content">
        <div class="wmf-header">
          <div class="wmf-word">${escapeHtml(data.word)}</div>
    `;

    // Add phonetic/pronunciation if available
    if (data.phonetic) {
      content += `
        <div class="wmf-phonetic">${escapeHtml(data.phonetic)}</div>
      `;
    }

    if (data.audioUrl) {
      content += `
        <button class="wmf-audio-btn" data-audio="${data.audioUrl}" title="Play pronunciation">
          🔊
        </button>
      `;
    }

    content += `
        </div>
        
        <div class="wmf-meaning">
          <div class="wmf-label">Meaning:</div>
          <p class="wmf-definition">${escapeHtml(data.definition)}</p>
        </div>
    `;

    // Add explanation if available
    if (data.explanation) {
      content += `
        <div class="wmf-explanation">
          <div class="wmf-label">Explanation:</div>
          <p>${escapeHtml(data.explanation)}</p>
        </div>
      `;
    }

    // Add example if available
    if (data.example) {
      content += `
        <div class="wmf-example">
          <div class="wmf-label">Example:</div>
          <p><em>"${escapeHtml(data.example)}"</em></p>
        </div>
      `;
    }

    // Add synonyms if available
    if (data.synonyms && data.synonyms.length > 0) {
      content += `
        <div class="wmf-synonyms">
          <div class="wmf-label">Synonyms:</div>
          <div class="wmf-synonym-list">
            ${data.synonyms
              .slice(0, 3)
              .map((syn) => `<span class="wmf-tag">${escapeHtml(syn)}</span>`)
              .join("")}
          </div>
        </div>
      `;
    }

    // Add action buttons
    content += `
        <div class="wmf-actions">
          <button class="wmf-copy-btn" title="Copy definition">
            Copy
          </button>
          <button class="wmf-close-btn" title="Close">
            ✕
          </button>
        </div>
      </div>
    `;

    popupElement.innerHTML = content;
    popupElement.classList.add("visible");

    // Attach event listeners
    attachPopupListeners();

    // Auto-hide popup after delay
    setTimeout(() => {
      if (popupElement) {
        popupElement.classList.remove("visible");
      }
    }, CONFIG.FADE_OUT_DELAY);
  } catch (error) {
    console.error("[Content Script] Error displaying definition:", error);
    showErrorPopup("Error displaying definition");
  }
}

/**
 * Attach event listeners to popup buttons
 */
function attachPopupListeners() {
  try {
    console.log("[Content Script] attachPopupListeners() called");

    // Query within the popup element itself
    const copyBtn = popupElement.querySelector(".wmf-copy-btn");
    const closeBtn = popupElement.querySelector(".wmf-close-btn");
    const audioBtn = popupElement.querySelector(".wmf-audio-btn");

    console.log(
      "[Content Script] Found buttons - Copy:",
      !!copyBtn,
      "Close:",
      !!closeBtn,
      "Audio:",
      !!audioBtn,
    );

    if (copyBtn) {
      copyBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        console.log("[Content Script] Copy button clicked");
        const definition =
          popupElement.querySelector(".wmf-definition")?.textContent || "";
        if (!definition) {
          console.warn("[Content Script] No definition text found to copy");
          return;
        }
        navigator.clipboard
          .writeText(definition)
          .then(() => {
            console.log("[Content Script] Definition copied successfully");
            copyBtn.textContent = "Copied!";
            setTimeout(() => {
              copyBtn.textContent = "Copy";
            }, 2000);
          })
          .catch((err) => {
            console.error("[Content Script] Copy error:", err);
          });
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        console.log("[Content Script] Close button clicked");
        popupElement.classList.remove("visible");
      });
    }

    if (audioBtn) {
      audioBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        console.log("[Content Script] Audio button clicked");
        const audioUrl = audioBtn.dataset.audio;
        console.log(
          "[Content Script] Audio URL:",
          audioUrl ? "exists" : "missing",
        );
        if (audioUrl) {
          const audio = new Audio(audioUrl);
          audio
            .play()
            .then(() => {
              console.log("[Content Script] Audio playing");
            })
            .catch((err) => {
              console.error("[Content Script] Audio play error:", err);
            });
        }
      });
    }

    console.log("[Content Script] Event listeners attached to buttons");
  } catch (error) {
    console.error("[Content Script] Error attaching popup listeners:", error);
  }
}

/**
 * Show error message in popup
 * @param {string} message - Error message to display
 */
function showErrorPopup(message) {
  if (!popupElement) {
    try {
      createShadowDOMContainer();
    } catch (err) {
      console.error("[Content Script] Could not create popup for error:", err);
      // Last resort: log to console
      console.error("[Content Script] Error:", message);
      return;
    }
  }

  try {
    popupElement.innerHTML = `
      <div class="wmf-error">
        <p>⚠️ ${escapeHtml(message)}</p>
        <button class="wmf-close-btn" style="margin-top: 8px;">✕</button>
      </div>
    `;
    popupElement.classList.add("visible");

    const closeBtn = popupElement.querySelector(".wmf-close-btn");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        popupElement.classList.remove("visible");
      });
    }

    // Auto-hide error after delay
    setTimeout(() => {
      if (popupElement) {
        popupElement.classList.remove("visible");
      }
    }, CONFIG.FADE_OUT_DELAY);
  } catch (error) {
    console.error("[Content Script] Error showing error popup:", error);
  }
}

/**
 * Handle dynamic content loading (for SPAs and AJAX-loaded content)
 */
function handleDynamicContent() {
  try {
    // Monitor DOM changes for new content
    const observer = new MutationObserver(() => {
      // Re-attach selection listeners if they get removed
      // This helps with SPAs that recreate the DOM
    });

    observer.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true,
    });
  } catch (error) {
    console.warn("[Content Script] Could not set up mutation observer:", error);
  }
}

/**
 * Escape HTML to prevent XSS attacks
 * @param {string} text - Text to escape
 * @returns {string} Escaped HTML
 */
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Handle messages from background script or popup
 * @param {Object} request - Message request
 * @param {Object} sender - Message sender
 * @param {Function} sendResponse - Response callback
 */
function handleMessageFromBackground(request, sender, sendResponse) {
  if (request.action === "clearPopup") {
    if (popupElement) {
      popupElement.classList.remove("visible");
    }
  }
}

// Initialize when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeContentScript);
} else {
  // DOM is already loaded (for injected scripts)
  try {
    initializeContentScript();
  } catch (error) {
    console.error("[Content Script] Failed to initialize:", error);
  }
}

// Also try to initialize after a small delay to handle edge cases
setTimeout(() => {
  if (!shadowRoot && !popupElement) {
    console.log("[Content Script] Attempting delayed initialization");
    try {
      initializeContentScript();
    } catch (error) {
      console.warn("[Content Script] Delayed initialization failed:", error);
    }
  }
}, 1000);
