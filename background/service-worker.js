/**
 * Background Service Worker
 * Handles extension lifecycle and background tasks
 */

// Extension installation
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('AI Privacy License Extension installed');
  }
  
  // Check if chrome.ai is available in service worker context
  console.log('🔍 Service Worker: Checking chrome.ai availability...');
  console.log('   chrome exists:', typeof chrome !== 'undefined');
  console.log('   chrome.ai exists:', typeof chrome !== 'undefined' && !!chrome.ai);
  if (typeof chrome !== 'undefined' && chrome.ai) {
    console.log('   ✅ chrome.ai IS available in service worker!');
    console.log('   chrome.ai methods:', Object.keys(chrome.ai));
  } else {
    console.log('   ❌ chrome.ai NOT available in service worker');
  }
});

// Listen for messages from content scripts and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'analyze') {
    // Handle analysis requests
    handleAnalysis(request.data)
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ error: error.message }));
    return true; // Keep channel open for async response
  }
  
  // Check AI API availability - comprehensive check in service worker
  if (request.action === 'checkAIAPI') {
    (async () => {
      try {
        const result = await performComprehensiveAPICheck();
        sendResponse(result);
      } catch (error) {
        sendResponse({
          status: 'error',
          available: false,
          error: error.message,
          apiType: null
        });
      }
    })();
    return true; // Keep channel open for async
  }
  
  // Return false for synchronous responses
  return false;
});

// Comprehensive AI API check - all diagnostics done in service worker
async function performComprehensiveAPICheck() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('🔍 Service Worker: COMPREHENSIVE AI API CHECK');
  console.log('═══════════════════════════════════════════════════════════');
  
  const hasChrome = typeof chrome !== 'undefined';
  const hasChromeAI = hasChrome && !!chrome.ai;
  const hasPrompt = hasChromeAI && !!chrome.ai.prompt;
  
  // Check for LanguageModel API (Chrome 142+)
  const hasLanguageModel = typeof LanguageModel !== 'undefined';
  const hasLanguageModelAvailability = hasLanguageModel && typeof LanguageModel.availability === 'function';
  const hasLanguageModelCreate = hasLanguageModel && typeof LanguageModel.create === 'function';
  
  // Log all diagnostics in service worker console (not popup)
  console.log('   LanguageModel exists:', hasLanguageModel);
  console.log('   LanguageModel.availability exists:', hasLanguageModelAvailability);
  console.log('   LanguageModel.create exists:', hasLanguageModelCreate);
  console.log('   chrome.ai exists (legacy):', hasChromeAI);
  console.log('   chrome.ai.prompt exists (legacy):', hasPrompt);
  
  let apiType = null;
  let available = false;
  let status = 'not_available';
  let message = '';
  let responseTime = null;
  
  // Try LanguageModel API first (Chrome 142+)
  if (hasLanguageModel && hasLanguageModelAvailability && hasLanguageModelCreate) {
    try {
      console.log('🧪 Testing LanguageModel API...');
      const startTime = Date.now();
      const availability = await LanguageModel.availability();
      console.log('   Availability:', availability);
      
      if (availability === 'readily' || availability === 'available') {
        const session = await LanguageModel.create({ outputLanguage: 'en' });
        const testResult = await session.prompt('Say hello in one word');
        responseTime = Date.now() - startTime;
        
        if (testResult && String(testResult).trim().length > 0) {
          apiType = 'LanguageModel';
          available = true;
          status = 'active';
          message = `LanguageModel API Active (${responseTime}ms)`;
          console.log('✅✅✅ LanguageModel API WORKING! ✅✅✅');
          console.log('   Response:', testResult);
          console.log('   Response time:', responseTime, 'ms');
        }
      }
    } catch (error) {
      console.error('❌ LanguageModel API test failed:', error.message);
    }
  }
  
  // Fallback to chrome.ai if LanguageModel didn't work
  if (!available && hasChromeAI && hasPrompt) {
    try {
      console.log('🧪 Testing chrome.ai API (legacy)...');
      const startTime = Date.now();
      const testResult = await chrome.ai.prompt({ text: 'Say hello in one word' });
      responseTime = Date.now() - startTime;
      
      if (testResult && String(testResult).trim().length > 0) {
        apiType = 'chrome.ai';
        available = true;
        status = 'active';
        message = `AI API Active (${responseTime}ms)`;
        console.log('✅✅✅ chrome.ai API WORKING! ✅✅✅');
        console.log('   Response:', testResult);
        console.log('   Response time:', responseTime, 'ms');
      }
    } catch (error) {
      console.error('❌ chrome.ai API test failed:', error.message);
    }
  }
  
  // Determine status and message
  if (!available) {
    status = 'not_available';
    message = 'AI API Not Available';
    
    // Detect Chrome version for better error message
    try {
      const ua = navigator.userAgent || '';
      const chromeMatch = ua.match(/Chrome\/(\d+)/);
      const chromeVersion = chromeMatch ? parseInt(chromeMatch[1]) : null;
      
      if (chromeVersion && chromeVersion < 138) {
        message = 'Chrome Version Too Old (Need 138+)';
      } else if (hasLanguageModel || hasChromeAI) {
        message = 'AI API Not Functional';
      } else {
        message = 'AI API Not Enabled';
      }
    } catch (e) {
      // Ignore
    }
  }
  
  console.log('═══════════════════════════════════════════════════════════');
  console.log('🔍 === CHECK COMPLETE ===');
  console.log('   Status:', status);
  console.log('   API Type:', apiType);
  console.log('   Available:', available);
  console.log('   Message:', message);
  console.log('═══════════════════════════════════════════════════════════');
  
  return {
    status: status,
    available: available,
    apiType: apiType,
    message: message,
    responseTime: responseTime,
    languageModelExists: hasLanguageModel,
    chromeAIExists: hasChromeAI,
    context: 'service-worker'
  };
}

async function handleAnalysis(data) {
  // Background processing if needed
  // For now, just echo back
  return { status: 'processed', data: data };
}

// Optional: Context menu (commented out - requires 'contextMenus' permission)
// Uncomment if you want right-click menu option
/*
chrome.runtime.onInstalled.addListener(() => {
  if (chrome.contextMenus) {
    chrome.contextMenus.create({
      id: 'audit-page',
      title: 'Audit AI Privacy License',
      contexts: ['page']
    });
    
    chrome.contextMenus.onClicked.addListener((info, tab) => {
      if (info.menuItemId === 'audit-page') {
        chrome.tabs.sendMessage(tab.id, { action: 'scan' }).catch(() => {
          // Tab might not have content script loaded
        });
      }
    });
  }
});
*/
