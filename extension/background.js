/**
 * Background Service Worker - Word Meaning Finder Extension
 *
 * This script handles:
 * - Receiving text from content script
 * - Making API calls to get definitions
 * - Caching results for performance
 * - Error handling and fallback options
 */

// Configuration
const CONFIG = {
  CACHE_DURATION: 86400000, // 24 hours in milliseconds
  API_TIMEOUT: 10000, // 10 seconds
  MAX_RETRIES: 2,
};

// API endpoints
const APIs = {
  FREE_DICTIONARY: "https://api.dictionaryapi.dev/api/v2/entries/en",
  WORDNIK: "https://www.wordnik.com/api", // Alternative API
  OPENAI: "https://api.openai.com/v1/chat/completions", // Premium option
};

// Initialize background worker
console.log(
  "[Background Worker] Word Meaning Finder service worker initialized",
);

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getDefinition") {
    handleDefinitionRequest(request.text, sendResponse);
    return true; // Keep the message channel open for async response
  }
});

/**
 * Handle definition request from content script
 * @param {string} text - The word or phrase to define
 * @param {Function} sendResponse - Callback to send response back
 */
function handleDefinitionRequest(text, sendResponse) {
  if (!text || text.trim().length === 0) {
    sendResponse({
      success: false,
      error: "No text provided",
    });
    return;
  }

  // Normalize text
  const normalizedText = text.toLowerCase().trim();
  console.log("[Background Worker] Getting definition for:", normalizedText);

  // Check cache first (async)
  getCachedDefinition(normalizedText)
    .then((cachedResult) => {
      if (cachedResult) {
        console.log("[Background Worker] Returning cached result");
        sendResponse({
          success: true,
          data: cachedResult,
        });
        return;
      }

      // Not in cache, fetch from API
      return fetchDefinition(normalizedText).then((definition) => {
        // Cache the result (async)
        return cacheDefinition(normalizedText, definition).then(() => {
          sendResponse({
            success: true,
            data: definition,
          });
        });
      });
    })
    .catch((error) => {
      console.error("[Background Worker] Error fetching definition:", error);
      sendResponse({
        success: false,
        error: error.message || "Unable to fetch definition",
      });
    });
}

/**
 * Fetch definition from Free Dictionary API
 * @param {string} word - The word to define
 * @returns {Promise<Object>} Definition object
 */
async function fetchDefinition(word) {
  let lastError = null;

  // Try primary API (Free Dictionary)
  try {
    return await fetchFromFreeDictionary(word);
  } catch (error) {
    console.warn(
      "[Background Worker] Free Dictionary API failed:",
      error.message,
    );
    lastError = error;
  }

  // Fallback: Try to generate definition using template
  try {
    return generateDefinitionFallback(word);
  } catch (error) {
    console.error("[Background Worker] All definition sources failed");
    throw lastError || new Error("Unable to fetch definition from any source");
  }
}

/**
 * Fetch definition from Free Dictionary API
 * @param {string} word - The word to define
 * @returns {Promise<Object>} Definition object
 */
async function fetchFromFreeDictionary(word) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error("Free Dictionary API request timeout"));
    }, CONFIG.API_TIMEOUT);

    fetch(`${APIs.FREE_DICTIONARY}/${encodeURIComponent(word)}`)
      .then((response) => {
        clearTimeout(timeout);

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error("Word not found in dictionary");
          }
          throw new Error(`API error: ${response.status}`);
        }

        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data) || data.length === 0) {
          throw new Error("Invalid API response");
        }

        const result = parseFreeDictionaryResponse(data[0]);
        resolve(result);
      })
      .catch((error) => {
        clearTimeout(timeout);
        reject(error);
      });
  });
}

/**
 * Parse response from Free Dictionary API
 * @param {Object} entry - API response entry
 * @returns {Object} Formatted definition object
 */
function parseFreeDictionaryResponse(entry) {
  const definition = {
    word: entry.word || "",
    phonetic: entry.phonetic || "",
    audioUrl: null,
    definition: "",
    explanation: "",
    example: "",
    synonyms: [],
    partOfSpeech: "",
  };

  // Extract pronunciation audio
  if (entry.phonetics && entry.phonetics.length > 0) {
    const phoneticWithAudio = entry.phonetics.find((p) => p.audio);
    if (phoneticWithAudio?.audio) {
      definition.audioUrl = phoneticWithAudio.audio;
    }
  }

  // Extract meanings
  if (entry.meanings && entry.meanings.length > 0) {
    const meaning = entry.meanings[0];
    definition.partOfSpeech = meaning.partOfSpeech || "";

    // Get definition
    if (meaning.definitions && meaning.definitions.length > 0) {
      definition.definition = meaning.definitions[0].definition || "";

      // Get example from first definition
      if (meaning.definitions[0].example) {
        definition.example = meaning.definitions[0].example;
      }
    }

    // Generate explanation
    definition.explanation = generateExplanation(
      definition.definition,
      definition.partOfSpeech,
    );

    // Get synonyms
    if (meaning.synonyms && meaning.synonyms.length > 0) {
      definition.synonyms = meaning.synonyms.slice(0, 5);
    }
  }

  // Get example from antonyms section if not found
  if (!definition.example && entry.meanings[0].antonyms) {
    definition.example = null;
  }

  // Ensure required fields are not empty
  if (!definition.definition) {
    definition.definition = `"${definition.word}" is a valid English word.`;
  }

  return definition;
}

/**
 * Generate a simple explanation based on definition
 * @param {string} definition - The definition text
 * @param {string} partOfSpeech - Part of speech (noun, verb, etc.)
 * @returns {string} Simple explanation
 */
function generateExplanation(definition, partOfSpeech) {
  if (!definition) {
    return "See the meaning above for more details.";
  }

  // Create a simpler version of the definition
  let explanation = definition.replace(/([A-Z])/g, (match) =>
    match.toLowerCase(),
  );

  // Limit length
  if (explanation.length > 150) {
    explanation = explanation.substring(0, 150) + "...";
  }

  return explanation;
}

/**
 * Fallback: Generate definition from template
 * @param {string} word - The word to define
 * @returns {Object} Definition object
 */
function generateDefinitionFallback(word) {
  return {
    word: word,
    phonetic: "",
    audioUrl: null,
    definition: `"${word}" is a word in English language.`,
    explanation: `To get accurate definition of "${word}", please check the Free Dictionary or similar resources online.`,
    example: `Example: "The word '${word}' is used in English conversation."`,
    synonyms: [],
    partOfSpeech: "noun",
  };
}

/**
 * Cache key generator
 * @param {string} word - The word to cache
 * @returns {string} Cache key
 */
function getCacheKey(word) {
  return `wmf_cache_${word.toLowerCase()}`;
}

/**
 * Get cached definition (async - uses chrome.storage.local)
 * @param {string} word - The word to retrieve
 * @returns {Promise<Object|null>} Cached definition or null
 */
function getCachedDefinition(word) {
  const cacheKey = getCacheKey(word);

  return new Promise((resolve) => {
    try {
      chrome.storage.local.get([cacheKey], (result) => {
        if (chrome.runtime.lastError) {
          console.error(
            "[Background Worker] Storage error:",
            chrome.runtime.lastError,
          );
          resolve(null);
          return;
        }

        const itemStr = result[cacheKey];
        if (!itemStr) {
          resolve(null);
          return;
        }

        try {
          const item = JSON.parse(itemStr);

          // Check if cache has expired
          if (Date.now() - item.timestamp > CONFIG.CACHE_DURATION) {
            // Remove expired cache
            chrome.storage.local.remove([cacheKey], () => {
              console.log("[Background Worker] Expired cache removed:", word);
            });
            resolve(null);
            return;
          }

          resolve(item.data);
        } catch (error) {
          console.error("[Background Worker] Error parsing cache:", error);
          chrome.storage.local.remove([cacheKey], () => {});
          resolve(null);
        }
      });
    } catch (error) {
      console.error("[Background Worker] Cache retrieval error:", error);
      resolve(null);
    }
  });
}

/**
 * Cache a definition (async - uses chrome.storage.local)
 * @param {string} word - The word to cache
 * @param {Object} definition - The definition object
 * @returns {Promise<void>}
 */
function cacheDefinition(word, definition) {
  return new Promise((resolve) => {
    try {
      const cacheKey = getCacheKey(word);
      const cacheItem = {
        data: definition,
        timestamp: Date.now(),
      };

      const storageObject = {};
      storageObject[cacheKey] = JSON.stringify(cacheItem);

      chrome.storage.local.set(storageObject, () => {
        if (chrome.runtime.lastError) {
          console.error(
            "[Background Worker] Storage error:",
            chrome.runtime.lastError,
          );
          resolve();
        } else {
          console.log("[Background Worker] Definition cached:", word);
          resolve();
        }
      });
    } catch (error) {
      console.error("[Background Worker] Cache storage error:", error);
      resolve();
    }
  });
}

/**
 * Clear cache (async - uses chrome.storage.local)
 * @returns {Promise<void>}
 */
function clearCache() {
  return new Promise((resolve) => {
    try {
      chrome.storage.local.get(null, (allItems) => {
        if (chrome.runtime.lastError) {
          console.error(
            "[Background Worker] Storage error:",
            chrome.runtime.lastError,
          );
          resolve();
          return;
        }

        const keysToRemove = Object.keys(allItems || {}).filter((key) =>
          key.startsWith("wmf_cache_"),
        );

        if (keysToRemove.length === 0) {
          console.log("[Background Worker] No cache to clear");
          resolve();
          return;
        }

        chrome.storage.local.remove(keysToRemove, () => {
          if (chrome.runtime.lastError) {
            console.error(
              "[Background Worker] Error clearing cache:",
              chrome.runtime.lastError,
            );
          } else {
            console.log(
              "[Background Worker] Cache cleared:",
              keysToRemove.length,
              "items removed",
            );
          }
          resolve();
        });
      });
    } catch (error) {
      console.error("[Background Worker] Cache clear error:", error);
      resolve();
    }
  });
}

// Listen for keyboard shortcut
chrome.commands.onCommand.addListener((command) => {
  if (command === "toggle-definition") {
    console.log("[Background Worker] Keyboard shortcut triggered");
    // This would trigger showing definition of selected text
  }
});
