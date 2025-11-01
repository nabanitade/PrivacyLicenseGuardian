/**
 * Content Analyzer - Analyzes page content for sensitivity and governance needs
 * Uses Chrome's built-in AI for content understanding
 */

// Note: This would be imported via bundling in production
// For now, functions are defined here for content script use

function detectSensitivityIndicators(pageData) {
  const indicators = {
    pii: false,
    phi: false,
    financial: false,
    biometric: false,
    children: false
  };

  const text = (pageData.textPreview || '').toLowerCase();
  
  // PII indicators
  if (text.match(/\b(ssn|social security|passport|driver.?s license|email|phone|address)\b/i)) {
    indicators.pii = true;
  }

  // PHI indicators
  if (text.match(/\b(patient|medical|diagnosis|prescription|health record|hipaa)\b/i)) {
    indicators.phi = true;
  }

  // Financial indicators
  if (text.match(/\b(credit card|bank account|routing number|tax id|financial)\b/i)) {
    indicators.financial = true;
  }

  // Biometric indicators
  if (pageData.images?.some(img => img.type === 'medical') || 
      text.match(/\b(fingerprint|facial|iris|biometric)\b/i)) {
    indicators.biometric = true;
  }

  // Children data indicators
  if (text.match(/\b(coppa|under 13|children|minors|student record)\b/i)) {
    indicators.children = true;
  }

  return indicators;
}

function generateRecommendations(analysis, indicators) {
  const recommendations = analysis.recommendations || {
    doNotTrainFlag: 'strict',
    licenseType: 'do-not-train',
    commercialUse: 'no',
    sensitivityLevel: ['public'],
    classificationTier: 'tier4'
  };

  // Adjust based on sensitivity indicators
  if (indicators.phi || indicators.biometric) {
    recommendations.doNotTrainFlag = 'strict';
    recommendations.licenseType = 'sensitive';
    recommendations.commercialUse = 'no';
    recommendations.classificationTier = 'tier1';
    recommendations.sensitivityLevel = ['contains-phi', 'biometric-data'];
  } else if (indicators.pii || indicators.financial) {
    recommendations.doNotTrainFlag = 'strict';
    recommendations.licenseType = 'do-not-train';
    recommendations.commercialUse = 'no';
    recommendations.classificationTier = 'tier1';
    recommendations.sensitivityLevel = ['contains-pii'];
  } else if (indicators.children) {
    recommendations.doNotTrainFlag = 'strict';
    recommendations.licenseType = 'sensitive';
    recommendations.commercialUse = 'no';
    recommendations.classificationTier = 'tier1';
    recommendations.sensitivityLevel = ['childrens-data-coppa'];
  }

  return recommendations;
}

// Make functions available globally for content script
if (typeof window !== 'undefined') {
  window.ContentAnalyzer = {
    detectSensitivityIndicators,
    generateRecommendations
  };
}

