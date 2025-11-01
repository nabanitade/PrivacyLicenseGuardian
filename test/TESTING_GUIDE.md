# 🧪 Complete Testing Guide

## Quick Test (5 minutes)

### Step 1: Load the Extension
1. Open `chrome://extensions/`
2. Enable Developer mode
3. Load unpacked → Select `chromeetension` folder
4. ✅ Extension should appear in list

### Step 2: Basic Functionality Test
1. Open any webpage
2. Click extension icon
3. ✅ Popup should open with 3 tabs
4. Click "Audit" tab
5. Click "Scan This Page"
6. ✅ Results should appear

### Step 3: License Generation Test
1. Click "Generate" tab
2. Fill required fields:
   - Data Owner Name: "Test Company"
   - Do Not Train Flag: "Strict"
   - License Type: "AI Privacy License Do Not Train Edition"
   - Commercial Use: "No"
   - Data Description: "Test dataset for extension validation"
   - Sensitivity Level: Select "Public"
3. Click "Generate License"
4. ✅ License preview should appear
5. Click "Download License"
6. ✅ File should download

## Detailed Testing Scenarios

### Scenario 1: Blog Content Detection

**Test Page**: `test/test-page.html` (Test Section 1)

**Expected Results**:
- Content Type: "Blog/Article" or "General Web Content"
- Recommendations: Standard settings (Tier 4, Public)
- No sensitivity indicators detected

**Steps**:
1. Open `test/test-page.html` in Chrome
2. Scan page
3. Verify content type detection
4. Check recommendations match expectations

---

### Scenario 2: PII Detection

**Test Page**: `test/test-page.html` (Test Section 2)

**Expected Results**:
- PII indicators detected
- Recommendations: Strict Do Not Train, Tier 1, Contains PII
- Sensitivity level includes "Contains PII"

**Steps**:
1. Navigate to Test Section 2 on test page
2. Scan page
3. Verify PII detection in results
4. Check recommendations suggest strict settings

---

### Scenario 3: Medical Content Detection

**Test Page**: `test/test-page.html` (Test Section 3)

**Expected Results**:
- PHI indicators detected
- Recommendations: Strict, Sensitive Edition, Tier 1
- Sensitivity level includes "Contains PHI"

**Steps**:
1. Navigate to Test Section 3
2. Scan page
3. Verify medical content detection
4. Generate license using recommendations
5. Verify Tier 1 classification

---

### Scenario 4: Existing License Detection

**Test Page**: `test/test-page.html` (Test Section 5)

**Expected Results**:
- Existing license detected
- Results show "Found" status
- Scan completes successfully

**Steps**:
1. Navigate to Test Section 5
2. Scan page
3. Verify license detection
4. Check status badge shows "Found"

---

### Scenario 5: Full License Generation Flow

**Goal**: Test complete workflow from scan to license generation

**Steps**:
1. Open test page
2. Scan page (any section)
3. If recommendations available, click "Use AI Recommendations"
4. Switch to Generate tab
5. Fill any missing required fields
6. Generate license
7. Review license preview
8. Download license
9. Download enforcement guide
10. Verify files are correct

**Expected Results**:
- All steps complete without errors
- Generated license matches input
- Files download successfully
- License format is correct

---

## Test Data Sets

### Minimal Valid License
```javascript
{
  dataOwnerName: "Test Owner",
  doNotTrainFlag: "strict",
  licenseType: "do-not-train",
  commercialUse: "no",
  datasetDescription: "Test dataset",
  sensitivityLevel: ["public"]
}
```

### Complete License (All Fields)
```javascript
{
  dataOwnerName: "Example Company Inc.",
  doNotTrainFlag: "strict",
  licenseType: "sensitive",
  commercialUse: "no",
  preClearanceForOutput: "yes",
  intendedUse: "Academic research only",
  ndaRequired: true,
  datasetDescription: "Medical imaging dataset with patient data",
  websiteUrl: "https://example.com",
  sensitivityLevel: ["contains-phi", "biometric-data"],
  dataClassificationTier: "tier1",
  dataOriginLocation: "California, USA",
  permittedModelsTypes: [],
  attributionRequired: true,
  attributionText: "Data provided by Example Company",
  linkedModelsOrUses: "None",
  licenseExpiry: "2026-12-31",
  numRecords: "10000"
}
```

## Common Issues & Solutions

### Issue: "Module not found" errors
**Solution**: Check Chrome version (need 120+). Dynamic imports should work, but if not, consider bundling.

### Issue: Extension doesn't load
**Solution**: 
- Check browser console for errors
- Verify all files present (run `node verify-setup.js`)
- Check manifest.json syntax

### Issue: Scan doesn't work
**Solution**:
- Check content script permissions
- Verify page has content
- Check browser console for errors
- Try different webpage

### Issue: License generation fails
**Solution**:
- Check form validation (all required fields filled)
- Check browser console for errors
- Verify LicenseGenerator module loaded

### Issue: Downloads don't work
**Solution**:
- Check browser download permissions
- Verify popup has download permissions
- Try manual copy-paste as alternative

## Performance Benchmarks

Expected performance on typical webpage:
- **Page Scan**: < 3 seconds
- **License Generation**: < 1 second
- **Popup Load**: < 500ms
- **Tab Switch**: < 100ms

## Browser Console Commands

Open DevTools (F12) and try:

```javascript
// Check if extension loaded
chrome.runtime.getManifest()

// Test content script communication
chrome.runtime.sendMessage({action: 'scan'})

// Check storage
chrome.storage.local.get(null, console.log)
```

## Automated Testing (Future)

For production, consider:
- Unit tests for generators
- Integration tests for Chrome APIs
- E2E tests with Puppeteer/Playwright
- Test coverage reporting

---

## 📊 Test Report Template

```
Extension Test Report
====================

Date: _______________
Tester: _______________
Chrome Version: _______________

✅ Core Features: Pass/Fail
✅ Content Scanning: Pass/Fail
✅ License Generation: Pass/Fail
✅ Downloads: Pass/Fail
✅ Chrome AI APIs: Available/Unavailable/Fallback

Issues Found:
- 
- 
- 

Overall Status: Ready / Needs Fixes / Not Ready
```

---

**Ready to test?** Start with the Quick Test, then move through scenarios systematically!

