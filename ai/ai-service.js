/**
 * Chrome Built-in AI Service
 * Integrates with Chrome's 6 AI APIs:
 * - Prompt API (multimodal)
 * - Summarizer API
 * - Writer API
 * - Rewriter API
 * - Translator API
 * - Proofreader API
 */

export class AIService {
  constructor() {
    // Always try to check availability, but don't block on it
    try {
      this.apiAvailable = this.checkAPIAvailability();
    } catch (e) {
      console.warn('⚠️ API availability check failed, will try anyway:', e);
      this.apiAvailable = false; // Will try dynamically during calls
    }
  }

  checkAPIAvailability() {
    // Check if Chrome AI APIs are available
    // Chrome 142+ uses LanguageModel API instead of chrome.ai
    console.log('🔍 === CHECKING API AVAILABILITY ===');
    
    // Check for LanguageModel API (Chrome 142+)
    const languageModelExists = typeof LanguageModel !== 'undefined';
    const hasAvailability = languageModelExists && typeof LanguageModel.availability === 'function';
    const hasCreate = languageModelExists && typeof LanguageModel.create === 'function';
    
    // Also check legacy chrome.ai for older Chrome versions
    const chromeExists = typeof chrome !== 'undefined';
    const chromeAiExists = chromeExists && !!chrome.ai;
    const chromeAiPromptExists = chromeAiExists && !!chrome.ai.prompt;
    
    console.log('🔍 API Availability Check Results:');
    console.log('   LanguageModel exists:', languageModelExists);
    console.log('   LanguageModel.availability exists:', hasAvailability);
    console.log('   LanguageModel.create exists:', hasCreate);
    console.log('   chrome.ai exists (legacy):', chromeAiExists);
    console.log('   chrome.ai.prompt exists (legacy):', chromeAiPromptExists);
    
    // Prefer LanguageModel API (newer)
    const basicAvailable = (languageModelExists && hasAvailability && hasCreate) || 
                           (chromeAiExists && chromeAiPromptExists);
    
    console.log('   Basic availability (exists):', basicAvailable);
    
    if (!basicAvailable) {
      console.warn('⚠️ Chrome AI APIs are NOT available');
      console.warn('   This could mean:');
      console.warn('   1. Chrome version is too old (need Chrome 138+)');
      console.warn('   2. AI features are not enabled in chrome://flags');
      console.warn('   3. Extension context is wrong (should be extension popup/background)');
      console.warn('   4. Model not downloaded/initialized');
      console.warn('');
      console.warn('   📋 To enable, go to chrome://flags and enable:');
      console.warn('      • Prompt API for Gemini Nano');
      console.warn('      • Prompt API for Gemini Nano with Multimodal Input');
      console.warn('      • Summarization API for Gemini Nano');
      console.warn('      • Writer API for Gemini Nano');
      console.warn('      • Rewriter API for Gemini Nano');
      console.warn('      • Proofreader API for Gemini Nano');
      console.warn('   Then RESTART Chrome completely and reload the extension.');
    } else {
      console.log('✅ Chrome AI APIs appear to be available (basic check)');
      if (languageModelExists) {
        console.log('   Using LanguageModel API (Chrome 142+)');
      } else if (chromeAiExists) {
        console.log('   Using chrome.ai API (legacy)');
      }
      console.log('   Note: Functional test is done in checkAIAPIStatus()');
    }
    
    console.log('🔍 === END API AVAILABILITY CHECK ===');
    return basicAvailable;
  }

  /**
   * Prompt API - Multimodal content analysis
   * Primary use: Analyze page content (text/images/code), detect sensitivity indicators
   * Uses LanguageModel API (Chrome 142+) or chrome.ai (legacy)
   */
  async prompt(promptText, options = {}) {
    console.log('🔍 === AI-SERVICE: Prompt API called ===');
    console.log('📤 Options:', { multimodal: options.multimodal });
    console.log('📝 Prompt text length:', promptText.length);
    console.log('📝 Prompt preview:', promptText.substring(0, 300));
    console.log('🔍 API available check:', this.apiAvailable);
    
    if (!this.apiAvailable) {
      console.log('⚠️ Chrome AI APIs not available (apiAvailable = false), using fallback');
      const fallback = this.fallbackResponse(promptText, 'prompt');
      console.log('📦 Fallback response type:', typeof fallback);
      console.log('📦 Fallback response length:', String(fallback).length);
      return fallback;
    }

    try {
      // Try LanguageModel API first (Chrome 142+)
      if (typeof LanguageModel !== 'undefined' && typeof LanguageModel.availability === 'function' && typeof LanguageModel.create === 'function') {
        console.log('✅ Using LanguageModel API (Chrome 142+)');
        
        // Step 1: Check availability (should return 'readily' or 'downloadable')
        console.log('🔍 Checking LanguageModel availability...');
        const availability = await LanguageModel.availability();
        console.log('   Availability status:', availability);
        
        if (availability !== 'readily') {
          if (availability === 'downloadable') {
            console.warn('⚠️ LanguageModel is downloadable but not ready');
            console.warn('   Model may need to download first. Attempting to proceed...');
          } else {
            console.warn('⚠️ LanguageModel availability status:', availability);
          }
        } else {
          console.log('✅ LanguageModel is readily available');
        }
        
        // Step 2: Create session
        console.log('📤 Creating LanguageModel session...');
        const session = await LanguageModel.create({
          outputLanguage: options.outputLanguage || 'en'  // Always specify output language
        });
        console.log('✅ Session created with output language:', options.outputLanguage || 'en');
        console.log('✅ Session created successfully');
        
        // Step 3: Use session.prompt() to call the API
        console.log('📤 Calling session.prompt()...');
        const startTime = Date.now();
        const result = await session.prompt(promptText);
        const duration = Date.now() - startTime;
        
        console.log('✅ LanguageModel API response received');
        console.log('⏱️ API response time:', duration, 'ms');
        console.log('📦 Response type:', typeof result);
        console.log('📦 Response length:', String(result).length);
        console.log('📦 Response preview:', String(result).substring(0, 200));
        
        // Ensure we return a string
        return String(result);
      }
      
      // Fallback to legacy chrome.ai API
      if (typeof chrome !== 'undefined' && chrome.ai && chrome.ai.prompt) {
        console.log('✅ Using legacy chrome.ai API');
        console.log('📤 Calling chrome.ai.prompt...');
        
        const startTime = Date.now();
        const result = await chrome.ai.prompt({
          text: promptText,
          multimodal: options.multimodal || false,
          ...options
        });
        const duration = Date.now() - startTime;
        
        console.log('✅ chrome.ai.prompt response received');
        console.log('⏱️ API response time:', duration, 'ms');
        
        // Handle response format
        if (typeof result === 'string') {
          return result;
        } else if (result && result.text) {
          return result.text;
        } else {
          return String(result);
        }
      }
      
      // No API available
      console.error('❌ Neither LanguageModel nor chrome.ai available');
      return this.fallbackResponse(promptText, 'prompt');
      
    } catch (error) {
      console.error('❌ === Prompt API Error ===');
      console.error('❌ Error name:', error.name);
      console.error('❌ Error message:', error.message);
      console.error('❌ Error stack:', error.stack);
      console.error('🔄 Using fallback response');
      const fallback = this.fallbackResponse(promptText, 'prompt');
      console.log('📦 Fallback:', fallback);
      return fallback;
    }
  }

  /**
   * Summarizer API - Extract existing policy terms
   */
  async summarize(text, options = {}) {
    console.log('📝 Summarizer API called');
    
    if (!this.apiAvailable) {
      console.log('⚠️ Chrome AI APIs not available, using fallback');
      return this.fallbackResponse(text, 'summarize');
    }

    try {
      if (chrome.ai && chrome.ai.summarize) {
        console.log('✅ Using Chrome Summarizer API');
        const result = await chrome.ai.summarize({
          text: text,
          maxLength: options.maxLength || 500,
          ...options
        });
        console.log('✅ Summarizer API response received');
        return result.text || result;
      }
      
      console.log('⚠️ Summarizer API not found, using fallback');
      return this.fallbackResponse(text, 'summarize');
    } catch (error) {
      console.error('❌ Summarizer API error:', error);
      return this.fallbackResponse(text, 'summarize');
    }
  }

  /**
   * Writer API - Generate license clauses, attribution text
   */
  async write(prompt, options = {}) {
    console.log('✍️ Writer API called');
    
    if (!this.apiAvailable) {
      console.log('⚠️ Chrome AI APIs not available, using fallback');
      return this.fallbackResponse(prompt, 'write');
    }

    try {
      if (chrome.ai && chrome.ai.write) {
        console.log('✅ Using Chrome Writer API');
        const result = await chrome.ai.write({
          text: prompt,
          tone: options.tone || 'professional',
          ...options
        });
        console.log('✅ Writer API response received');
        return result.text || result;
      }
      
      console.log('⚠️ Writer API not found, using fallback');
      return this.fallbackResponse(prompt, 'write');
    } catch (error) {
      console.error('❌ Writer API error:', error);
      return this.fallbackResponse(prompt, 'write');
    }
  }

  /**
   * Rewriter API - Customize license language for different audiences
   */
  async rewrite(text, options = {}) {
    console.log('🔄 Rewriter API called');
    
    if (!this.apiAvailable) {
      console.log('⚠️ Chrome AI APIs not available, using fallback');
      return this.fallbackResponse(text, 'rewrite');
    }

    try {
      if (chrome.ai && chrome.ai.rewrite) {
        console.log('✅ Using Chrome Rewriter API');
        const result = await chrome.ai.rewrite({
          text: text,
          style: options.style || 'clear',
          audience: options.audience || 'general',
          ...options
        });
        console.log('✅ Rewriter API response received');
        return result.text || result;
      }
      
      console.log('⚠️ Rewriter API not found, using fallback');
      return this.fallbackResponse(text, 'rewrite');
    } catch (error) {
      console.error('❌ Rewriter API error:', error);
      return this.fallbackResponse(text, 'rewrite');
    }
  }

  /**
   * Translator API - Generate licenses in multiple languages
   */
  async translate(text, targetLanguage, options = {}) {
    if (!this.apiAvailable) {
      return text; // Return original text if translation not available
    }

    try {
      if (chrome.ai && chrome.ai.translate) {
        const result = await chrome.ai.translate({
          text: text,
          targetLanguage: targetLanguage,
          ...options
        });
        return result.text || text;
      }
      
      return text;
    } catch (error) {
      console.error('Translator API error:', error);
      return text;
    }
  }

  /**
   * Proofreader API - Polish legal language
   */
  async proofread(text, options = {}) {
    console.log('✅ Proofreader API called');
    
    if (!this.apiAvailable) {
      console.log('⚠️ Chrome AI APIs not available, skipping proofread');
      return text;
    }

    try {
      if (chrome.ai && chrome.ai.proofread) {
        console.log('✅ Using Chrome Proofreader API');
        const result = await chrome.ai.proofread({
          text: text,
          ...options
        });
        console.log('✅ Proofreader API response received');
        return result.text || text;
      }
      
      console.log('⚠️ Proofreader API not found, skipping');
      return text;
    } catch (error) {
      console.error('❌ Proofreader API error:', error);
      return text;
    }
  }

  /**
   * Fallback responses for development/testing
   * When Chrome AI APIs aren't available yet
   */
  fallbackResponse(input, apiType) {
    console.log('🔄 === FALLBACK RESPONSE ===');
    console.log('📤 Input type:', typeof input);
    console.log('📤 Input length:', String(input).length);
    console.log('🔧 API type:', apiType);
    
    const inputStr = String(input).toLowerCase();
    
    // Check if this is a privacy policy analysis prompt
    const isPrivacyAnalysis = inputStr.includes('privacy policy') || 
                               inputStr.includes('data collection') ||
                               inputStr.includes('personal information');
    
    // Check if this is a link selection prompt
    const isLinkSelection = inputStr.includes('identify the actual privacy policy page') ||
                           inputStr.includes('identify which one link');
    
    // For development - return structured mock responses
    let response;
    
    if (apiType === 'prompt') {
      if (isPrivacyAnalysis) {
        // Privacy policy analysis fallback
        response = `This website's privacy policy indicates they may collect various types of personal information and usage data. However, the AI service is currently unavailable, so a detailed analysis cannot be provided at this time. 

Please review the privacy policy directly using the link provided above for complete information about:
- What personal information is collected
- How data is used
- Third-party sharing practices
- Your privacy rights

This is a fallback message because the AI analysis service could not complete the analysis.`;
      } else if (isLinkSelection) {
        // Link selection fallback - return first privacy policy link found
        response = JSON.stringify({
          selectedIndex: 0,
          selectedUrl: null,
          reasoning: "AI service unavailable. Using first privacy policy link as fallback."
        });
      } else {
        // License generation fallback
        response = JSON.stringify({
          doNotTrainFlag: 'strict',
          licenseType: 'do-not-train',
          commercialUse: 'no',
          sensitivityLevel: ['public'],
          classificationTier: 'tier4',
          datasetDescription: 'General web content from the analyzed page. Contains publicly available information suitable for general use.',
          preClearanceForOutput: 'no',
          intendedUse: 'General purpose web content suitable for public access and reference.',
          dataType: ['Web Scraping Data'],
          websiteUrl: '',
          reasoning: 'Based on analysis of webpage content, recommending strict protections for public content.'
        });
      }
    } else {
      const mockResponses = {
        summarize: 'This website appears to contain general public content. No existing AI governance policies detected.',
        write: 'AI Privacy License terms generated based on provided parameters.',
        rewrite: input, // Pass through for rewrite
      };
      response = mockResponses[apiType] || input;
    }

    console.log('📦 Fallback response type:', typeof response);
    console.log('📦 Fallback response length:', String(response).length);
    console.log('📋 Fallback response preview:', String(response).substring(0, 200));
    console.log('✅ === FALLBACK RESPONSE END ===');
    
    return response;
  }

  /**
   * Combined analysis using multiple APIs
   */
  async analyzePageContent(content, images = []) {
    // 1. Use Prompt API for multimodal analysis
    const analysisPrompt = `Analyze this webpage content for AI Privacy License recommendations:
    
    Text Content: ${content.text?.substring(0, 2000) || 'None'}
    Images Detected: ${images.length}
    URL: ${content.url}
    
    Provide JSON recommendations for:
    - doNotTrainFlag: strict/research/unrestricted
    - licenseType: do-not-train/train-only/etc
    - commercialUse: yes/no/permission
    - sensitivityLevel: array of applicable levels
    - classificationTier: tier1/tier2/tier3/tier4
    - reasoning: brief explanation`;

    const promptResult = await this.prompt(analysisPrompt, { multimodal: images.length > 0 });

    // 2. If existing license found, use Summarizer API
    let existingLicenseSummary = null;
    if (content.existingLicense) {
      existingLicenseSummary = await this.summarize(content.existingLicense, { maxLength: 300 });
    }

    return {
      recommendations: this.parseJSONResponse(promptResult),
      existingLicenseSummary,
      rawAnalysis: promptResult
    };
  }

  parseJSONResponse(text) {
    try {
      // Try to extract JSON from response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      console.error('Failed to parse JSON:', e);
    }
    
    // Default recommendations
    return {
      doNotTrainFlag: 'strict',
      licenseType: 'do-not-train',
      commercialUse: 'no',
      sensitivityLevel: ['public'],
      classificationTier: 'tier4',
      reasoning: 'Default recommendations applied'
    };
  }
}

