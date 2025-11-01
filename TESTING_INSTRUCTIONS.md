# 🧪 Testing Instructions for AI Privacy License Extension

Complete guide for testing the Chrome Extension with all features, edge cases, and troubleshooting.

## 📋 Pre-Testing Checklist

### 1. Extension Installation
- [ ] Chrome 138+ installed (142+ recommended)
- [ ] Extension loaded in `chrome://extensions/` with Developer mode enabled
- [ ] Extension icon visible in Chrome toolbar
- [ ] No errors in extension console

### 2. Chrome AI APIs Setup
- [ ] All required flags enabled in `chrome://flags/`:
  - `#prompt-api-for-gemini-nano` → Enabled
  - `#prompt-api-for-gemini-nano-with-multimodal-input` → Enabled
  - `#summarization-api-for-gemini-nano` → Enabled
  - `#writer-api-for-gemini-nano` → Enabled
  - `#rewriter-api-for-gemini-nano` → Enabled
  - `#proofreader-api-for-gemini-nano` → Enabled
  - `#optimization-guide-on-device-model` → Enabled
- [ ] Chrome restarted completely after enabling flags
- [ ] Gemini Nano model downloaded (check `chrome://components/`)
  - Find "Optimization Guide On Device Model"
  - Version should NOT be "0.0.0.0"
  - Click "Check for update" and wait for download

### 3. Verify API Status
1. Click extension icon
2. Check API status indicator at top
3. Should show: "✅ LanguageModel API Active" or "✅ AI API Active"
4. If showing error, check service worker console:
   - Go to `chrome://extensions/`
   - Find extension → Click "Service Worker" link
   - Check console for detailed diagnostics

---

## 🎯 Test Scenarios

### Test 1: Basic Extension Functionality

**Objective**: Verify extension loads and UI works correctly

**Steps**:
1. Click extension icon in toolbar
2. **Verify UI Elements**:
   - [ ] Header shows "🛡️ AI Privacy License"
   - [ ] Mode selector shows "👤 Visitor Mode" and "🏢 Owner Mode"
   - [ ] Three tabs visible: "Audit", "Generate", "Learn"
   - [ ] API status indicator visible at top
3. **Test Tab Switching**:
   - [ ] Click "Audit" tab → Shows scan button (visitor mode) or audit content (owner mode)
   - [ ] Click "Generate" tab → Shows license generation form
   - [ ] Click "Learn" tab → Shows educational content
4. **Test Mode Switching**:
   - [ ] Click "👤 Visitor Mode" → Description updates, visitor view shown
   - [ ] Click "🏢 Owner Mode" → Description updates, owner view shown

**Expected Results**:
- Extension popup opens correctly
- All UI elements render properly
- Tab and mode switching works smoothly
- No console errors

---

### Test 2: Visitor Mode - Page Scanning

**Objective**: Test privacy analysis on a webpage

**Test Pages to Use**:
- Simple blog: `https://example.com`
- E-commerce site: Any Shopify store
- News site: `https://www.bbc.com` or similar
- Site with privacy policy: Any major website

**Steps**:
1. Navigate to a test webpage
2. Click extension icon
3. Ensure "Visitor Mode" is selected (should be default)
4. Click "Scan This Page" button
5. Wait for analysis (10-30 seconds)

**Expected Results**:
- [ ] Loading indicator appears
- [ ] Analysis completes without errors
- [ ] Privacy Score displayed (0-100) with color-coded badge
- [ ] Plain-English Explanation section appears with formatted content
- [ ] Privacy Risks section shows detected risks (if any)
- [ ] Extension badge updates with privacy score

**Verify Privacy Score Calculation**:
- [ ] Score between 0-100
- [ ] Badge color matches score:
  - Green (≥80): Excellent privacy
  - Blue (≥60): Good privacy
  - Orange (≥40): Fair privacy
  - Red (<40): Poor privacy
- [ ] Badge persists when closing/reopening extension

---

### Test 3: Visitor Mode - Privacy Risk Analysis

**Objective**: Verify specific privacy risks are detected and displayed

**Test with Different Site Types**:

**A. Site with Newsletter Signup**:
- Navigate to site with email newsletter form
- Scan page
- **Verify**:
  - [ ] Risk detected: "Email Collection via Newsletter Signup"
  - [ ] Risk shows severity (high/medium/low)
  - [ ] Risk includes category, title, description, recommendation

**B. Site with Tracking Services**:
- Navigate to site using Google Analytics or similar
- Scan page
- **Verify**:
  - [ ] Third-party tracking risk detected
  - [ ] Specific service mentioned (e.g., "Google Analytics", "Shopify")
  - [ ] Recommendation provided

**C. Site without Privacy Policy**:
- Navigate to site without visible privacy policy link
- Scan page
- **Verify**:
  - [ ] "Missing Privacy Policy" or similar risk detected
  - [ ] Recommendation suggests adding privacy policy

**D. Site with Hidden Form Fields**:
- Navigate to site with forms containing hidden fields
- Scan page
- **Verify**:
  - [ ] Risk about hidden fields detected (if applicable)
  - [ ] Description explains potential privacy concerns

**Expected Risk Display Format**:
- [ ] Each risk shows severity badge/indicator
- [ ] Category displayed (data-collection/tracking/third-party-sharing/etc.)
- [ ] Clear title describing the risk
- [ ] Detailed description explaining the issue
- [ ] Actionable recommendation provided

---

### Test 4: Visitor Mode - Plain-English Privacy Policy

**Objective**: Test privacy policy analysis and plain-English conversion

**Steps**:
1. Navigate to site with privacy policy (e.g., major website)
2. Scan page
3. Wait for analysis

**Expected Results**:
- [ ] Plain-English Explanation section appears
- [ ] Content is formatted with:
  - [ ] Styled headers with icons
  - [ ] Bullet points formatted correctly
  - [ ] Bold text emphasized properly
  - [ ] Readable paragraphs
- [ ] Content explains:
  - [ ] What data is collected
  - [ ] How data is used
  - [ ] Third-party sharing practices
  - [ ] User privacy rights
- [ ] "Full Privacy Policy" section (collapsible):
  - [ ] Can expand to see full policy text
  - [ ] Full text is complete (not truncated)
  - [ ] Formatting preserved

**Test Edge Cases**:
- [ ] Site with very long privacy policy (should still process)
- [ ] Site with multiple privacy policy links (AI should select best one)
- [ ] Site with privacy policy in terms of use (should find and analyze)

---

### Test 5: Visitor Mode - AI Privacy License Detection

**Objective**: Verify detection of existing AI Privacy Licenses

**Test Scenarios**:

**A. Site with License in Content**:
- Navigate to site that mentions "AI Privacy License" in page text
- Scan page
- **Verify**:
  - [ ] "AI Privacy License Found" displayed
  - [ ] Data Governance Profile extracted (if available)

**B. Site with License in robots.txt**:
- Navigate to site with AI Privacy License reference in robots.txt
- Scan page
- **Verify**:
  - [ ] License detected
  - [ ] robots.txt reference shown

**C. Site with License in Meta Tags**:
- Navigate to site with `<meta name="ai-privacy-license-link">` tag
- Scan page
- **Verify**:
  - [ ] License detected via meta tag

**D. Site with License in Terms of Use**:
- Navigate to site with license mentioned only in Terms of Use
- Scan page
- **Verify**:
  - [ ] Extension searches Terms of Use page
  - [ ] License found in Terms of Use
  - [ ] Data Governance Profile extracted

**E. Site without License**:
- Navigate to site without any license
- Scan page
- **Verify**:
  - [ ] "No AI Privacy License Found" displayed
  - [ ] Recommendation to add license shown

---

### Test 6: Owner Mode - AI-Powered Recommendations

**Objective**: Test automatic form pre-filling based on page analysis

**Steps**:
1. Navigate to your own website or test page
2. Click extension icon
3. Switch to "🏢 Owner Mode"
4. Click "Generate Governance" button (if available)
5. Wait for analysis and form pre-filling

**Expected Results**:
- [ ] Page analysis completes
- [ ] Form fields pre-filled with recommendations:
  - [ ] Data Owner Name (if detectable)
  - [ ] Do Not Train Flag
  - [ ] License Type
  - [ ] Commercial Use
  - [ ] Sensitivity Level (one or more selected)
  - [ ] Data Classification Tier
  - [ ] Data Description (AI-generated)
  - [ ] Data Type (one or more selected)
  - [ ] Website URL
- [ ] Recommendations are contextually appropriate

**Verify Recommendations Quality**:
- [ ] Medical content → High sensitivity levels selected
- [ ] Public blog → Public/tier4 classification
- [ ] E-commerce → Appropriate data types selected
- [ ] Financial content → Financial sensitivity levels

---

### Test 7: Owner Mode - "Let AI Fill for Me" Feature

**Objective**: Test natural language field filling

**Test Different Field Types**:

**A. Dropdown Fields**:
1. Go to "Generate" tab
2. Find "Do Not Train Flag" dropdown
3. Click "Let AI Fill for Me"
4. Enter: "I want to block all AI training completely"
5. Click "Fill This Field"
6. **Verify**:
   - [ ] Loading indicator appears
   - [ ] Field updates to "strict" (or appropriate option)
   - [ ] Button returns to normal state

**B. Text Fields**:
1. Find "Data Description" textarea
2. Click "Let AI Fill for Me"
3. Enter: "This is a medical dataset with patient health records and medical images"
4. Click "Fill This Field"
5. **Verify**:
   - [ ] Professional description written
   - [ ] Mentions medical/health context
   - [ ] Appropriate for legal documentation

**C. Checkbox Fields**:
1. Find "Attribution Required" checkbox
2. Click "Let AI Fill for Me"
3. Enter: "I want credit for my work and need attribution"
4. Click "Fill This Field"
5. **Verify**:
   - [ ] Checkbox becomes checked
   - [ ] Attribution text field appears (if conditional)

**D. Multiselect Fields**:
1. Find "Sensitivity Level" multiselect
2. Click "Let AI Fill for Me"
3. Enter: "This contains personal information, health data, and financial information"
4. Click "Fill This Field"
5. **Verify**:
   - [ ] Multiple appropriate options selected:
     - [ ] "contains-pii" or similar
     - [ ] "contains-phi" or similar
     - [ ] "financial-information" or similar
   - [ ] Button text updates to show count (e.g., "3 selected")

**E. Complex Matching**:
1. Test with vague descriptions: "I need strong protection"
2. **Verify**:
   - [ ] AI interprets intent correctly
   - [ ] Selects "strict" or highest protection option
3. Test with specific technical terms
4. **Verify**:
   - [ ] AI matches exact terms when possible
   - [ ] Falls back gracefully if term not found

**Error Handling Tests**:
- [ ] Empty scenario → Shows error message
- [ ] Very short scenario (< 10 chars) → Shows error
- [ ] AI service unavailable → Shows appropriate error
- [ ] Invalid field name → Shows error message

---

### Test 8: Owner Mode - License Generation

**Objective**: Test complete license generation workflow

**Steps**:
1. Go to "Generate" tab in Owner Mode
2. Fill out form (or use AI recommendations):
   - Data Owner Name: "Test Organization"
   - Do Not Train Flag: "strict"
   - License Type: "AI Privacy License Do Not Train Edition"
   - Commercial Use: "no"
   - Data Description: "Test dataset for extension testing"
   - Sensitivity Level: Select at least one (e.g., "public")
   - Data Classification Tier: "tier4"
   - Other required fields
3. Click "Generate License"
4. Review generated license

**Expected Results**:
- [ ] License preview appears
- [ ] License follows standardized format:
  - [ ] SPDX-License-Identifier: AiPrivacyLicense-1.0
  - [ ] Data Governance Profile section
  - [ ] All form data included correctly
  - [ ] License Grant & Restrictions section
  - [ ] Post-Crawl Governance Clause
  - [ ] Contact Information section
- [ ] Formatting is professional and readable

**Test Download**:
- [ ] Click "Download License"
- [ ] File downloads with .txt extension
- [ ] File content matches preview
- [ ] File name is appropriate

**Test Enforcement Instructions**:
- [ ] Click "Download Enforcement Guide"
- [ ] File downloads with instructions
- [ ] Contains multiple enforcement methods:
  - [ ] robots.txt entry
  - [ ] HTTP headers
  - [ ] HTML meta tags
  - [ ] JSON-LD schema
  - [ ] SPDX tags
  - [ ] Platform-specific guides (GitHub, Hugging Face, Kaggle)
- [ ] Code snippets are ready to use

**Test Copy to Clipboard**:
- [ ] Click "Copy License"
- [ ] License text copied to clipboard
- [ ] Can paste into text editor

---

### Test 9: License Translation

**Objective**: Test multilingual license generation

**Steps**:
1. Generate a license (see Test 8)
2. Click "Translate License" button
3. Select target language (e.g., Spanish, Japanese)
4. Click "Translate"
5. Wait for translation

**Expected Results**:
- [ ] Translation completes
- [ ] License text is in target language
- [ ] Technical terms preserved appropriately
- [ ] Formatting maintained
- [ ] Can download translated version

**Test Multiple Languages**:
- [ ] Spanish (es)
- [ ] Japanese (ja)
- [ ] Other available languages

---

### Test 10: Learn Tab - Educational Content

**Objective**: Verify educational resources work correctly

**Steps**:
1. Click "Learn" tab
2. Explore educational content

**Expected Results**:
- [ ] Sensitivity Level definitions visible
  - [ ] All 40+ options listed
  - [ ] Definitions expandable/clickable
  - [ ] Clear explanations provided
- [ ] Classification Tier definitions:
  - [ ] All 4 tiers explained
  - [ ] Examples provided for each tier
- [ ] Model Type definitions:
  - [ ] All 6 types explained
  - [ ] Use cases described
- [ ] Data Type catalog:
  - [ ] 100+ categories available
  - [ ] Organized by category
  - [ ] Descriptions provided

**Verify Interactive Elements**:
- [ ] Clicking definitions shows details
- [ ] Navigation works smoothly
- [ ] Content is readable and well-formatted

---

### Test 11: Edge Cases & Error Handling

**Objective**: Test extension behavior in edge cases

**A. Restricted Pages**:
- Navigate to `chrome://settings/` or `chrome-extension://` page
- Try to scan
- **Verify**:
  - [ ] Error message: "Cannot scan this page"
  - [ ] Helpful explanation provided
  - [ ] No crash or console errors

**B. Empty Pages**:
- Navigate to page with minimal content
- Try to scan
- **Verify**:
  - [ ] Error message about insufficient content
  - [ ] Graceful handling

**C. Very Long Privacy Policies**:
- Navigate to site with extremely long privacy policy
- Scan page
- **Verify**:
  - [ ] Policy fetched completely (not truncated)
  - [ ] Analysis completes successfully
  - [ ] No timeout errors

**D. Pages with Many Forms**:
- Navigate to page with 10+ forms
- Scan page
- **Verify**:
  - [ ] All forms detected
  - [ ] Privacy risks identified correctly
  - [ ] No performance issues

**E. Network Errors**:
- Disconnect internet
- Try to scan page
- **Verify**:
  - [ ] Error handling for network issues
  - [ ] Fallback behavior (if applicable)
  - [ ] User-friendly error message

**F. AI API Unavailable**:
- Disable Chrome AI APIs or use Chrome without APIs
- Try to scan page
- **Verify**:
  - [ ] Extension shows API unavailable message
  - [ ] Helpful setup instructions provided
  - [ ] Extension doesn't crash
  - [ ] Fallback responses used (if implemented)

**G. Malformed JSON Responses**:
- Test privacy risk analysis when AI returns malformed JSON
- **Verify**:
  - [ ] Extension attempts to parse/fix JSON
  - [ ] Multiple fallback strategies used
  - [ ] Error message shown if all strategies fail
  - [ ] Extension continues working

---

### Test 12: Performance Testing

**Objective**: Verify extension performance under various conditions

**Test Scenarios**:

**A. Large Page Scan**:
- Navigate to page with extensive content (news article, blog post)
- Scan page
- **Measure**:
  - [ ] Scan completes in reasonable time (< 60 seconds)
  - [ ] No UI freezing
  - [ ] Progress indicators visible

**B. Multiple Rapid Scans**:
- Scan 5 different pages quickly in succession
- **Verify**:
  - [ ] Each scan completes correctly
  - [ ] No memory leaks
  - [ ] Previous results don't interfere

**C. Form with Many Fields**:
- Use license generator with all 50+ fields filled
- Generate license
- **Verify**:
  - [ ] Generation completes quickly
  - [ ] No performance degradation
  - [ ] Output is correct

---

### Test 13: Cross-Tab Behavior

**Objective**: Test extension behavior across multiple tabs

**Steps**:
1. Open multiple tabs with different websites
2. Scan page in Tab 1
3. Switch to Tab 2, scan that page
4. Switch back to Tab 1, open extension

**Expected Results**:
- [ ] Extension shows results for current active tab
- [ ] Privacy scores saved per tab
- [ ] Badge shows score for active tab
- [ ] Switching tabs updates displayed results

---

### Test 14: Form Validation

**Objective**: Verify form validation works correctly

**Test Required Fields**:
1. Try to generate license without filling required fields
2. Click "Generate License"
3. **Verify**:
   - [ ] Validation errors shown
   - [ ] Required fields highlighted
   - [ ] Clear error messages

**Test Field Dependencies**:
- Select "research" for Do Not Train Flag
- **Verify**:
  - [ ] Permitted Models Types field appears
- Select "strict" for Do Not Train Flag
- **Verify**:
  - [ ] Permitted Models Types field hidden
  - [ ] Selections cleared

**Test Data Types**:
- Select "Other (specify below)" for Data Type
- **Verify**:
  - [ ] Custom data type input appears
- Deselect "Other"
- **Verify**:
  - [ ] Custom input hidden/cleared

---

### Test 15: File Upload & Hash Generation

**Objective**: Test dataset file upload and SHA-256 hash generation

**Steps**:
1. Go to "Generate" tab
2. Scroll to "Dataset Hash" section
3. Click file input
4. Select a test file (any file will work)
5. Wait for hash generation

**Expected Results**:
- [ ] File selected
- [ ] Hash generation starts (shows "Computing...")
- [ ] SHA-256 hash generated
- [ ] Hash displayed in input field
- [ ] Hash is 64 hexadecimal characters

**Test Different File Types**:
- [ ] Small file (< 1 MB)
- [ ] Large file (> 10 MB)
- [ ] Different file types (.txt, .csv, .pdf, etc.)

---

## 🔍 Debugging & Inspection

### View Console Logs

**Popup Console**:
1. Right-click extension icon
2. Select "Inspect popup"
3. View console for popup.js logs

**Service Worker Console**:
1. Go to `chrome://extensions/`
2. Find extension
3. Click "Service Worker" link (or "Inspect service worker")
4. View console for detailed API diagnostics

**Content Script Console**:
1. Open DevTools on the webpage (F12)
2. Go to Sources tab
3. Find Content scripts → content.js
4. View console logs

### Common Issues & Solutions

**Extension Not Loading**:
- Check manifest.json for syntax errors
- Verify all required files exist
- Check Chrome Extensions page for error messages

**AI APIs Not Working**:
- Verify Chrome version (138+)
- Check flags are set to "Enabled" (not "Default")
- Verify model downloaded (chrome://components/)
- Check service worker console for detailed errors
- Restart Chrome completely

**Scan Not Working**:
- Verify page is not restricted (chrome://, chrome-extension://)
- Check content script loaded (DevTools → Sources)
- Check console for errors
- Try different webpage

**Privacy Risk Analysis Failing**:
- Check AI APIs are available
- Review service worker console for JSON parsing errors
- Try simpler webpage first
- Check network connectivity

---

## 📊 Test Results Template

Use this template to record test results:

```
Test Date: __________
Chrome Version: __________
Extension Version: __________
AI APIs Status: ✅ Working / ❌ Not Available

Test 1: Basic Functionality
- [ ] Pass / [ ] Fail
- Notes: __________

Test 2: Page Scanning
- [ ] Pass / [ ] Fail
- Notes: __________

Test 3: Privacy Risk Analysis
- [ ] Pass / [ ] Fail
- Notes: __________

Test 4: Plain-English Privacy Policy
- [ ] Pass / [ ] Fail
- Notes: __________

Test 5: AI Privacy License Detection
- [ ] Pass / [ ] Fail
- Notes: __________

Test 6: AI-Powered Recommendations
- [ ] Pass / [ ] Fail
- Notes: __________

Test 7: "Let AI Fill for Me"
- [ ] Pass / [ ] Fail
- Notes: __________

Test 8: License Generation
- [ ] Pass / [ ] Fail
- Notes: __________

Test 9: License Translation
- [ ] Pass / [ ] Fail
- Notes: __________

Test 10: Learn Tab
- [ ] Pass / [ ] Fail
- Notes: __________

Test 11: Edge Cases
- [ ] Pass / [ ] Fail
- Notes: __________

Test 12: Performance
- [ ] Pass / [ ] Fail
- Notes: __________

Test 13: Cross-Tab Behavior
- [ ] Pass / [ ] Fail
- Notes: __________

Test 14: Form Validation
- [ ] Pass / [ ] Fail
- Notes: __________

Test 15: File Upload
- [ ] Pass / [ ] Fail
- Notes: __________
```

---

## ✅ Success Criteria

Extension passes all tests if:
- ✅ All UI elements render correctly
- ✅ Page scanning works on various websites
- ✅ Privacy risks detected and displayed accurately
- ✅ Plain-English explanations are readable and accurate
- ✅ License generation produces valid output
- ✅ "Let AI Fill for Me" works for all field types
- ✅ Error handling is graceful and user-friendly
- ✅ Performance is acceptable (< 60 seconds for full scan)
- ✅ Cross-tab behavior works correctly
- ✅ Form validation prevents invalid submissions

---

## 🚨 Known Limitations

1. **Chrome AI APIs Required**: Full functionality requires Chrome 138+ with AI APIs enabled
2. **Model Download**: First-time setup requires 22GB+ download
3. **Page Restrictions**: Cannot scan chrome://, chrome-extension://, or edge:// pages
4. **Network Dependent**: Privacy policy fetching requires internet connectivity
5. **Rate Limiting**: Chrome AI APIs may have rate limits for rapid requests

---

**Last Updated**: 2025  
**Version**: 1.0.0

