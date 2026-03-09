# Word Meaning Finder - Troubleshooting Guide

## Issue: Extension doesn't work on certain websites

This guide helps you identify and fix issues with the extension on specific websites like novelbin.com or apple.com/in-edu/store.

## Root Causes

### 1. Content Security Policy (CSP) Restrictions

Some websites have strict CSP that prevents extensions from injecting content. Our extension now uses Shadow DOM to bypass this issue.

### 2. JavaScript Protection

Some websites disable JavaScript or have anti-bot protection that blocks extensions.

### 3. Dynamic Content Loading

Some websites (SPAs - Single Page Apps) load content dynamically via JavaScript, and our extension might not detect text selection properly.

### 4. Iframe/Frame Structure

Content might be in iframes that our extension cannot access.

## Debugging Steps

### Step 1: Check the Service Worker Console

1. Open Chrome Extensions page: `chrome://extensions/`
2. Enable "Developer mode" (top-right toggle)
3. Find "Word Meaning Finder - AI Dictionary"
4. Click "Service Worker" link
5. Look for error messages in the console

### Step 2: Check the Content Script Console

1. Go to a website where the extension doesn't work
2. Open Developer Tools (F12 or Right-click > Inspect)
3. Switch to "Console" tab
4. Look for messages starting with `[Content Script]`
5. Take note of any error messages

### Step 3: Verify Extension is Loaded

1. Open Developer Tools on the problematic website
2. In Console, type: `chrome.runtime.sendMessage({action: 'test'}, response => console.log('Extension is loaded'))`
3. If you see "Extension is loaded" message, the extension is running

### Step 4: Test Text Selection Detection

1. Disable the extension temporarily: `chrome://extensions/` > toggle off
2. Check if other tools work (like browser's built-in search)
3. If other tools work, text selection is working fine
4. Re-enable the extension

## Common Issues and Solutions

### Issue: "popup element is null" or "Cannot append to document.body"

**Cause:** Website has strict CSP or unusual DOM structure

**Solution:** Already handled in latest version using Shadow DOM fallback

### Issue: Text selection works but no popup appears

**Solution:**

1. Check if popup is hiding behind other elements: Press F12 > Elements tab > Search for `wmf-popup`
2. Check z-index conflicts by inspecting the popup element
3. Try a different website to confirm extension works elsewhere

### Issue: Extension works on simple websites but not on complex ones

**Cause:** Complex websites often use Shadow DOM or iframes

**Solution:**

1. For content in Shadow DOM: Our extension now supports this
2. For content in iframes: This is a Chrome security limitation - the extension can only access same-origin iframes
3. Check the browser console for CSP violation warnings

### Issue: Popup appears but definitions are empty

**Possible Causes:**

- API error (Free Dictionary API might be down)
- Network connectivity issue
- Word not found in dictionary

**Solution:**

1. Check Service Worker console for API errors
2. Try the word in the extension popup (search box)
3. Check your internet connection

## Testing the Extension

### Quick Test Sites

Try these websites where the extension should work well:

✅ **Works well:**

- Wikipedia.org
- Medium.com
- GitHub.com
- StackOverflow.com
- Reddit.com
- DevDocs.io

❌ **Known Issues:**

- novelbin.com (Strict CSP + Dynamic Content)
- apple.com/in-edu/store (Apple's strict CSP)
- CloudFlare protected sites (Anti-bot)

### Manual Word Selection Test

1. Go to any website
2. Select a word or phrase by dragging
3. Wait a moment for definition to appear
4. If nothing appears, check console for errors

## Browser Console Debug Commands

After opening Developer Tools console on a website:

```javascript
// Check if extension is initialized
console.log("[Test] Extension popup element:", !!window.wmf_popup);

// Check selection detection
window.addEventListener("mouseup", () => {
  console.log("[Test] Selection detected:", window.getSelection().toString());
});

// Check if Shadow DOM is available
console.log("[Test] Shadow DOM supported:", !!Element.prototype.attachShadow);

// Manually test message sending
chrome.runtime.sendMessage(
  { action: "getDefinition", text: "hello" },
  (response) => console.log("[Test] Response:", response),
);
```

## Advanced Troubleshooting

### Enable Debug Logging

If you want more detailed logs, you can modify the content script temporarily:

1. Right-click extension icon
2. Select "Manage extension"
3. Toggle "Developer mode"
4. Scroll down and click "Service worker" to view detailed logs

### Check CSP Headers

1. Open Network tab in DevTools (F12)
2. Reload the page
3. Click on the main document request
4. Go to "Response Headers" tab
5. Look for "Content-Security-Policy" header
6. If very restrictive, that might be the cause

### Test with Different Content

- Try selecting single words vs. phrases
- Try different parts of the page (header, body, footer)
- Try pressing Ctrl+Shift+D keyboard shortcut

## Reporting Issues

If the extension still doesn't work after troubleshooting:

1. Note the exact website URL
2. Take a screenshot of console errors (F12 > Console tab)
3. Check if the website requires login
4. Try the following websites:
   - A news site (BBC, CNN)
   - A documentation site (MDN Web Docs)
   - A social media site (Twitter, GitHub)

## Technical Details for Developers

### Extension Architecture

- **Manifest V3:** Uses Service Workers instead of background pages
- **Content Script:** Runs `content.js` on all websites
- **Shadow DOM:** Isolates popup from page CSS/CSP
- **Message Passing:** Communicates between content script and service worker

### Why Shadow DOM?

Shadow DOM provides:

- CSS encapsulation (website styles don't affect popup)
- Protection from Content Security Policy
- Better z-index handling
- Cleaner DOM structure

### Why Some Websites Don't Work

1. **Very strict CSP:** Prevents any script injection
2. **JavaScript disabled:** Some websites run without JS
3. **Iframe content:** Only works with same-origin iframes
4. **Heavy obfuscation:** Protection against automation tools

## Still Not Working?

Try these final steps:

1. **Reload extension:** chrome://extensions/ > Find extension > Reload
2. **Hard refresh page:** Ctrl+Shift+R (or Cmd+Shift+R on Mac)
3. **Restart Chrome:** Close and reopen Chrome
4. **Check version:** Make sure you have the latest version
5. **Try different website:** Confirm extension works elsewhere

## Contact & Support

If you've tried all troubleshooting steps:

- Check that you're using Chrome (not Edge or other browsers)
- Verify the extension is enabled
- Make sure you're selecting visible text (not hidden/truncated text)
