/**
 * Content Script - Scans webpage for AI governance policies
 * and extracts content for analysis
 */

// Note: Content scripts cannot use ES6 imports directly
// Import functionality is handled via bundling or inline code

// Listen for scan requests from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'scan') {
    scanPage().then(sendResponse).catch(error => {
      console.error('Scan error:', error);
      sendResponse({ error: error.message });
    });
    return true; // Async response
  }
  
  if (request.action === 'scrapeFullDOM') {
    // Wrap in Promise to ensure it's properly async
    Promise.resolve(scrapeFullDOM())
      .then(result => {
        console.log('✅ scrapeFullDOM completed, sending response');
        sendResponse(result);
      })
      .catch(error => {
        console.error('❌ Full DOM scrape error:', error);
        sendResponse({ error: error.message || 'Unknown error' });
      });
    return true; // Async response - keep channel open
  }
  
  if (request.action === 'fetchTermsOfUseContent') {
    fetchTermsOfUseContent(request.url).then(sendResponse).catch(error => {
      console.error('Fetch terms of use error:', error);
      sendResponse({ error: error.message, content: null });
    });
    return true; // Async response
  }
});

async function scanPage() {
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
    
    // Extract content first to validate
    const textPreview = extractTextPreview();
    const images = extractImages();
    
    // Check if we have scrapable content
    const hasTextContent = textPreview && textPreview.trim().length > 50;
    const hasImageContent = images && images.length > 0;
    const canScrape = hasTextContent || hasImageContent;
    
    const results = {
      url: window.location.href,
      timestamp: new Date().toISOString(),
      hasLicense: false,
      existingLicense: null,
      contentType: detectContentType(),
      robotsTxt: null,
      metaTags: [],
      textPreview: textPreview || '',
      images: images || [],
      canScrape: canScrape
    };
    
    // If no content, return early with error
    if (!canScrape) {
      results.error = `No scrapable content found. Found: ${textPreview ? textPreview.length : 0} chars of text, ${images ? images.length : 0} images.`;
      return results;
    }

    // Check for existing licenses
    results.hasLicense = checkForExistingLicense();
    
    // Check robots.txt
    try {
      const robotsTxt = await fetchRobotsTxt();
      results.robotsTxt = robotsTxt;
      if (robotsTxt && robotsTxt.includes('ai-privacy-license')) {
        results.hasLicense = true;
      }
    } catch (e) {
      // robots.txt might not exist or be accessible
    }

    // Check meta tags
    results.metaTags = checkMetaTags();
    if (results.metaTags.length > 0) {
      results.hasLicense = true;
    }

    // Check for existing license files
    const licenseLinks = findLicenseLinks();
    if (licenseLinks.length > 0) {
      results.hasLicense = true;
      results.licenseLinks = licenseLinks;
    }

    // Find privacy policy links
    results.privacyPolicyLinks = findPrivacyPolicyLinks();
    results.privacyPolicyContent = null;
    
    // Find terms of use links
    results.termsOfUseLinks = findTermsOfUseLinks();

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

function detectContentType() {
  // Detect content type based on page structure
  if (document.querySelector('article, .post, .blog-post')) {
    return 'Blog/Article';
  }
  if (document.querySelector('code, pre, .code-block')) {
    return 'Code/Technical Documentation';
  }
  if (document.querySelector('.dataset, [data-type="dataset"]')) {
    return 'Dataset';
  }
  if (document.querySelector('img[src*="medical"], .medical-image')) {
    return 'Medical/Healthcare Content';
  }
  if (document.querySelector('.portfolio, .gallery')) {
    return 'Portfolio/Gallery';
  }
  return 'General Web Content';
}

function extractTextPreview() {
  try {
    // Extract main text content
    const selectors = ['article', 'main', '.content', '.post-content', 'body'];
    
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element && element.innerText) {
        const text = element.innerText.trim();
        if (text.length > 50) {
          return text.substring(0, 5000); // First 5000 chars
        }
      }
    }
    
    // Fallback to body
    const bodyText = document.body?.innerText || '';
    const trimmedText = bodyText.trim();
    if (trimmedText.length > 50) {
      return trimmedText.substring(0, 5000);
    }
    
    return null; // Return null if no substantial text found
  } catch (error) {
    console.error('❌ Error extracting text:', error);
    return null;
  }
}

// Comprehensive DOM scraping for privacy policy generation
function scrapeFullDOM() {
  console.log('🔍 === scrapeFullDOM CALLED ===');
  try {
    console.log('🔍 Starting comprehensive DOM scraping...');
    
    if (!document || !document.body) {
      return {
        error: 'Cannot access document.body',
        url: window.location.href
      };
    }
    
    // Extract comprehensive content from entire DOM
    const comprehensiveData = {
      url: window.location.href,
      domain: window.location.origin,
      title: document.title || '',
      metaDescription: '',
      metaKeywords: '',
      allText: '',
      forms: [],
      inputs: [],
      links: [],
      scripts: [],
      cookies: [],
      tracking: [],
      analytics: [],
      thirdPartyServices: [],
      headers: {},
      structuredData: []
    };
    
    // Extract meta tags
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      comprehensiveData.metaDescription = metaDescription.content || '';
    }
    
    const metaKeywords = document.querySelector('meta[name="keywords"]');
    if (metaKeywords) {
      comprehensiveData.metaKeywords = metaKeywords.content || '';
    }
    
    // Extract ALL text content (much more comprehensive)
    const extractAllText = () => {
      try {
        // Clone the body to avoid modifying the actual DOM
        const bodyClone = document.body.cloneNode(true);
        
        // Remove script and style elements from the clone (not the original)
        const scripts = bodyClone.querySelectorAll('script, style, noscript');
        scripts.forEach(el => el.remove());
        
        // Get all text content from cloned body
        const textContent = bodyClone.innerText || bodyClone.textContent || '';
        
        // Clean up excessive whitespace
        return textContent
          .replace(/\s+/g, ' ')
          .replace(/\n\s*\n/g, '\n')
          .trim();
      } catch (error) {
        console.error('Error extracting all text:', error);
        // Fallback to simple body text
        return document.body?.innerText?.trim() || '';
      }
    };
    
    comprehensiveData.allText = extractAllText();
    console.log(`✅ Extracted ${comprehensiveData.allText.length} characters of text`);
    
    // Extract all forms and input fields
    const forms = Array.from(document.querySelectorAll('form'));
    comprehensiveData.forms = forms.map(form => ({
      action: form.action || '',
      method: form.method || 'get',
      inputs: Array.from(form.querySelectorAll('input, select, textarea')).map(input => ({
        type: input.type || input.tagName.toLowerCase(),
        name: input.name || '',
        id: input.id || '',
        placeholder: input.placeholder || '',
        required: input.required || false
      }))
    }));
    
    // Extract all input fields across the page
    const allInputs = Array.from(document.querySelectorAll('input, select, textarea'));
    comprehensiveData.inputs = allInputs.map(input => ({
      type: input.type || input.tagName.toLowerCase(),
      name: input.name || '',
      id: input.id || '',
      placeholder: input.placeholder || '',
      required: input.required || false,
      autocomplete: input.autocomplete || ''
    }));
    
    // Extract all links
    const allLinks = Array.from(document.querySelectorAll('a[href]'));
    comprehensiveData.links = allLinks
      .slice(0, 100) // Limit to first 100 links
      .map(link => ({
        text: link.textContent.trim().substring(0, 100),
        href: link.href,
        isExternal: !link.href.startsWith(window.location.origin)
      }));
    
    // Extract scripts (to detect third-party services)
    const allScripts = Array.from(document.querySelectorAll('script[src]'));
    comprehensiveData.scripts = allScripts.map(script => ({
      src: script.src,
      isExternal: !script.src.startsWith(window.location.origin)
    }));
    
    // Detect tracking and analytics
    const detectTrackingServices = () => {
      const services = [];
      const scriptSources = comprehensiveData.scripts.map(s => s.src.toLowerCase());
      const text = comprehensiveData.allText.toLowerCase();
      
      // Google Analytics
      if (scriptSources.some(src => src.includes('google-analytics') || src.includes('gtag') || src.includes('ga.js'))) {
        services.push('Google Analytics');
      }
      if (text.includes('google analytics') || text.includes('gtag')) {
        services.push('Google Analytics');
      }
      
      // Facebook Pixel
      if (scriptSources.some(src => src.includes('facebook.net') || src.includes('fbq'))) {
        services.push('Facebook Pixel');
      }
      if (text.includes('facebook pixel') || text.includes('fbq')) {
        services.push('Facebook Pixel');
      }
      
      // Other common trackers
      const trackerPatterns = {
        'Shopify': ['shopify'],
        'Klaviyo': ['klaviyo'],
        'Mailchimp': ['mailchimp', 'mc-embedded'],
        'Mixpanel': ['mixpanel'],
        'Segment': ['segment'],
        'Amplitude': ['amplitude'],
        'Hotjar': ['hotjar'],
        'Zendesk': ['zendesk'],
        'Intercom': ['intercom'],
        'Pinterest': ['pinterest.com'],
        'LinkedIn': ['linkedin.com', 'li_at'],
        'Twitter': ['twitter.com', 'twttr']
      };
      
      Object.keys(trackerPatterns).forEach(service => {
        const patterns = trackerPatterns[service];
        if (patterns.some(pattern => 
          scriptSources.some(src => src.includes(pattern)) || 
          text.includes(pattern)
        )) {
          services.push(service);
        }
      });
      
      return [...new Set(services)]; // Remove duplicates
    };
    
    comprehensiveData.tracking = detectTrackingServices();
    comprehensiveData.analytics = comprehensiveData.tracking.filter(s => 
      s.includes('Analytics') || s.includes('Pixel')
    );
    comprehensiveData.thirdPartyServices = comprehensiveData.tracking;
    
    // Extract cookies (if accessible)
    try {
      if (document.cookie) {
        comprehensiveData.cookies = document.cookie.split(';').map(c => c.trim());
      }
    } catch (e) {
      // Cookies may not be accessible due to SameSite or other restrictions
    }
    
    // Extract HTTP headers (limited - can't access all headers from content script)
    comprehensiveData.headers = {
      referrer: document.referrer || '',
      userAgent: navigator.userAgent || ''
    };
    
    // Extract structured data (JSON-LD)
    const jsonLdScripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
    comprehensiveData.structuredData = jsonLdScripts.map(script => {
      try {
        return JSON.parse(script.textContent);
      } catch (e) {
        return null;
      }
    }).filter(data => data !== null);
    
    // Extract images for context
    const allImages = Array.from(document.querySelectorAll('img'));
    comprehensiveData.images = allImages.slice(0, 50).map(img => ({
      src: img.src || '',
      alt: img.alt || '',
      width: img.width || 0,
      height: img.height || 0
    }));
    
    console.log('✅ Comprehensive DOM scraping complete');
    console.log(`   - Text: ${comprehensiveData.allText.length} chars`);
    console.log(`   - Forms: ${comprehensiveData.forms.length}`);
    console.log(`   - Inputs: ${comprehensiveData.inputs.length}`);
    console.log(`   - Links: ${comprehensiveData.links.length}`);
    console.log(`   - Scripts: ${comprehensiveData.scripts.length}`);
    console.log(`   - Tracking services: ${comprehensiveData.tracking.join(', ') || 'None detected'}`);
    console.log('✅ === scrapeFullDOM SUCCESS ===');
    
    return comprehensiveData;
    
  } catch (error) {
    console.error('❌ Error in comprehensive DOM scraping:', error);
    console.error('❌ Error stack:', error.stack);
    return {
      error: `DOM scraping error: ${error.message}`,
      url: window.location.href
    };
  }
}

function extractImages() {
  try {
    const images = Array.from(document.querySelectorAll('img'));
    return images.slice(0, 10)
      .map(img => ({
        src: img.src || '',
        alt: img.alt || '',
        type: detectImageType(img)
      }))
      .filter(img => img.src && img.src.length > 0); // Only include images with valid src
  } catch (error) {
    console.error('❌ Error extracting images:', error);
    return [];
  }
}

function detectImageType(imgElement) {
  // Detect image type for sensitivity analysis
  const src = imgElement.src.toLowerCase();
  const alt = imgElement.alt.toLowerCase();
  
  if (src.includes('medical') || src.includes('xray') || src.includes('mri') || alt.includes('medical')) {
    return 'medical';
  }
  if (src.includes('portrait') || alt.includes('portrait') || alt.includes('person')) {
    return 'portrait';
  }
  if (src.includes('document') || alt.includes('document')) {
    return 'document';
  }
  return 'general';
}

function checkForExistingLicense() {
  // Check for license indicators in text
  const bodyText = document.body.innerText.toLowerCase();
  const licenseKeywords = [
    'ai privacy license',
    'aiprivacylicense',
    'do not train',
    'ai governance',
    'data governance profile'
  ];
  
  return licenseKeywords.some(keyword => bodyText.includes(keyword));
}

async function fetchRobotsTxt() {
  try {
    const robotsUrl = new URL('/robots.txt', window.location.origin);
    // Suppress console logs for fetch by using a custom fetch wrapper
    const response = await fetch(robotsUrl);
    if (response.ok) {
      return await response.text();
    }
  } catch (e) {
    // robots.txt not accessible - silently fail
  }
  return null;
}

function checkMetaTags() {
  const metaTags = [];
  
  // Check for ai-privacy-license-link meta tag
  const licenseMeta = document.querySelector('meta[name="ai-privacy-license-link"]');
  if (licenseMeta) {
    metaTags.push({
      name: licenseMeta.name,
      content: licenseMeta.content
    });
  }

  // Check for JSON-LD schema
  const jsonLd = document.querySelector('script[type="application/ld+json"]');
  if (jsonLd) {
    try {
      const data = JSON.parse(jsonLd.textContent);
      if (data.license && data.license.includes('aiprivacylicense')) {
        metaTags.push({
          type: 'JSON-LD',
          license: data.license
        });
      }
    } catch (e) {
      // Invalid JSON
    }
  }

  return metaTags;
}

function findLicenseLinks() {
  const links = [];
  
  // Find links to license files
  const allLinks = Array.from(document.querySelectorAll('a[href*="license"], a[href*="License"]'));
  
  allLinks.forEach(link => {
    const href = link.href.toLowerCase();
    if (href.includes('aiprivacylicense') || href.includes('ai-privacy-license')) {
      links.push({
        text: link.textContent.trim(),
        href: link.href
      });
    }
  });

  return links;
}

function findTermsOfUseLinks() {
  const links = [];
  
  // Common terms of use link patterns
  const termsKeywords = [
    'terms of use',
    'terms of service',
    'terms',
    'tos',
    'terms and conditions',
    'user agreement',
    'terms-of-use',
    'termsofuse',
    'terms-of-service',
    'termsofservice',
    '/terms',
    '/terms-of-use',
    '/tos',
    '/terms-of-service'
  ];
  
  // Search in link text and href - check all links
  const allLinks = Array.from(document.querySelectorAll('a[href]'));
  
  allLinks.forEach(link => {
    const text = link.textContent.toLowerCase().trim();
    const href = (link.href || '').toLowerCase();
    const title = (link.title || '').toLowerCase();
    
    // Check if link text, href, or title contains terms keywords
    const matches = termsKeywords.some(keyword => 
      text.includes(keyword) || 
      href.includes(keyword.replace(/\s+/g, '-')) ||
      href.includes(keyword.replace(/\s+/g, '')) ||
      title.includes(keyword)
    );
    
    if (matches) {
      // Resolve relative URLs
      let fullUrl = link.href;
      if (!fullUrl.startsWith('http')) {
        try {
          fullUrl = new URL(link.href, window.location.origin).href;
        } catch (e) {
          fullUrl = link.href;
        }
      }
      
      // Only add if it's a valid URL and same domain (or relative)
      try {
        const urlObj = new URL(fullUrl);
        const currentUrlObj = new URL(window.location.href);
        // Allow same domain or relative URLs
        if (urlObj.hostname === currentUrlObj.hostname || !urlObj.hostname) {
          links.push({
            text: link.textContent.trim() || 'Terms of Use',
            href: fullUrl
          });
        }
      } catch (e) {
        // Invalid URL, skip
      }
    }
  });

  // Also check footer links (common location for terms)
  const footer = document.querySelector('footer');
  if (footer) {
    const footerLinks = Array.from(footer.querySelectorAll('a[href]'));
    footerLinks.forEach(link => {
      const text = link.textContent.toLowerCase().trim();
      const href = (link.href || '').toLowerCase();
      
      if (termsKeywords.some(keyword => 
        text.includes(keyword) || 
        href.includes(keyword.replace(/\s+/g, '-')) ||
        href.includes(keyword.replace(/\s+/g, ''))
      )) {
        let fullUrl = link.href;
        if (!fullUrl.startsWith('http')) {
          try {
            fullUrl = new URL(link.href, window.location.origin).href;
          } catch (e) {
            fullUrl = link.href;
          }
        }
        // Avoid duplicates
        if (!links.some(l => l.href === fullUrl)) {
          try {
            const urlObj = new URL(fullUrl);
            const currentUrlObj = new URL(window.location.href);
            if (urlObj.hostname === currentUrlObj.hostname || !urlObj.hostname) {
              links.push({
                text: link.textContent.trim() || 'Terms of Use',
                href: fullUrl
              });
            }
          } catch (e) {
            // Skip invalid URLs
          }
        }
      }
    });
  }
  
  return links;
}

function findPrivacyPolicyLinks() {
  const links = [];
  
  // Common privacy policy link patterns
  const privacyKeywords = [
    'privacy policy',
    'privacy',
    'data protection',
    'privacy notice',
    'privacy statement',
    'data privacy',
    'privacy practices',
    'information privacy',
    'datenschutz', // German
    'politique de confidentialité', // French
    'privacidad', // Spanish
    'privacy-policy',
    'privacypolicy',
    '/privacy',
    '/privacy-policy'
  ];
  
  // Search in link text and href - check all links
  const allLinks = Array.from(document.querySelectorAll('a[href]'));
  
  allLinks.forEach(link => {
    const text = link.textContent.toLowerCase().trim();
    const href = (link.href || '').toLowerCase();
    const title = (link.title || '').toLowerCase();
    
    // Check if link text, href, or title contains privacy keywords
    const matches = privacyKeywords.some(keyword => 
      text.includes(keyword) || 
      href.includes(keyword.replace(/\s+/g, '-')) ||
      href.includes(keyword.replace(/\s+/g, '')) ||
      title.includes(keyword)
    );
    
    if (matches) {
      // Resolve relative URLs
      let fullUrl = link.href;
      if (!fullUrl.startsWith('http')) {
        try {
          fullUrl = new URL(link.href, window.location.origin).href;
        } catch (e) {
          fullUrl = link.href;
        }
      }
      
      // Only add if it's a valid URL and same domain (or relative)
      try {
        const urlObj = new URL(fullUrl);
        const currentUrlObj = new URL(window.location.href);
        // Allow same domain or relative URLs
        if (urlObj.hostname === currentUrlObj.hostname || !urlObj.hostname) {
          links.push({
            text: link.textContent.trim() || 'Privacy Policy',
            href: fullUrl
          });
        }
      } catch (e) {
        // Invalid URL, skip
      }
    }
  });

  // Also check footer links (common location for privacy policy)
  const footer = document.querySelector('footer');
  if (footer) {
    const footerLinks = Array.from(footer.querySelectorAll('a[href]'));
    footerLinks.forEach(link => {
      const text = link.textContent.toLowerCase().trim();
      const href = (link.href || '').toLowerCase();
      
      if (privacyKeywords.some(keyword => 
        text.includes(keyword) || 
        href.includes(keyword.replace(/\s+/g, '-')) ||
        href.includes(keyword.replace(/\s+/g, ''))
      )) {
        let fullUrl = link.href;
        if (!fullUrl.startsWith('http')) {
          try {
            fullUrl = new URL(link.href, window.location.origin).href;
          } catch (e) {
            fullUrl = link.href;
          }
        }
        // Avoid duplicates
        if (!links.some(l => l.href === fullUrl)) {
          try {
            const urlObj = new URL(fullUrl);
            const currentUrlObj = new URL(window.location.href);
            if (urlObj.hostname === currentUrlObj.hostname || !urlObj.hostname) {
              links.push({
                text: link.textContent.trim() || 'Privacy Policy',
                href: fullUrl
              });
            }
          } catch (e) {
            // Skip invalid URLs
          }
        }
      }
    });
  }

  // Also check common privacy policy URL patterns directly
  const currentUrl = new URL(window.location.href);
  const commonPrivacyPaths = [
    '/privacy',
    '/privacy-policy',
    '/privacy-policy.html',
    '/privacy.html',
    '/privacy-policy.php',
    '/privacypolicy',
    '/legal/privacy',
    '/legal/privacy-policy'
  ];
  
  commonPrivacyPaths.forEach(path => {
    try {
      const privacyUrl = new URL(path, currentUrl.origin).href;
      if (!links.some(l => l.href === privacyUrl)) {
        links.push({
          text: 'Privacy Policy',
          href: privacyUrl
        });
      }
    } catch (e) {
      // Skip invalid URLs
    }
  });

  // Remove duplicates and return
  const uniqueLinks = [];
  const seenUrls = new Set();
  links.forEach(link => {
    if (!seenUrls.has(link.href)) {
      seenUrls.add(link.href);
      uniqueLinks.push(link);
    }
  });

  console.log(`🔍 Found ${uniqueLinks.length} privacy policy link(s):`, uniqueLinks);
  return uniqueLinks;
}

async function fetchTermsOfUseContent(termsOfUseUrl) {
  console.log('📥 fetchTermsOfUseContent called with URL:', termsOfUseUrl);
  try {
    // Resolve relative URLs
    let fullUrl = termsOfUseUrl;
    if (!fullUrl.startsWith('http')) {
      fullUrl = new URL(termsOfUseUrl, window.location.origin).href;
    }
    console.log('📥 Resolved URL:', fullUrl);
    
    const response = await fetch(fullUrl);
    console.log('📥 Fetch response status:', response.status, response.statusText);
    
    if (response.ok) {
      const html = await response.text();
      console.log('📥 Fetched HTML length:', html.length, 'bytes');
      
      // Create a temporary DOM parser to extract text
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      
      // Extract main content - try multiple selectors
      const selectors = [
        'article',
        'main',
        '.content',
        '.terms-content',
        '.terms-of-use',
        '.terms-of-service',
        '[role="main"]',
        '.main-content',
        '#content',
        'body'
      ];
      
      for (const selector of selectors) {
        const element = doc.querySelector(selector);
        if (element && element.innerText) {
          const text = element.innerText.trim();
          if (text.length > 100) {
            const extracted = text.substring(0, 20000); // More content for terms
            console.log(`✅ Extracted ${extracted.length} chars from ${selector}`);
            return extracted;
          }
        }
      }
      
      // Fallback to body
      if (doc.body && doc.body.innerText) {
        const bodyText = doc.body.innerText.trim();
        if (bodyText.length > 100) {
          const extracted = bodyText.substring(0, 20000);
          console.log(`✅ Extracted ${extracted.length} chars from body`);
          return extracted;
        }
      }
      
      console.log('⚠️ Could not extract sufficient content from terms of use page');
      return null;
    } else {
      console.error('⚠️ Terms of use fetch failed with status:', response.status);
    }
  } catch (e) {
    console.error('❌ Error fetching terms of use:', e);
    console.error('   Error message:', e.message);
    return null;
  }
  return null;
}

async function fetchPrivacyPolicyContent(privacyPolicyUrl) {
  console.log('📥 fetchPrivacyPolicyContent called with URL:', privacyPolicyUrl);
  try {
    // Resolve relative URLs
    let fullUrl = privacyPolicyUrl;
    if (!fullUrl.startsWith('http')) {
      fullUrl = new URL(privacyPolicyUrl, window.location.origin).href;
    }
    console.log('📥 Resolved URL:', fullUrl);
    
    const response = await fetch(fullUrl);
    console.log('📥 Fetch response status:', response.status, response.statusText);
    
    if (response.ok) {
      const html = await response.text();
      console.log('📥 Fetched HTML length:', html.length, 'bytes');
      
      // Create a temporary DOM parser to extract text
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      
      // Extract main content - try multiple selectors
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
      
      for (const selector of selectors) {
        const element = doc.querySelector(selector);
        if (element && element.innerText) {
          const text = element.innerText.trim();
          if (text.length > 100) {
            // Return full text, not truncated (for privacy policy display)
            const extracted = text;
            console.log(`✅ Extracted ${extracted.length} chars from ${selector}`);
            return extracted;
          }
        }
      }
      
      // Fallback to body
      if (doc.body && doc.body.innerText) {
        const bodyText = doc.body.innerText.trim();
        if (bodyText.length > 100) {
          // Return full text, not truncated (for privacy policy display)
          const extracted = bodyText;
          console.log(`✅ Extracted ${extracted.length} chars from body`);
          return extracted;
        }
      }
      
      console.log('⚠️ Could not extract sufficient content from privacy policy page');
      return null;
    } else {
      console.error('⚠️ Privacy policy fetch failed with status:', response.status);
    }
  } catch (e) {
    console.error('❌ Error fetching privacy policy:', e);
    console.error('   Error message:', e.message);
    console.error('   Error stack:', e.stack);
  }
  return null;
}

function extractDataCollectionIndicators() {
  const indicators = {
    forms: [],
    cookies: false,
    analytics: [],
    trackers: [],
    socialMedia: [],
    thirdParty: []
  };
  
  // Find forms and their input fields
  const forms = Array.from(document.querySelectorAll('form'));
  forms.forEach(form => {
    const inputs = Array.from(form.querySelectorAll('input, select, textarea'));
    const fieldTypes = inputs.map(input => {
      const type = input.type || input.tagName.toLowerCase();
      const name = input.name || '';
      return { type, name };
    });
    if (fieldTypes.length > 0) {
      indicators.forms.push({
        action: form.action || '',
        method: form.method || 'get',
        fields: fieldTypes
      });
    }
  });
  
  // Check for cookies
  const cookieKeywords = ['cookie', 'cookies', 'localStorage', 'sessionStorage'];
  const scriptText = Array.from(document.querySelectorAll('script'))
    .map(s => s.textContent || '')
    .join(' ');
  indicators.cookies = cookieKeywords.some(keyword => 
    scriptText.toLowerCase().includes(keyword)
  );
  
  // Detect analytics scripts
  const analyticsPatterns = [
    'google-analytics',
    'gtag',
    'analytics.js',
    'ga.js',
    'facebook pixel',
    'pixel',
    'mixpanel',
    'amplitude',
    'segment',
    'hotjar',
    'heap'
  ];
  
  Array.from(document.querySelectorAll('script')).forEach(script => {
    const src = (script.src || '').toLowerCase();
    const text = (script.textContent || '').toLowerCase();
    analyticsPatterns.forEach(pattern => {
      if (src.includes(pattern) || text.includes(pattern)) {
        if (!indicators.analytics.includes(pattern)) {
          indicators.analytics.push(pattern);
        }
      }
    });
  });
  
  // Detect social media integrations
  const socialPatterns = ['facebook', 'twitter', 'linkedin', 'instagram', 'pinterest', 'youtube'];
  Array.from(document.querySelectorAll('script, iframe')).forEach(element => {
    const src = (element.src || '').toLowerCase();
    socialPatterns.forEach(platform => {
      if (src.includes(platform) && !indicators.socialMedia.includes(platform)) {
        indicators.socialMedia.push(platform);
      }
    });
  });
  
  return indicators;
}

