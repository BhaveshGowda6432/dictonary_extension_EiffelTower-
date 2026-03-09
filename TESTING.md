# Quick Testing Guide

## ✅ How to Test the Improved Extension

### Step 1: Load the Updated Extension

1. Open `chrome://extensions/`
2. Toggle **Developer mode** (top-right corner)
3. Find "Word Meaning Finder - AI Dictionary"
4. Click the **Reload** button (circular arrow icon)
5. Wait 2-3 seconds for reload to complete

### Step 2: Test on a Simple Website First

Start with these reliable test sites:

**Option A: Wikipedia.org**

1. Go to https://wikipedia.org
2. Select any word (e.g., "technology", "language")
3. Wait for floating popup to appear
4. Verify it shows definition correctly

**Option B: Medium.com**

1. Go to https://medium.com
2. Select a word from any article
3. Check if popup appears with definition

**Option C: GitHub.com**

1. Go to https://github.com
2. Select a word from any README or code
3. Verify popup behavior

### Step 3: Test the Problem Sites

Now test the sites that previously didn't work:

**novelbin.com Test**

1. Go to https://novelbin.com/b/engagement-canceled-i-can-extract-prefixes/chapter-1-extracting-prefixes-obscure-and-incomprehensible
2. Try selecting different words:
   - Single words first: "engagement", "canceled"
   - Then phrases: "extract prefixes"
3. Check if popup appears
4. If not, check browser console (F12 > Console)

**apple.com/in-edu/store Test**

1. Go to https://www.apple.com/in-edu/store
2. Look for selectable text (might be limited)
3. Try product names, descriptions
4. Check console for messages

### Step 4: Check Console for Diagnostics

Open **Developer Tools** (F12) on any website and look for:

**Good Signs:**

- `[Content Script] Word Meaning Finder initialized`
- `[Content Script] Text selected: [word]`
- `[Content Script] Shadow DOM container created`
- `[Background Worker] Getting definition for: [word]`

**Bad Signs:**

- CSP violation errors
- "Cannot append to body" errors
- "Unexpected identifier 'chrome'" errors

### Step 5: Test Alternative Methods

If text selection doesn't work:

**Method A: Use Extension Popup Search**

1. Click extension icon (top-right)
2. Type a word in search box
3. Press Enter or click Search
4. Definition should appear in popup

**Method B: Use Keyboard Shortcut**

1. Select text on webpage
2. Press `Ctrl+Shift+D` (Windows) or `Cmd+Shift+D` (Mac)
3. Definition popup should appear

### Step 6: Test Dark Mode

1. Click extension icon
2. Click 🌙 **Dark Mode** button
3. Popup should change to dark theme
4. Click again to toggle back to light mode

### Step 7: Test Cache Clearing

1. Select a word and get its definition
2. Click extension icon
3. Click 🗑️ **Clear Cache** button
4. Select the same word again
5. Should fetch fresh definition (might take slightly longer)

## ✅ Expected Results

| Test                     | Expected Behavior                | Status                          |
| ------------------------ | -------------------------------- | ------------------------------- |
| Wikipedia text selection | Popup appears instantly          | ✓ Should work perfectly         |
| novelbin.com selection   | Popup appears (may take 1-2 sec) | ✓ Should work better now        |
| apple.com selection      | May have limitations (CSP)       | ⚠️ Depends on site restrictions |
| Extension popup search   | Definition appears in popup      | ✓ Fallback method works         |
| Keyboard shortcut        | Triggers definition lookup       | ✓ Should work                   |
| Dark mode toggle         | UI switches to/from dark         | ✓ Should work                   |
| Cache clear              | Cache is deleted                 | ✓ Should work                   |

## 🐛 Troubleshooting During Testing

### Issue: Popup doesn't appear on novelbin.com

**Try:**

1. Hard refresh: `Ctrl+Shift+R`
2. Reload extension in chrome://extensions/
3. Wait 3-5 seconds after selection
4. Check F12 console for errors
5. Try the search box instead (fallback)

### Issue: "Shadow DOM container created" but no popup shows

**Try:**

1. Check if popup is hidden behind page content
2. Try selecting text closer to top of page
3. Open developer tools to inspect page structure
4. Check if website blocks DOM manipulation

### Issue: Popup appears but shows error message

**This means:**

1. Content script is working ✓
2. Popup positioning works ✓
3. Definition fetch failed ✗
4. Check Service Worker console (from chrome://extensions/)

### Issue: Console shows CSP violation warnings

**This is expected on some sites** (like apple.com):

1. These are just warnings
2. Extension should still work with Shadow DOM
3. Some sites have extreme restrictions
4. Fallback to manual search with extension popup

## 📊 Performance Expectations

| Action                        | Expected Time |
| ----------------------------- | ------------- |
| Text selection detection      | < 100ms       |
| Popup appearance              | 200-500ms     |
| Definition fetch (first time) | 1-3 seconds   |
| Definition fetch (cached)     | < 100ms       |
| Extension popup load          | < 500ms       |

## 📝 Notes for Different Sites

### Large Content Sites (Wikipedia, Medium, GitHub)

- ✅ Text selection: Perfect
- ✅ Popup: Instant appearance
- ✅ Definition: Fast (may use cache)
- ✅ No CSS conflicts expected

### News Sites (BBC, CNN, Bloomberg)

- ✅ Text selection: Works well
- ✅ Popup: Good positioning
- ⚠️ Might have some styling quirks
- ✓ Overall: Should work great

### Restricted Sites (apple.com, novelbin.com)

- ⚠️ Text selection: May be limited
- ⚠️ Popup: Might have positioning issues
- ⚠️ CSP: Likely strict restrictions
- ✓ Fallback: Search box in extension

### JavaScript-Heavy Apps (Gmail, Google Docs)

- ✓ Compatibility: Good (Shadow DOM helps)
- ⚠️ Dynamic content: Might miss some text
- ✓ Popup: Should work when selection is made

## 🎯 Success Criteria

Extension is **working correctly** if:

1. ✅ Popup appears when text is selected
2. ✅ Definition displays correctly
3. ✅ No "Cannot append" or "CSP" errors
4. ✅ Works on at least 5 different websites
5. ✅ Search box works as fallback

Extension improvements are **successful** if:

1. ✅ Works better on novelbin.com
2. ✅ Better compatibility with apple.com
3. ✅ No "Unexpected identifier 'chrome'" error
4. ✅ Shadow DOM provides better isolation
5. ✅ Graceful fallback on restricted sites

## Need Help?

1. **General troubleshooting**: See [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
2. **Advanced debugging**: See [IMPROVEMENTS.md](IMPROVEMENTS.md)
3. **Development details**: See [DEVELOPMENT.md](DEVELOPMENT.md)

---

**Last Updated**: March 2026
**Version**: 1.1.0 (with Shadow DOM support)
