// Note: ES6 imports require bundling in Chrome Extensions
// For development, these will be loaded via dynamic imports or bundled
// Import statements kept for clarity - replace with actual imports when bundling

// Dynamic import helper (works in Chrome Extensions)
async function loadModules() {
  const { AIService } = await import('../ai/ai-service.js');
  const { LicenseGenerator } = await import('../templates/license-generator.js');
  const { EnforcementGenerator } = await import('../templates/enforcement-generator.js');
  const { EducationData } = await import('../education/definitions.js');
  return { AIService, LicenseGenerator, EnforcementGenerator, EducationData };
}

// Global references (will be populated after module load)
let AIService, LicenseGenerator, EnforcementGenerator, EducationData;

// Make aiFillField globally accessible for onclick handlers (defined before DOMContentLoaded)
window.aiFillField = null; // Will be set below

// Initialize AI Fill button event listeners (fixes CSP violation from inline onclick)
function initializeAIFillButtons() {
  console.log('🔧 Initializing AI Fill buttons...');
  
  // Define all AI fill button configurations
  const aiFillButtons = [
    { fieldName: 'dataOwnerName', fieldType: 'text' },
    { fieldName: 'doNotTrainFlag', fieldType: 'select', options: ['strict', 'research', 'unrestricted'] },
    { fieldName: 'permittedModelsTypes', fieldType: 'multiselect' },
    { fieldName: 'licenseType', fieldType: 'select', options: ['do-not-train', 'train-only', 'train-fine-tune', 'non-commercial', 'commercial', 'proprietary', 'sensitive'] },
    { fieldName: 'commercialUse', fieldType: 'select', options: ['yes', 'no', 'permission'] },
    { fieldName: 'datasetDescription', fieldType: 'textarea' },
    { fieldName: 'sensitivityLevel', fieldType: 'multiselect' },
    { fieldName: 'websiteUrl', fieldType: 'url' },
    { fieldName: 'preClearanceForOutput', fieldType: 'select', options: ['yes', 'no'] },
    { fieldName: 'intendedUse', fieldType: 'textarea' },
    { fieldName: 'ndaRequired', fieldType: 'checkbox' },
    { fieldName: 'attributionRequired', fieldType: 'checkbox' },
    { fieldName: 'attributionText', fieldType: 'textarea' },
    { fieldName: 'dataClassificationTier', fieldType: 'select', options: ['tier1', 'tier2', 'tier3', 'tier4'] },
    { fieldName: 'dataOriginLocation', fieldType: 'text' },
    { fieldName: 'linkedModelsOrUses', fieldType: 'textarea' },
    { fieldName: 'licenseExpiry', fieldType: 'date' },
    { fieldName: 'dataType', fieldType: 'multiselect' },
    { fieldName: 'numRecords', fieldType: 'number' }
  ];
  
  // Attach event listeners to each button
  aiFillButtons.forEach(({ fieldName, fieldType, options }) => {
    // Find the button by looking for the textarea id and then finding the button in the same container
    const textarea = document.getElementById(`ai-fill-${fieldName}`);
    if (!textarea) {
      console.warn(`⚠️ AI fill textarea not found for: ${fieldName}`);
      return;
    }
    
    const container = textarea.closest('.ai-fill-container');
    if (!container) {
      console.warn(`⚠️ AI fill container not found for: ${fieldName}`);
      return;
    }
    
    const button = container.querySelector('.ai-fill-button');
    if (!button) {
      console.warn(`⚠️ AI fill button not found for: ${fieldName}`);
      return;
    }
    
    // Remove any existing onclick attribute
    button.removeAttribute('onclick');
    
    // Attach event listener
    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      console.log(`🔘 AI Fill button clicked for: ${fieldName}`);
      if (window.aiFillField) {
        window.aiFillField(fieldName, fieldType, options);
      } else {
        console.error('❌ aiFillField function not available');
        alert('AI Fill feature is not ready. Please reload the extension.');
      }
    });
    
    console.log(`✅ AI Fill button initialized for: ${fieldName}`);
  });
  
  console.log(`✅ Initialized ${aiFillButtons.length} AI Fill buttons`);
}

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  // Load modules first
  const modules = await loadModules();
  AIService = modules.AIService;
  LicenseGenerator = modules.LicenseGenerator;
  EnforcementGenerator = modules.EnforcementGenerator;
  EducationData = modules.EducationData;
  
  initializeTabs();
  initializeForm();
  initializeEducation();
  initializeModeSelector();
  loadSavedData();
  checkAIAPIStatus(); // Check API status on load
});

// Check Chrome AI API Status - simplified, all checks done in service worker
async function checkAIAPIStatus() {
  // Update UI immediately
  const statusIndicator = document.getElementById('api-status-indicator');
  const statusText = document.getElementById('api-status-text');
  
  if (statusIndicator && statusText) {
    statusIndicator.style.background = '#fff3cd';
    statusIndicator.style.color = '#856404';
    statusText.textContent = '🔍 Checking AI API...';
    
    // Hide help text while checking
    const helpDiv = document.getElementById('api-status-help');
    if (helpDiv) {
      helpDiv.style.display = 'none';
    }
  }
  
  try {
    // Request comprehensive check from service worker
    const result = await chrome.runtime.sendMessage({ action: 'checkAIAPI' });
    
    // Display final status only
    if (statusIndicator && statusText) {
      if (result.available) {
        statusIndicator.style.background = '#d1e7dd';
        statusIndicator.style.color = '#0f5132';
        statusText.textContent = result.message || '✅ AI API Active';
        
        // Hide help text if working
        const helpDiv = document.getElementById('api-status-help');
        if (helpDiv) {
          helpDiv.style.display = 'none';
        }
      } else {
        statusIndicator.style.background = '#f8d7da';
        statusIndicator.style.color = '#721c24';
        statusText.textContent = `⚠️ ${result.message || 'AI API Not Available'}`;
        
        // Show help text with instructions
        const helpDiv = document.getElementById('api-status-help');
        if (helpDiv) {
          helpDiv.style.display = 'block';
          
          // Try to detect Chrome version
          let versionInfo = '';
          try {
            const ua = navigator.userAgent;
            const chromeMatch = ua.match(/Chrome\/(\d+)/);
            if (chromeMatch && chromeMatch[1]) {
              const chromeVersion = parseInt(chromeMatch[1]);
              versionInfo = `<strong>Chrome version: ${chromeVersion}</strong><br>`;
              if (chromeVersion < 138) {
                versionInfo += `❌ Need Chrome 138+. Download Chrome Canary.<br><br>`;
              } else {
                versionInfo += `✅ Version OK. Check flags and model download below.<br><br>`;
              }
            }
          } catch (e) {
            // Ignore
          }
          
          helpDiv.innerHTML = `
            <div style="text-align: left; margin-top: 4px; font-size: 10px; line-height: 1.6;">
              ${versionInfo}
              <strong>To enable Chrome AI APIs:</strong><br>
              1. <strong>Check Chrome version</strong> (chrome://version) - Need 138+<br>
              2. <strong>Download model</strong> (chrome://components) - Find "Optimization Guide On Device Model" → Check for update<br>
              3. <strong>Enable flags</strong> (chrome://flags):<br>
              &nbsp;&nbsp;• #prompt-api-for-gemini-nano<br>
              &nbsp;&nbsp;• #summarization-api-for-gemini-nano<br>
              &nbsp;&nbsp;• #optimization-guide-on-device-model<br>
              &nbsp;&nbsp;Set all to "Enabled"<br>
              4. <strong>Restart Chrome completely</strong> (close ALL windows)<br>
              5. <strong>Reload extension</strong><br><br>
              <strong>Check service worker console</strong> (chrome://extensions → Service Worker link) for detailed diagnostics.
            </div>
          `;
        }
      }
    }
    
    // Store result for later use
    window.aiAPIStatus = result;
    
  } catch (error) {
    console.error('❌ Error checking AI API status:', error);
    
    // Show error in UI
    if (statusIndicator && statusText) {
      statusIndicator.style.background = '#f8d7da';
      statusIndicator.style.color = '#721c24';
      statusText.textContent = '⚠️ API Check Failed';
      
      const helpDiv = document.getElementById('api-status-help');
      if (helpDiv) {
        helpDiv.style.display = 'block';
        helpDiv.innerHTML = `
          <div style="text-align: left; margin-top: 4px; font-size: 10px; line-height: 1.5;">
            Could not check API status. Please reload the extension.<br>
            Check service worker console (chrome://extensions → Service Worker) for detailed diagnostics.
          </div>
        `;
      }
    }
  }
}

// Tab Management
function initializeTabs() {
  const tabButtons = document.querySelectorAll('.tab-button');
  const tabContents = document.querySelectorAll('.tab-content');

  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      const tabName = button.dataset.tab;
      
      // Update buttons
      tabButtons.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');
      
      // Update contents
      tabContents.forEach(content => content.classList.remove('active'));
      document.getElementById(`${tabName}-tab`).classList.add('active');
    });
  });

  // Scan button (Visitor mode)
  document.getElementById('scan-button').addEventListener('click', scanPage);
  
  // Generate governance button (Owner mode)
  const generateGovernanceBtn = document.getElementById('generate-governance-btn');
  if (generateGovernanceBtn) {
    generateGovernanceBtn.addEventListener('click', generateGovernanceForSite);
  }
}

// Mode Selector Management
function initializeModeSelector() {
  const visitorBtn = document.getElementById('visitor-mode-btn');
  const ownerBtn = document.getElementById('owner-mode-btn');
  const modeDescription = document.getElementById('mode-description');
  const visitorView = document.getElementById('visitor-view');
  const ownerView = document.getElementById('owner-view');
  
  let currentMode = 'visitor'; // Default to visitor mode
  
  visitorBtn.addEventListener('click', () => {
    currentMode = 'visitor';
    visitorBtn.classList.add('active');
    ownerBtn.classList.remove('active');
    modeDescription.textContent = 'Browse any site → See privacy score & plain-English explanations';
    visitorView.classList.remove('hidden');
    ownerView.classList.add('hidden');
    updateBadgeForCurrentTab();
  });
  
  ownerBtn.addEventListener('click', () => {
    currentMode = 'owner';
    ownerBtn.classList.add('active');
    visitorBtn.classList.remove('active');
    modeDescription.textContent = 'Analyze your site → Generate privacy policy + AI Privacy License';
    visitorView.classList.add('hidden');
    ownerView.classList.remove('hidden');
    updateBadgeForCurrentTab();
  });
  
  // Set global mode - ensure it's always set
  window.currentMode = currentMode;
  
  // Initialize view based on default mode
  if (currentMode === 'visitor') {
    if (visitorView) visitorView.classList.remove('hidden');
    if (ownerView) ownerView.classList.add('hidden');
  } else {
    if (visitorView) visitorView.classList.add('hidden');
    if (ownerView) ownerView.classList.remove('hidden');
  }
  
  console.log('✅ Mode selector initialized, current mode:', window.currentMode);
}

// Badge Management
function updateBadge(score) {
  if (typeof chrome !== 'undefined' && chrome.action && chrome.action.setBadgeText) {
    const badgeText = score !== null ? String(Math.round(score)) : '';
    chrome.action.setBadgeText({ text: badgeText });
    
    // Set badge color based on score
    let color = '#667eea'; // Default
    if (score >= 80) color = '#10b981'; // Green
    else if (score >= 60) color = '#3b82f6'; // Blue
    else if (score >= 40) color = '#f59e0b'; // Orange
    else if (score < 40) color = '#ef4444'; // Red
    
    if (chrome.action.setBadgeBackgroundColor) {
      chrome.action.setBadgeBackgroundColor({ color: color });
    }
  }
}

function updateBadgeForCurrentTab() {
  // Get saved score for current tab if available
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]) {
      chrome.storage.local.get([`privacy_score_${tabs[0].id}`], (result) => {
        if (result[`privacy_score_${tabs[0].id}`]) {
          updateBadge(result[`privacy_score_${tabs[0].id}`]);
        }
      });
    }
  });
}

// Make aiFillField globally accessible for onclick handlers
window.aiFillField = async function aiFillField(fieldName, fieldType, options = null) {
  console.log(`🤖 === AI FILL FIELD CALLED ===`);
  console.log(`🤖 Field: ${fieldName}, Type: ${fieldType}, Options:`, options);
  
  try {
    const aiFillTextarea = document.getElementById(`ai-fill-${fieldName}`);
    const fieldElement = document.getElementById(fieldName);
    
    console.log(`📋 Found elements:`, {
      aiFillTextarea: !!aiFillTextarea,
      fieldElement: !!fieldElement
    });
    
    if (!aiFillTextarea || !fieldElement) {
      console.error(`❌ Field elements not found for: ${fieldName}`);
      alert(`Error: Could not find field elements for ${fieldName}. Please reload the extension.`);
      return;
    }
    
    const scenario = aiFillTextarea.value.trim();
    console.log(`📝 Scenario length:`, scenario.length);
    
    if (!scenario || scenario.length < 10) {
      alert('Please describe your scenario in a few sentences (at least 10 characters).');
      aiFillTextarea.focus();
      return;
    }
    
    // Find the button
    const container = aiFillTextarea?.closest('.ai-fill-container');
    const button = container?.querySelector('.ai-fill-button');
    
    if (!button) {
      console.error(`❌ Button not found for field: ${fieldName}`);
      alert('Error: Could not find AI fill button. Please reload the extension.');
      return;
    }
    
    // Disable button and show loading
    const originalText = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<span class="ai-fill-loading"></span> Analyzing...';
    
    try {
      // Ensure AIService is loaded
      if (!AIService) {
        console.log('⏳ AIService not loaded yet, loading modules...');
        try {
          const modules = await loadModules();
          AIService = modules.AIService;
          if (!AIService) {
            throw new Error('AIService module not found after loading');
          }
          console.log('✅ AIService loaded successfully');
        } catch (loadError) {
          console.error('❌ Error loading AIService:', loadError);
          throw new Error(`Failed to load AI service: ${loadError.message}`);
        }
      }
      
      // Build field-specific prompt
      const fieldInfo = getFieldInfo(fieldName, fieldType, options);
      
      if (!fieldInfo) {
        throw new Error(`Field info not found for: ${fieldName}`);
      }
      
      const prompt = `You are an AI Privacy License expert. Analyze the user's scenario and provide the EXACT value that should be set for the "${fieldInfo.label}" field.

FIELD INFORMATION:
- Field Name: ${fieldName}
- Field Type: ${fieldType}
${options ? `- Available Options (you MUST return one of these EXACT values): ${options.map(opt => `"${opt}"`).join(', ')}` : ''}
${fieldInfo.description ? `- Field Description: ${fieldInfo.description}` : ''}

USER'S SCENARIO:
"${scenario}"

ANALYSIS REQUIRED:
1. Understand what the user is describing
2. Match their intent to the field requirements
3. Select the MOST APPROPRIATE value from the available options (if provided)
4. For text fields, write clear, professional text that matches the scenario
5. For checkboxes, determine if the scenario requires this to be checked (true/false)

INSTRUCTIONS:
${fieldInfo.instructions}

CRITICAL OUTPUT REQUIREMENTS:
${fieldInfo.outputFormat}

EXAMPLES OF CORRECT OUTPUT:
${fieldType === 'select' && options ? `- If user says "I want to block all AI training", return: "${options.find(o => o.includes('strict') || o.includes('do-not')) || options[0]}"
- If user says "I allow research only", return: "${options.find(o => o.includes('research')) || options[0]}"` : ''}
${fieldType === 'checkbox' ? `- If scenario requires this feature, return: "true"
- If scenario does NOT require this, return: "false"` : ''}
${fieldType === 'text' || fieldType === 'textarea' ? `- Return clear, professional text directly related to the scenario
- Do NOT include labels like "Answer:" or "Value:"` : ''}
${fieldType === 'multiselect' ? `- Return a JSON array like: ["option1", "option2"]
- Select ALL options that match the scenario` : ''}

MOST IMPORTANT: Return ONLY the raw value - no quotes, no labels, no explanations. Just the value itself.`;

      console.log('📤 === CALLING AI SERVICE ===');
      console.log('📝 Prompt length:', prompt.length);
      console.log('📝 Prompt preview:', prompt.substring(0, 300));
      
      // Validate AIService before using
      if (!AIService) {
        throw new Error('AIService is not available. Please reload the extension.');
      }
      
      const aiService = new AIService();
      console.log('✅ AIService instance created');
      
      if (!aiService || typeof aiService.prompt !== 'function') {
        throw new Error('AIService prompt method is not available. Please check Chrome AI API settings.');
      }
      
      console.log('📤 Calling aiService.prompt()...');
      const response = await aiService.prompt(prompt);
      
      console.log('✅ === AI RESPONSE RECEIVED ===');
      console.log('📦 Response type:', typeof response);
      console.log('📦 Response:', response);
      console.log('📦 Response length:', String(response).length);
      
      if (!response || String(response).trim().length === 0) {
        throw new Error('AI returned an empty response. Please try again.');
      }
      
      // Parse and apply the response
      console.log('📝 === APPLYING AI RESPONSE TO FIELD ===');
      console.log(`📝 Field: ${fieldName}, Type: ${fieldType}`);
      console.log(`📦 Raw AI response:`, response);
      console.log(`📦 Response type:`, typeof response);
      console.log(`📦 Response length:`, String(response).length);
      
      // Store original value for comparison
      const originalValue = fieldElement.value || (fieldElement.checked ? 'checked' : 'unchecked');
      console.log(`📊 Original field value:`, originalValue);
      
      // Apply the response
      applyAIResponse(fieldName, fieldType, response, options);
      
      // Wait a moment for DOM updates
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Verify the field was updated
      console.log(`🔍 === VERIFYING FIELD UPDATE ===`);
      if (fieldType === 'select') {
        const currentValue = fieldElement.value;
        console.log(`✅ Field value after update: "${currentValue}"`);
        console.log(`📊 Value changed: ${originalValue !== currentValue ? 'YES ✅' : 'NO ❌'}`);
        if (!currentValue && options && options.length > 0) {
          console.warn('⚠️ WARNING: Field value is still empty after update!');
          console.warn('⚠️ Response might not have matched available options');
          console.warn('⚠️ Available options were:', options);
          console.warn('⚠️ AI response was:', String(response).substring(0, 100));
        } else if (currentValue && originalValue !== currentValue) {
          console.log(`✅✅✅ SUCCESS: Field updated from "${originalValue}" to "${currentValue}" ✅✅✅`);
        }
      } else if (fieldType === 'text' || fieldType === 'textarea') {
        const currentValue = fieldElement.value;
        console.log(`✅ Field value after update (first 100 chars): ${currentValue.substring(0, 100)}...`);
        console.log(`📊 Value length: ${currentValue.length} characters`);
        console.log(`📊 Value changed: ${originalValue !== currentValue ? 'YES ✅' : 'NO ❌'}`);
        if (!currentValue || currentValue.trim().length === 0) {
          console.warn('⚠️ WARNING: Field value is still empty after update!');
        } else if (originalValue !== currentValue) {
          console.log(`✅✅✅ SUCCESS: Field updated with new content ✅✅✅`);
        }
      } else if (fieldType === 'checkbox') {
        const newState = fieldElement.checked ? 'checked' : 'unchecked';
        console.log(`✅ Checkbox state after update: ${newState}`);
        console.log(`📊 State changed: ${originalValue !== newState ? 'YES ✅' : 'NO ❌'}`);
        if (originalValue !== newState) {
          console.log(`✅✅✅ SUCCESS: Checkbox ${fieldElement.checked ? 'CHECKED' : 'UNCHECKED'} ✅✅✅`);
        }
      } else if (fieldType === 'multiselect') {
        // Check if any checkboxes are checked
        const dropdown = document.getElementById(fieldName === 'sensitivityLevel' ? 'sensitivityDropdown' : 'dataTypeDropdown');
        if (dropdown) {
          const checked = Array.from(dropdown.querySelectorAll('input[type="checkbox"]:checked'));
          console.log(`✅ Multiselect: ${checked.length} option(s) selected`);
          if (checked.length > 0) {
            console.log(`✅✅✅ SUCCESS: ${checked.length} option(s) selected ✅✅✅`);
          } else {
            console.warn('⚠️ WARNING: No options selected in multiselect!');
          }
        }
      }
      
      // Show success message
      button.innerHTML = '✅ Filled!';
      button.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
      setTimeout(() => {
        button.innerHTML = originalText;
        button.style.background = '';
        button.disabled = false;
      }, 2000);
      
    } catch (error) {
      console.error('❌ === AI FILL ERROR ===');
      console.error('❌ Error name:', error.name);
      console.error('❌ Error message:', error.message);
      console.error('❌ Error stack:', error.stack);
      
      let errorMessage = error.message || 'Unknown error occurred';
      
      // Provide helpful error messages
      if (error.message && (error.message.includes('LanguageModel') || error.message.includes('not available'))) {
        errorMessage = 'AI service is not available. Please check that Chrome AI APIs are enabled in chrome://flags and the model is downloaded.';
      } else if (error.message && error.message.includes('Failed to load')) {
        errorMessage = 'Failed to load AI service module. Please reload the extension.';
      } else if (error.message && error.message.includes('prompt method')) {
        errorMessage = 'AI service prompt method is not available. Please check Chrome AI API settings.';
      }
      
      // Make sure button exists before trying to update it
      if (button) {
        button.innerHTML = '❌ Failed - Try Again';
        button.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
        button.disabled = false; // Re-enable button
        
        setTimeout(() => {
          if (button) {
            button.innerHTML = originalText;
            button.style.background = '';
          }
        }, 3000);
      }
      
      alert(`AI fill failed: ${errorMessage}\n\nCheck the browser console (F12) for details.`);
    }
  } catch (error) {
    console.error('❌ === OUTER AI FILL ERROR ===', error);
    alert(`Unexpected error: ${error.message}. Please check the console for details.`);
  }
}

function getFieldInfo(fieldName, fieldType, options) {
  const fieldInfoMap = {
    'dataOwnerName': {
      label: 'Data Owner Name',
      description: 'Makes accountability and attribution clear — essential for enforcement',
      instructions: 'Extract the data owner name (individual, team, or company name) from the scenario. If not explicitly mentioned, infer it from context.',
      outputFormat: 'Return ONLY the owner name as plain text (e.g., "John Doe", "Tech Blog Inc", "Research Team")'
    },
    'doNotTrainFlag': {
      label: 'Do Not Train Flag',
      description: "The 'digital fence' that follows your data after scraping",
      instructions: 'Determine the appropriate training restriction based on the scenario. Options: "strict" (block all AI training), "research" (allow academic research only), "unrestricted" (allow all AI training).',
      outputFormat: 'Return ONLY one of these exact values: "strict", "research", or "unrestricted"'
    },
    'licenseType': {
      label: 'License Type',
      description: 'From open research to proprietary zero-train — programmable contracts for AI',
      instructions: 'Select the most appropriate license type based on the scenario and training restrictions mentioned. Options: "do-not-train" (block training), "train-only" (training allowed), "train-fine-tune" (training and fine-tuning), "non-commercial" (non-commercial use), "commercial" (commercial use allowed), "proprietary" (proprietary restrictions), "sensitive" (sensitive data protections).',
      outputFormat: 'Return ONLY one of these exact values: "do-not-train", "train-only", "train-fine-tune", "non-commercial", "commercial", "proprietary", or "sensitive"'
    },
    'commercialUse': {
      label: 'Commercial Use',
      description: 'Protects against unauthorized monetization of crawled or extracted data',
      instructions: 'Determine if commercial use should be allowed. Options: "yes" (allow commercial use), "no" (prevent monetization), "permission" (require permission first).',
      outputFormat: 'Return ONLY one of these exact values: "yes", "no", or "permission"'
    },
    'datasetDescription': {
      label: 'Data Description',
      description: 'Adds transparency and context for AI use-case governance',
      instructions: 'Write a professional 2-3 sentence description of the dataset based on the scenario. Include what data it contains, its purpose, and context. Make it suitable for legal documentation.',
      outputFormat: 'Return ONLY the description text (2-3 sentences), no labels or prefixes'
    },
    'sensitivityLevel': {
      label: 'Sensitivity Level',
      description: 'GDPR, HIPAA, DPDP? Covered at the metadata level',
      instructions: 'Identify ALL applicable sensitivity levels from the scenario. Available options include: public, internal-use-only, contains-pii, contains-phi, medical-history, biometric-data, childrens-data-coppa, financial-information, location-data, and many more. Select ALL that apply based on the data type described.',
      outputFormat: 'Return a JSON array of applicable sensitivity levels, e.g., ["public", "contains-pii"] or ["contains-phi", "medical-history", "biometric-data"]'
    },
    'websiteUrl': {
      label: 'Website URL',
      description: 'Helps generate guidance for including the license in your site',
      instructions: 'Extract or construct the website URL from the scenario. If a URL is mentioned, use it. If only a domain is mentioned, construct the full URL with https://. If it\'s a GitHub repo, construct the GitHub URL. If no URL is found, return "none".',
      outputFormat: 'Return ONLY the full URL (e.g., "https://example.com") or "none" if no URL is mentioned'
    },
    'preClearanceForOutput': {
      label: 'Pre-Clearance for Output',
      description: 'Before your data powers the next AI model — you approve it',
      instructions: 'Determine if pre-clearance is needed based on data sensitivity and user intent. Options: "yes" (require pre-approval) or "no" (allow immediate use).',
      outputFormat: 'Return ONLY one of these exact values: "yes" or "no"'
    },
    'intendedUse': {
      label: 'Intended Use',
      description: 'Optional. Describe the expected or preferred use of this data',
      instructions: 'Extract or infer the intended use case from the scenario (e.g., "academic research", "benchmarking", "model evaluation", "medical research").',
      outputFormat: 'Return ONLY the intended use description as plain text (e.g., "academic research", "medical research and benchmarking")'
    },
    'dataClassificationTier': {
      label: 'Data Classification Tier',
      description: 'Classification based on data sensitivity and access level',
      instructions: 'Determine the appropriate tier based on data sensitivity described. Options: "tier1" (Restricted/Highly Confidential), "tier2" (Confidential), "tier3" (Internal/Proprietary), "tier4" (Public).',
      outputFormat: 'Return ONLY one of these exact values: "tier1", "tier2", "tier3", or "tier4"'
    },
    'dataType': {
      label: 'Data Type',
      description: 'The type of data in your dataset (multiple selection allowed)',
      instructions: 'Identify ALL applicable data types from the scenario. Available options include: "Web Scraping Data", "News Articles", "Blog Posts", "Medical Images", "Electronic Health Records", "Customer Profiles", "Source Code", and many more. Select ALL that match the described data.',
      outputFormat: 'Return a JSON array of matching data types, e.g., ["Blog Posts", "News Articles"] or ["Medical Images", "Electronic Health Records"]'
    },
    'ndaRequired': {
      label: 'NDA Required',
      description: 'Turns scraped data into enforceable confidential assets',
      instructions: 'Determine if an NDA (Non-Disclosure Agreement) is required based on data sensitivity and confidentiality needs described. Options: true (required) or false (not required).',
      outputFormat: 'Return ONLY "true" or "false"'
    },
    'attributionRequired': {
      label: 'Attribution Required',
      description: 'Allows tracking and auditing of proper credits',
      instructions: 'Determine if attribution is required based on the scenario. Options: true (required) or false (not required).',
      outputFormat: 'Return ONLY "true" or "false"'
    },
    'attributionText': {
      label: 'Attribution Text',
      description: 'Specify what content, source, or credit should be included in attribution',
      instructions: 'Extract or create appropriate attribution text from the scenario (e.g., "Data provided by [Name]", "Source: [URL]").',
      outputFormat: 'Return ONLY the attribution text as plain text'
    },
    'dataOriginLocation': {
      label: 'Data Origin Location',
      description: 'State or country this data originated in',
      instructions: 'Extract the geographical location (state or country) from the scenario where the data originated.',
      outputFormat: 'Return ONLY the location as plain text (e.g., "California, USA", "London, UK")'
    },
    'linkedModelsOrUses': {
      label: 'Linked Models or Uses',
      description: 'Chain of custody for every model trained on your data',
      instructions: 'Extract or infer which AI models or uses are mentioned in the scenario (e.g., "GPT-4", "Claude", "medical research models").',
      outputFormat: 'Return ONLY the models/uses as plain text (comma-separated if multiple)'
    },
    'licenseExpiry': {
      label: 'License Expiry Date',
      description: 'When this license expires (optional)',
      instructions: 'Extract the expiry date or duration from the scenario. If no expiry is mentioned, return "none". If a duration is mentioned (e.g., "2 years", "6 months"), calculate the date from today. Return date in YYYY-MM-DD format or "none".',
      outputFormat: 'Return ONLY the date in YYYY-MM-DD format (e.g., "2027-12-31") or "none"'
    },
    'numRecords': {
      label: 'Number of Records',
      description: 'Total number of records in your data',
      instructions: 'Extract the number of records from the scenario. Look for numbers, approximations (e.g., "about 500", "approximately 1000"), or infer from context (e.g., "200 articles" → 200).',
      outputFormat: 'Return ONLY the number as a plain integer (e.g., "500", "1000", "25000")'
    },
    'permittedModelsTypes': {
      label: 'Permitted Model Types',
      description: 'Which types of AI models are permitted to use this data',
      instructions: 'Identify ALL permitted model types from the scenario. Available options: "GPAI" (Generic Purpose AI Models), "Task-Specific", "Domain-Specific", "Embedding", "Fine-Tuned", "RAG-Based". Select ALL that match.',
      outputFormat: 'Return a JSON array of matching model types, e.g., ["GPAI", "Fine-Tuned"] or ["Task-Specific", "Domain-Specific"]'
    }
  };
  
  return fieldInfoMap[fieldName] || {
    label: fieldName,
    description: '',
    instructions: 'Analyze the scenario and provide the appropriate value for this field.',
    outputFormat: 'Return the value as plain text or JSON as appropriate'
  };
}

function applyAIResponse(fieldName, fieldType, response, options) {
  console.log(`📝 === APPLYING AI RESPONSE ===`);
  console.log(`📝 Field: ${fieldName}, Type: ${fieldType}`);
  console.log(`📦 Raw response:`, response);
  
  const fieldElement = document.getElementById(fieldName);
  if (!fieldElement) {
    console.error(`❌ Field element not found: ${fieldName}`);
    alert(`Error: Could not find field element ${fieldName}`);
    return;
  }
  
  console.log(`✅ Field element found:`, fieldElement.tagName, fieldElement.type || fieldElement.nodeName);
  
  try {
    // Clean response - remove any markdown formatting or extra text
    let cleanResponse = String(response).trim();
    console.log(`🧹 Cleaned response (before processing):`, cleanResponse);
    
    // Remove code blocks if present
    cleanResponse = cleanResponse.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    // Remove quotes if wrapped in quotes
    if ((cleanResponse.startsWith('"') && cleanResponse.endsWith('"')) ||
        (cleanResponse.startsWith("'") && cleanResponse.endsWith("'"))) {
      cleanResponse = cleanResponse.slice(1, -1);
    }
    
    // Remove common prefixes like "Answer:", "Response:", "Value:", etc.
    cleanResponse = cleanResponse.replace(/^(Answer|Response|Value|Result):\s*/i, '').trim();
    
    console.log(`🧹 Final cleaned response:`, cleanResponse);
    
    if (fieldType === 'select') {
      console.log(`🎯 Processing SELECT field`);
      console.log(`📋 Available options:`, options);
      console.log(`📝 AI response:`, cleanResponse);
      
      // For select fields, try to match the response to available options
      let selectedValue = null;
      
      // Step 1: Try to extract value from JSON if present
      if (cleanResponse.startsWith('{')) {
        try {
          const parsed = JSON.parse(cleanResponse);
          selectedValue = parsed.value || parsed[fieldName] || parsed.result || parsed.answer;
          console.log(`📦 Extracted from JSON:`, selectedValue);
        } catch (e) {
          console.log(`⚠️ Not valid JSON, continuing...`);
        }
      }
      
      // Step 2: Direct exact match (case-insensitive)
      if (!selectedValue && options) {
        const cleanLower = cleanResponse.toLowerCase().trim();
        for (const option of options) {
          if (option.toLowerCase().trim() === cleanLower) {
            selectedValue = option;
            console.log(`✅ Found exact match:`, option);
            break;
          }
        }
      }
      
      // Step 3: Partial match - check if response contains option or vice versa
      if (!selectedValue && options) {
        const responseLower = cleanResponse.toLowerCase().trim();
        for (const option of options) {
          const optionLower = option.toLowerCase().trim();
          // Check if response contains the option key (e.g., "strict" in response matches "strict" option)
          if (responseLower === optionLower || 
              responseLower.includes(optionLower) || 
              optionLower.includes(responseLower)) {
            selectedValue = option;
            console.log(`✅ Found partial match:`, option);
            break;
          }
        }
      }
      
      // Step 4: Check option value patterns (e.g., "do-not-train" might be returned as "do not train")
      if (!selectedValue && options) {
        const responseLower = cleanResponse.toLowerCase().trim().replace(/[-_\s]/g, '');
        for (const option of options) {
          const optionNormalized = option.toLowerCase().trim().replace(/[-_\s]/g, '');
          if (responseLower === optionNormalized || responseLower.includes(optionNormalized)) {
            selectedValue = option;
            console.log(`✅ Found normalized match:`, option);
            break;
          }
        }
      }
      
      // Step 5: Direct match (original case)
      if (!selectedValue && options && options.includes(cleanResponse.trim())) {
        selectedValue = cleanResponse.trim();
        console.log(`✅ Found direct match:`, selectedValue);
      }
      
      if (selectedValue) {
        fieldElement.value = selectedValue;
        fieldElement.dispatchEvent(new Event('change', { bubbles: true }));
        console.log(`✅✅✅ SELECTED VALUE SET: ${selectedValue} ✅✅✅`);
        
        // Verify it was set
        if (fieldElement.value !== selectedValue) {
          console.error(`❌ Value not set correctly! Expected: ${selectedValue}, Got: ${fieldElement.value}`);
          alert(`Warning: Value might not have been set correctly. Expected: ${selectedValue}`);
        }
      } else {
        console.error(`❌❌❌ COULD NOT MATCH RESPONSE TO OPTIONS ❌❌❌`);
        console.error(`   Response was: "${cleanResponse}"`);
        console.error(`   Available options:`, options);
        
        // Last resort: try to find the closest match or use first option
        if (options && options.length > 0) {
          // For some fields, we can make educated guesses
          const responseLower = cleanResponse.toLowerCase();
          if (responseLower.includes('strict') || responseLower.includes('block') || responseLower.includes('no train')) {
            if (options.includes('strict')) {
              selectedValue = 'strict';
            } else if (options.includes('do-not-train')) {
              selectedValue = 'do-not-train';
            }
          } else if (responseLower.includes('research') || responseLower.includes('academic')) {
            if (options.includes('research')) {
              selectedValue = 'research';
            }
          } else if (responseLower.includes('commercial') || responseLower.includes('yes')) {
            if (options.includes('yes')) {
              selectedValue = 'yes';
            } else if (options.includes('commercial')) {
              selectedValue = 'commercial';
            }
          } else if (responseLower.includes('no') || responseLower.includes('prevent')) {
            if (options.includes('no')) {
              selectedValue = 'no';
            }
          }
          
          if (selectedValue) {
            fieldElement.value = selectedValue;
            fieldElement.dispatchEvent(new Event('change', { bubbles: true }));
            console.log(`✅ Used fallback matching: ${selectedValue}`);
          } else {
            alert(`Could not match AI response "${cleanResponse}" to available options. Please select manually.`);
          }
        }
      }
      
    } else if (fieldType === 'checkbox') {
      // For checkbox fields, parse true/false
      console.log(`🎯 Processing CHECKBOX field`);
      console.log(`📝 AI response:`, cleanResponse);
      
      const responseLower = cleanResponse.toLowerCase().trim();
      const shouldCheck = responseLower === 'true' || 
                          responseLower === 'yes' ||
                          responseLower.includes('true') ||
                          responseLower.includes('yes') ||
                          responseLower.includes('required') ||
                          responseLower.includes('need');
      
      console.log(`📋 Should check:`, shouldCheck);
      
      fieldElement.checked = shouldCheck;
      fieldElement.dispatchEvent(new Event('change', { bubbles: true }));
      fieldElement.dispatchEvent(new Event('click', { bubbles: true }));
      
      console.log(`✅✅✅ CHECKBOX ${shouldCheck ? 'CHECKED' : 'UNCHECKED'} ✅✅✅`);
      console.log(`✅ Checkbox state:`, fieldElement.checked);
      
    } else if (fieldType === 'text' || fieldType === 'textarea') {
      // For text fields, use the response directly
      console.log(`🎯 Processing TEXT/TEXTAREA field`);
      console.log(`📝 Setting value:`, cleanResponse);
      
      fieldElement.value = cleanResponse;
      fieldElement.dispatchEvent(new Event('change', { bubbles: true }));
      fieldElement.dispatchEvent(new Event('input', { bubbles: true }));
      
      console.log(`✅✅✅ TEXT FIELD FILLED ✅✅✅`);
      console.log(`✅ Value set to:`, fieldElement.value.substring(0, 100));
      
      // Verify it was set
      if (fieldElement.value !== cleanResponse) {
        console.warn(`⚠️ Value mismatch. Expected length: ${cleanResponse.length}, Got length: ${fieldElement.value.length}`);
      }
      
    } else if (fieldType === 'number') {
      // For number fields, extract the number
      const numberMatch = cleanResponse.match(/\d+/);
      if (numberMatch) {
        fieldElement.value = numberMatch[0];
        fieldElement.dispatchEvent(new Event('change'));
        console.log(`✅ Filled number field with: ${numberMatch[0]}`);
      }
      
    } else if (fieldType === 'date') {
      // For date fields, parse the date
      let dateValue = '';
      if (cleanResponse.toLowerCase() === 'none' || cleanResponse.toLowerCase().includes('no expiry')) {
        dateValue = '';
      } else {
        // Try to parse the date string
        const dateMatch = cleanResponse.match(/(\d{4}-\d{2}-\d{2})/);
        if (dateMatch) {
          dateValue = dateMatch[1];
        } else {
          // Try to parse relative dates (e.g., "2 years", "6 months")
          const yearsMatch = cleanResponse.match(/(\d+)\s*year/i);
          const monthsMatch = cleanResponse.match(/(\d+)\s*month/i);
          if (yearsMatch) {
            const date = new Date();
            date.setFullYear(date.getFullYear() + parseInt(yearsMatch[1]));
            dateValue = date.toISOString().split('T')[0];
          } else if (monthsMatch) {
            const date = new Date();
            date.setMonth(date.getMonth() + parseInt(monthsMatch[1]));
            dateValue = date.toISOString().split('T')[0];
          }
        }
      }
      if (dateValue) {
        fieldElement.value = dateValue;
        fieldElement.dispatchEvent(new Event('change'));
        console.log(`✅ Filled date field with: ${dateValue}`);
      }
      
    } else if (fieldType === 'url') {
      // For URL fields, ensure it's a valid URL format
      let url = cleanResponse;
      if (url === 'none' || url.toLowerCase().includes('not mentioned')) {
        url = '';
      } else if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url.replace(/^\/\//, '');
      }
      fieldElement.value = url;
      fieldElement.dispatchEvent(new Event('change'));
      console.log(`✅ Filled URL field: ${url}`);
      
    } else if (fieldType === 'multiselect') {
      console.log(`🎯 Processing MULTISELECT field: ${fieldName}`);
      // For multiselect fields, parse the JSON array and select matching options
      let selectedValues = [];
      
      // Try to parse as JSON array
      if (cleanResponse.startsWith('[')) {
        try {
          selectedValues = JSON.parse(cleanResponse);
          console.log(`✅ Parsed JSON array:`, selectedValues);
        } catch (e) {
          console.log(`⚠️ JSON parse failed, trying to extract array...`);
          // Try to extract array from text
          const arrayMatch = cleanResponse.match(/\[(.*?)\]/);
          if (arrayMatch) {
            try {
              selectedValues = JSON.parse(arrayMatch[0]);
              console.log(`✅ Extracted and parsed array:`, selectedValues);
            } catch (e2) {
              // Fallback: split by comma
              selectedValues = arrayMatch[1].split(',').map(s => s.trim().replace(/['"]/g, ''));
              console.log(`✅ Fallback comma split:`, selectedValues);
            }
          }
        }
      } else {
        // Try comma-separated or space-separated
        selectedValues = cleanResponse.split(/[,\n]/).map(s => s.trim().replace(/['"]/g, ''));
        console.log(`✅ Comma/space split:`, selectedValues);
      }
      
      console.log(`📋 Final selected values array:`, selectedValues);
      
      if (!Array.isArray(selectedValues) || selectedValues.length === 0) {
        console.error(`❌ No values extracted from response:`, cleanResponse);
        alert(`Could not parse AI response as an array. Response: ${cleanResponse.substring(0, 50)}...`);
        return;
      }
      
      let matchedCount = 0;
      
      // Apply to the appropriate multiselect
      if (fieldName === 'sensitivityLevel') {
        const dropdown = document.getElementById('sensitivityDropdown');
        if (!dropdown) {
          console.error(`❌ sensitivityDropdown not found`);
          alert('Error: Could not find sensitivity dropdown. Please reload the extension.');
          return;
        }
        
        console.log(`📋 Applying to sensitivityLevel dropdown...`);
        const allCheckboxes = Array.from(dropdown.querySelectorAll('input[type="checkbox"]'));
        console.log(`📋 Found ${allCheckboxes.length} sensitivity checkboxes`);
        
        selectedValues.forEach(value => {
          const valueLower = value.toLowerCase().trim();
          console.log(`🔍 Looking for sensitivity value: "${value}" (lowercase: "${valueLower}")`);
          
          // Try exact match first
          let checkbox = dropdown.querySelector(`input[value="${value}"]`);
          
          // If not found, try case-insensitive match
          if (!checkbox) {
            checkbox = allCheckboxes.find(cb => {
              const cbValue = cb.value.toLowerCase().trim();
              return cbValue === valueLower;
            });
          }
          
          // If still not found, try partial/fuzzy match
          if (!checkbox) {
            checkbox = allCheckboxes.find(cb => {
              const cbValue = cb.value.toLowerCase();
              // Check if they match when normalized (remove dashes, spaces, etc.)
              const normalizedCb = cbValue.replace(/[-_\s]/g, '');
              const normalizedValue = valueLower.replace(/[-_\s]/g, '');
              return normalizedCb === normalizedValue || 
                     cbValue.includes(valueLower) || 
                     valueLower.includes(cbValue);
            });
          }
          
          if (checkbox) {
            checkbox.checked = true;
            checkbox.dispatchEvent(new Event('change', { bubbles: true }));
            matchedCount++;
            console.log(`✅✅✅ Matched and selected: ${checkbox.value} ✅✅✅`);
          } else {
            console.warn(`⚠️ Could not find checkbox for value: "${value}"`);
          }
        });
        
        // Update button text
        const button = document.getElementById('sensitivityButton');
        if (button) {
          const checked = Array.from(dropdown.querySelectorAll('input[type="checkbox"]:checked'));
          button.textContent = checked.length > 0 ? `${checked.length} selected` : 'Select sensitivity levels...';
          console.log(`✅ Updated button text: ${button.textContent}`);
        }
        
      } else if (fieldName === 'dataType') {
        const dropdown = document.getElementById('dataTypeDropdown');
        if (!dropdown) {
          console.error(`❌ dataTypeDropdown not found`);
          alert('Error: Could not find data type dropdown. Please reload the extension.');
          return;
        }
        
        console.log(`📋 Applying to dataType dropdown...`);
        const allCheckboxes = Array.from(dropdown.querySelectorAll('input[type="checkbox"]'));
        console.log(`📋 Found ${allCheckboxes.length} data type checkboxes`);
        
        selectedValues.forEach(value => {
          const valueLower = value.toLowerCase().trim();
          console.log(`🔍 Looking for data type: "${value}"`);
          
          // Try exact match first
          let checkbox = dropdown.querySelector(`input[value="${value}"]`);
          
          // If not found, try case-insensitive match
          if (!checkbox) {
            checkbox = allCheckboxes.find(cb => {
              const cbValue = cb.value.toLowerCase().trim();
              return cbValue === valueLower;
            });
          }
          
          // If still not found, try partial/fuzzy match
          if (!checkbox) {
            checkbox = allCheckboxes.find(cb => {
              const cbValue = cb.value.toLowerCase();
              // Normalize for matching (remove special chars)
              const normalizedCb = cbValue.replace(/[-_\s&]/g, '');
              const normalizedValue = valueLower.replace(/[-_\s&]/g, '');
              return normalizedCb === normalizedValue ||
                     cbValue.includes(valueLower) || 
                     valueLower.includes(cbValue);
            });
          }
          
          if (checkbox) {
            checkbox.checked = true;
            checkbox.dispatchEvent(new Event('change', { bubbles: true }));
            matchedCount++;
            console.log(`✅✅✅ Matched and selected: ${checkbox.value} ✅✅✅`);
          } else {
            console.warn(`⚠️ Could not find checkbox for data type: "${value}"`);
          }
        });
        
        // Update button text
        const button = document.getElementById('dataTypeButton');
        if (button) {
          const checked = Array.from(dropdown.querySelectorAll('input[type="checkbox"]:checked'));
          button.textContent = checked.length > 0 ? `${checked.length} selected` : 'Select data types...';
          console.log(`✅ Updated button text: ${button.textContent}`);
        }
        
      } else if (fieldName === 'permittedModelsTypes') {
        const checkboxGroup = document.getElementById('permittedModelsContainer');
        if (!checkboxGroup) {
          console.error(`❌ permittedModelsContainer not found`);
          alert('Error: Could not find permitted models container. Please reload the extension.');
          return;
        }
        
        console.log(`📋 Applying to permittedModelsTypes...`);
        const allCheckboxes = Array.from(checkboxGroup.querySelectorAll('input[type="checkbox"]'));
        console.log(`📋 Found ${allCheckboxes.length} permitted model checkboxes`);
        
        // Map AI response values to checkbox values
        const valueMap = {
          'gpai': 'GPAI',
          'gpa': 'GPAI',
          'general-purpose': 'GPAI',
          'general purpose': 'GPAI',
          'generalpurpose': 'GPAI',
          'task-specific': 'Task-Specific',
          'task specific': 'Task-Specific',
          'taskspecific': 'Task-Specific',
          'domain-specific': 'Domain-Specific',
          'domain specific': 'Domain-Specific',
          'domainspecific': 'Domain-Specific',
          'embedding': 'Embedding',
          'fine-tuned': 'Fine-Tuned',
          'fine tuned': 'Fine-Tuned',
          'finetuned': 'Fine-Tuned',
          'rag-based': 'RAG-Based',
          'rag based': 'RAG-Based',
          'ragbased': 'RAG-Based',
          'rag': 'RAG-Based'
        };
        
        selectedValues.forEach(value => {
          const valueLower = value.toLowerCase().trim();
          console.log(`🔍 Looking for permitted model type: "${value}"`);
          
          // Try direct match first
          let matchedValue = valueMap[valueLower] || value;
          
          // Try to match the value to checkbox options
          let checkbox = null;
          for (const cb of allCheckboxes) {
            const checkboxValue = cb.value.toLowerCase().trim();
            const searchValue = matchedValue.toLowerCase().trim();
            if (checkboxValue === searchValue || 
                checkboxValue.includes(searchValue) || 
                searchValue.includes(checkboxValue)) {
              checkbox = cb;
              break;
            }
          }
          
          if (checkbox) {
            checkbox.checked = true;
            checkbox.dispatchEvent(new Event('change', { bubbles: true }));
            matchedCount++;
            console.log(`✅✅✅ Matched and selected: ${checkbox.value} ✅✅✅`);
          } else {
            console.warn(`⚠️ Could not find checkbox for permitted model type: "${value}"`);
          }
        });
      }
      
      console.log(`✅✅✅ MULTISELECT COMPLETE: ${matchedCount} out of ${selectedValues.length} values matched ✅✅✅`);
      
      if (matchedCount === 0) {
        alert(`Warning: Could not match any values from AI response: ${cleanResponse.substring(0, 100)}. Please check the console.`);
      }
    }
    
  } catch (error) {
    console.error(`❌ Error applying AI response:`, error);
    alert(`Error applying AI response: ${error.message}`);
  }
}

// Form Management
function initializeForm() {
  const doNotTrainSelect = document.getElementById('doNotTrainFlag');
  const permittedModelsContainer = document.getElementById('permittedModelsContainer');
  
  // Show/hide permitted models based on Do Not Train flag
  doNotTrainSelect.addEventListener('change', (e) => {
    if (e.target.value === 'research' || e.target.value === 'unrestricted') {
      permittedModelsContainer.style.display = 'block';
    } else {
      permittedModelsContainer.style.display = 'none';
      // Clear selections when hidden
      permittedModelsContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
    }
  });
  
  // Initialize AI Fill buttons (remove inline onclick to fix CSP violation)
  initializeAIFillButtons();

  // Show/hide attribution text based on attribution required checkbox
  const attributionRequired = document.getElementById('attributionRequired');
  const attributionTextContainer = document.getElementById('attributionTextContainer');
  if (attributionRequired && attributionTextContainer) {
    attributionRequired.addEventListener('change', (e) => {
      attributionTextContainer.style.display = e.target.checked ? 'block' : 'none';
    });
  }

  // Show/hide custom data type based on data type selection
  initializeDataTypeSelector();

  // Set minimum date for license expiry
  const licenseExpiry = document.getElementById('licenseExpiry');
  if (licenseExpiry) {
    licenseExpiry.min = new Date().toISOString().split('T')[0];
  }

  // Handle dataset file upload for hash generation
  const datasetFile = document.getElementById('datasetFile');
  if (datasetFile) {
    datasetFile.addEventListener('change', handleFileUpload);
  }

  // Generate button
  document.getElementById('generate-button').addEventListener('click', generateLicense);
  
  // Download buttons
  document.getElementById('download-license').addEventListener('click', downloadLicense);
  document.getElementById('download-enforcement').addEventListener('click', downloadEnforcement);
  document.getElementById('copy-license').addEventListener('click', copyLicense);
  
  // Translator API - Translate license button
  document.getElementById('translate-license').addEventListener('click', () => {
    const selector = document.getElementById('language-selector');
    selector.classList.toggle('hidden');
  });
  
  document.getElementById('do-translate').addEventListener('click', translateLicense);

  // Initialize sensitivity level multiselect
  initializeSensitivityLevels();
}

function initializeDataTypeSelector() {
  const dataTypes = [
    "Web Scraping Data", "News Articles", "Blog Posts", "Forum Posts", "Product Reviews",
    "Wikipedia Content", "Academic Papers", "Government Documents", "Stock Photos", "Artistic Images",
    "Satellite Imagery", "Memes & Viral Content", "Historical Photos", "Medical Illustrations",
    "Podcast Transcripts", "Music Metadata", "Speech Recognition Data", "Language Learning Audio",
    "Sound Effects", "YouTube Videos", "Educational Videos", "Documentary Footage", "Animation & CGI",
    "AI-Generated Text", "Synthetic Images", "Synthetic Voices", "Simulation Data",
    "Sports Analytics", "Entertainment Data", "Web Analytics", "E-commerce Behavior",
    "App Usage Data", "Search Query Data", "Social Media Engagement", "Gaming Behavior",
    "Location/GPS Data", "IoT Sensor Data", "Transportation Data", "Energy Usage Data",
    "Weather & Climate Data", "Agricultural Data", "Customer Profiles", "Email Communications",
    "Chat Messages", "Survey Responses", "Social Media Profiles", "Employment Records",
    "Contact Information", "Educational Records", "Travel Records", "Insurance Claims",
    "Payment Card Data (PCI)", "Banking Transactions", "Investment Data", "Credit Scores",
    "Loan Applications", "Cryptocurrency Data", "Tax Records", "Facial Recognition",
    "Fingerprint Data", "Voice Biometrics", "Iris Scans", "Gait Analysis", "Hand Geometry",
    "Keystroke Dynamics", "Medical Images", "Electronic Health Records", "Prescription Data",
    "Lab Results", "Wearable Health Data", "Dental Records", "Telemedicine Data",
    "Genomic Data", "Mental Health Data", "Fertility Data", "Addiction Treatment Data",
    "Legal Documents", "Patent Applications", "Legal Case Files", "Real Estate Records",
    "Professional Licenses", "Trade Secrets", "Source Code", "Research & Development",
    "Business Intelligence", "Manufacturing Data", "Automotive Data", "Aviation Data",
    "Maritime Data", "Voice Recordings", "Scientific Research Data", "Other (specify below)"
  ];

  const dropdown = document.getElementById('dataTypeDropdown');
  const button = document.getElementById('dataTypeButton');
  const customDataTypeContainer = document.getElementById('customDataTypeContainer');

  if (!dropdown || !button) return;

  dataTypes.forEach(type => {
    const label = document.createElement('label');
    label.className = 'checkbox-option';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = type;
    checkbox.addEventListener('change', () => {
      updateDataTypeButton();
      // Show custom data type input if "Other" is selected
      if (customDataTypeContainer) {
        const checked = Array.from(dropdown.querySelectorAll('input[type="checkbox"]:checked'))
          .map(cb => cb.value);
        customDataTypeContainer.style.display = checked.includes('Other (specify below)') ? 'block' : 'none';
      }
    });
    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(` ${type}`));
    dropdown.appendChild(label);
  });

  function updateDataTypeButton() {
    const checked = Array.from(dropdown.querySelectorAll('input[type="checkbox"]:checked'));
    if (checked.length === 0) {
      button.textContent = 'Select data types...';
    } else {
      button.textContent = `${checked.length} selected`;
    }
  }

  // Toggle dropdown
  button.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.toggle('active');
  });

  // Close dropdown when clicking outside
  document.addEventListener('click', (e) => {
    if (!button.contains(e.target) && !dropdown.contains(e.target)) {
      dropdown.classList.remove('active');
    }
  });
}

async function handleFileUpload(e) {
  const file = e.target.files?.[0];
  const hashInput = document.getElementById('datasetHash');
  if (!file || !hashInput) return;

  try {
    hashInput.value = 'Computing...';
    const arrayBuffer = await file.arrayBuffer();
    
    if (window.crypto && window.crypto.subtle) {
      const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      hashInput.value = hashHex;
    } else {
      // Fallback: generate a simple hash based on file name and size
      const fallbackHash = btoa(file.name + file.size + Date.now()).replace(/[^a-zA-Z0-9]/g, '').substring(0, 64);
      hashInput.value = fallbackHash + ' (fallback)';
    }
  } catch (error) {
    console.error('Error computing hash:', error);
    const fallbackHash = btoa(file.name + file.size + Date.now()).replace(/[^a-zA-Z0-9]/g, '').substring(0, 64);
    hashInput.value = fallbackHash + ' (fallback)';
  }
}

function initializeSensitivityLevels() {
  const sensitivityLevels = EducationData.sensitivityLevels;
  const dropdown = document.getElementById('sensitivityDropdown');
  const button = document.getElementById('sensitivityButton');
  const selected = new Set();

  // Populate dropdown
  Object.entries(sensitivityLevels).forEach(([value, label]) => {
    const labelEl = document.createElement('label');
    labelEl.innerHTML = `<input type="checkbox" value="${value}"> ${label}`;
    labelEl.addEventListener('change', (e) => {
      if (e.target.checked) {
        selected.add(value);
      } else {
        selected.delete(value);
      }
      updateSensitivityButton();
    });
    dropdown.appendChild(labelEl);
  });

  // Toggle dropdown
  button.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.toggle('show');
  });

  document.addEventListener('click', () => {
    dropdown.classList.remove('show');
  });

  function updateSensitivityButton() {
    if (selected.size === 0) {
      button.textContent = 'Select sensitivity levels...';
    } else {
      button.textContent = `${selected.size} selected`;
    }
  }
}

// Page Scanning
async function scanPage() {
  console.log('🔍 === SCAN PAGE CALLED ===');
  console.log('📊 Current mode:', window.currentMode);
  
  const loadingEl = document.getElementById('audit-loading');
  if (!loadingEl) {
    console.error('❌ audit-loading element not found!');
    alert('Error: Loading element not found. Please reload the extension.');
    return;
  }
  
  const resultsEl = document.getElementById('audit-results'); // Visitor mode (removed, but kept for backward compat)
  const resultsElOwner = document.getElementById('audit-results-owner'); // Owner mode
  
  console.log('📋 Loading element found, showing loading...');
  loadingEl.classList.remove('hidden');
  if (resultsEl) resultsEl.classList.add('hidden');
  if (resultsElOwner) resultsElOwner.classList.add('hidden');
  
  // Hide visitor mode sections initially
  const privacyScoreCard = document.getElementById('privacy-score-card');
  const plainExplanation = document.getElementById('plain-explanation');
  const redFlags = document.getElementById('red-flags');
  if (privacyScoreCard) privacyScoreCard.classList.add('hidden');
  if (plainExplanation) plainExplanation.classList.add('hidden');
  if (redFlags) redFlags.classList.add('hidden');

  try {
    console.log('✅ Starting scan process...');
    // Get active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // Check if we can access this page (chrome://, chrome-extension://, etc. are restricted)
    if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') || 
        tab.url.startsWith('edge://') || tab.url.startsWith('moz-extension://')) {
      displayError('Cannot scan this page. Please navigate to a regular webpage (http:// or https://) and try again.');
      loadingEl.classList.add('hidden');
      return;
    }

    // Try to inject content script if not already loaded
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content/content.js']
      });
    } catch (injectError) {
      // Script might already be injected, or page doesn't allow injection
      console.log('Content script injection note:', injectError.message);
    }
    
    // Wait a bit for script to initialize
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Send message to content script
    let results;
    try {
      results = await chrome.tabs.sendMessage(tab.id, { action: 'scan' });
    } catch (msgError) {
      // If message fails, content script might not be loaded
      // Try direct injection approach
      console.log('⚠️ Content script message failed, trying direct injection...');
      results = await injectAndScan(tab.id);
    }
    
    // Check if results have an error or cannot be scraped
    if (results && results.error) {
      throw new Error(results.error);
    }
    
    // Check if scraping is possible
    if (results && results.canScrape === false) {
      throw new Error(results.error || 'This site cannot be scraped. The page may be protected, empty, or dynamically loaded.');
    }
    
    // Ensure we have minimum required data
    if (!results || !results.url) {
      throw new Error('Content script did not return valid data');
    }
    
    // Check if we can actually scrape the site - validate content
    console.log('🔍 Checking if site can be scraped...');
    console.log('📋 Results from content script:', {
      url: results.url,
      hasText: !!(results.textPreview && results.textPreview.length > 0),
      textLength: results.textPreview ? results.textPreview.length : 0,
      hasImages: !!(results.images && results.images.length > 0),
      imageCount: results.images ? results.images.length : 0,
      contentType: results.contentType,
      timestamp: results.timestamp,
      canScrape: results.canScrape !== false
    });
    
    // Validate that we have scrapable content
    const hasTextContent = results.textPreview && results.textPreview.trim().length > 50;
    const hasImageContent = results.images && results.images.length > 0;
    const hasContent = hasTextContent || hasImageContent;
    
    if (!hasContent) {
      const errorMsg = `❌ Cannot scrape this site.

The page may be:
• Protected by CORS or content security policies
• A single-page application that loads content dynamically
• An empty or blocked page  
• A file download or non-HTML content
• Still loading (try waiting a few seconds)

Found:
• Text content: ${results.textPreview ? `${results.textPreview.length} characters` : 'None'}
• Images: ${results.images ? `${results.images.length} images` : 'None'}
• URL: ${results.url || 'Unknown'}

Try:
1. Wait for the page to fully load
2. Scroll down to trigger dynamic content loading
3. Try a different page on the same site`;
      throw new Error(errorMsg);
    }
    
    console.log('✅ Site can be scraped!');
    console.log(`   📝 Text: ${hasTextContent ? `${results.textPreview.length} characters` : 'None'}`);
    console.log(`   🖼️  Images: ${hasImageContent ? `${results.images.length} images` : 'None'}`);
    console.log('   🚀 Proceeding with AI analysis...');
    
    // Log privacy policy links found during scan
    console.log('📋 Privacy policy links from scan:', results.privacyPolicyLinks);
    console.log('📋 Number of privacy policy links:', results.privacyPolicyLinks ? results.privacyPolicyLinks.length : 0);
    
    // Analyze with AI
    console.log('🤖 Calling analyzeContentWithAI...');
    let aiAnalysis;
    try {
      aiAnalysis = await analyzeContentWithAI(results);
      console.log('✅ analyzeContentWithAI completed');
      console.log('📊 Analysis keys:', aiAnalysis ? Object.keys(aiAnalysis) : 'null');
    } catch (aiError) {
      console.error('❌ analyzeContentWithAI error:', aiError);
      console.error('❌ Error details:', aiError.message, aiError.stack);
      throw new Error(`AI analysis failed: ${aiError.message}`);
    }
    
    // Make sure privacy policy links are passed through to analysis
    if (results.privacyPolicyLinks && results.privacyPolicyLinks.length > 0) {
      aiAnalysis.privacyPolicyLinks = results.privacyPolicyLinks;
      console.log('✅ Passed privacy policy links to analysis:', aiAnalysis.privacyPolicyLinks.length);
    }
    
    // Make sure terms of use links are passed through to analysis
    if (results.termsOfUseLinks && results.termsOfUseLinks.length > 0) {
      aiAnalysis.termsOfUseLinks = results.termsOfUseLinks;
      console.log('✅ Passed terms of use links to analysis:', aiAnalysis.termsOfUseLinks.length);
    }
    
    // Display results (handles both visitor and owner modes)
    console.log('📊 Displaying audit results...');
    try {
      await displayAuditResults(aiAnalysis);
      console.log('✅ displayAuditResults completed');
    } catch (displayError) {
      console.error('❌ displayAuditResults error:', displayError);
    }
    
    // Handle visitor mode features separately (since displayAuditResults exits early in visitor mode)
    if (window.currentMode === 'visitor') {
      console.log('👤 Visitor mode detected, handling visitor features...');
      try {
        await handleVisitorModeFeatures(aiAnalysis);
        console.log('✅ handleVisitorModeFeatures completed');
      } catch (visitorError) {
        console.error('❌ handleVisitorModeFeatures error:', visitorError);
        console.error('❌ Error details:', visitorError.message, visitorError.stack);
        // Don't throw - visitor features are optional
      }
    }
    
    // Pre-fill form with recommendations (if needed)
    if (aiAnalysis.recommendations && window.currentMode !== 'visitor') {
      prefillFormRecommendations(aiAnalysis.recommendations);
    }
    
  } catch (error) {
    console.error('❌ === SCAN ERROR ===');
    console.error('❌ Error name:', error.name);
    console.error('❌ Error message:', error.message);
    console.error('❌ Error stack:', error.stack);
    console.error('❌ Full error object:', error);
    
    const errorMessage = error.message || 'Failed to scan page. Please try again.';
    
    // Ensure currentMode is set
    if (!window.currentMode) {
      window.currentMode = 'visitor'; // Default to visitor
      console.log('⚠️ currentMode was not set, defaulting to visitor');
    }
    
    // Show detailed error
    displayError(errorMessage);
    
    // Also log to console for debugging
    console.error('📋 Displayed error to user:', errorMessage);
  } finally {
    console.log('🧹 Cleaning up loading indicator...');
    loadingEl.classList.add('hidden');
    // Don't show audit-results in visitor mode - it was removed
    if (window.currentMode !== 'visitor' && resultsEl) {
      resultsEl.classList.remove('hidden');
    }
    console.log('✅ === SCAN PAGE COMPLETE ===');
  }
}

// Fallback: Inject script directly to scan
async function injectAndScan(tabId) {
  function scanPage() {
    try {
      // Check if we can access the document
      if (!document || !document.body) {
        console.error('❌ Cannot access document.body');
        return {
          error: 'Cannot access page content. The page may be blocked or still loading.',
          url: window.location.href,
          canScrape: false
        };
      }
      
      function detectContentType() {
        if (document.querySelector('article, .post, .blog-post')) return 'Blog/Article';
        if (document.querySelector('code, pre, .code-block')) return 'Code/Technical Documentation';
        if (document.querySelector('.dataset, [data-type="dataset"]')) return 'Dataset';
        if (document.querySelector('img[src*="medical"], .medical-image')) return 'Medical/Healthcare Content';
        if (document.querySelector('.portfolio, .gallery')) return 'Portfolio/Gallery';
        return 'General Web Content';
      }
      
      function extractTextPreview() {
        const selectors = ['article', 'main', '.content', '.post-content', 'body'];
        for (const selector of selectors) {
          const element = document.querySelector(selector);
          if (element && element.innerText) {
            const text = element.innerText.trim();
            if (text.length > 50) {
              return text.substring(0, 5000);
            }
          }
        }
        const bodyText = document.body?.innerText || '';
        const trimmedText = bodyText.trim();
        if (trimmedText.length > 50) {
          return trimmedText.substring(0, 5000);
        }
        return null; // Return null if no substantial text found
      }
      
      function extractImages() {
        try {
          const images = Array.from(document.querySelectorAll('img'));
          return images.slice(0, 10).map(img => ({
            src: img.src || '',
            alt: img.alt || '',
            type: 'general'
          })).filter(img => img.src.length > 0);
        } catch (e) {
          return [];
        }
      }
      
      // Extract content
      const textPreview = extractTextPreview();
      const images = extractImages();
      
      // Check if we have scrapable content
      const hasContent = (
        (textPreview && textPreview.length > 50) ||
        (images && images.length > 0)
      );
      
      const results = {
        url: window.location.href,
        timestamp: new Date().toISOString(),
        hasLicense: false,
        existingLicense: null,
        contentType: detectContentType(),
        robotsTxt: null,
        metaTags: [],
        textPreview: textPreview || '',
        images: images,
        canScrape: hasContent
      };
      
      // If no content, return early with error
      if (!hasContent) {
        results.error = 'No scrapable content found. The page may be empty, protected, or dynamically loaded.';
        return results;
      }
      
      // Check for existing license
      const bodyText = (document.body?.innerText || '').toLowerCase();
      const licenseKeywords = ['ai privacy license', 'aiprivacylicense', 'do not train', 'ai governance', 'data governance profile'];
      results.hasLicense = licenseKeywords.some(keyword => bodyText.includes(keyword));
      
      // Check meta tags
      const licenseMeta = document.querySelector('meta[name="ai-privacy-license-link"]');
      if (licenseMeta) {
        results.metaTags.push({ name: licenseMeta.name, content: licenseMeta.content });
        results.hasLicense = true;
      }
      
      return results;
    } catch (error) {
      console.error('❌ Error in scanPage:', error);
      return {
        error: `Scraping error: ${error.message}`,
        url: window.location.href,
        canScrape: false
      };
    }
  }
  
  try {
    const injectionResults = await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: scanPage
    });
    
    const result = injectionResults[0]?.result || null;
    
    if (result && result.error) {
      console.error('❌ Injection scan returned error:', result.error);
      console.error('❌ Can scrape:', result.canScrape);
    }
    
    return result;
  } catch (error) {
    console.error('❌ Injection scan error:', error);
    return {
      error: `Cannot inject script: ${error.message}. The page may be protected or inaccessible.`,
      canScrape: false
    };
  }
}

async function analyzeContentWithAI(pageData) {
  const aiService = new AIService();
  
  // Ensure textPreview exists and has content
  const textPreview = (pageData.textPreview || 'No content available').substring(0, 1000);
  
  // 1. Use Prompt API for multimodal analysis
  const analysisPrompt = `You are an AI Privacy License expert. Analyze this webpage content and provide comprehensive analysis including content type detection, existing AI governance detection, and AI Privacy License recommendations.
    
    PAGE CONTEXT:
    URL: ${pageData.url || 'Unknown'}
    Page Title: ${pageData.title || 'Unknown'}
    Content Preview: ${textPreview}
    
    PART 1: CONTENT TYPE DETECTION
    Analyze the webpage content and determine the most accurate content type. Consider:
    - Page structure, HTML elements, and semantic markers
    - Content purpose and intended audience
    - Industry or domain (tech, healthcare, finance, education, etc.)
    - Format (blog, documentation, e-commerce, portfolio, news, etc.)
    
    Choose the MOST SPECIFIC and ACCURATE content type from these options or suggest a new one:
    - Blog/Article
    - Business Website
    - Creator/Personal Website
    - News Article
    - E-commerce/Product Listing
    - Code/Technical Documentation
    - Academic Paper/Research
    - Medical/Healthcare Content
    - Financial/Investment Content
    - Educational Content
    - Portfolio/Gallery
    - Forum/Discussion
    - Social Media Profile
    - Government Document
    - Legal Document
    - Dataset/Data Repository
    - API Documentation
    - General Web Content
    
    PART 2: EXISTING AI GOVERNANCE DETECTION
    Analyze the webpage to detect if there are any existing AI governance policies, licenses, or restrictions. Look for:
    - Explicit mentions of AI training restrictions
    - References to AI Privacy License, "do not train" flags, robots.txt AI rules
    - Meta tags related to AI governance
    - Terms of service mentioning AI/data usage restrictions
    - Any indicators of data governance policies
    
    PART 3: AI PRIVACY LICENSE RECOMMENDATIONS
    Based on the content analysis above, provide recommendations for ALL fields below. Consider privacy regulations (GDPR, HIPAA, COPPA, DPDP), data sensitivity, and appropriate governance levels.
    
    REQUIRED RECOMMENDATIONS:
    
    1. Do Not Train Flag: The 'digital fence' that follows data after scraping. A machine-readable signal that tells AI systems not to train on your data. Even if your content is scraped, copied, or shared elsewhere, this flag travels with it, like a digital fence, ensuring your boundaries are visible and respected across platforms. It empowers you to set clear limits, defend your rights, and help build a more ethical, consent-driven AI ecosystem.
       Options: "strict" (No AI training allowed), "research" (Research only - Academic use), "unrestricted" (Allow Unrestricted AI Training)
       Recommendation: Choose based on content sensitivity and owner's likely intent
    
    2. License Type: Sets the rules and defines what's allowed - programmable contracts for AI. Set the rules. Define what's allowed. Whether you want to fully block AI training or allow selective commercial use, License Type lets you customize permissions and restrictions for your data. It provides a clear, structured way to express your intent, making your data safer, smarter, and respected across AI systems. Establishes structured, programmable terms that define usage from strict training restrictions to approved commercial deployment.
       Options: "do-not-train", "train-only", "train-fine-tune", "non-commercial", "commercial", "proprietary", "sensitive"
       Recommendation: Match to content type and governance needs
    
    3. Commercial Use: Protects against unauthorized monetization of crawled or extracted data. Specifies whether your data can be used in profit-generating AI applications or services. Helps prevent unauthorized monetization while giving you full control over commercial licensing terms.
       Options: "yes" (Allow Commercial Use), "no" (Prevent Monetization), "permission" (Only with Permission)
       Recommendation: Assess if content should be monetized
    
    4. Sensitivity Level: GDPR, HIPAA, DPDP? Covered at the metadata level. Classifies your data according to relevant privacy and data protection laws such as GDPR, HIPAA, or India's DPDP. This designation helps trigger the right safeguards and ensures your data is handled in alignment with regulatory expectations, from classification to control.
       Must be an array. Options include: public, internal-use-only, aggregated, de-identified-anonymized, pseudoanonymized, 
       contains-pii, contact-information, government-identifiers, financial-information, location-data, device-identifiers,
       contains-phi, medical-history, biometric-data, mental-health-data, health-pii,
       religious-philosophical-beliefs, racial-ethnic-origin, political-opinions, sexual-orientation-behavior,
       trade-union-membership, gender-identity, sensitive-pii, childrens-data-coppa, education-records,
       parental-consent-required, academic-records, employment-records, behavioral-data, psychographic-data,
       inferred-profiles, sensitive-inferences
       Recommendation: Select ALL applicable levels based on content analysis
    
    5. Data Classification Tier: Classification based on data sensitivity and access level. Assigns a security classification level to your data to define how it should be accessed, shared, and protected across platforms. This supports the enforcement of organizational data handling policies, ensuring that the right people have the appropriate level of access, backed by safeguards aligned with the dataset's sensitivity.
       Options: "tier1" (Restricted/Highly Confidential), "tier2" (Confidential), "tier3" (Internal/Proprietary), "tier4" (Public)
       Recommendation: Assign appropriate tier based on sensitivity
    
    6. Data Description: Adds transparency and context for AI use-case governance. Provides essential context about your data's content, purpose, and intended use. This helps users make informed decisions about how to apply the data responsibly, while also surfacing any risks, limitations, or ethical considerations tied to its use.
       Recommendation: Write a brief (2-3 sentences), professional description of what this dataset/content includes, its purpose, and context. Make it suitable for legal documentation.
    
    7. Pre-Clearance for Output: Before your data powers the next AI model — you approve it. Requires explicit approval before AI models trained on your data can be publicly deployed or released. This gives you final say over how your data influences real-world AI systems, helping ensure your content isn't misused or misrepresented as those systems reach end users.
       Options: "yes" (Require Pre-approval), "no" (Allow immediate use)
       Recommendation: "yes" for sensitive/proprietary content, "no" for public/open content
    
    8. Intended Use: Optional but recommended. Describe expected or preferred use. Describe the expected or preferred use of this data (e.g., academic research, benchmarking, model evaluation). This helps users understand your intent and ensures your data is applied appropriately within its intended scope.
       Recommendation: Based on content type, suggest appropriate uses (e.g., "academic research", "benchmarking", "model evaluation", "educational purposes", "public information sharing")
    
    9. Data Type: The type of data in the dataset (multiple selection allowed)
       Options include: Business website, creator website, News Articles, Blog Posts, Forum Posts, Product Reviews, Wikipedia Content,
       Academic Papers, Government Documents, Stock Photos, Artistic Images, Medical Images, Electronic Health Records,
       Customer Profiles, Source Code, Contact Information, Social Media Profiles, etc.
       Recommendation: Select ALL applicable data types as an array
    
    10. Website URL: Website URL for hosting the data (optional)
        Recommendation: Extract the base domain/URL from the page URL if it's a website. Format as full URL (e.g., "https://example.com")
    
    OUTPUT FORMAT - Return ONLY valid JSON with ALL THREE PARTS:
    {
      "contentType": "Most specific and accurate content type based on analysis",
      "hasExistingGovernance": true or false,
      "existingGovernanceDetails": "Brief description if governance found, or empty string if none",
      "doNotTrainFlag": "strict",
      "licenseType": "do-not-train",
      "commercialUse": "no",
      "sensitivityLevel": ["public", "contains-pii"],
      "classificationTier": "tier4",
      "datasetDescription": "Professional 2-3 sentence description here",
      "preClearanceForOutput": "no",
      "intendedUse": "Expected use case description",
      "dataType": ["Web Scraping Data", "News Articles"],
      "websiteUrl": "https://example.com",
      "reasoning": "Brief explanation of why these recommendations were chosen based on content analysis"
    }
    
    IMPORTANT: 
    - Return ONLY the JSON object, no additional text
    - Ensure all array fields are actual arrays
    - sensitivityLevel and dataType must be arrays even if only one item
    - websiteUrl should be the full domain URL if applicable, empty string if not`;

  console.log('🔍 === PROMPT API CALL START ===');
  console.log('📤 Sending prompt to Chrome AI API...');
  console.log('📝 Prompt length:', analysisPrompt.length, 'characters');
  console.log('📋 Prompt preview:', analysisPrompt.substring(0, 200) + '...');
  
  let analysis;
  let apiUsed = false;
  try {
    console.log('⏳ Calling aiService.prompt()...');
    const startTime = Date.now();
    analysis = await aiService.prompt(analysisPrompt, { multimodal: (pageData.images && pageData.images.length > 0) });
    const duration = Date.now() - startTime;
    
    console.log('✅ Prompt API response received');
    console.log('⏱️ Response time:', duration, 'ms');
    console.log('📦 Raw response type:', typeof analysis);
    console.log('📦 Raw response:', analysis);
    console.log('📏 Response length:', analysis ? String(analysis).length : 0, 'characters');
    
    // Check if response looks valid
    if (analysis && typeof analysis === 'string' && analysis.length > 0) {
      apiUsed = true;
      console.log('✅ API returned valid string response');
    } else if (analysis && typeof analysis === 'object') {
      apiUsed = true;
      console.log('✅ API returned object response:', analysis);
      // Convert to string if it's an object
      if (analysis.text) {
        analysis = analysis.text;
      } else {
        analysis = JSON.stringify(analysis);
      }
    } else {
      console.warn('⚠️ API response appears invalid:', analysis);
    }
    
  } catch (error) {
    console.error('❌ Prompt API error occurred:', error);
    console.error('❌ Error name:', error.name);
    console.error('❌ Error message:', error.message);
    console.error('❌ Error stack:', error.stack);
    apiUsed = false;
    
    // Use fallback with all fields
    console.log('🔄 Using fallback recommendations...');
    analysis = JSON.stringify({
      contentType: pageData.contentType || 'General Web Content',
      hasExistingGovernance: pageData.hasLicense || false,
      existingGovernanceDetails: '',
      doNotTrainFlag: 'strict',
      licenseType: 'do-not-train',
      commercialUse: 'no',
      sensitivityLevel: ['public'],
      classificationTier: 'tier4',
      datasetDescription: 'General web content from this page',
      preClearanceForOutput: 'no',
      intendedUse: 'General purpose web content',
      dataType: ['Web Scraping Data'],
      websiteUrl: pageData.url ? new URL(pageData.url).origin : '',
      reasoning: 'Default recommendations based on general web content'
    });
  }
  
  console.log('📊 Final analysis value:', analysis);
  console.log('✅ === PROMPT API CALL END ===');
  
  // Store API status for display
  window.lastPromptAPIStatus = {
    used: apiUsed,
    response: analysis,
    timestamp: new Date().toISOString()
  };
  
  // 2. If existing license found, use Summarizer API to extract key terms
  let existingLicenseSummary = null;
  if (pageData.hasLicense) {
    try {
      if (pageData.existingLicense) {
        console.log('✅ Summarizer API called - summarizing existing license...');
        existingLicenseSummary = await aiService.summarize(pageData.existingLicense, { maxLength: 300 });
        console.log('✅ Summarizer API summary complete');
      } else if (pageData.robotsTxt && pageData.robotsTxt.includes('ai-privacy-license')) {
        console.log('✅ Summarizer API called - summarizing robots.txt license info...');
        existingLicenseSummary = await aiService.summarize(pageData.robotsTxt, { maxLength: 200 });
        console.log('✅ Summarizer API summary complete');
      }
    } catch (error) {
      console.error('Summarizer API error:', error);
    }
  }
  
  const recommendations = parseRecommendations(analysis, pageData);
  
  return {
    url: pageData.url || 'Unknown',
    // Use AI-detected values if available, fallback to content script detection
    contentType: recommendations?.contentType || pageData.contentType || 'Unknown',
    hasLicense: recommendations?.hasExistingGovernance !== undefined ? recommendations.hasExistingGovernance : (pageData.hasLicense || false),
    existingGovernanceDetails: recommendations?.existingGovernanceDetails || '',
    textPreview: textPreview,
    images: pageData.images || [],
    robotsTxt: pageData.robotsTxt || null,
    metaTags: pageData.metaTags || [],
    aiAnalysis: analysis,
    existingLicenseSummary,
    recommendations: recommendations
  };
}

function parseRecommendations(analysisText, pageData = {}) {
  console.log('📝 === PARSING RECOMMENDATIONS ===');
  console.log('📦 Input type:', typeof analysisText);
  console.log('📏 Input length:', analysisText ? String(analysisText).length : 0);
  console.log('📋 Full input:', analysisText);
  console.log('📋 First 500 chars:', String(analysisText).substring(0, 500));
  
  try {
    // Try to parse JSON from AI response
    const jsonMatch = String(analysisText).match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      console.log('✅ Found JSON match');
      console.log('📦 JSON match length:', jsonMatch[0].length);
      const parsed = JSON.parse(jsonMatch[0]);
      console.log('✅ Successfully parsed JSON');
      console.log('📊 Parsed object:', parsed);
      console.log('📊 Parsed keys:', Object.keys(parsed));
      
      const recommendations = {
        // Content analysis (from Prompt API)
        contentType: parsed.contentType || pageData.contentType || 'General Web Content',
        hasExistingGovernance: parsed.hasExistingGovernance !== undefined ? parsed.hasExistingGovernance : pageData.hasLicense || false,
        existingGovernanceDetails: parsed.existingGovernanceDetails || '',
        // License recommendations (from Prompt API)
        doNotTrainFlag: parsed.doNotTrainFlag || 'strict',
        licenseType: parsed.licenseType || 'do-not-train',
        commercialUse: parsed.commercialUse || 'no',
        sensitivityLevel: Array.isArray(parsed.sensitivityLevel) ? parsed.sensitivityLevel : (parsed.sensitivityLevel ? [parsed.sensitivityLevel] : ['public']),
        classificationTier: parsed.classificationTier || parsed.dataClassificationTier || 'tier4',
        datasetDescription: parsed.datasetDescription || parsed.dataDescription || '',
        preClearanceForOutput: parsed.preClearanceForOutput || 'no',
        intendedUse: parsed.intendedUse || '',
        dataType: Array.isArray(parsed.dataType) ? parsed.dataType : (parsed.dataType ? [parsed.dataType] : []),
        websiteUrl: parsed.websiteUrl || parsed.url || '',
        reasoning: parsed.reasoning || ''
      };
      
      console.log('✅ Final recommendations object:', recommendations);
      console.log('📊 Recommendations keys:', Object.keys(recommendations));
      console.log('📊 Has datasetDescription:', !!recommendations.datasetDescription);
      console.log('📊 Has preClearanceForOutput:', !!recommendations.preClearanceForOutput);
      console.log('📊 Has intendedUse:', !!recommendations.intendedUse);
      console.log('📊 Has dataType:', Array.isArray(recommendations.dataType) && recommendations.dataType.length > 0);
      console.log('📊 Has websiteUrl:', !!recommendations.websiteUrl);
      console.log('📊 Has contentType (AI):', !!recommendations.contentType);
      console.log('📊 Has hasExistingGovernance (AI):', recommendations.hasExistingGovernance !== undefined);
      console.log('✅ === PARSING COMPLETE ===');
      return recommendations;
    } else {
      console.warn('⚠️ No JSON found in analysis text');
      console.warn('📋 Analysis text sample:', String(analysisText).substring(0, 500));
    }
  } catch (e) {
    console.error('❌ === PARSING ERROR ===');
    console.error('❌ Error:', e);
    console.error('❌ Error name:', e.name);
    console.error('❌ Error message:', e.message);
    console.error('📦 Analysis text that failed:', analysisText);
    console.error('📦 Analysis text type:', typeof analysisText);
  }
  
  // Fallback to defaults
  const fallback = {
    contentType: pageData?.contentType || 'General Web Content',
    hasExistingGovernance: pageData?.hasLicense || false,
    existingGovernanceDetails: '',
    doNotTrainFlag: 'strict',
    licenseType: 'do-not-train',
    commercialUse: 'no',
    sensitivityLevel: ['public'],
    classificationTier: 'tier4',
    datasetDescription: '',
    preClearanceForOutput: 'no',
    intendedUse: '',
    dataType: [],
    websiteUrl: '',
    reasoning: 'Default recommendations based on general web content'
  };
  
  console.log('⚠️ Using fallback recommendations:', fallback);
  return fallback;
}

async function displayAuditResults(results) {
  // In visitor mode, we don't display audit-content (it was removed)
  // Only display in owner mode
  if (window.currentMode === 'visitor') {
    console.log('ℹ️ Visitor mode: Skipping detailed audit display (removed from UI)');
    return; // Exit early for visitor mode
  }
  
  // Owner mode: Display detailed audit results
  const contentEl = document.getElementById('audit-content');
  
  if (!contentEl) {
    console.error('❌ audit-content element not found (owner mode)');
    return;
  }
  
  let html = '';
  
  // Show API status if available
  if (window.lastPromptAPIStatus) {
    const apiStatus = window.lastPromptAPIStatus.used ? '✅ API Active' : '⚠️ Using Fallback';
    const apiStatusColor = window.lastPromptAPIStatus.used ? '#10b981' : '#f59e0b';
    html += `<div class="result-item" style="background: ${window.lastPromptAPIStatus.used ? '#ecfdf5' : '#fffbeb'}; padding: 8px; border-radius: 4px; margin-bottom: 12px;">
      <strong style="color: ${apiStatusColor};">Prompt API Status:</strong> ${apiStatus}
      ${!window.lastPromptAPIStatus.used ? '<br><small style="color: #666;">Chrome AI APIs may not be available. Using intelligent fallback recommendations.</small>' : ''}
    </div>`;
  }

  // Page Analysis Results (Generated by Prompt API)
  html += `<div class="result-item" style="border-top: 2px solid #e5e7eb; padding-top: 12px; margin-top: 12px;">
    <strong style="color: #667eea; font-size: 12px; text-transform: uppercase;">📊 Page Analysis Results</strong>
    <small style="color: #667eea; display: block; margin-top: 4px; font-weight: 600;">✅ Generated by Prompt API</small>
  </div>`;

  // Content type (from Prompt API)
  html += `<div class="result-item">
    <strong>Content Type:</strong> ${results.contentType || 'Unknown'}
    <small style="color: #667eea; margin-left: 8px;">✅ AI-Detected</small>
  </div>`;

  // Existing license check (from Prompt API)
  html += `<div class="result-item">
    <strong>Existing AI Governance:</strong>
    <span class="status-badge ${results.hasLicense ? 'status-ok' : 'status-error'}">
      ${results.hasLicense ? 'Found' : 'None Found'}
    </span>
    <small style="color: #667eea; margin-left: 8px;">✅ AI-Detected</small>
  </div>`;

  // Show existing governance details if provided by AI
  if (results.existingGovernanceDetails && results.hasLicense) {
    html += `<div class="result-item">
      <strong>Governance Details:</strong>
      <p style="margin-top: 4px; font-size: 13px; color: #666;">${results.existingGovernanceDetails}</p>
    </div>`;
  }

  // Show existing license summary if Summarizer API was used
  if (results.existingLicenseSummary) {
    html += `<div class="result-item">
      <strong>Existing License Summary:</strong>
      <p style="margin-top: 4px; font-size: 13px; color: #666;">${results.existingLicenseSummary}</p>
      <small style="color: #667eea;">✅ Generated by Summarizer API</small>
    </div>`;
  }

  // AI Recommendations (from Prompt API)
  if (results.recommendations) {
    console.log('📊 Displaying recommendations:', results.recommendations);
    console.log('📊 Full recommendations object:', JSON.stringify(results.recommendations, null, 2));
    
    // Show what was actually received
    const hasAllFields = results.recommendations.datasetDescription || 
                        results.recommendations.preClearanceForOutput || 
                        results.recommendations.intendedUse ||
                        results.recommendations.dataType?.length > 0;
    
    html += `<div class="result-item" style="margin-top: 16px; border-top: 2px solid #667eea; padding-top: 12px;">
      <strong style="font-size: 16px; color: #667eea;">🤖 AI Recommendations</strong>
      <small style="color: #667eea; display: block; margin-top: 4px; font-weight: 600;">✅ Generated by Prompt API</small>
      ${hasAllFields ? '<span style="color: #10b981; font-size: 12px; margin-left: 8px; display: inline-block; margin-top: 4px;">✅ All fields populated</span>' : '<span style="color: #f59e0b; font-size: 12px; margin-left: 8px; display: inline-block; margin-top: 4px;">⚠️ Some fields missing - check console</span>'}
      <ul style="margin-top: 12px; padding-left: 20px; list-style: disc;">
        <li style="margin-bottom: 6px;"><strong>Do Not Train:</strong> ${results.recommendations.doNotTrainFlag || 'N/A'}</li>
        <li style="margin-bottom: 6px;"><strong>License Type:</strong> ${results.recommendations.licenseType || 'N/A'}</li>
        <li style="margin-bottom: 6px;"><strong>Commercial Use:</strong> ${results.recommendations.commercialUse || 'N/A'}</li>
        <li style="margin-bottom: 6px;"><strong>Sensitivity Level:</strong> ${Array.isArray(results.recommendations.sensitivityLevel) ? results.recommendations.sensitivityLevel.join(', ') : (results.recommendations.sensitivityLevel || 'N/A')}</li>
        <li style="margin-bottom: 6px;"><strong>Classification Tier:</strong> ${results.recommendations.classificationTier || 'N/A'}</li>
        <li style="margin-bottom: 6px;"><strong>Data Description:</strong> ${results.recommendations.datasetDescription ? (results.recommendations.datasetDescription.length > 100 ? results.recommendations.datasetDescription.substring(0, 100) + '...' : results.recommendations.datasetDescription) : 'N/A'}</li>
        <li style="margin-bottom: 6px;"><strong>Pre-Clearance for Output:</strong> ${results.recommendations.preClearanceForOutput || 'N/A'}</li>
        <li style="margin-bottom: 6px;"><strong>Intended Use:</strong> ${results.recommendations.intendedUse ? (results.recommendations.intendedUse.length > 80 ? results.recommendations.intendedUse.substring(0, 80) + '...' : results.recommendations.intendedUse) : 'N/A'}</li>
        <li style="margin-bottom: 6px;"><strong>Data Type:</strong> ${Array.isArray(results.recommendations.dataType) && results.recommendations.dataType.length > 0 ? results.recommendations.dataType.join(', ') : 'N/A'}</li>
        <li style="margin-bottom: 6px;"><strong>Website URL:</strong> ${results.recommendations.websiteUrl || 'N/A'}</li>
        ${results.recommendations.reasoning ? `<li style="margin-top: 12px; padding-top: 12px; border-top: 1px solid #eee; font-style: italic; color: #666;"><strong>Reasoning:</strong> ${results.recommendations.reasoning}</li>` : ''}
      </ul>
    </div>`;
  } else {
    console.warn('⚠️ No recommendations found in results:', results);
  }

  // Safely set innerHTML (owner mode only)
  try {
    if (contentEl) {
      contentEl.innerHTML = html;
    } else {
      console.error('❌ contentEl is null, cannot set innerHTML');
    }
  } catch (e) {
    console.error('❌ Error setting innerHTML:', e);
  }

  // Show use recommendations button if available
  if (results.recommendations) {
    const useRecBtn = document.getElementById('use-recommendations');
    if (useRecBtn) {
      useRecBtn.classList.remove('hidden');
      useRecBtn.onclick = () => {
        applyRecommendations(results.recommendations);
        const generateTab = document.querySelector('[data-tab="generate"]');
        if (generateTab) {
          generateTab.click();
        }
      };
    }
  }
  
  // Show detailed audit results - only in owner mode
  if (window.currentMode === 'owner') {
    // Display same audit content in owner mode
    const auditContentOwner = document.getElementById('audit-content-owner');
    const auditResultsOwner = document.getElementById('audit-results-owner');
    if (auditContentOwner && auditResultsOwner && contentEl) {
      try {
        auditContentOwner.innerHTML = contentEl.innerHTML; // Copy the same content
        auditResultsOwner.classList.remove('hidden');
      } catch (e) {
        console.error('❌ Error copying content to owner view:', e);
      }
    }
  }
}

// Visitor-specific features handler (called separately from scanPage)
async function handleVisitorModeFeatures(results) {
  if (window.currentMode !== 'visitor') {
    return; // Only run in visitor mode
  }
  
  try {
    console.log('👤 Running visitor mode features...');
    const privacyScore = calculatePrivacyScore(results);
    displayPrivacyScore(privacyScore, results);
    
    // Analyze data collection (privacy policy or DOM analysis) - await it!
    await analyzeDataCollection(results);
    await detectRedFlags(results);
    
    // Update badge
    updateBadge(privacyScore);
    
    // Save score for current tab
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.storage.local.set({ [`privacy_score_${tabs[0].id}`]: privacyScore });
      }
    });
  } catch (error) {
    console.error('❌ Error in visitor mode features:', error);
    // Still show what we can
    const explanationEl = document.getElementById('plain-explanation');
    const contentEl = document.getElementById('plain-explanation-content');
    if (explanationEl && contentEl) {
      explanationEl.classList.remove('hidden');
      contentEl.innerHTML = '<p style="color: #c33;">Error analyzing data collection. Please try again.</p>';
    }
  }
}

function applyRecommendations(recommendations) {
  // Core fields
  if (recommendations.doNotTrainFlag) {
    document.getElementById('doNotTrainFlag').value = recommendations.doNotTrainFlag;
  }
  if (recommendations.licenseType) {
    document.getElementById('licenseType').value = recommendations.licenseType;
  }
  if (recommendations.commercialUse) {
    document.getElementById('commercialUse').value = recommendations.commercialUse;
  }
  
  // New inferred fields
  if (recommendations.datasetDescription) {
    document.getElementById('datasetDescription').value = recommendations.datasetDescription;
  }
  if (recommendations.preClearanceForOutput) {
    document.getElementById('preClearanceForOutput').value = recommendations.preClearanceForOutput;
  }
  if (recommendations.intendedUse) {
    document.getElementById('intendedUse').value = recommendations.intendedUse;
  }
  if (recommendations.classificationTier) {
    document.getElementById('dataClassificationTier').value = recommendations.classificationTier;
  }
  if (recommendations.websiteUrl) {
    document.getElementById('websiteUrl').value = recommendations.websiteUrl;
  }
  
  // Handle data type multi-select
  if (recommendations.dataType && Array.isArray(recommendations.dataType) && recommendations.dataType.length > 0) {
    const dataTypeDropdown = document.getElementById('dataTypeDropdown');
    if (dataTypeDropdown) {
      recommendations.dataType.forEach(dataType => {
        // Try to find exact match
        const checkbox = Array.from(dataTypeDropdown.querySelectorAll('input[type="checkbox"]'))
          .find(cb => cb.value === dataType || cb.value.toLowerCase().includes(dataType.toLowerCase()));
        if (checkbox) {
          checkbox.checked = true;
        }
      });
      // Update button text
      const dataTypeButton = document.getElementById('dataTypeButton');
      if (dataTypeButton) {
        const checked = Array.from(dataTypeDropdown.querySelectorAll('input[type="checkbox"]:checked'));
        dataTypeButton.textContent = checked.length > 0 ? `${checked.length} selected` : 'Select data types...';
      }
    }
  }
  
  // Trigger change events
  document.getElementById('doNotTrainFlag').dispatchEvent(new Event('change'));
}

function displayError(message) {
  console.error('🚨 Displaying error:', message);
  
  // Display error in appropriate location based on mode
  if (window.currentMode === 'visitor') {
    // In visitor mode, show error in plain explanation area
    const explanationEl = document.getElementById('plain-explanation');
    const contentEl = document.getElementById('plain-explanation-content');
    
    if (!explanationEl) {
      console.error('❌ plain-explanation element not found');
    }
    if (!contentEl) {
      console.error('❌ plain-explanation-content element not found');
    }
    
    if (explanationEl && contentEl) {
      explanationEl.classList.remove('hidden');
      contentEl.innerHTML = `
        <div style="padding: 12px; background: #fee; border-radius: 6px; border-left: 4px solid #c33;">
          <strong style="color: #c33;">⚠️ Error:</strong>
          <p style="margin-top: 8px; color: #333;">${message}</p>
        </div>
      `;
    } else {
      // Fallback: try to show in any available element or alert
      console.error('❌ Could not find error display elements. Showing alert instead.');
      alert(`Error: ${message}`);
    }
  } else {
    // In owner mode, show in audit-content or audit-content-owner
    const contentEl = document.getElementById('audit-content');
    const contentElOwner = document.getElementById('audit-content-owner');
    const targetEl = contentEl || contentElOwner;
    
    if (targetEl) {
      targetEl.innerHTML = `<div class="result-item">
        <span class="status-badge status-error">Error: ${message}</span>
      </div>`;
    } else {
      console.error('❌ Could not find audit-content elements. Showing alert instead.');
      alert(`Error: ${message}`);
    }
  }
}

// License Generation
async function generateLicense() {
  // Collect form data
  const formData = collectFormData();
  
  // Validate
  if (!validateForm(formData)) {
    alert('Please fill in all required fields');
    return;
  }

  const aiService = new AIService();
  
  // Use Writer API to enhance descriptions and generate attribution text FIRST
  let enhancedDescription = formData.datasetDescription;
  let generatedAttributionText = formData.attributionText;
  
  if (formData.datasetDescription && formData.datasetDescription.length > 10) {
    try {
      console.log('✅ Using Writer API to enhance description...');
      enhancedDescription = await aiService.write(
        `Write a professional, clear data description for: ${formData.datasetDescription}. Make it suitable for legal documentation.`,
        { tone: 'professional' }
      );
      formData.datasetDescription = enhancedDescription;
      console.log('✅ Description enhanced by Writer API');
    } catch (e) {
      console.log('⚠️ Writer API not available for description, using original');
    }
  }
  
  // Use Writer API to generate attribution text if not provided
  if (!formData.attributionText && formData.dataOwnerName) {
    try {
      console.log('✅ Using Writer API to generate attribution text...');
      generatedAttributionText = await aiService.write(
        `Generate professional attribution text for data owned by: ${formData.dataOwnerName}. Include the data owner name and website URL if available (${formData.websiteUrl || 'not specified'}).`,
        { tone: 'professional' }
      );
      formData.attributionText = generatedAttributionText;
      console.log('✅ Attribution text generated by Writer API');
    } catch (e) {
      console.log('⚠️ Writer API not available for attribution, using default');
    }
  }
  
  // Generate license with enhanced data
  const generator = new LicenseGenerator();
  let licenseText = generator.generate(formData);
  
  // STEP 3: Use Proofreader API to polish the license
  try {
    console.log('✅ Using Proofreader API to polish license...');
    licenseText = await aiService.proofread(licenseText);
    console.log('✅ License polished by Proofreader API');
  } catch (e) {
    console.log('⚠️ Proofreader API not available, using original');
  }
  
  // Display preview
  document.getElementById('license-content').textContent = licenseText;
  document.getElementById('license-preview').classList.remove('hidden');
  
  // Save form data
  saveFormData(formData);
  
  // Generate enforcement instructions
  const enforcementGen = new EnforcementGenerator();
  let enforcementInstructions = enforcementGen.generate(formData);
  
  // STEP 4: Use Rewriter API to simplify instructions for better readability
  try {
    console.log('✅ Using Rewriter API to simplify enforcement instructions...');
    enforcementInstructions = await aiService.rewrite(enforcementInstructions, {
      style: 'clear',
      audience: 'general'
    });
    console.log('✅ Enforcement instructions simplified by Rewriter API');
  } catch (e) {
    console.log('⚠️ Rewriter API not available, using original text');
  }
  
  window.enforcementInstructions = enforcementInstructions;
  window.licenseText = licenseText; // Store for downloads
}

function collectFormData() {
  const permittedModels = Array.from(
    document.querySelectorAll('#permittedModelsContainer input[type="checkbox"]:checked')
  ).map(cb => cb.value);

  const sensitivityLevels = Array.from(
    document.querySelectorAll('#sensitivityDropdown input[type="checkbox"]:checked')
  ).map(cb => cb.value);

  const dataTypes = Array.from(
    document.querySelectorAll('#dataTypeDropdown input[type="checkbox"]:checked')
  ).map(cb => cb.value);

  // Format data type with custom if "Other" is selected
  let formattedDataType = dataTypes;
  const hasOther = dataTypes.includes("Other (specify below)");
  if (hasOther) {
    const customDataType = document.getElementById('customDataType')?.value;
    if (customDataType) {
      formattedDataType = dataTypes.filter(t => t !== "Other (specify below)").concat([customDataType]);
    }
  }

  return {
    dataOwnerName: document.getElementById('dataOwnerName').value,
    doNotTrainFlag: document.getElementById('doNotTrainFlag').value,
    licenseType: document.getElementById('licenseType').value,
    commercialUse: document.getElementById('commercialUse').value,
    datasetDescription: document.getElementById('datasetDescription').value,
    websiteUrl: document.getElementById('websiteUrl').value,
    sensitivityLevel: sensitivityLevels,
    permittedModelsTypes: permittedModels,
    preClearanceForOutput: document.getElementById('preClearanceForOutput')?.value || '',
    intendedUse: document.getElementById('intendedUse')?.value || '',
    ndaRequired: document.getElementById('ndaRequired')?.checked || false,
    attributionRequired: document.getElementById('attributionRequired')?.checked || false,
    attributionText: document.getElementById('attributionText')?.value || '',
    dataClassificationTier: document.getElementById('dataClassificationTier')?.value || '',
    dataOriginLocation: document.getElementById('dataOriginLocation')?.value || '',
    linkedModelsOrUses: document.getElementById('linkedModelsOrUses')?.value || '',
    licenseExpiry: document.getElementById('licenseExpiry')?.value || '',
    dataType: formattedDataType,
    numRecords: document.getElementById('numRecords')?.value || '',
    datasetHash: document.getElementById('datasetHash')?.value || '',
    licenseConfirmation: document.getElementById('licenseConfirmation')?.checked || false,
  };
}

function validateForm(data) {
  // Essential fields
  if (!data.dataOwnerName || !data.doNotTrainFlag || !data.licenseType || 
      !data.commercialUse || !data.datasetDescription || data.sensitivityLevel.length === 0) {
    return false;
  }

  // License confirmation is required
  if (!data.licenseConfirmation) {
    alert('Please confirm that you have read and agree to the terms of the AI Privacy License.');
    return false;
  }

  // Validate dataset description (not "stuff")
  if (data.datasetDescription.trim().toLowerCase() === 'stuff') {
    alert('Please provide a meaningful description');
    return false;
  }

  return true;
}

// Downloads
function downloadLicense() {
  const licenseText = window.licenseText || document.getElementById('license-content').textContent;
  downloadFile('AiPrivacyLicense-1.0.txt', licenseText);
}

function downloadEnforcement() {
  if (!window.enforcementInstructions) {
    alert('Please generate a license first');
    return;
  }
  downloadFile('AIPrivacyLicense_enforcement_instructions.txt', window.enforcementInstructions);
}

function copyLicense() {
  const licenseText = window.licenseText || document.getElementById('license-content').textContent;
  navigator.clipboard.writeText(licenseText).then(() => {
    alert('License copied to clipboard!');
  });
}

// Translator API - Translate license to different language
async function translateLicense() {
  const targetLanguage = document.getElementById('target-language').value;
  const languageNames = {
    'es': 'Spanish',
    'fr': 'French',
    'de': 'German',
    'it': 'Italian',
    'pt': 'Portuguese',
    'zh': 'Chinese',
    'ja': 'Japanese',
    'ko': 'Korean',
    'hi': 'Hindi'
  };
  
  const languageName = languageNames[targetLanguage] || targetLanguage;
  const licenseText = window.licenseText || document.getElementById('license-content').textContent;
  
  if (!licenseText) {
    alert('Please generate a license first');
    return;
  }
  
  // Show loading
  const contentEl = document.getElementById('license-content');
  const originalText = contentEl.textContent;
  contentEl.textContent = `Translating to ${languageName}... Please wait.`;
  
  try {
    const aiService = new AIService();
    console.log(`✅ Translator API called - translating to ${languageName}`);
    const translatedLicense = await aiService.translate(licenseText, targetLanguage);
    
    // Update display
    contentEl.textContent = translatedLicense;
    
    // Update stored license text
    window.licenseText = translatedLicense;
    window.originalLicenseText = originalText; // Keep original
    
    // Show success
    alert(`License translated to ${languageName}! You can translate back or download the translated version.`);
    
    // Add "Translate Back" button if not exists
    const existingBtn = document.getElementById('translate-back');
    if (!existingBtn) {
      const translateBackBtn = document.createElement('button');
      translateBackBtn.id = 'translate-back';
      translateBackBtn.className = 'btn btn-secondary';
      translateBackBtn.textContent = 'Translate Back to English';
      translateBackBtn.style.marginTop = '8px';
      translateBackBtn.onclick = () => {
        contentEl.textContent = window.originalLicenseText || originalText;
        window.licenseText = window.originalLicenseText || originalText;
        translateBackBtn.remove();
      };
      const previewActions = document.querySelector('.preview-actions') || document.getElementById('preview-actions');
      if (previewActions) {
        previewActions.appendChild(translateBackBtn);
      }
    }
  } catch (error) {
    console.error('❌ Translation error:', error);
    contentEl.textContent = originalText;
    alert(`Translation failed. Using original license. Error: ${error.message}`);
  }
}

function downloadFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Make downloadFile globally accessible
window.downloadFile = downloadFile;

// Education Tab
function initializeEducation() {
  // Sensitivity levels
  const sensitivityDiv = document.getElementById('sensitivity-definitions');
  Object.entries(EducationData.sensitivityLevels).forEach(([value, label]) => {
    const item = document.createElement('div');
    item.className = 'edu-item';
    item.innerHTML = `<h4>${label}</h4><p>${EducationData.sensitivityDefinitions[value] || ''}</p>`;
    sensitivityDiv.appendChild(item);
  });

  // Classification tiers
  const tiersDiv = document.getElementById('classification-tiers');
  Object.entries(EducationData.classificationTiers).forEach(([tier, info]) => {
    const item = document.createElement('div');
    item.className = 'edu-item';
    item.innerHTML = `<h4>${info.label}</h4><p>${info.description}</p>`;
    tiersDiv.appendChild(item);
  });

  // Model types
  const modelsDiv = document.getElementById('model-types');
  Object.entries(EducationData.modelTypes).forEach(([type, info]) => {
    const item = document.createElement('div');
    item.className = 'edu-item';
    item.innerHTML = `<h4>${info.label}</h4><p>${info.description}</p>`;
    modelsDiv.appendChild(item);
  });
}

// Storage
function saveFormData(data) {
  chrome.storage.local.set({ formData: data });
}

function loadSavedData() {
  chrome.storage.local.get(['formData'], (result) => {
    if (result.formData) {
      // Restore form values
      const data = result.formData;
      if (data.dataOwnerName) document.getElementById('dataOwnerName').value = data.dataOwnerName;
      if (data.doNotTrainFlag) document.getElementById('doNotTrainFlag').value = data.doNotTrainFlag;
      if (data.licenseType) document.getElementById('licenseType').value = data.licenseType;
      if (data.commercialUse) document.getElementById('commercialUse').value = data.commercialUse;
      if (data.datasetDescription) document.getElementById('datasetDescription').value = data.datasetDescription;
      if (data.websiteUrl) document.getElementById('websiteUrl').value = data.websiteUrl;
    }
  });
}

function prefillFormRecommendations(recommendations) {
  if (!recommendations) return;
  
  applyRecommendations(recommendations);
  
  // Show notification
  const notification = document.createElement('div');
  notification.className = 'result-card';
  notification.innerHTML = '<p>✅ Form pre-filled with AI recommendations! Switch to Generate tab to review.</p>';
  document.getElementById('audit-content').appendChild(notification);
}

// Privacy Score Calculation (Visitor Mode)
function calculatePrivacyScore(results) {
  let score = 50; // Base score
  
  // Existing governance (30 points)
  if (results.hasLicense) {
    score += 30;
  } else {
    score -= 15;
  }
  
  // AI training restrictions (20 points)
  if (results.recommendations) {
    const doNotTrain = results.recommendations.doNotTrainFlag;
    if (doNotTrain === 'strict') {
      score += 20; // Strict protection
    } else if (doNotTrain === 'research') {
      score += 10; // Partial protection
    } else {
      score -= 10; // No protection
    }
  }
  
  // Commercial use restrictions (15 points)
  if (results.recommendations) {
    const commercialUse = results.recommendations.commercialUse;
    if (commercialUse === 'no') {
      score += 15; // Prevents monetization
    } else if (commercialUse === 'permission') {
      score += 7; // Requires permission
    } else {
      score -= 5; // Allows monetization
    }
  }
  
  // Sensitivity handling (15 points)
  if (results.recommendations && results.recommendations.sensitivityLevel) {
    const hasSensitive = results.recommendations.sensitivityLevel.some(level => 
      level.includes('pii') || level.includes('phi') || level.includes('sensitive')
    );
    if (hasSensitive) {
      // If sensitive data detected, check if properly classified
      const tier = results.recommendations.classificationTier;
      if (tier === 'tier1' || tier === 'tier2') {
        score += 15; // Properly classified
      } else {
        score -= 10; // Sensitive but not properly classified
      }
    } else {
      score += 5; // No sensitive data detected
    }
  }
  
  // Pre-clearance requirement (10 points)
  if (results.recommendations && results.recommendations.preClearanceForOutput === 'yes') {
    score += 10; // Requires approval
  }
  
  // Ensure score is between 0-100
  return Math.max(0, Math.min(100, Math.round(score)));
}

// Display Privacy Score
function displayPrivacyScore(score, results) {
  const scoreCard = document.getElementById('privacy-score-card');
  const scoreValue = document.getElementById('privacy-score-value');
  const scoreBadge = document.getElementById('privacy-score-badge');
  
  if (!scoreCard || !scoreValue) return;
  
  scoreCard.classList.remove('hidden');
  scoreValue.textContent = `${score}/100`;
  
  // Set color and label
  let label = '';
  let color = '#667eea';
  
  if (score >= 80) {
    label = '🟢 Excellent';
    color = '#10b981';
  } else if (score >= 60) {
    label = '🔵 Good';
    color = '#3b82f6';
  } else if (score >= 40) {
    label = '🟠 Fair';
    color = '#f59e0b';
  } else {
    label = '🔴 Poor';
    color = '#ef4444';
  }
  
  scoreValue.style.color = color;
  scoreBadge.textContent = label;
  scoreBadge.style.backgroundColor = color;
  scoreBadge.style.color = 'white';
}

// Format privacy explanation text with proper styling
function formatPrivacyExplanation(text) {
  if (!text || text.length < 50) return `<p style="line-height: 1.7; color: #374151;">${text}</p>`;
  
  let formatted = '';
  let isInImportantSection = false;
  let isFirstSection = true;
  
  // Split into paragraphs first (double line breaks)
  const sections = text.split(/\n\s*\n/).filter(s => s.trim());
  
  sections.forEach((section, sectionIndex) => {
    const trimmedSection = section.trim();
    if (!trimmedSection) return;
    
    const lines = trimmedSection.split('\n').filter(l => l.trim());
    
    lines.forEach((line, lineIndex) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      
      // Detect section headings (questions or statements ending with ? or that are bold/short)
      const isQuestionHeading = trimmed.endsWith('?') && trimmed.length < 100 && 
                               (trimmed.includes('What') || trimmed.includes('How') || 
                                trimmed.includes('Do') || trimmed.includes('Does') ||
                                trimmed.includes('Are') || trimmed.includes('Can') ||
                                trimmed.includes('Will') || trimmed.includes('When') ||
                                trimmed.includes('Where') || trimmed.includes('Who') ||
                                trimmed.includes('Why'));
      
      const isStatementHeading = trimmed.length < 100 && 
                                (trimmed.startsWith('Important') || 
                                 trimmed.startsWith('Privacy Rights') ||
                                 trimmed.startsWith('Disclaimer') ||
                                 trimmed.startsWith('Note'));
      
      const numberedHeadingMatch = trimmed.match(/^(\*\*)?(\d+\.?\s+[^*]+)(\*\*)?$/);
      const boldShortHeading = trimmed.match(/^\*\*([^*]+)\*\*$/) && trimmed.length < 100;
      
      if (isQuestionHeading || isStatementHeading || numberedHeadingMatch || boldShortHeading) {
        // It's a section heading
        isInImportantSection = trimmed.toLowerCase().includes('important') || 
                               trimmed.toLowerCase().includes('privacy rights') ||
                               trimmed.toLowerCase().includes('concerns');
        
        let headingText = trimmed;
        if (numberedHeadingMatch) {
          headingText = numberedHeadingMatch[2].replace(/^\d+\.?\s+/, '').trim();
        } else if (boldShortHeading) {
          headingText = boldShortHeading[1].trim();
        }
        headingText = headingText.replace(/\*\*/g, '');
        
        const icon = isInImportantSection ? '⚖️' : '📋';
        const borderColor = isInImportantSection ? '#f59e0b' : '#667eea';
        
        formatted += `
          <div style="
            margin-top: ${isFirstSection ? '0' : '32px'};
            margin-bottom: 16px;
          ">
            <div style="
              display: flex;
              align-items: center;
              gap: 10px;
              margin-bottom: 12px;
              padding-bottom: 10px;
              border-bottom: 2px solid ${borderColor};
            ">
              <span style="font-size: 20px;">${icon}</span>
              <h4 style="
                margin: 0;
                color: ${borderColor};
                font-size: 17px;
                font-weight: 700;
                line-height: 1.3;
              ">${headingText}</h4>
            </div>
          </div>
        `;
        isFirstSection = false;
      } else if (trimmed.match(/^[•\*\-]\s*\*\*[^*]+\*\*:/)) {
        // Bullet point with bold label (e.g., "•**Browser info:**")
        const match = trimmed.match(/^[•\*\-]\s*\*\*([^*]+)\*\*:\s*(.+)$/);
        if (match) {
          const label = match[1].trim();
          const content = match[2].trim();
          
          formatted += `
            <div style="
              margin-left: 20px;
              margin-bottom: 12px;
              padding: 12px;
              background: ${isInImportantSection ? '#fffbeb' : '#f8f9ff'};
              border-left: 3px solid ${isInImportantSection ? '#f59e0b' : '#667eea'};
              border-radius: 6px;
            ">
              <div style="
                display: flex;
                align-items: flex-start;
                gap: 8px;
              ">
                <span style="
                  color: ${isInImportantSection ? '#f59e0b' : '#667eea'};
                  font-weight: bold;
                  font-size: 18px;
                  flex-shrink: 0;
                ">•</span>
                <div style="flex: 1;">
                  <strong style="
                    color: ${isInImportantSection ? '#92400e' : '#667eea'};
                    font-weight: 600;
                    display: block;
                    margin-bottom: 4px;
                  ">${label}:</strong>
                  <span style="color: #374151; line-height: 1.6;">${content}</span>
                </div>
              </div>
            </div>
          `;
        }
      } else if (trimmed.startsWith('•') || trimmed.startsWith('*') || trimmed.startsWith('-')) {
        // Regular bullet point
        const bulletText = trimmed.replace(/^[•\*\-]\s+/, '').trim();
        let processedText = bulletText
          .replace(/\*\*([^*]+)\*\*/g, '<strong style="font-weight: 600; color: #1f2937;">$1</strong>');
        
        formatted += `
          <div style="
            margin-left: 20px;
            margin-bottom: 10px;
            padding-left: 12px;
            position: relative;
            line-height: 1.7;
          ">
            <span style="
              position: absolute;
              left: 0;
              color: ${isInImportantSection ? '#f59e0b' : '#667eea'};
              font-weight: bold;
              font-size: 18px;
            ">•</span>
            <span style="color: #374151;">${processedText}</span>
          </div>
        `;
      } else if (trimmed.includes('**')) {
        // Text with inline bold
        let processedLine = trimmed
          .replace(/\*\*([^*]+)\*\*/g, '<strong style="font-weight: 600; color: #1f2937;">$1</strong>');
        
        formatted += `
          <div style="
            margin-bottom: ${lineIndex === lines.length - 1 ? '0' : '18px'};
            line-height: 1.85;
            color: #374151;
            font-size: 14px;
            padding: 0;
          ">
            ${processedLine}
          </div>
        `;
      } else {
        // Regular paragraph
        // Check if it's an intro paragraph
        const isIntro = sectionIndex === 0 && lineIndex === 0 && 
                       (trimmed.includes("let's") || trimmed.includes("I'll") || 
                        trimmed.includes("walk you") || trimmed.includes("break down"));
        
        formatted += `
          <p style="
            margin-bottom: ${lineIndex === lines.length - 1 ? '0' : '18px'};
            line-height: 1.85;
            color: #374151;
            font-size: ${isIntro ? '15px' : '14px'};
            ${isIntro ? 'font-style: italic; color: #4b5563;' : ''}
            padding: 0;
            text-align: left;
          ">
            ${trimmed}
          </p>
        `;
      }
    });
  });
  
  // Add disclaimer/note section if present
  const disclaimerMatch = text.match(/(?:Disclaimer|Important\s+Note|Note:)[^\n]*\n([^\n]+(?:\n[^\n]+)*)/i);
  if (disclaimerMatch) {
    formatted += `
      <div style="
        margin-top: 32px;
        padding: 18px;
        background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
        border-left: 4px solid #f59e0b;
        border-radius: 8px;
        box-shadow: 0 2px 4px rgba(245, 158, 11, 0.1);
      ">
        <div style="
          display: flex;
          align-items: flex-start;
          gap: 10px;
        ">
          <span style="font-size: 20px; flex-shrink: 0;">⚠️</span>
          <div style="flex: 1;">
            <p style="
              margin: 0;
              font-size: 13px;
              line-height: 1.7;
              color: #78350f;
            ">
              <strong style="color: #92400e; font-size: 14px;">Disclaimer:</strong><br>
              ${disclaimerMatch[1].trim().replace(/\n/g, '<br>')}
            </p>
          </div>
        </div>
      </div>
    `;
  }
  
  return formatted || `<p style="line-height: 1.7; color: #374151;">${text}</p>`;
}

// Analyze Data Collection (Visitor Mode) - Privacy Policy or DOM Analysis
async function analyzeDataCollection(results) {
  const explanationEl = document.getElementById('plain-explanation');
  const contentEl = document.getElementById('plain-explanation-content');
  
  if (!explanationEl) {
    console.error('❌ plain-explanation element not found in DOM');
    return;
  }
  
  if (!contentEl) {
    console.error('❌ plain-explanation-content element not found in DOM');
    return;
  }
  
  try {
    contentEl.textContent = 'Analyzing data collection practices...';
    explanationEl.classList.remove('hidden');
  } catch (e) {
    console.error('❌ Error initializing explanation display:', e);
    return;
  }
  
  try {
    console.log('🔍 Starting data collection analysis...');
    console.log('📋 Results object keys:', Object.keys(results));
    console.log('📋 Privacy policy links in results:', results.privacyPolicyLinks);
    console.log('📋 Privacy policy links type:', typeof results.privacyPolicyLinks);
    console.log('📋 Privacy policy links length:', results.privacyPolicyLinks ? results.privacyPolicyLinks.length : 'null/undefined');
    
    const aiService = new AIService();
    let privacyPolicyContent = null;
    let privacyPolicyUrl = null;
    let dataCollectionIndicators = null;
    
    // Try to fetch privacy policy if links found
    const policyLinks = results.privacyPolicyLinks || [];
    console.log('🔍 Checking for privacy policy links...');
    console.log('   Links array:', policyLinks);
    console.log('   Links count:', policyLinks.length);
    
    if (policyLinks.length > 0) {
      console.log(`🔗 Found ${policyLinks.length} privacy policy link(s)`);
      
      // Step 1: Use Prompt API to identify the best privacy policy link
      let selectedPolicyUrl = null;
      
      if (policyLinks.length > 1) {
        console.log('🤖 Using Prompt API to identify the correct privacy policy link...');
        
        const linkAnalysisPrompt = `You are analyzing links found on a website to identify the actual privacy policy page.

Website URL: ${results.url}

Found ${policyLinks.length} potential privacy policy links:
${policyLinks.map((link, idx) => `${idx + 1}. "${link.text}" -> ${link.href}`).join('\n')}

Based on the link text and URL patterns, identify which ONE link is most likely to be the actual privacy policy page.

Consider:
- Links with "Privacy Policy" or "Privacy" in the text are more likely
- URLs containing "/privacy-policy", "/privacy", "/legal/privacy" are typically correct
- Avoid blog posts, contact pages, or other non-policy pages
- Prefer the most direct and standard privacy policy URL

Return ONLY a JSON object with this format:
{
  "selectedIndex": 0,
  "selectedUrl": "https://example.com/privacy-policy",
  "reasoning": "Brief explanation of why this link was selected"
}

If multiple links point to the same URL, pick one and use that URL.`;
        
        try {
          const linkAnalysis = await aiService.prompt(linkAnalysisPrompt);
          console.log('📊 Prompt API link analysis response:', linkAnalysis);
          
          // Parse the JSON response
          const jsonMatch = String(linkAnalysis).match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            try {
              const parsed = JSON.parse(jsonMatch[0]);
              selectedPolicyUrl = parsed.selectedUrl || parsed.selectedURL || null;
              
              if (selectedPolicyUrl) {
                console.log(`✅ Prompt API selected privacy policy URL: ${selectedPolicyUrl}`);
                console.log(`   Reasoning: ${parsed.reasoning || 'Not provided'}`);
              } else {
                console.log('⚠️ Prompt API response missing selectedUrl, will try first link');
              }
            } catch (parseError) {
              console.error('❌ Failed to parse Prompt API response:', parseError);
            }
          }
        } catch (apiError) {
          console.error('❌ Prompt API error for link selection:', apiError);
        }
      }
      
      // Step 2: Determine which URL to fetch
      if (!selectedPolicyUrl) {
        // If no AI selection or only one link, use the first one
        selectedPolicyUrl = policyLinks[0].href || policyLinks[0];
        console.log(`📄 Using first privacy policy link: ${selectedPolicyUrl}`);
      }
      
      // Step 3: Fetch the selected privacy policy
      console.log(`🔗 Attempting to fetch privacy policy from: ${selectedPolicyUrl}`);
      
      // Try each privacy policy link until we successfully fetch content (but prioritize selected one)
      const linksToTry = selectedPolicyUrl ? 
        [{ href: selectedPolicyUrl, text: 'Selected by AI' }, ...policyLinks.filter(l => l.href !== selectedPolicyUrl)] :
        policyLinks;
      
      for (let i = 0; i < linksToTry.length && !privacyPolicyContent; i++) {
        const policyLink = linksToTry[i];
        console.log('📄 Processing link:', policyLink);
        const policyUrl = policyLink.href || policyLink;
        console.log('📄 Policy URL to fetch:', policyUrl);
        
        console.log(`📄 Trying privacy policy link ${i + 1}/${policyLinks.length}: ${policyUrl}`);
        
        try {
          // Try content script approach first (bypasses CORS for same-origin)
          console.log('📥 Attempting to fetch via content script (bypasses CORS)...');
          const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
          
          try {
            const fetchResult = await chrome.scripting.executeScript({
              target: { tabId: tab.id },
              func: fetchPrivacyPolicyContent,
              args: [policyUrl]
            });
            
            if (fetchResult && fetchResult[0] && fetchResult[0].result) {
              const fetched = fetchResult[0].result;
              console.log('📥 Content script returned:', fetched ? `${fetched.length} characters` : 'null/empty');
              if (fetched && fetched.length > 100) {
                privacyPolicyContent = fetched;
                privacyPolicyUrl = policyUrl;
                console.log(`✅ Privacy policy fetched via content script: ${privacyPolicyContent.length} characters`);
                break; // Success! Exit loop
              } else {
                console.log(`⚠️ Content script returned insufficient content (${fetched ? fetched.length : 0} chars)`);
              }
            } else {
              console.log('⚠️ Content script fetch returned no result');
            }
          } catch (scriptError) {
            console.log('⚠️ Content script fetch failed, trying direct fetch:', scriptError.message);
          }
          
          // Fallback: Try direct fetch from popup context (works for same-origin, but may have CORS issues)
          console.log('📥 Attempting direct fetch as fallback...');
          const response = await fetch(policyUrl);
          
          if (response.ok) {
            const html = await response.text();
            console.log(`✅ Successfully fetched privacy policy page via direct fetch (${html.length} bytes)`);
            
            // Parse HTML and extract text content
            const parser = new DOMParser();
            const doc = parser.parseFromString(html, 'text/html');
            
            // Try to find main content area
            const selectors = [
              'article',
              'main',
              '.content',
              '.privacy-content',
              '.privacy-policy',
              '[role="main"]',
              '.main-content',
              '#content',
              'body'
            ];
            
            let extractedText = null;
            for (const selector of selectors) {
              const element = doc.querySelector(selector);
              if (element && element.innerText) {
                const text = element.innerText.trim();
                if (text.length > 100) { // Ensure we have substantial content
                  extractedText = text.substring(0, 15000); // First 15000 chars
                  console.log(`✅ Extracted ${extractedText.length} characters from ${selector}`);
                  break;
                }
              }
            }
            
            // Fallback to body if no main content found
            if (!extractedText && doc.body && doc.body.innerText) {
              const bodyText = doc.body.innerText.trim();
              if (bodyText.length > 100) {
                extractedText = bodyText.substring(0, 15000);
                console.log(`✅ Extracted ${extractedText.length} characters from body`);
              }
            }
            
            if (extractedText && extractedText.length > 100) {
              privacyPolicyContent = extractedText;
              privacyPolicyUrl = policyUrl;
              console.log(`✅ Successfully extracted privacy policy content: ${privacyPolicyContent.length} characters`);
              break; // Success! Exit loop
            } else {
              console.log(`⚠️ Privacy policy page fetched but content too short (${extractedText ? extractedText.length : 0} chars)`);
            }
          } else {
            console.log(`⚠️ Failed to fetch privacy policy: HTTP ${response.status}`);
          }
        } catch (fetchError) {
          console.error(`❌ All fetch methods failed for ${policyUrl}:`, fetchError);
          console.error(`   Error details:`, fetchError.message);
          // Continue to next link
        }
      }
      
      if (!privacyPolicyContent) {
        console.log('⚠️ Tried all privacy policy links but could not fetch content');
      }
    } else {
      console.log('⚠️ No privacy policy links found on current page');
    }
    
    // If no privacy policy content, get DOM indicators
    if (!privacyPolicyContent) {
      console.log('🔍 Analyzing DOM for data collection indicators...');
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      try {
        const fetchResult = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: extractDataCollectionIndicators
        });
        
        if (fetchResult && fetchResult[0] && fetchResult[0].result) {
          dataCollectionIndicators = fetchResult[0].result;
          console.log('✅ DOM indicators extracted:', {
            forms: dataCollectionIndicators.forms?.length || 0,
            cookies: dataCollectionIndicators.cookies,
            analytics: dataCollectionIndicators.analytics?.length || 0,
            social: dataCollectionIndicators.socialMedia?.length || 0
          });
        } else {
          console.log('⚠️ DOM indicator extraction returned no data');
        }
      } catch (e) {
        console.error('❌ Error extracting DOM indicators:', e);
      }
    }
    
    // Build prompt for Prompt API
    let analysisPrompt = '';
    
    if (privacyPolicyContent) {
      // Use more content if available
      const policyText = privacyPolicyContent.length > 12000 ? 
        privacyPolicyContent.substring(0, 12000) : 
        privacyPolicyContent;
      
      analysisPrompt = `You are a privacy expert helping regular users understand what data a website collects in SIMPLE, PLAIN ENGLISH.

CRITICAL: The user is reading the ACTUAL PRIVACY POLICY from the website. Extract and explain the REAL data collection practices described in this policy.

Website URL: ${results.url}
Privacy Policy URL: ${privacyPolicyUrl || 'Unknown'}

PRIVACY POLICY CONTENT:
${policyText}

Analyze this privacy policy and provide a clear, friendly, conversational summary that answers these questions:

1. **What personal information does this site ACTUALLY collect?**
   Be specific: names, emails, phone numbers, addresses, payment info, dates of birth, etc.
   List concrete examples from the policy.

2. **What usage/tracking data does this site collect?**
   Be specific: browsing history, click patterns, device information (IP address, browser type, screen size), location data, cookies, etc.
   Mention any analytics tools or tracking mentioned.

3. **How does this site use the collected data?**
   Explain the purposes: marketing, service improvement, personalization, account management, legal compliance, etc.

4. **Does this site share data with third parties?**
   Yes or no, and with whom: advertisers, analytics companies, business partners, service providers, etc.
   If they sell data, mention that clearly.

5. **Any important privacy rights or concerns?**
   User rights (access, deletion, opt-out), data retention periods, security measures, etc.

IMPORTANT GUIDELINES:
- Use SIMPLE, CONVERSATIONAL language - like explaining to a friend
- NO legal jargon or technical terms without explanation
- Be HONEST and SPECIFIC - cite what's actually in the policy
- If something is vague or unclear, say so explicitly
- Use bullet points or short paragraphs for readability
- Focus on what matters most to users

Format your response as a friendly, easy-to-read explanation (3-4 paragraphs maximum).`;
    } else {
      // Analyze DOM indicators
      const indicatorsText = dataCollectionIndicators ? `
      Forms detected: ${dataCollectionIndicators.forms.length} form(s)
      - Form fields: ${JSON.stringify(dataCollectionIndicators.forms.map(f => f.fields).flat(), null, 2)}
      
      Cookies/Storage: ${dataCollectionIndicators.cookies ? 'Yes' : 'No'}
      
      Analytics tools: ${dataCollectionIndicators.analytics.length > 0 ? dataCollectionIndicators.analytics.join(', ') : 'None detected'}
      
      Social media integrations: ${dataCollectionIndicators.socialMedia.length > 0 ? dataCollectionIndicators.socialMedia.join(', ') : 'None detected'}
      
      Page content preview: ${results.textPreview ? results.textPreview.substring(0, 2000) : 'Not available'}
      ` : 'No indicators available';
      
      analysisPrompt = `You are a privacy expert helping regular users understand what data a website collects.

      Analyze this website's DOM structure and page content to INFER what kind of user data might be collected, even without a privacy policy.
      
      Website URL: ${results.url}
      Content Type: ${results.contentType}
      
      Technical Indicators:
      ${indicatorsText}
      
      Based on the forms, cookies, analytics scripts, and page content, provide a clear, friendly summary (2-3 paragraphs) that answers:
      1. What personal information might this site collect? (inferred from form fields, page context)
      2. What usage/tracking data might be collected? (inferred from analytics, cookies, scripts)
      3. What can you infer about how this data might be used?
      4. Should users be cautious about anything?
      
      Use simple language, be honest that this is inferred analysis (not from a privacy policy), and help users understand potential data collection.`;
    }
    
    // Use Prompt API to analyze
    console.log('═══════════════════════════════════════════════════════════');
    console.log('📤 Calling Prompt API for data collection analysis...');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('📝 Analysis prompt length:', analysisPrompt.length);
    console.log('📝 Analysis prompt preview:', analysisPrompt.substring(0, 500));
    console.log('');
    
    const analysis = await aiService.prompt(analysisPrompt);
    
    console.log('═══════════════════════════════════════════════════════════');
    console.log('✅ Prompt API response received');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('📦 Response type:', typeof analysis);
    console.log('📦 Response length:', analysis ? String(analysis).length : 0);
    console.log('📦 Response preview:', analysis ? String(analysis).substring(0, 300) : 'No response');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('');
    
    // Check if contentEl still exists
    if (!contentEl) {
      console.error('❌ contentEl is null, cannot display analysis results');
      return;
    }
    
    // Clean up the response
    let cleanAnalysis = String(analysis || '');
    
    // Check if this is JSON (fallback response) - if so, it's not the privacy policy explanation
    const jsonMatch = cleanAnalysis.trim().match(/^\{[\s\S]*\}$/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        // If it's the fallback JSON response (has doNotTrainFlag, licenseType, etc.), it's not a privacy explanation
        if (parsed.doNotTrainFlag || parsed.licenseType) {
          console.error('❌ Received fallback JSON response instead of privacy policy explanation');
          console.error('❌ This means the Prompt API might not be working or returned wrong response');
          cleanAnalysis = null; // Mark as invalid
        } else {
          // It's JSON but might contain the explanation in a field
          cleanAnalysis = parsed.summary || parsed.text || parsed.content || parsed.explanation || cleanAnalysis;
        }
      } catch (e) {
        // Not valid JSON, continue
        console.log('📝 Response is not JSON, using as-is');
      }
    } else {
      // Not JSON - might have JSON embedded in text, try to extract text part
      const embeddedJsonMatch = cleanAnalysis.match(/\{[\s\S]*\}/);
      if (embeddedJsonMatch && embeddedJsonMatch[0].includes('doNotTrainFlag')) {
        // This is the fallback response mixed with text, extract the text part before/after JSON
        console.log('⚠️ Response contains fallback JSON, extracting text portion');
        const beforeJson = cleanAnalysis.substring(0, embeddedJsonMatch.index).trim();
        const afterJson = cleanAnalysis.substring(embeddedJsonMatch.index + embeddedJsonMatch[0].length).trim();
        cleanAnalysis = (beforeJson + ' ' + afterJson).trim() || null;
      }
    }
    
    // If we got a good response, display it
    if (cleanAnalysis && cleanAnalysis.length > 50 && !cleanAnalysis.includes('doNotTrainFlag') && !cleanAnalysis.includes('licenseType') && !cleanAnalysis.startsWith('{')) {
      console.log('✅ Valid privacy policy explanation received, length:', cleanAnalysis.length);
      
      // Determine the source label
      let sourceLabel = '';
      console.log('📊 Determining source label - privacyPolicyContent:', !!privacyPolicyContent, 'privacyPolicyUrl:', privacyPolicyUrl);
      if (privacyPolicyContent) {
        sourceLabel = `<span style="font-size: 12px; color: #10b981; margin-left: 8px;">✅ Based on Privacy Policy</span>`;
        if (privacyPolicyUrl) {
          sourceLabel += `<br><small style="font-size: 11px; color: #666; margin-left: 0px;">Source: <a href="${privacyPolicyUrl}" target="_blank" style="color: #667eea;">Privacy Policy Page</a></small>`;
        }
      } else {
        // Check if we tried to find links but failed
        const triedLinks = policyLinks && policyLinks.length > 0;
        if (triedLinks) {
          sourceLabel = `<span style="font-size: 12px; color: #f59e0b; margin-left: 8px;">⚠️ Privacy policy links found but could not be fetched - inferred from website analysis</span>`;
          console.log('⚠️ Privacy policy links were found but content could not be fetched');
        } else {
          sourceLabel = `<span style="font-size: 12px; color: #f59e0b; margin-left: 8px;">⚠️ No privacy policy found - inferred from website analysis</span>`;
          console.log('⚠️ No privacy policy links found on the page');
        }
      }
      
      try {
        // Format the explanation with proper styling for markdown-style content
        const formattedContent = formatPrivacyExplanation(cleanAnalysis);
        
        // Format full privacy policy text nicely
        const formatFullPolicy = (text) => {
          if (!text) return '';
          // Split into paragraphs
          const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);
          return paragraphs.map(para => {
            const trimmed = para.trim();
            // Check if it's a heading (all caps or starts with number)
            if (trimmed.length < 100 && (
              trimmed === trimmed.toUpperCase() && trimmed.length > 10 ||
              /^[A-Z][A-Z\s]{10,}$/.test(trimmed) ||
              /^\d+\.?\s+[A-Z]/.test(trimmed)
            )) {
              return `<h4 style="
                margin-top: 24px;
                margin-bottom: 12px;
                color: #667eea;
                font-size: 16px;
                font-weight: 700;
                padding-bottom: 8px;
                border-bottom: 2px solid #e5e7eb;
              ">${trimmed}</h4>`;
            }
            return `<p style="
              margin-bottom: 16px;
              line-height: 1.8;
              color: #374151;
              font-size: 14px;
              text-align: justify;
            ">${trimmed}</p>`;
          }).join('');
        };
        
        // Create full privacy policy section (if we have it)
        const fullPolicySection = privacyPolicyContent && privacyPolicyContent.length > 200 ? `
          <div style="
            margin-top: 32px;
            background: linear-gradient(135deg, #ffffff 0%, #f8f9ff 100%);
            border-radius: 12px;
            border: 2px solid #e0e7ff;
            overflow: hidden;
            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.08);
          ">
            <div style="
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              padding: 16px 20px;
              display: flex;
              align-items: center;
              justify-content: space-between;
              cursor: pointer;
            " onclick="this.nextElementSibling.style.display = this.nextElementSibling.style.display === 'none' ? 'block' : 'none'; this.querySelector('.toggle-icon').textContent = this.nextElementSibling.style.display === 'none' ? '▼' : '▲';">
              <div style="display: flex; align-items: center; gap: 12px;">
                <span style="font-size: 24px;">📄</span>
                <div>
                  <h3 style="
                    margin: 0;
                    color: white;
                    font-size: 17px;
                    font-weight: 700;
                  ">Full Privacy Policy</h3>
                  <p style="
                    margin: 4px 0 0 0;
                    color: rgba(255, 255, 255, 0.9);
                    font-size: 12px;
                  ">Click to view complete policy text (${(privacyPolicyContent.length / 1000).toFixed(1)}K characters)</p>
                </div>
              </div>
              <span class="toggle-icon" style="
                color: white;
                font-size: 20px;
                font-weight: bold;
              ">▼</span>
            </div>
            <div style="
              display: none;
              padding: 24px;
              max-height: 600px;
              overflow-y: auto;
              background: #ffffff;
            " class="full-policy-content">
              <div style="
                color: #1f2937;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                line-height: 1.8;
              ">
                ${formatFullPolicy(privacyPolicyContent)}
              </div>
            </div>
          </div>
        ` : '';
        
        contentEl.innerHTML = `
          <div style="
            background: #ffffff;
            padding: 24px;
            border-radius: 12px;
            border: 1px solid #e5e7eb;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
          ">
            <div style="margin-bottom: 20px; padding-bottom: 16px; border-bottom: 2px solid #e5e7eb;">
              <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 8px;">
                <span style="font-size: 18px;">📋</span>
                <strong style="color: #667eea; font-size: 15px; font-weight: 600;">Data Collection Summary</strong>
              </div>
              <div style="margin-top: 8px;">
                ${sourceLabel}
              </div>
            </div>
            <div style="
              line-height: 1.9;
              color: #374151;
              font-size: 14px;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            ">
              ${formattedContent}
            </div>
            ${fullPolicySection}
          </div>
        `;
      } catch (e) {
        console.error('❌ Error setting innerHTML:', e);
        contentEl.textContent = cleanAnalysis.substring(0, 500);
      }
    } else {
      // Fallback message - check if we got JSON fallback response
      let fallbackMsg = '';
      let sourceLabel = '';
      
      console.log('⚠️ Analysis response was invalid or too short');
      console.log('   Response was:', cleanAnalysis ? cleanAnalysis.substring(0, 200) : 'null');
      
      if (privacyPolicyContent && privacyPolicyContent.length > 100) {
        // We have privacy policy content but Prompt API didn't return good explanation
        // Extract key information manually from the privacy policy text
        const policyText = privacyPolicyContent.toLowerCase();
        
        // Simple keyword extraction to provide basic info
        const dataTypes = [];
        if (policyText.includes('name') || policyText.includes('email') || policyText.includes('address')) {
          dataTypes.push('Personal information (name, email, address)');
        }
        if (policyText.includes('phone') || policyText.includes('telephone')) {
          dataTypes.push('Phone numbers');
        }
        if (policyText.includes('payment') || policyText.includes('credit card') || policyText.includes('billing')) {
          dataTypes.push('Payment information');
        }
        if (policyText.includes('location') || policyText.includes('gps') || policyText.includes('ip address')) {
          dataTypes.push('Location data');
        }
        if (policyText.includes('cookie') || policyText.includes('tracking')) {
          dataTypes.push('Cookies and tracking data');
        }
        if (policyText.includes('device') || policyText.includes('browser')) {
          dataTypes.push('Device and browser information');
        }
        if (policyText.includes('analytics') || policyText.includes('google analytics') || policyText.includes('tracking')) {
          dataTypes.push('Analytics and usage data');
        }
        
        const thirdPartySharing = policyText.includes('third party') || policyText.includes('share') || policyText.includes('partner');
        
        // Build a simple summary
        let summary = `This website's privacy policy indicates they collect the following information:\n\n`;
        
        if (dataTypes.length > 0) {
          summary += `**Collected Data:**\n${dataTypes.map(d => `• ${d}`).join('\n')}\n\n`;
        } else {
          summary += `**Collected Data:** The privacy policy mentions various types of data collection. \n\n`;
        }
        
        summary += `**Third-Party Sharing:** ${thirdPartySharing ? 'Yes - The policy mentions sharing data with third parties, partners, or service providers.' : 'Not clearly stated in the policy excerpts we analyzed.'}\n\n`;
        
        summary += `**Note:** This is a basic analysis extracted from the privacy policy. For complete details, please review the full privacy policy using the link below.\n\n`;
        
        summary += `The Chrome AI API is not currently available, so this is a simplified extraction. Once AI features are enabled, you'll get a more detailed analysis.`;
        
        fallbackMsg = summary;
        sourceLabel = `<span style="font-size: 12px; color: #10b981; margin-left: 8px;">✅ Privacy Policy Found (Basic Analysis)</span>`;
        if (privacyPolicyUrl) {
          sourceLabel += `<br><small style="font-size: 11px; color: #666; margin-left: 0px;">Source: <a href="${privacyPolicyUrl}" target="_blank" style="color: #667eea;">View Full Privacy Policy</a></small>`;
        }
      } else {
        fallbackMsg = 'No privacy policy found after searching the page and following links. Based on page analysis, this site may collect form data, use cookies, and may include analytics or tracking tools.';
        sourceLabel = `<span style="font-size: 12px; color: #f59e0b; margin-left: 8px;">⚠️ No privacy policy found</span>`;
      }
      
      try {
        // Format full privacy policy text nicely
        const formatFullPolicy = (text) => {
          if (!text) return '';
          const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);
          return paragraphs.map(para => {
            const trimmed = para.trim();
            if (trimmed.length < 100 && (
              trimmed === trimmed.toUpperCase() && trimmed.length > 10 ||
              /^[A-Z][A-Z\s]{10,}$/.test(trimmed) ||
              /^\d+\.?\s+[A-Z]/.test(trimmed)
            )) {
              return `<h4 style="
                margin-top: 24px;
                margin-bottom: 12px;
                color: #667eea;
                font-size: 16px;
                font-weight: 700;
                padding-bottom: 8px;
                border-bottom: 2px solid #e5e7eb;
              ">${trimmed}</h4>`;
            }
            return `<p style="
              margin-bottom: 16px;
              line-height: 1.8;
              color: #374151;
              font-size: 14px;
              text-align: justify;
            ">${trimmed}</p>`;
          }).join('');
        };
        
        // Format the fallback message using the same formatting function
        const formattedMsg = formatPrivacyExplanation(fallbackMsg);
        
        // Create full privacy policy section (if we have it) for fallback too
        const fullPolicySection = privacyPolicyContent && privacyPolicyContent.length > 200 ? `
          <div style="
            margin-top: 32px;
            background: linear-gradient(135deg, #ffffff 0%, #f8f9ff 100%);
            border-radius: 12px;
            border: 2px solid #e0e7ff;
            overflow: hidden;
            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.08);
          ">
            <div style="
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              padding: 16px 20px;
              display: flex;
              align-items: center;
              justify-content: space-between;
              cursor: pointer;
            " onclick="this.nextElementSibling.style.display = this.nextElementSibling.style.display === 'none' ? 'block' : 'none'; this.querySelector('.toggle-icon').textContent = this.nextElementSibling.style.display === 'none' ? '▼' : '▲';">
              <div style="display: flex; align-items: center; gap: 12px;">
                <span style="font-size: 24px;">📄</span>
                <div>
                  <h3 style="
                    margin: 0;
                    color: white;
                    font-size: 17px;
                    font-weight: 700;
                  ">Full Privacy Policy</h3>
                  <p style="
                    margin: 4px 0 0 0;
                    color: rgba(255, 255, 255, 0.9);
                    font-size: 12px;
                  ">Click to view complete policy text (${(privacyPolicyContent.length / 1000).toFixed(1)}K characters)</p>
                </div>
              </div>
              <span class="toggle-icon" style="
                color: white;
                font-size: 20px;
                font-weight: bold;
              ">▼</span>
            </div>
            <div style="
              display: none;
              padding: 24px;
              max-height: 600px;
              overflow-y: auto;
              background: #ffffff;
            " class="full-policy-content">
              <div style="
                color: #1f2937;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                line-height: 1.8;
              ">
                ${formatFullPolicy(privacyPolicyContent)}
              </div>
            </div>
          </div>
        ` : '';
        
        contentEl.innerHTML = `
          <div style="
            background: #ffffff;
            padding: 24px;
            border-radius: 12px;
            border: 1px solid #e5e7eb;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
          ">
            <div style="margin-bottom: 20px; padding-bottom: 16px; border-bottom: 2px solid #e5e7eb;">
              <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 8px;">
                <span style="font-size: 18px;">📋</span>
                <strong style="color: #667eea; font-size: 15px; font-weight: 600;">Data Collection Summary</strong>
              </div>
              <div style="margin-top: 8px;">
                ${sourceLabel}
              </div>
            </div>
            <div style="
              line-height: 1.9;
              color: #374151;
              font-size: 14px;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            ">
              ${formattedMsg}
            </div>
            ${fullPolicySection}
          </div>
        `;
      } catch (e) {
        console.error('❌ Error setting fallback innerHTML:', e);
        contentEl.textContent = fallbackMsg;
      }
    }
    
  } catch (error) {
    console.error('❌ Error analyzing data collection:', error);
    console.error('Error details:', error.message, error.stack);
    
    if (contentEl) {
      contentEl.innerHTML = `
        <p style="color: #c33; margin-bottom: 8px;">Unable to analyze data collection practices.</p>
        <p style="font-size: 12px; color: #666;">Error: ${error.message}</p>
        <p style="font-size: 12px; color: #666; margin-top: 8px;">Please check the browser console (F12) for more details or try again.</p>
      `;
    } else {
      console.error('❌ contentEl is null, cannot display error');
    }
  }
}

// Helper functions to inject into page context
function fetchPrivacyPolicyContent(url) {
  return fetch(url)
    .then(response => response.text())
    .then(html => {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const selectors = ['article', 'main', '.content', '.privacy-content', '[role="main"]', 'body'];
      for (const selector of selectors) {
        const element = doc.querySelector(selector);
        if (element) {
          return element.innerText.substring(0, 10000);
        }
      }
      return doc.body.innerText.substring(0, 10000);
    })
    .catch(() => null);
}

function extractDataCollectionIndicators() {
  const indicators = {
    forms: [],
    cookies: false,
    analytics: [],
    socialMedia: []
  };
  
  // Find forms
  Array.from(document.querySelectorAll('form')).forEach(form => {
    const inputs = Array.from(form.querySelectorAll('input, select, textarea'));
    const fields = inputs.map(input => ({
      type: input.type || input.tagName.toLowerCase(),
      name: input.name || ''
    }));
    if (fields.length > 0) {
      indicators.forms.push({
        action: form.action || '',
        fields: fields
      });
    }
  });
  
  // Check for cookies/storage
  const scriptText = Array.from(document.querySelectorAll('script')).map(s => s.textContent || '').join(' ');
  indicators.cookies = /cookie|localStorage|sessionStorage/i.test(scriptText);
  
  // Detect analytics
  const analyticsPatterns = ['google-analytics', 'gtag', 'analytics', 'facebook pixel', 'mixpanel', 'amplitude'];
  Array.from(document.querySelectorAll('script')).forEach(script => {
    const src = (script.src || '').toLowerCase();
    analyticsPatterns.forEach(pattern => {
      if (src.includes(pattern) && !indicators.analytics.includes(pattern)) {
        indicators.analytics.push(pattern);
      }
    });
  });
  
  // Detect social media
  const socialPatterns = ['facebook', 'twitter', 'linkedin', 'instagram'];
  Array.from(document.querySelectorAll('script, iframe')).forEach(el => {
    const src = (el.src || '').toLowerCase();
    socialPatterns.forEach(platform => {
      if (src.includes(platform) && !indicators.socialMedia.includes(platform)) {
        indicators.socialMedia.push(platform);
      }
    });
  });
  
  return indicators;
}

// Detect Red Flags (Visitor Mode)
async function detectRedFlags(results) {
  const redFlagsEl = document.getElementById('red-flags');
  const contentEl = document.getElementById('red-flags-content');
  
  if (!redFlagsEl || !contentEl) return;
  
  const flags = [];
  let aiPrivacyLicenseFound = false;
  let dataGovernanceProfile = null;
  
  // Store results for privacy risk analysis (so we can use scan data if DOM scrape fails)
  const scanResults = results;
  
  // Check for AI Privacy License - first check main page, then terms of use
  if (!results.hasLicense) {
    console.log('🔍 No license found on main page, checking terms of use...');
    
    // Get terms of use links from scan results
    const termsOfUseLinks = results.termsOfUseLinks || [];
    console.log(`📋 Found ${termsOfUseLinks.length} terms of use links`);
    
    if (termsOfUseLinks.length > 0) {
      // Get active tab to send message to content script
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        // Fetch terms of use content using content script
        const termsContentResponse = await new Promise((resolve) => {
          chrome.tabs.sendMessage(tab.id, {
            action: 'fetchTermsOfUseContent',
            url: termsOfUseLinks[0].href
          }, (response) => {
            if (chrome.runtime.lastError) {
              console.error('Error fetching terms of use:', chrome.runtime.lastError);
              resolve({ content: null, error: chrome.runtime.lastError.message });
            } else {
              resolve(response || { content: null });
            }
          });
        });
        
        const termsContent = termsContentResponse?.content;
        if (termsContent && termsContent.length > 100) {
          console.log(`✅ Fetched terms of use content: ${termsContent.length} chars`);
          
          // Use AI to check for AI Privacy License and extract Data Governance Profile
          try {
            const aiService = new AIService();
            const licenseCheckPrompt = `Analyze the following Terms of Use text and determine:
1. Does it contain an AI Privacy License or AI governance policy?
2. If yes, extract the Data Governance Profile section (including all fields like doNotTrainFlag, licenseType, commercialUse, sensitivityLevel, etc.)

TERMS OF USE TEXT:
${termsContent.substring(0, 15000)}

Return ONLY a JSON object with this structure:
{
  "hasAIPrivacyLicense": true or false,
  "dataGovernanceProfile": {
    "doNotTrainFlag": "value or null",
    "licenseType": "value or null",
    "commercialUse": "value or null",
    "sensitivityLevel": ["value1", "value2"] or null,
    "classificationTier": "value or null",
    "preClearanceForOutput": "value or null",
    "websiteUrl": "value or null",
    ... (any other fields found)
  },
  "foundInSection": "brief description of where it was found (e.g., 'AI Privacy License section', 'Data Governance Profile section')",
  "extractedText": "relevant excerpt from terms containing the license/profile"
}

If no AI Privacy License is found, return:
{
  "hasAIPrivacyLicense": false,
  "dataGovernanceProfile": null,
  "foundInSection": null,
  "extractedText": null
}`;
            
            const aiResponse = await aiService.prompt(licenseCheckPrompt);
            console.log('📦 AI response for terms of use analysis:', aiResponse);
            
            // Parse AI response
            let licenseAnalysis = null;
            try {
              // Try to extract JSON from response
              const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
              if (jsonMatch) {
                licenseAnalysis = JSON.parse(jsonMatch[0]);
              } else {
                licenseAnalysis = JSON.parse(aiResponse);
              }
            } catch (e) {
              console.error('Error parsing AI response:', e);
              // Try to infer from text
              const lowerResponse = String(aiResponse).toLowerCase();
              licenseAnalysis = {
                hasAIPrivacyLicense: lowerResponse.includes('true') || lowerResponse.includes('found') || lowerResponse.includes('yes'),
                dataGovernanceProfile: null,
                foundInSection: null,
                extractedText: null
              };
            }
            
            if (licenseAnalysis && licenseAnalysis.hasAIPrivacyLicense) {
              aiPrivacyLicenseFound = true;
              dataGovernanceProfile = licenseAnalysis.dataGovernanceProfile;
              console.log('✅ AI Privacy License found in terms of use!', dataGovernanceProfile);
            } else {
              console.log('ℹ️ No AI Privacy License found in terms of use');
            }
          } catch (aiError) {
            console.error('❌ Error analyzing terms of use with AI:', aiError);
          }
        }
      } catch (error) {
        console.error('❌ Error checking terms of use:', error);
      }
    }
    
    // Only show "No AI Privacy License Found" if we didn't find it in terms of use
    if (!aiPrivacyLicenseFound) {
      flags.push({
        severity: 'high',
        title: 'No AI Privacy License Found',
        description: 'This website has no visible AI governance policy. Checked main page and terms of use - no AI Privacy License detected. Your data may be used to train AI systems without your knowledge.'
      });
    } else {
      // Show that license was found
      let profileHtml = '';
      if (dataGovernanceProfile) {
        const profileFields = Object.entries(dataGovernanceProfile)
          .filter(([key, value]) => value !== null && value !== '')
          .map(([key, value]) => {
            let displayValue = Array.isArray(value) ? value.join(', ') : String(value);
            return `<strong>${key}:</strong> ${displayValue}`;
          }).join('<br>');
        
        profileHtml = `<div style="margin-top: 12px; padding: 12px; background: #f0f9ff; border-radius: 6px; border: 1px solid #bae6fd;">
          <strong style="color: #0369a1; display: block; margin-bottom: 8px;">📋 Data Governance Profile Found:</strong>
          <div style="font-size: 12px; color: #0c4a6e; line-height: 1.6;">
            ${profileFields}
          </div>
        </div>`;
      }
      
      flags.push({
        severity: 'info',
        title: '✅ AI Privacy License Found',
        description: `AI Privacy License detected in Terms of Use. ${dataGovernanceProfile ? 'Data Governance Profile extracted.' : ''}`,
        profileHtml: profileHtml
      });
    }
  } else {
    // License found on main page
    flags.push({
      severity: 'info',
      title: '✅ AI Privacy License Found',
      description: 'This website has an AI Privacy License on the main page.'
    });
  }
  
  // Add privacy risk analysis using the same API pattern as privacy policy analysis
  try {
    console.log('🔍 === STARTING PRIVACY RISK ANALYSIS ===');
    
    // Use the same AIService pattern as privacy policy analysis
    const aiService = new AIService();
    console.log('✅ AIService created for privacy risk analysis');
    console.log('📊 AIService API available:', aiService.apiAvailable);
    
    // Get DOM data the same way privacy policy does - using scrapeFullDOM
    // First ensure content script is injected (same pattern as scanPage)
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab || !tab.id) {
      console.error('❌ Could not get active tab');
      throw new Error('Could not get active tab for DOM scraping');
    }
    
    console.log('📋 Active tab ID:', tab.id);
    
    // Check if we can access this page
    if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') || 
        tab.url.startsWith('edge://') || tab.url.startsWith('moz-extension://')) {
      throw new Error('Cannot scrape restricted page for privacy risk analysis');
    }
    
    // Try to inject content script if not already loaded (same as scanPage)
    try {
      console.log('📤 Injecting content script for DOM scraping...');
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content/content.js']
      });
      console.log('✅ Content script injected');
    } catch (injectError) {
      // Script might already be injected, or page doesn't allow injection
      console.log('ℹ️ Content script injection note:', injectError.message);
    }
    
    // Wait a bit for script to initialize (same as scanPage)
    await new Promise(resolve => setTimeout(resolve, 200));
    
    console.log('📤 Requesting DOM data from content script...');
    
    // Send message with timeout and retry logic (improved pattern)
    let domData = null;
    let attempts = 0;
    const maxAttempts = 3;
    
    while (!domData && attempts < maxAttempts) {
      attempts++;
      console.log(`🔄 Attempt ${attempts}/${maxAttempts} to get DOM data...`);
      
      try {
        domData = await new Promise((resolve, reject) => {
          // Set a timeout for the message
          const timeout = setTimeout(() => {
            reject(new Error('Timeout waiting for DOM scraping response'));
          }, 10000); // 10 second timeout
          
          chrome.tabs.sendMessage(tab.id, { action: 'scrapeFullDOM' }, (response) => {
            clearTimeout(timeout);
            
            if (chrome.runtime.lastError) {
              const errorMsg = chrome.runtime.lastError.message;
              console.error(`❌ Attempt ${attempts} failed:`, errorMsg);
              
              // If it's a port closed error and we have retries left, don't reject yet
              if (errorMsg.includes('port closed') && attempts < maxAttempts) {
                resolve(null); // Return null to trigger retry
              } else {
                reject(new Error(errorMsg));
              }
            } else {
              console.log(`✅ DOM data received on attempt ${attempts}:`, response ? 'Data present' : 'No data');
              if (response) {
                console.log('📊 DOM data keys:', Object.keys(response));
                console.log('📊 Forms count:', response.forms?.length || 0);
                console.log('📊 Inputs count:', response.inputs?.length || 0);
                console.log('📊 Tracking services:', response.tracking?.length || 0);
                console.log('📊 Text length:', response.allText?.length || 0);
              }
              resolve(response);
            }
          });
        });
        
        // If we got data, break the loop
        if (domData) {
          break;
        }
        
        // If we got null and have retries left, re-inject script and wait
        if (attempts < maxAttempts) {
          console.log(`🔄 Re-injecting content script before retry ${attempts + 1}...`);
          try {
            await chrome.scripting.executeScript({
              target: { tabId: tab.id },
              files: ['content/content.js']
            });
            console.log('✅ Content script re-injected');
          } catch (injectError) {
            console.log('ℹ️ Re-injection note:', injectError.message);
          }
          // Wait longer on retries
          await new Promise(resolve => setTimeout(resolve, 500 * attempts));
        }
        
      } catch (error) {
        console.error(`❌ Attempt ${attempts} error:`, error.message);
        if (attempts >= maxAttempts) {
          throw error;
        }
        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, 500 * attempts));
      }
    }
    
    // If DOM scraping failed, try direct injection approach
    if (!domData || domData.error) {
      console.warn('⚠️ DOM scraping via message failed, trying direct injection...');
      console.warn('   Error:', domData?.error || 'DOM data is null or empty');
      
      try {
        // Try direct injection approach (like injectAndScan)
        const injectionResults = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => {
            // Copy scrapeFullDOM function inline for direct injection
            try {
              if (!document || !document.body) {
                return { error: 'Cannot access document.body', url: window.location.href };
              }
              
              const comprehensiveData = {
                url: window.location.href,
                domain: window.location.origin,
                title: document.title || '',
                allText: (document.body?.innerText || '').substring(0, 5000),
                forms: Array.from(document.querySelectorAll('form')).slice(0, 10).map(form => ({
                  action: form.action || '',
                  method: form.method || 'get',
                  inputs: Array.from(form.querySelectorAll('input, select, textarea')).map(input => ({
                    type: input.type || input.tagName.toLowerCase(),
                    name: input.name || '',
                    id: input.id || ''
                  }))
                })),
                inputs: Array.from(document.querySelectorAll('input, select, textarea')).slice(0, 30).map(input => ({
                  type: input.type || input.tagName.toLowerCase(),
                  name: input.name || '',
                  id: input.id || ''
                })),
                tracking: [],
                thirdPartyServices: []
              };
              
              // Simple tracking detection
              const scripts = Array.from(document.querySelectorAll('script[src]'));
              const scriptSources = scripts.map(s => s.src.toLowerCase());
              if (scriptSources.some(s => s.includes('google-analytics') || s.includes('gtag'))) {
                comprehensiveData.tracking.push('Google Analytics');
              }
              if (scriptSources.some(s => s.includes('facebook.net') || s.includes('fbq'))) {
                comprehensiveData.tracking.push('Facebook Pixel');
              }
              comprehensiveData.thirdPartyServices = comprehensiveData.tracking;
              
              return comprehensiveData;
            } catch (e) {
              return { error: e.message, url: window.location.href };
            }
          }
        });
        
        if (injectionResults && injectionResults[0] && injectionResults[0].result) {
          domData = injectionResults[0].result;
          console.log('✅ Got DOM data via direct injection');
        } else {
          throw new Error('Direct injection also failed');
        }
      } catch (injectError) {
        console.error('❌ Direct injection failed:', injectError);
        
        // Final fallback: use scan results data
        if (scanResults && scanResults.textPreview) {
          console.log('✅ Using scan results data as final fallback');
          domData = {
            url: scanResults.url || 'Unknown',
            title: 'Unknown',
            allText: scanResults.textPreview || '',
            forms: [],
            inputs: [],
            tracking: [],
            thirdPartyServices: [],
            error: null
          };
        } else {
          throw new Error(`Could not get DOM data: ${injectError.message}`);
        }
      }
    }
    
    // Build prompt similar to privacy policy analysis pattern
    const formsData = domData.forms || [];
    const inputsData = domData.inputs || [];
    const trackingData = domData.tracking || [];
    const thirdPartyData = domData.thirdPartyServices || [];
    const textData = domData.allText || '';
    
    console.log('📊 Data summary for privacy risk analysis:', {
      forms: formsData.length,
      inputs: inputsData.length,
      tracking: trackingData.length,
      thirdParty: thirdPartyData.length,
      textLength: textData.length
    });
    
    // Use the same prompt API pattern as privacy policy - simple, clear, structured
    // Make the prompt more explicit about returning specific, detailed risks
    const privacyRiskPrompt = `You are a privacy expert. Analyze the website data below and identify SPECIFIC, DETAILED privacy risks. DO NOT return generic or vague risks - analyze the actual data provided and identify concrete issues.

WEBSITE DATA:
URL: ${domData.url || scanResults?.url || 'Unknown'}
Title: ${domData.title || 'Unknown'}

FORMS DETECTED: ${formsData.length} forms
${formsData.length > 0 ? JSON.stringify(formsData.slice(0, 10)).substring(0, 1500) : 'No forms found'}

INPUT FIELDS DETECTED: ${inputsData.length} inputs
${inputsData.length > 0 ? JSON.stringify(inputsData.slice(0, 30)).substring(0, 1500) : 'No input fields found'}

TRACKING SERVICES: ${trackingData.length > 0 ? trackingData.join(', ') : 'None detected'}

THIRD-PARTY SERVICES: ${thirdPartyData.length > 0 ? thirdPartyData.join(', ') : 'None detected'}

PAGE CONTENT:
${textData.length > 0 ? textData.substring(0, 2500) : 'No content available'}

TASK: Based on the ACTUAL DATA above, identify SPECIFIC privacy risks. For each risk, provide:
- A SPECIFIC title describing what was found (e.g., "Personal Email Collection Without Consent", "Third-Party Tracking via Google Analytics", "Missing Privacy Policy for Form Submissions")
- A DETAILED description explaining the specific issue found in the data
- The severity level based on what was actually detected
- A recommendation specific to that risk

CRITICAL JSON FORMAT REQUIREMENTS:
1. Return ONLY valid JSON - no markdown code blocks, no explanations before/after
2. The "risks" array MUST contain at least 2-5 specific risk items based on what you found in the data
3. Each risk MUST have specific, detailed information - NOT generic descriptions
4. Example of a GOOD risk:
   {
     "severity": "high",
     "category": "data-collection",
     "title": "Email and Name Collection via Contact Form Without Privacy Policy Link",
     "description": "The website contains a contact form that collects email addresses and names, but no privacy policy was found to explain how this data is used or stored.",
     "recommendation": "Review the website's privacy policy or contact them to understand how your personal information will be used before submitting the form."
   }

REQUIRED JSON STRUCTURE:
{
  "risks": [
    {
      "severity": "high" or "medium" or "low",
      "category": "data-collection" or "tracking" or "third-party-sharing" or "security" or "consent" or "retention" or "other",
      "title": "Specific risk title (e.g., 'Personal Data Collection Without Clear Privacy Policy')",
      "description": "Detailed 2-3 sentence explanation of the specific risk found in the data",
      "recommendation": "Specific recommendation for users about this risk"
    },
    ... (at least 2-5 more specific risks)
  ],
  "riskScore": number between 0-100,
  "summary": "2-3 sentence overall assessment"
}

IMPORTANT:
- Base risks on ACTUAL data found (forms, inputs, tracking services, etc.)
- If forms are found, identify what data they collect and if privacy policy exists
- If tracking services are found, identify the specific privacy implications
- If no forms/tracking found, mention lack of transparency as a risk
- Always return 2-5 specific risks, not generic ones

Return ONLY the JSON object now:`;
    
    console.log('📤 Sending privacy risk prompt to AI (using same API as privacy policy)...');
    console.log('📏 Prompt length:', privacyRiskPrompt.length);
    
    // Use the exact same API call pattern as privacy policy analysis
    // Explicitly set outputLanguage to 'en' to avoid warnings
    const riskAnalysisResponse = await aiService.prompt(privacyRiskPrompt, { outputLanguage: 'en' });
    
    console.log('✅ Privacy risk analysis response received');
    console.log('📦 Response type:', typeof riskAnalysisResponse);
    console.log('📦 Response length:', String(riskAnalysisResponse).length);
    console.log('📦 Response preview:', String(riskAnalysisResponse).substring(0, 500));
    
    // Parse response using the same pattern as privacy policy analysis
    let riskAnalysis = null;
    try {
      // Clean response - remove markdown code blocks (same as privacy policy parsing)
      let cleanResponse = String(riskAnalysisResponse).trim();
      console.log('🧹 Original response length:', cleanResponse.length);
      console.log('🧹 Original response preview:', cleanResponse.substring(0, 500));
      
      // Handle markdown code blocks - more aggressive cleaning
      // First, try multiple patterns to extract JSON from markdown
      
      // Pattern 1: ```json ... ``` (standard markdown) - non-greedy match
      let jsonBlockMatch = cleanResponse.match(/```json\s*([\s\S]*?)```/i);
      if (jsonBlockMatch && jsonBlockMatch[1] && jsonBlockMatch[1].trim().length > 10) {
        console.log('📦 Found JSON in markdown code block (pattern 1)');
        cleanResponse = jsonBlockMatch[1].trim();
      } else {
        // Pattern 2: ``` ... ``` (generic code block) - non-greedy match
        jsonBlockMatch = cleanResponse.match(/```\s*([\s\S]*?)```/);
        if (jsonBlockMatch && jsonBlockMatch[1] && jsonBlockMatch[1].trim().length > 10) {
          console.log('📦 Found JSON in generic code block (pattern 2)');
          cleanResponse = jsonBlockMatch[1].trim();
        } else {
          // Pattern 3: ```json at start, but closing ``` might be missing, truncated, or on new line
          // First check if response starts with ```json
          if (cleanResponse.match(/^```json\s*/i)) {
            console.log('📦 Response starts with ```json, extracting content...');
            // Remove the opening ```json marker
            cleanResponse = cleanResponse.replace(/^```json\s*/i, '');
            cleanResponse = cleanResponse.replace(/^```\s*/, '');
            
            // Try to find and remove closing ``` (might be at end or on new line)
            // Remove ``` at the end first
            cleanResponse = cleanResponse.replace(/\s*```\s*$/m, '');
            cleanResponse = cleanResponse.replace(/\s*```$/m, '');
            
            // If there's still ``` somewhere in the middle, find the JSON between them
            const closingMarker = cleanResponse.indexOf('```');
            if (closingMarker > 0) {
              console.log('📦 Found closing ``` marker, extracting content before it');
              cleanResponse = cleanResponse.substring(0, closingMarker).trim();
            }
            
            // Look for first { to find where JSON actually starts (in case there's text before it)
            const jsonStart = cleanResponse.search(/\{/);
            if (jsonStart > 0 && jsonStart < 50) {
              // If JSON starts soon after beginning, there might be a prefix to remove
              console.log('📦 JSON starts after prefix, extracting from {');
              cleanResponse = cleanResponse.substring(jsonStart);
            } else if (jsonStart === 0) {
              // JSON starts immediately, good
              console.log('📦 JSON starts immediately');
            } else if (jsonStart === -1) {
              // No { found, this is a problem
              console.warn('⚠️ No opening brace found after removing markdown');
            }
          } else {
            // No ```json at start, but might have generic ```
            cleanResponse = cleanResponse.replace(/^```\s*/, '');
            cleanResponse = cleanResponse.replace(/\s*```\s*$/m, '');
            cleanResponse = cleanResponse.trim();
          }
        }
      }
      
      // Additional cleanup: remove any remaining markdown fragments
      // Do this multiple times to catch edge cases
      let previousLength = cleanResponse.length;
      for (let i = 0; i < 3; i++) {
        cleanResponse = cleanResponse.replace(/^```json\s*/i, '');
        cleanResponse = cleanResponse.replace(/^```\s*/, '');
        cleanResponse = cleanResponse.replace(/\s*```\s*$/m, '');
        cleanResponse = cleanResponse.replace(/\s*```$/m, '');
        cleanResponse = cleanResponse.trim();
        
        // Stop if no more changes
        if (cleanResponse.length === previousLength) break;
        previousLength = cleanResponse.length;
      }
      
      // Final check: if still has markdown markers at start, find first {
      if (cleanResponse.match(/^```/)) {
        console.log('⚠️ Still has markdown markers, finding JSON start...');
        const jsonStart = cleanResponse.search(/\{/);
        if (jsonStart > 0) {
          cleanResponse = cleanResponse.substring(jsonStart);
          console.log('✅ Extracted JSON from after markdown markers');
        }
      }
      
      // Remove common prefixes (more comprehensive)
      const prefixPatterns = [
        /^(Answer|Response|Result|Here|Analysis|JSON|The following is|Here is|Here's|Output|Return|This is|As requested):\s*/i,
        /^Sure[.,]\s*/i,
        /^(Okay|OK)[.,]\s*/i,
        /^Here['']s\s*(the\s+)?(JSON|result|analysis|response):\s*/i
      ];
      prefixPatterns.forEach(pattern => {
        cleanResponse = cleanResponse.replace(pattern, '').trim();
      });
      
      // Find the JSON object - properly handle nested braces
      const firstBrace = cleanResponse.indexOf('{');
      let lastBrace = -1;
      
      if (firstBrace >= 0) {
        // Track brace depth to find the matching closing brace
        let braceDepth = 0;
        for (let i = firstBrace; i < cleanResponse.length; i++) {
          if (cleanResponse[i] === '{') braceDepth++;
          if (cleanResponse[i] === '}') {
            braceDepth--;
            if (braceDepth === 0) {
              // Found matching closing brace
              lastBrace = i;
              break;
            }
          }
        }
      }
      
      if (firstBrace >= 0 && lastBrace > firstBrace) {
        // Extract just the JSON part
        cleanResponse = cleanResponse.substring(firstBrace, lastBrace + 1);
        console.log('🧹 Extracted JSON section, length:', cleanResponse.length);
      } else {
        console.warn('⚠️ Could not find complete JSON braces in response');
        console.warn('   First brace:', firstBrace);
        console.warn('   Last brace:', lastBrace);
        
        // Fallback: try to find JSON-like structure even if braces are malformed
        const fallbackMatch = cleanResponse.match(/\{[\s\S]{50,}/);
        if (fallbackMatch) {
          const potentialJson = cleanResponse.substring(cleanResponse.indexOf('{'));
          let depth = 0;
          let endPos = -1;
          // Try to find matching closing brace
          for (let i = 0; i < potentialJson.length && i < 50000; i++) {
            if (potentialJson[i] === '{') depth++;
            if (potentialJson[i] === '}') {
              depth--;
              if (depth === 0) {
                endPos = i;
                break;
              }
            }
          }
          if (endPos > 0) {
            cleanResponse = potentialJson.substring(0, endPos + 1);
            console.log('✅ Found JSON using fallback method');
          } else {
            throw new Error('No valid JSON object found in response');
          }
        } else {
          throw new Error('No JSON object found in response');
        }
      }
      
      console.log('🧹 Cleaned response preview:', cleanResponse.substring(0, 500));
      console.log('🧹 Cleaned response last 200 chars:', cleanResponse.substring(Math.max(0, cleanResponse.length - 200)));
      
      // Try to parse the JSON
      try {
        riskAnalysis = JSON.parse(cleanResponse);
        console.log('✅ Successfully parsed JSON');
      } catch (parseError) {
        console.error('❌ JSON parse error:', parseError.message);
        console.error('❌ Error at position:', parseError.message.match(/position (\d+)/));
        
        // Try to fix common JSON issues
        let fixedJson = cleanResponse;
        
        console.log('🔧 Attempting to fix JSON issues...');
        console.log('🔧 Original JSON preview:', fixedJson.substring(0, 300));
        console.log('🔧 JSON around error position (1100):', fixedJson.substring(Math.max(0, 1050), Math.min(fixedJson.length, 1150)));
        
        // CRITICAL: Fix unescaped quotes within string values
        // Use a state machine approach to properly escape quotes inside strings
        function escapeQuotesInStrings(jsonStr) {
          let result = '';
          let inString = false;
          let escapeNext = false;
          
          for (let i = 0; i < jsonStr.length; i++) {
            const char = jsonStr[i];
            const nextChar = i < jsonStr.length - 1 ? jsonStr[i + 1] : '';
            const prevChar = i > 0 ? jsonStr[i - 1] : '';
            
            if (escapeNext) {
              result += char;
              escapeNext = false;
              continue;
            }
            
            if (char === '\\') {
              result += char;
              escapeNext = true;
              continue;
            }
            
            if (char === '"') {
              if (inString) {
                // We're inside a string - check if this quote closes the string
                // Look ahead for context: whitespace followed by : , } ] or end of string
                const lookahead = jsonStr.substring(i + 1).match(/^\s*([:,}\]]|$)/);
                if (lookahead) {
                  // This closes the string
                  result += char;
                  inString = false;
                } else {
                  // This is an unescaped quote inside a string - escape it
                  result += '\\"';
                }
              } else {
                // Check if this starts a string (not part of a key or value)
                // Look backward to see if we're after : or ,
                const lookbehind = jsonStr.substring(0, i).match(/([:,]\s*)"$/);
                if (lookbehind) {
                  // This starts a string value
                  result += char;
                  inString = true;
                } else {
                  // Might be a key name or other quote
                  result += char;
                  // Try to detect if it's a key (followed by :)
                  const lookahead = jsonStr.substring(i + 1).match(/^\s*:/);
                  if (!lookahead) {
                    // If not a key, might be starting a string
                    inString = true;
                  }
                }
              }
            } else {
              result += char;
            }
          }
          
          return result;
        }
        
        // Apply quote escaping
        console.log('🔧 Escaping quotes in strings...');
        fixedJson = escapeQuotesInStrings(fixedJson);
        
        // Remove trailing commas before } or ]
        fixedJson = fixedJson.replace(/,(\s*[}\]])/g, '$1');
        
        // Fix unquoted keys (but be careful not to break quoted ones)
        // Only fix keys that are clearly unquoted (surrounded by { or , and : with no quotes)
        fixedJson = fixedJson.replace(/([{,]\s*)("[^"]+"\s*:\s*[^,}\]]+,|[^",{\[]+:\s*)/g, (match, prefix, rest) => {
          // Don't modify if already quoted
          if (rest.trim().startsWith('"')) return match;
          // Fix unquoted keys in the key:value pattern
          return match.replace(/([{,]\s*)(\w+)(\s*:)/g, '$1"$2"$3');
        });
        
        // Remove any remaining markdown artifacts
        fixedJson = fixedJson.replace(/```json\s*/gi, '');
        fixedJson = fixedJson.replace(/```\s*/g, '');
        
        console.log('🔧 Fixed JSON preview:', fixedJson.substring(0, 300));
        console.log('🔧 Fixed JSON around error position:', fixedJson.substring(Math.max(0, 1050), Math.min(fixedJson.length, 1150)));
        
        // Try parsing again
        try {
          riskAnalysis = JSON.parse(fixedJson);
          console.log('✅ Successfully parsed fixed JSON');
        } catch (fixError) {
          console.error('❌ Fixed JSON also failed:', fixError.message);
          console.error('❌ Fix error at position:', fixError.message.match(/position (\d+)/));
          
          // Try one more aggressive fix - remove everything outside the main JSON structure
          const jsonStart = fixedJson.indexOf('{');
          const jsonEnd = fixedJson.lastIndexOf('}');
          if (jsonStart >= 0 && jsonEnd > jsonStart) {
            const isolatedJson = fixedJson.substring(jsonStart, jsonEnd + 1);
            // Remove trailing commas one more time
            let finalJson = isolatedJson.replace(/,(\s*[}\]])/g, '$1');
            
            // Last resort: Fix unescaped quotes in specific string fields
            // This handles cases where quotes in description/title/recommendation fields break JSON
            finalJson = finalJson.replace(/"description"\s*:\s*"([^"]*)"([,}])/g, (match, content, ending) => {
              // Check if content has unescaped quotes
              if (content.includes('"') && !content.includes('\\"')) {
                const escapedContent = content.replace(/"/g, '\\"');
                return `"description": "${escapedContent}"${ending}`;
              }
              return match;
            });
            
            finalJson = finalJson.replace(/"title"\s*:\s*"([^"]*)"([,}])/g, (match, content, ending) => {
              if (content.includes('"') && !content.includes('\\"')) {
                const escapedContent = content.replace(/"/g, '\\"');
                return `"title": "${escapedContent}"${ending}`;
              }
              return match;
            });
            
            finalJson = finalJson.replace(/"recommendation"\s*:\s*"([^"]*)"([,}])/g, (match, content, ending) => {
              if (content.includes('"') && !content.includes('\\"')) {
                const escapedContent = content.replace(/"/g, '\\"');
                return `"recommendation": "${escapedContent}"${ending}`;
              }
              return match;
            });
            
            finalJson = finalJson.replace(/"summary"\s*:\s*"([^"]*)"([,}])/g, (match, content, ending) => {
              if (content.includes('"') && !content.includes('\\"')) {
                const escapedContent = content.replace(/"/g, '\\"');
                return `"summary": "${escapedContent}"${ending}`;
              }
              return match;
            });
            
            try {
              riskAnalysis = JSON.parse(finalJson);
              console.log('✅ Successfully parsed after isolating and repairing JSON');
            } catch (finalError) {
              console.error('❌ Final JSON parse also failed:', finalError.message);
              console.error('❌ Final error at position:', finalError.message.match(/position (\d+)/));
              
              // Ultra last resort: Try to extract just the risks array if the full object fails
              try {
                const risksMatch = finalJson.match(/"risks"\s*:\s*\[([\s\S]*?)\]/);
                if (risksMatch) {
                  // Try to parse just the risks array and reconstruct the object
                  const risksArrayStr = '[' + risksMatch[1] + ']';
                  const risksArray = JSON.parse(risksArrayStr);
                  
                  // Extract risk score and summary if available
                  const scoreMatch = finalJson.match(/"riskScore"\s*:\s*(\d+)/);
                  const summaryMatch = finalJson.match(/"summary"\s*:\s*"([^"]*)"/);
                  
                  riskAnalysis = {
                    risks: risksArray,
                    riskScore: scoreMatch ? parseInt(scoreMatch[1]) : 50,
                    summary: summaryMatch ? summaryMatch[1] : 'Privacy risks identified from website analysis.'
                  };
                  
                  console.log('✅ Successfully extracted risks array and reconstructed object');
                } else {
                  throw finalError;
                }
              } catch (ultraError) {
                console.error('❌ Ultra last resort also failed');
                throw parseError; // Throw original error
              }
            }
          } else {
            throw parseError; // Throw original error
          }
        }
      }
      
      console.log('📊 Parsed risk analysis object:', riskAnalysis);
      console.log('📊 Type of risks:', typeof riskAnalysis.risks);
      console.log('📊 Is risks an array?', Array.isArray(riskAnalysis.risks));
      console.log('📊 Number of risks:', riskAnalysis?.risks?.length || 0);
      console.log('📊 Risk score:', riskAnalysis?.riskScore);
      
      // Validate the structure
      if (!riskAnalysis) {
        throw new Error('Parsed response is null or undefined');
      }
      
      if (!riskAnalysis.risks) {
        console.error('⚠️ Parsed object but no risks property:', Object.keys(riskAnalysis));
        throw new Error('Parsed response does not contain risks property');
      }
      
      if (!Array.isArray(riskAnalysis.risks)) {
        console.error('⚠️ Parsed object but risks is not an array:', typeof riskAnalysis.risks, riskAnalysis.risks);
        // Try to convert to array if it's an object
        if (typeof riskAnalysis.risks === 'object') {
          riskAnalysis.risks = [riskAnalysis.risks];
          console.log('✅ Converted risks object to array');
        } else {
          throw new Error('Parsed response does not contain risks array');
        }
      }
      
      if (riskAnalysis.risks.length === 0) {
        console.warn('⚠️ Risks array is empty after parsing');
      }
      
      // Validate each risk object
      riskAnalysis.risks = riskAnalysis.risks.filter((risk, index) => {
        if (!risk || typeof risk !== 'object') {
          console.warn(`⚠️ Filtering out invalid risk ${index + 1}:`, risk);
          return false;
        }
        return true;
      });
      
      console.log(`✅ Validated ${riskAnalysis.risks.length} risk(s) after filtering`);
      
    } catch (parseError) {
      console.error('❌ Error parsing risk analysis JSON:', parseError);
      console.error('❌ Error details:', parseError.message);
      console.error('❌ Error stack:', parseError.stack);
      console.error('❌ Raw response length:', String(riskAnalysisResponse).length);
      console.error('❌ Raw response full:', riskAnalysisResponse);
      
      // Try one more time with even more aggressive cleaning
      let responseText = String(riskAnalysisResponse);
      console.log('🔍 Attempting aggressive JSON extraction...');
      
      // Try to find JSON between braces, even if wrapped in markdown
      const braceMatch = responseText.match(/\{[\s\S]{100,}\}/);
      if (braceMatch && braceMatch[0]) {
        console.log('📦 Found large JSON-like block, trying to parse...');
        try {
          let aggressiveClean = braceMatch[0];
          // Remove any markdown inside
          aggressiveClean = aggressiveClean.replace(/```json\s*/gi, '').replace(/```\s*/g, '');
          // Remove trailing commas
          aggressiveClean = aggressiveClean.replace(/,(\s*[}\]])/g, '$1');
          riskAnalysis = JSON.parse(aggressiveClean);
          console.log('✅ Successfully parsed with aggressive extraction');
        } catch (aggressiveError) {
          console.error('❌ Aggressive extraction also failed:', aggressiveError.message);
          console.error('❌ Attempted to parse:', braceMatch[0].substring(0, 500));
        }
      }
      
      // If still failed, try to manually extract risk information from the text
      if (!riskAnalysis) {
        console.log('🔍 Attempting to extract risks from text response...');
        
        // Try to find risk items in the text
        const riskPatterns = [
          /(?:risk|vulnerability|concern|issue)[:\-]\s*([^.\n]+)/gi,
          /(?:severity|level)[:\-]\s*(high|medium|low)/gi,
          /(?:category|type)[:\-]\s*([^,\n]+)/gi
        ];
        
        // Check if response contains structured data that we can extract
        const hasStructuredData = responseText.includes('"risks"') || 
                                   responseText.includes("'risks'") ||
                                   responseText.includes('riskScore') ||
                                   responseText.includes('risk score');
        
        if (hasStructuredData) {
          console.log('🔍 Found structured data markers, trying alternative parsing...');
          // Try to fix common JSON issues
          let fixedJson = responseText
            .replace(/,\s*}/g, '}')  // Remove trailing commas
            .replace(/,\s*]/g, ']')  // Remove trailing commas in arrays
            .replace(/(\w+):/g, '"$1":')  // Quote keys
            .replace(/:\s*([^",\[\]{}]+)([,}\]])/g, ': "$1"$2');  // Quote string values
          
          try {
            const jsonMatch = fixedJson.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              riskAnalysis = JSON.parse(jsonMatch[0]);
              console.log('✅ Parsed using fixed JSON');
            }
          } catch (fixError) {
            console.error('❌ Fixed JSON also failed:', fixError);
          }
        }
        
        // If still no luck, create a more detailed fallback by parsing the text
        if (!riskAnalysis || !riskAnalysis.risks || riskAnalysis.risks.length === 0) {
          console.log('⚠️ Creating detailed fallback risk analysis from text...');
          
          // Try to extract actual risk information from the response text
          const extractedRisks = [];
          
          // Look for numbered lists or bullet points with risk descriptions
          const numberedRisks = responseText.match(/(?:^|\n)\s*\d+[\.\)]\s*([^\n]+)/g);
          const bulletRisks = responseText.match(/(?:^|\n)\s*[•\-\*]\s*([^\n]+)/g);
          const riskLines = numberedRisks || bulletRisks || [];
          
          riskLines.forEach((line, index) => {
            const riskText = line.replace(/^\s*\d+[\.\)]\s*/, '').replace(/^\s*[•\-\*]\s*/, '').trim();
            if (riskText.length > 20 && riskText.length < 200) {
              extractedRisks.push({
                severity: riskText.toLowerCase().includes('high') || riskText.toLowerCase().includes('critical') ? 'high' :
                         riskText.toLowerCase().includes('medium') ? 'medium' : 'low',
                category: riskText.toLowerCase().includes('tracking') ? 'tracking' :
                         riskText.toLowerCase().includes('data') ? 'data-collection' :
                         riskText.toLowerCase().includes('third') ? 'third-party-sharing' : 'other',
                title: riskText.substring(0, 60),
                description: riskText,
                recommendation: 'Review this risk and take appropriate action.'
              });
            }
          });
          
          if (extractedRisks.length > 0) {
            console.log(`✅ Extracted ${extractedRisks.length} risks from text`);
            riskAnalysis = {
              risks: extractedRisks,
              riskScore: extractedRisks.length * 15, // Rough estimate
              summary: 'Privacy risks extracted from analysis response.'
            };
          } else {
            // Final fallback - but make it clear this is a parsing issue
            throw new Error(`Could not parse AI response. Response preview: ${responseText.substring(0, 200)}...`);
          }
        }
      }
    }
    
    // Add risks to flags (same pattern as other flags)
    if (riskAnalysis && riskAnalysis.risks && Array.isArray(riskAnalysis.risks) && riskAnalysis.risks.length > 0) {
      console.log(`✅ Adding ${riskAnalysis.risks.length} privacy risks to flags`);
      
      riskAnalysis.risks.forEach((risk, index) => {
        // Validate risk object
        if (!risk || typeof risk !== 'object') {
          console.warn(`⚠️ Risk ${index + 1} is invalid:`, risk);
          return;
        }
        
        // Ensure we have at least a title or description
        const riskTitle = risk.title || `Risk ${index + 1}`;
        const riskDescription = risk.description || 'Privacy risk detected on this website.';
        const riskSeverity = risk.severity || 'medium';
        const riskCategory = risk.category || 'other';
        
        console.log(`📌 Risk ${index + 1}:`, riskTitle, `(${riskSeverity})`);
        console.log(`   Description:`, riskDescription.substring(0, 100));
        
        flags.push({
          severity: riskSeverity,
          title: `Privacy Risk: ${riskTitle}`,
          description: riskDescription + (risk.recommendation ? ` Recommendation: ${risk.recommendation}` : ''),
          category: riskCategory
        });
      });
      
      // Add summary with risk score (at the end, so risks show first)
      if (riskAnalysis.riskScore !== undefined || riskAnalysis.summary) {
        const riskScore = riskAnalysis.riskScore !== undefined ? riskAnalysis.riskScore : 
                         riskAnalysis.risks.length > 0 ? riskAnalysis.risks.length * 20 : 50;
        flags.push({
          severity: riskScore > 70 ? 'high' : riskScore > 40 ? 'medium' : 'low',
          title: `Privacy Risk Score: ${riskScore}/100`,
          description: riskAnalysis.summary || `Overall privacy risk assessment: ${riskScore > 70 ? 'High risk' : riskScore > 40 ? 'Moderate risk' : 'Low risk'}. ${riskAnalysis.risks.length} risk${riskAnalysis.risks.length === 1 ? '' : 's'} identified.`,
          category: 'summary'
        });
      }
    } else if (riskAnalysis && riskAnalysis.riskScore !== undefined) {
      // Add score even if no specific risks
      const riskScore = riskAnalysis.riskScore;
      flags.push({
        severity: riskScore > 70 ? 'high' : riskScore > 40 ? 'medium' : 'low',
        title: `Privacy Risk Score: ${riskScore}/100`,
        description: riskAnalysis.summary || 'Privacy risk assessment completed.',
        category: 'summary'
      });
    } else {
      console.warn('⚠️ Risk analysis returned no usable data');
      console.warn('⚠️ riskAnalysis object:', riskAnalysis);
      
      // Don't show generic fallback - instead show that parsing failed
      flags.push({
        severity: 'medium',
        title: 'Privacy Risk Analysis Incomplete',
        description: 'Could not extract detailed risk information from the AI response. The analysis may have completed but the response format could not be parsed. Please check the browser console for details.',
        category: 'system'
      });
    }
    
  } catch (riskError) {
    console.error('❌ === PRIVACY RISK ANALYSIS ERROR ===');
    console.error('❌ Error name:', riskError.name);
    console.error('❌ Error message:', riskError.message);
    console.error('❌ Error stack:', riskError.stack);
    
    // Still show something to the user
    flags.push({
      severity: 'medium',
      title: 'Privacy Risk Analysis Unavailable',
      description: `Could not analyze privacy risks: ${riskError.message}. This may be due to page restrictions or API availability.`,
      category: 'system'
    });
  }
  
  // Unrestricted AI training
  if (results.recommendations && results.recommendations.doNotTrainFlag === 'unrestricted') {
    flags.push({
      severity: 'high',
      title: 'Unrestricted AI Training Allowed',
      description: 'This site allows unrestricted AI training on your data. Your content could be used to train commercial AI models.'
    });
  }
  
  // Commercial use allowed
  if (results.recommendations && results.recommendations.commercialUse === 'yes') {
    flags.push({
      severity: 'medium',
      title: 'Commercial Use Permitted',
      description: 'This site allows your data to be used for profit-generating AI applications.'
    });
  }
  
  // Sensitive data without protection
  if (results.recommendations) {
    const hasSensitive = results.recommendations.sensitivityLevel?.some(level => 
      level.includes('pii') || level.includes('phi') || level.includes('sensitive')
    );
    const tier = results.recommendations.classificationTier;
    
    if (hasSensitive && (tier === 'tier3' || tier === 'tier4' || !tier)) {
      flags.push({
        severity: 'high',
        title: 'Sensitive Data Detected with Low Protection',
        description: 'This site appears to handle sensitive data but may not have appropriate protection levels.'
      });
    }
  }
  
  // No pre-clearance
  if (results.recommendations && results.recommendations.preClearanceForOutput === 'no') {
    flags.push({
      severity: 'medium',
      title: 'No Pre-Approval Required',
      description: 'Models trained on this data can be deployed without approval from the data owner.'
    });
  }
  
  if (flags.length > 0) {
    redFlagsEl.classList.remove('hidden');
    let html = '';
    flags.forEach(flag => {
      const borderColor = flag.severity === 'high' ? '#ef4444' : flag.severity === 'info' ? '#10b981' : '#f59e0b';
      const textColor = flag.severity === 'high' ? '#c33' : flag.severity === 'info' ? '#065f46' : '#856404';
      html += `<div style="margin-bottom: 12px; padding: 12px; background: white; border-radius: 6px; border-left: 4px solid ${borderColor};">
        <strong style="color: ${textColor};">${flag.title}</strong>
        <p style="margin-top: 4px; font-size: 13px; color: #333;">${flag.description}</p>
        ${flag.profileHtml || ''}
      </div>`;
    });
    contentEl.innerHTML = html;
  } else {
    redFlagsEl.classList.add('hidden');
  }
}

// Generate Governance for Site (Owner Mode)
async function generateGovernanceForSite() {
  const loadingEl = document.getElementById('audit-loading');
  const resultsEl = document.getElementById('governance-results');
  const contentEl = document.getElementById('governance-content');
  
  loadingEl.classList.remove('hidden');
  resultsEl.classList.add('hidden');
  
  try {
    // First, scan the page
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
      displayError('Cannot generate governance for this page. Please navigate to your website.');
      loadingEl.classList.add('hidden');
      return;
    }
    
    // Get page data
    const pageData = await new Promise((resolve, reject) => {
      chrome.tabs.sendMessage(tab.id, { action: 'scan' }, (response) => {
        if (chrome.runtime.lastError) {
          // Try direct injection
          chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['content/content.js']
          }, () => {
            setTimeout(() => {
              chrome.tabs.sendMessage(tab.id, { action: 'scan' }, (response) => {
                resolve(response || { error: 'Failed to scan' });
              });
            }, 500);
          });
        } else {
          resolve(response);
        }
      });
    });
    
    if (pageData.error) {
      throw new Error(pageData.error);
    }
    
    // Get comprehensive DOM data for privacy policy generation
    console.log('🔍 Scraping comprehensive DOM data for privacy policy...');
    let comprehensiveDOM = await new Promise((resolve, reject) => {
      chrome.tabs.sendMessage(tab.id, { action: 'scrapeFullDOM' }, (response) => {
        if (chrome.runtime.lastError) {
          // Try injecting content script first
          chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['content/content.js']
          }, () => {
            setTimeout(() => {
              chrome.tabs.sendMessage(tab.id, { action: 'scrapeFullDOM' }, (response) => {
                resolve(response || pageData); // Fallback to basic pageData
              });
            }, 500);
          });
        } else {
          resolve(response || pageData);
        }
      });
    });
    
    // Analyze with AI
    const analysis = await analyzeContentWithAI(pageData);
    
    // Generate privacy policy using Prompt API with comprehensive DOM data
    const aiService = new AIService();
    
    // Build comprehensive context for privacy policy generation
    const websiteContext = {
      url: comprehensiveDOM.url || pageData.url || '',
      domain: comprehensiveDOM.domain || new URL(pageData.url || '').origin || '',
      title: comprehensiveDOM.title || document.title || '',
      textLength: comprehensiveDOM.allText?.length || 0,
      formsCount: comprehensiveDOM.forms?.length || 0,
      inputsCount: comprehensiveDOM.inputs?.length || 0,
      trackingServices: comprehensiveDOM.tracking || [],
      analytics: comprehensiveDOM.analytics || [],
      thirdPartyServices: comprehensiveDOM.thirdPartyServices || []
    };
    
    // Extract relevant text sections (key areas for privacy policy)
    const extractKeySections = (fullText) => {
      if (!fullText || fullText.length < 100) return '';
      
      // Take first 15000 chars and last 5000 chars for context
      const startText = fullText.substring(0, 15000);
      const endText = fullText.length > 15000 ? fullText.substring(fullText.length - 5000) : '';
      
      // Also extract sections that might contain privacy/data info
      const privacyKeywords = ['privacy', 'data', 'collection', 'personal', 'information', 'cookie', 'tracking', 'analytics'];
      const lines = fullText.split('\n');
      const relevantLines = lines.filter(line => 
        privacyKeywords.some(keyword => line.toLowerCase().includes(keyword))
      ).slice(0, 100).join('\n');
      
      return `${startText}\n\n--- Middle Section ---\n\n${relevantLines}\n\n--- End Section ---\n\n${endText}`.substring(0, 25000);
    };
    
    const keyTextSections = extractKeySections(comprehensiveDOM.allText || pageData.textPreview || '');
    
    // Build comprehensive prompt for privacy policy
    const privacyPolicyPrompt = `You are a privacy policy expert. Generate a comprehensive, legally sound privacy policy for this website based on the complete website analysis provided below.

WEBSITE INFORMATION:
- Website URL: ${websiteContext.url}
- Domain: ${websiteContext.domain}
- Page Title: ${websiteContext.title}
- Content Type: ${analysis.contentType || 'General Website'}
- Total Website Text Analyzed: ${websiteContext.textLength} characters
- Forms Found: ${websiteContext.formsCount}
- Input Fields Found: ${websiteContext.inputsCount}
- Tracking Services Detected: ${websiteContext.trackingServices.length > 0 ? websiteContext.trackingServices.join(', ') : 'None detected'}
- Analytics Services: ${websiteContext.analytics.length > 0 ? websiteContext.analytics.join(', ') : 'None detected'}
- Third-Party Services: ${websiteContext.thirdPartyServices.length > 0 ? websiteContext.thirdPartyServices.join(', ') : 'None detected'}

COMPREHENSIVE WEBSITE CONTENT:
${keyTextSections}

DATA COLLECTION INDICATORS:
${comprehensiveDOM.inputs?.length > 0 ? `
Input Fields Found:
${comprehensiveDOM.inputs.slice(0, 30).map(input => 
  `- ${input.type || 'text'} field${input.name ? ` named "${input.name}"` : ''}${input.placeholder ? ` (placeholder: "${input.placeholder}")` : ''}${input.required ? ' (required)' : ''}`
).join('\n')}
` : ''}

${comprehensiveDOM.forms?.length > 0 ? `
Forms Found:
${comprehensiveDOM.forms.slice(0, 10).map((form, idx) => 
  `Form ${idx + 1}: ${form.action || 'No action'} (${form.method || 'get'}) with ${form.inputs?.length || 0} input fields`
).join('\n')}
` : ''}

GENERATE A COMPREHENSIVE PRIVACY POLICY that includes:

1. **Introduction & Scope**
   - What this privacy policy covers
   - Website name and contact information
   - Effective date and last updated date

2. **Information We Collect**
   - Personal information (names, emails, addresses, phone numbers if forms detected)
   - Automatically collected information (cookies, IP addresses, device information)
   - Usage data and analytics information
   - Information from third-party services (based on detected services)
   - Any other relevant data collection based on the website content

3. **How We Use Your Information**
   - Primary uses (provide services, process transactions, customer support)
   - Analytics and website improvement
   - Marketing and communications (if applicable)
   - Legal compliance
   - Specific uses based on detected services and forms

4. **Third-Party Services and Data Sharing**
   ${websiteContext.trackingServices.length > 0 ? `
   - Mention specific services detected: ${websiteContext.trackingServices.join(', ')}
   - How data is shared with these services
   - Purpose of data sharing
   ` : '- Limited or no third-party sharing'}
   - Service providers and vendors
   - Legal requirements
   - Business transfers

5. **Cookies and Tracking Technologies**
   - Types of cookies used
   - Purpose of cookies
   - Third-party cookies from detected services: ${websiteContext.trackingServices.join(', ') || 'None'}
   - How to manage cookie preferences
   - Do Not Track signals

6. **AI Training and Data Usage Policy**
   - Whether website data may be used for AI training
   - User rights regarding AI training
   - AI Privacy License information (if applicable)
   - Data governance parameters

7. **Data Security**
   - Security measures in place
   - Data encryption
   - Security practices
   - No guarantee statement

8. **User Rights (GDPR, CCPA, and Other Privacy Laws)**
   - Right to access personal data
   - Right to deletion
   - Right to correction
   - Right to data portability
   - Right to opt-out of sale/sharing
   - California residents' rights (CCPA)
   - EU residents' rights (GDPR)
   - How to exercise these rights

9. **Data Retention**
   - How long data is retained
   - Deletion policies

10. **Children's Privacy (COPPA)**
    - Policy regarding children under 13/16
    - Parental consent requirements if applicable

11. **International Data Transfers**
    - If data is transferred internationally
    - Safeguards in place

12. **Changes to This Privacy Policy**
    - How users will be notified of changes
    - Effective date updates

13. **Contact Information**
    - How to contact regarding privacy concerns
    - Contact email or form
    - Physical address if applicable

14. **Specific Sections Based on Detected Services**
    ${websiteContext.analytics.includes('Google Analytics') ? `
    - Google Analytics: Explain how Google Analytics is used, what data is collected, and how users can opt-out
    ` : ''}
    ${websiteContext.trackingServices.includes('Facebook Pixel') ? `
    - Facebook Pixel: Explain Facebook tracking, ad targeting, and how to opt-out
    ` : ''}
    ${websiteContext.trackingServices.some(s => s.includes('Shopify')) ? `
    - E-commerce data: Explain how purchase data is handled, payment processing, and order information
    ` : ''}

Make the privacy policy:
- Comprehensive and legally sound
- Specific to the website based on actual detected services and data collection
- Easy to understand with clear language
- Compliant with GDPR, CCPA, and other major privacy regulations
- Professional and appropriate for legal documentation
- Include all relevant sections based on the actual website analysis
- Use specific service names when detected
- Mention actual forms and input fields detected

Return ONLY the privacy policy text, no additional commentary or explanations.`;
    
    console.log('🤖 Generating privacy policy using Prompt API...');
    console.log(`📊 Prompt length: ${privacyPolicyPrompt.length} characters`);
    console.log(`📋 Website context: ${JSON.stringify(websiteContext, null, 2)}`);
    
    const privacyPolicy = await aiService.prompt(privacyPolicyPrompt);
    
    console.log('✅ Privacy policy generated');
    console.log(`📏 Generated policy length: ${privacyPolicy.length} characters`);
    
    // Generate AI Privacy License
    const formData = {
      websiteUrl: pageData.url ? new URL(pageData.url).origin : '',
      dataOwnerName: 'Website Owner',
      doNotTrainFlag: analysis.recommendations?.doNotTrainFlag || 'strict',
      licenseType: analysis.recommendations?.licenseType || 'do-not-train',
      commercialUse: analysis.recommendations?.commercialUse || 'no',
      datasetDescription: analysis.recommendations?.datasetDescription || `Content from ${pageData.url}`,
      sensitivityLevel: analysis.recommendations?.sensitivityLevel || ['public'],
      dataClassificationTier: analysis.recommendations?.classificationTier || 'tier4',
      preClearanceForOutput: analysis.recommendations?.preClearanceForOutput || 'no',
      intendedUse: analysis.recommendations?.intendedUse || '',
      dataType: analysis.recommendations?.dataType || [],
      // ... add other fields as needed
    };
    
    const licenseGenerator = new LicenseGenerator();
    const aiPrivacyLicense = licenseGenerator.generate(formData);
    
    // Display results
    loadingEl.classList.add('hidden');
    resultsEl.classList.remove('hidden');
    
    // Format privacy policy text - remove markdown and format nicely
    const formatPrivacyPolicy = (text) => {
      if (!text) return '';
      
      let formatted = String(text);
      
      // Remove markdown headers (#, ##, ###)
      formatted = formatted.replace(/^#{1,6}\s+(.+)$/gm, (match, title) => {
        return `<h4 style="
          margin-top: 24px;
          margin-bottom: 12px;
          color: #667eea;
          font-size: 16px;
          font-weight: 700;
          line-height: 1.4;
          padding-bottom: 8px;
          border-bottom: 2px solid #e5e7eb;
        ">${title.trim()}</h4>`;
      });
      
      // Remove bold markdown (**text** or __text__)
      formatted = formatted.replace(/\*\*([^*]+)\*\*/g, '<strong style="font-weight: 600; color: #1f2937;">$1</strong>');
      formatted = formatted.replace(/__([^_]+)__/g, '<strong style="font-weight: 600; color: #1f2937;">$1</strong>');
      
      // Remove italic markdown (*text* or _text_)
      formatted = formatted.replace(/\*([^*]+)\*/g, '<em style="font-style: italic;">$1</em>');
      formatted = formatted.replace(/_([^_]+)_/g, '<em style="font-style: italic;">$1</em>');
      
      // Format numbered lists (1. item)
      formatted = formatted.replace(/^(\d+)\.\s+(.+)$/gm, (match, num, text) => {
        return `<div style="margin-left: 20px; margin-bottom: 8px; padding-left: 8px;">
          <span style="color: #667eea; font-weight: 600;">${num}.</span>
          <span style="color: #374151;">${text.trim()}</span>
        </div>`;
      });
      
      // Format bullet points (-, *, •)
      formatted = formatted.replace(/^[\-\*•]\s+(.+)$/gm, (match, text) => {
        return `<div style="margin-left: 20px; margin-bottom: 8px; padding-left: 12px; position: relative;">
          <span style="position: absolute; left: 0; color: #667eea; font-weight: bold; font-size: 18px;">•</span>
          <span style="color: #374151; line-height: 1.7;">${text.trim()}</span>
        </div>`;
      });
      
      // Split into paragraphs (double line breaks)
      const paragraphs = formatted.split(/\n\s*\n/).filter(p => p.trim().length > 0);
      
      // Format each paragraph
      return paragraphs.map(para => {
        const trimmed = para.trim();
        
        // Skip if it's already formatted as a heading
        if (trimmed.startsWith('<h4')) {
          return trimmed;
        }
        
        // Skip if it's already formatted as a list item
        if (trimmed.startsWith('<div style="margin-left:')) {
          return trimmed;
        }
        
        // Regular paragraph
        return `<p style="
          margin-bottom: 14px;
          line-height: 1.75;
          color: #374151;
          font-size: 14px;
        ">${trimmed}</p>`;
      }).join('');
    };
    
    // Escape HTML for safe display in pre tags (for AI Privacy License)
    const escapeHtml = (text) => {
      if (!text) return '';
      return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    };
    
    const formattedPrivacyPolicy = formatPrivacyPolicy(privacyPolicy);
    const escapedAILicense = escapeHtml(aiPrivacyLicense);
    
    contentEl.innerHTML = `
      <!-- Privacy Policy Section -->
      <div style="
        margin-bottom: 32px;
        background: linear-gradient(135deg, #ffffff 0%, #f0f4ff 100%);
        border-radius: 16px;
        border: 2px solid #e0e7ff;
        box-shadow: 0 8px 24px rgba(102, 126, 234, 0.12);
        overflow: hidden;
      ">
        <!-- Header -->
        <div style="
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 20px 24px;
          display: flex;
          align-items: center;
          gap: 12px;
        ">
          <div style="
            width: 48px;
            height: 48px;
            background: rgba(255, 255, 255, 0.2);
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 24px;
            backdrop-filter: blur(10px);
          ">📄</div>
          <div style="flex: 1;">
            <h3 style="
              margin: 0;
              color: white;
              font-size: 20px;
              font-weight: 700;
              letter-spacing: -0.3px;
            ">Privacy Policy</h3>
            <p style="
              margin: 4px 0 0 0;
              color: rgba(255, 255, 255, 0.9);
              font-size: 13px;
            ">Comprehensive privacy policy for your website</p>
          </div>
        </div>
        
        <!-- Content -->
        <div style="padding: 24px;">
          <div style="
            background: #ffffff;
            padding: 24px;
            border-radius: 12px;
            border: 1px solid #e5e7eb;
            max-height: 500px;
            overflow-y: auto;
            margin-bottom: 20px;
            box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.04);
          ">
            <div style="
              color: #1f2937;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
              line-height: 1.75;
            ">
              ${formattedPrivacyPolicy}
            </div>
          </div>
          
          <button 
            class="btn btn-primary" 
            onclick="downloadFile('privacy-policy.txt', \`${privacyPolicy.replace(/`/g, '\\`').replace(/\\/g, '\\\\')}\`)"
            style="
              width: 100%;
              padding: 12px 24px;
              font-size: 15px;
              font-weight: 600;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              border: none;
              border-radius: 8px;
              color: white;
              cursor: pointer;
              box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
              transition: transform 0.2s, box-shadow 0.2s;
            "
            onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 16px rgba(102, 126, 234, 0.4)'"
            onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 12px rgba(102, 126, 234, 0.3)'"
          >
            ⬇️ Download Privacy Policy
          </button>
        </div>
      </div>
      
      <!-- AI Privacy License Section -->
      <div style="
        margin-bottom: 32px;
        background: linear-gradient(135deg, #ffffff 0%, #fef3c7 100%);
        border-radius: 16px;
        border: 2px solid #fde68a;
        box-shadow: 0 8px 24px rgba(245, 158, 11, 0.15);
        overflow: hidden;
      ">
        <!-- Header -->
        <div style="
          background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
          padding: 20px 24px;
          display: flex;
          align-items: center;
          gap: 12px;
        ">
          <div style="
            width: 48px;
            height: 48px;
            background: rgba(255, 255, 255, 0.2);
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 24px;
            backdrop-filter: blur(10px);
          ">🛡️</div>
          <div style="flex: 1;">
            <h3 style="
              margin: 0;
              color: white;
              font-size: 20px;
              font-weight: 700;
              letter-spacing: -0.3px;
            ">AI Privacy License</h3>
            <p style="
              margin: 4px 0 0 0;
              color: rgba(255, 255, 255, 0.9);
              font-size: 13px;
            ">Complete governance framework for your website</p>
          </div>
        </div>
        
        <!-- Content -->
        <div style="padding: 24px;">
          <div style="
            background: #ffffff;
            padding: 24px;
            border-radius: 12px;
            border: 1px solid #e5e7eb;
            max-height: 500px;
            overflow-y: auto;
            margin-bottom: 20px;
            box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.04);
          ">
            <pre style="
              white-space: pre-wrap;
              font-size: 13px;
              line-height: 1.8;
              color: #1f2937;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
              margin: 0;
            ">${escapedAILicense}</pre>
          </div>
          
          <button 
            class="btn btn-primary" 
            onclick="downloadFile('ai-privacy-license.txt', \`${aiPrivacyLicense.replace(/`/g, '\\`').replace(/\\/g, '\\\\')}\`)"
            style="
              width: 100%;
              padding: 12px 24px;
              font-size: 15px;
              font-weight: 600;
              background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
              border: none;
              border-radius: 8px;
              color: white;
              cursor: pointer;
              box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3);
              transition: transform 0.2s, box-shadow 0.2s;
            "
            onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 6px 16px rgba(245, 158, 11, 0.4)'"
            onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 12px rgba(245, 158, 11, 0.3)'"
          >
            ⬇️ Download AI Privacy License
          </button>
        </div>
      </div>
      
      <div style="margin-bottom: 24px; background: linear-gradient(135deg, #f8f9ff 0%, #ffffff 100%); padding: 24px; border-radius: 12px; border: 2px solid #667eea; box-shadow: 0 4px 12px rgba(102, 126, 234, 0.1);">
        <h3 style="color: #667eea; margin-bottom: 16px; font-size: 18px; font-weight: 700;">
          🔒 Enforce AI Privacy License to Your Website
        </h3>
        
        <div style="margin-bottom: 20px;">
          <h4 style="color: #667eea; font-size: 16px; font-weight: 600; margin-bottom: 12px;">
            ⭐ Terms of Use for Website
          </h4>
          <p style="color: #374151; font-size: 14px; line-height: 1.7; margin-bottom: 12px;">
            Guidance and copy-paste text for your website Terms.
          </p>
          <p style="color: #374151; font-size: 14px; line-height: 1.7; margin-bottom: 16px;">
            Add the "AI Privacy License – Website & Asset Governance Terms" section below into your Terms of Use. Immediately following this section, embed your full generated AI Privacy License in your Terms of Service to ensure your parameters are visible and legally enforceable.
          </p>
        </div>
        
        <div style="background: #ffffff; padding: 20px; border-radius: 8px; border: 1px solid #e5e7eb; margin-bottom: 16px;">
          <div style="border-bottom: 2px solid #667eea; padding-bottom: 12px; margin-bottom: 16px;">
            <h4 style="color: #667eea; font-size: 16px; font-weight: 700; margin: 0;">
              AI Privacy License – Website & Asset Governance Terms
            </h4>
          </div>
          
          <div style="color: #374151; font-size: 14px; line-height: 1.8;">
            <p style="margin-bottom: 16px;">
              All or part of the content, datasets, or materials provided on this website ("Licensed Data") are governed by the <a href="https://www.aiprivacylicense.com" target="_blank" style="color: #667eea; text-decoration: underline;">AI Privacy License</a> (https://www.aiprivacylicense.com), provided by <a href="https://www.privacylicense.ai" target="_blank" style="color: #667eea; text-decoration: underline;">Privacy License</a> (https://www.privacylicense.ai). The AI Privacy License is a standardized, machine-readable, legally enforceable framework that specifies governance parameters for how Licensed Data may be used, including (but not limited to) restrictions on AI training, requirements for attribution, commercial use permissions, pre-clearance requirements, non-disclosure obligations, and model registration rules.
            </p>
            
            <div style="margin-bottom: 16px;">
              <h5 style="color: #1f2937; font-size: 15px; font-weight: 600; margin-bottom: 8px;">Website-Wide Application</h5>
              <p style="margin-bottom: 0;">
                Unless otherwise stated, all Licensed Data on this website is governed by the website-wide Data Governance Profile set out in the AI Privacy License section below. By accessing, downloading, copying, using, or distributing any Licensed Data, you agree to comply with the most current version of the applicable Data Governance Profile and the AI Privacy License in full.
              </p>
            </div>
            
            <div style="margin-bottom: 16px;">
              <h5 style="color: #1f2937; font-size: 15px; font-weight: 600; margin-bottom: 8px;">Individual Asset Profiles</h5>
              <p style="margin-bottom: 8px;">
                Certain specific content items (including datasets, downloadable files, articles, images, videos, or other media) may carry their own AI Privacy License parameters, which will be displayed:
              </p>
              <ol style="margin-left: 20px; margin-bottom: 0;">
                <li style="margin-bottom: 4px;">On the page where the content appears; or</li>
                <li style="margin-bottom: 0;">In an accompanying "Data Governance Profile" section linked directly from the asset.</li>
              </ol>
              <p style="margin-top: 8px; margin-bottom: 0;">
                When an Individual Asset Profile is provided, those parameters override the website-wide settings for that specific asset.
              </p>
            </div>
            
            <div style="margin-bottom: 0;">
              <h5 style="color: #1f2937; font-size: 15px; font-weight: 600; margin-bottom: 8px;">Your Obligations</h5>
              <p style="margin-bottom: 8px;">
                By accessing, downloading, copying, using, or distributing any Licensed Data, you agree to comply with:
              </p>
              <ol style="margin-left: 20px; margin-bottom: 12px;">
                <li style="margin-bottom: 4px;">The applicable Data Governance Profile (website-wide or individual asset-specific) and the AI Privacy License in full.</li>
                <li style="margin-bottom: 0;">All AI Privacy License restrictions, including attribution, training permissions, commercial use limitations, pre-clearance requirements, NDA compliance, and model registration obligations.</li>
              </ol>
              <p style="margin-bottom: 0; font-size: 13px; color: #6b7280; font-style: italic;">
                Any breach of the AI Privacy License or the applicable Data Governance Profile immediately terminates your rights to use the Licensed Data and any derivatives thereof, without prejudice to the Data Owner's legal remedies. The AI Privacy License format is provided by Privacy License (https://www.privacylicense.ai) solely as a standardized framework; Privacy License is not a party to any agreement between you and the Data Owner and assumes no liability for enforcement, disputes, or damages.
              </p>
            </div>
          </div>
        </div>
        
        <div style="background: #ecfdf5; padding: 16px; border-radius: 8px; border-left: 4px solid #10b981;">
          <p style="margin: 0; color: #065f46; font-size: 14px; line-height: 1.6;">
            <strong>✅ Next Step:</strong> Copy the text above and paste it into your website's Terms of Use page, then embed your full generated AI Privacy License immediately following this section.
          </p>
        </div>
      </div>
    `;
    
    // Store for download functions
    window.privacyPolicy = privacyPolicy;
    window.aiPrivacyLicense = aiPrivacyLicense;
    
  } catch (error) {
    console.error('Error generating governance:', error);
    loadingEl.classList.add('hidden');
    displayError(`Failed to generate governance: ${error.message}`);
  }
}

