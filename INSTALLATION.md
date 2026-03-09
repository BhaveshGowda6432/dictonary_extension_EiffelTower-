# Installation Guide - Word Meaning Finder Chrome Extension

## 🎯 Complete Step-by-Step Installation

### Prerequisites
- Google Chrome browser (version 88 or higher)
- Internet connection
- This extension folder

### Installation Steps

#### Step 1: Extract the Extension Files
Make sure you have the extension folder with all these files:
```
extension/
├── manifest.json
├── content.js
├── background.js
├── popup.html
├── popup.js
├── styles.css
└── icons/
    ├── icon-16.svg
    ├── icon-48.svg
    ├── icon-128.svg
    └── icon.svg
```

#### Step 2: Open Chrome Extensions Page

**Option A: Using Address Bar**
1. Open Google Chrome
2. Type this in the address bar: `chrome://extensions/`
3. Press **Enter**

**Option B: Using Menu**
1. Click the **hamburger menu** (☰) in the top-right corner
2. Hover over **"More Tools"**
3. Click **"Extensions"**

#### Step 3: Enable Developer Mode

You should see the Extensions page. Look for the **"Developer mode"** toggle in the **top-right corner** of the page.

1. Click the **"Developer mode"** toggle to turn it **ON** (it should turn blue)
2. You'll see additional options appear: "Load unpacked", "Pack extension", etc.

#### Step 4: Load Unpacked Extension

1. Click the blue **"Load unpacked"** button
2. A file browser window will open
3. Navigate to your extension folder
4. Select the **extension** folder (the one containing manifest.json)
5. Click **"Select Folder"** button

#### Step 5: Verify Installation

The extension should now appear in your extensions list with:
- ✅ Name: "Word Meaning Finder - AI Dictionary"
- ✅ Status: "Enabled" (in blue)
- ✅ Version: 1.0.0
- ✅ A blue book icon in your toolbar

## ✅ Testing the Extension

### Test 1: Basic Text Selection
1. Go to any website (e.g., Google, Wikipedia, Medium)
2. Highlight any word (e.g., "serendipity")
3. A small popup should appear near your selection
4. You should see the definition, pronunciation, and examples

### Test 2: Using Extension Popup
1. Click the extension icon in the toolbar (blue book icon)
2. The extension popup opens
3. Type a word in the search box (e.g., "ephemeral")
4. Click "Search" or press Enter
5. The definition should load below

### Test 3: Dark Mode
1. Open the extension popup again
2. Click the **"🌙 Dark Mode"** button at the bottom
3. The UI should change to dark theme
4. Click **"☀️ Light Mode"** to switch back

### Test 4: Clear Cache
1. Open the extension popup
2. Click **"🗑️ Clear Cache"** button
3. You should see a message showing how many cached definitions were removed

## 🔧 Troubleshooting Installation

### Problem: "Load unpacked" button doesn't appear

**Solution:**
1. Make sure **Developer mode** toggle is enabled (blue)
2. It's located in the **top-right corner** of the Extensions page
3. If not showing, try refreshing the page

### Problem: Extension appears but is "Disabled"

**Solution:**
1. In the extensions list, find "Word Meaning Finder"
2. Click the **toggle switch** to enable it
3. It should turn blue indicating it's enabled

### Problem: "Could not load manifest" error

**Solution:**
1. Make sure you selected the correct folder (the one with manifest.json)
2. Do not select a parent folder
3. The folder structure should be: `extension/manifest.json` (not nested deeper)

### Problem: Popup doesn't appear when selecting text

**Solution:**
1. Make sure extension is **Enabled**
2. Try **double-clicking** the word instead
3. Make sure you're on the latest Chrome version (`chrome://settings/help`)
4. Reload the extension:
   - Go to `chrome://extensions/`
   - Find the extension
   - Click the **reload icon** (circular arrow)

### Problem: Definition not loading / "API error" message

**Solution:**
1. Check internet connection
2. Make sure you can access: https://api.dictionaryapi.dev/api/v2/entries/en/hello
3. Clear extension cache and try again
4. Try searching for a different word
5. Restart Chrome

## 🎨 First-Time Setup

### 1. Pin the Extension (Optional but Recommended)
1. Click the **puzzle piece icon** in the top-right corner (Extensions button)
2. Look for "Word Meaning Finder"
3. Click the **pin icon** next to it
4. Now the extension icon will always be visible in your toolbar

### 2. Learn Keyboard Shortcut (Optional)
- **Windows/Linux**: `Ctrl+Shift+D` - Shows definition of selected text
- **Mac**: `Cmd+Shift+D` - Shows definition of selected text

To customize keyboard shortcut:
1. Open `chrome://extensions/`
2. Scroll to the bottom
3. Click **"Keyboard shortcuts"**
4. Find "Word Meaning Finder"
5. Click the shortcut and reassign as needed

## 📱 Usage Tips

### Daily Usage
1. **Quick lookup**: Select any word → popup appears instantly
2. **Thorough search**: Use the popup search box for any word
3. **Copy definitions**: Click "Copy Definition" if you need it elsewhere
4. **Offline use**: Previously viewed definitions are cached for 24 hours

### Performance Tips
1. Clear cache monthly using the **"Clear Cache"** button
2. Extension works best on modern websites
3. Some websites might block content scripts (extensions can't bypass this)
4. If slow, disable other heavy extensions

### Best For
- Learning new vocabulary
- Understanding difficult words in articles
- Academic reading
- ESL/Language learning
- Writing and editing

## 🚀 Advanced Configuration

### Change Theme Colors (Optional)

If you want to customize the colors:

1. Open the extension folder
2. Edit `styles.css` file with a text editor
3. Find this section:
```css
:root {
  --primary-color: #3498db;
  --primary-dark: #2980b9;
  --button-green: #27ae60;
  /* other colors */
}
```
4. Change the hex color codes (e.g., `#3498db` is blue)
5. Save the file
6. Reload extension from `chrome://extensions/`

### Modify Settings

Edit `background.js` to change:
- API timeout (how long to wait for response)
- Cache duration (how long to keep cached definitions)
- Other behavior

Example:
```javascript
const CONFIG = {
  CACHE_DURATION: 86400000, // 24 hours
  API_TIMEOUT: 10000, // 10 seconds
  DEBOUNCE_DELAY: 300 // milliseconds
};
```

## 🆘 Getting Help

### If Extension Stops Working:

1. **Reload Extension**
   - Go to `chrome://extensions/`
   - Click the reload icon on the extension

2. **Check Console for Errors**
   - Right-click the extension icon
   - Click "Inspect popup"
   - Look for red error messages

3. **Clear Data**
   - Click "Clear Cache" in the extension popup
   - Or: `chrome://settings/siteData`

4. **Full Restart**
   - Remove extension: Click the trash icon on extensions page
   - Reload it following Step 2-5 of installation

### Common Issues & Fixes

| Issue | Fix |
|-------|-----|
| No definition appears | Check internet, reload extension, try different word |
| Popup doesn't show up | Double-click the word, not single click |
| Slow performance | Clear cache, disable other extensions |
| Dark mode not saving | Clear browser cache (`Ctrl+Shift+Delete`) |
| Content script error | Reload the page (`Ctrl+R`) |

## 📊 What Gets Stored Locally

The extension stores:
- **Cached definitions** (24 hours)
- **Theme preference** (light/dark)
- **Cache timestamps** (for auto-expiration)

**Nothing is sent to external servers except:**
- API request to Dictionary API (to get definitions)
- No personal data, browsing history, or user information is collected

## ✨ You're Ready!

Your Word Meaning Finder extension is now installed and ready to use!

### Next Steps:
1. ✅ Visit any website
2. ✅ Highlight a word
3. ✅ See the instant definition popup
4. ✅ Learn new words effortlessly!

---

**Need More Help?**
- Check the main README.md in the project folder
- Review the code comments in each file
- Look up Chrome Extension documentation

**Enjoy your new extension!** 🎉📚
