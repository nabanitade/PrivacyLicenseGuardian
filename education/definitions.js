/**
 * Educational Knowledge Base
 * Definitions for sensitivity levels, classification tiers, model types, etc.
 */

export const EducationData = {
  sensitivityLevels: {
    // General Data
    'public': 'Public',
    'internal-use-only': 'Internal Use Only',
    'aggregated': 'Aggregated',
    'de-identified-anonymized': 'De-identified / Anonymized',
    'pseudoanonymized': 'Pseudoanonymized',
    
    // PII
    'contains-pii': 'Contains PII',
    'contact-information': 'Contact Information',
    'government-identifiers': 'Government Identifiers',
    'financial-information': 'Financial Information',
    'location-data': 'Location Data',
    'device-identifiers': 'Device Identifiers',
    
    // Health & Medical
    'contains-phi': 'Contains PHI',
    'medical-history': 'Medical History',
    'biometric-data': 'Biometric Data',
    'mental-health-data': 'Mental Health Data',
    'health-pii': 'Health + PII',
    
    // Sensitive Personal Data
    'religious-philosophical-beliefs': 'Religious or Philosophical Beliefs',
    'racial-ethnic-origin': 'Racial or Ethnic Origin',
    'political-opinions': 'Political Opinions',
    'sexual-orientation-behavior': 'Sexual Orientation or Behavior',
    'trade-union-membership': 'Trade Union Membership',
    'gender-identity': 'Gender Identity',
    'sensitive-pii': 'Sensitive + PII',
    
    // Child & Minor Data
    'childrens-data-coppa': "Children's Data (COPPA)",
    'education-records': 'Education Records',
    'parental-consent-required': 'Parental Consent Required',
    
    // Academic & Professional
    'academic-records': 'Academic Records',
    'employment-records': 'Employment Records',
    
    // Psychographic & Behavioral
    'behavioral-data': 'Behavioral Data',
    'psychographic-data': 'Psychographic Data',
    'inferred-profiles': 'Inferred Profiles',
    'sensitive-inferences': 'Sensitive Inferences'
  },

  sensitivityDefinitions: {
    'public': 'Freely accessible, no restrictions on use or distribution.',
    'internal-use-only': 'Not public; restricted to internal organizational use.',
    'aggregated': 'Combined and anonymized across individuals; not individually identifiable.',
    'de-identified-anonymized': 'Processed to remove personal identifiers as defined by relevant laws.',
    'pseudoanonymized': 'Identifiers replaced but still potentially reversible with a key.',
    'contains-pii': 'Data that can directly or indirectly identify an individual (name, email, etc.).',
    'contact-information': 'Phone numbers, email addresses, home addresses.',
    'government-identifiers': 'SSN, passport number, Aadhaar, national IDs.',
    'financial-information': 'Bank details, credit card numbers, financial accounts.',
    'location-data': 'GPS, IP address, home/work address.',
    'device-identifiers': 'IMEI, MAC address, or other unique device IDs.',
    'contains-phi': 'Protected Health Information under HIPAA.',
    'medical-history': 'Past medical conditions or treatments.',
    'biometric-data': 'Fingerprints, facial scans, iris patterns.',
    'mental-health-data': 'Therapy notes, psychological evaluations.',
    'health-pii': 'Both identity and health data are present (high-risk).',
    'religious-philosophical-beliefs': 'Faith-based or worldview data.',
    'racial-ethnic-origin': 'Self-declared or inferred race/ethnicity.',
    'political-opinions': 'Party affiliation, ideological leanings.',
    'sexual-orientation-behavior': 'Self-declared or inferred.',
    'trade-union-membership': 'Union participation or affiliations.',
    'gender-identity': 'Cisgender, transgender, nonbinary, etc.',
    'sensitive-pii': 'High-risk category under GDPR/DPDP (e.g., sexual orientation + name).',
    'childrens-data-coppa': 'Data collected from individuals under age 13 (or 16 in GDPR).',
    'education-records': 'School records, learning assessments, grades, etc.',
    'parental-consent-required': 'Special consent needed under laws like COPPA or GDPR.',
    'academic-records': 'Transcripts, degrees, certifications.',
    'employment-records': 'Job titles, salaries, performance data.',
    'behavioral-data': 'User interactions, browsing, clicking patterns.',
    'psychographic-data': 'Beliefs, interests, values, lifestyle profiles.',
    'inferred-profiles': 'AI-generated inferences about personality, health, etc.',
    'sensitive-inferences': 'AI-derived info that would qualify as sensitive (e.g., mental health predictions).'
  },

  classificationTiers: {
    'tier1': {
      label: 'Tier 1 - Restricted/Highly Confidential',
      description: 'Contains the most sensitive data. Unauthorized use or exposure would cause severe legal, financial, or reputational harm.',
      examples: [
        'PII (Social Security Numbers, Passport)',
        'Raw healthcare data (HIPAA/PHI)',
        'Facial recognition training data with identifiable info',
        'Raw financial transactions',
        'Government or national security datasets',
        'Unanonymized user behavioral logs'
      ]
    },
    'tier2': {
      label: 'Tier 2 – Confidential',
      description: 'Sensitive data that needs protection but poses moderate risk if exposed.',
      examples: [
        'Employee records (excluding sensitive PII)',
        'Internal product roadmaps or strategies',
        'Model training data with weak identifiers',
        'Employee survey results'
      ]
    },
    'tier3': {
      label: 'Tier 3 – Internal / Proprietary',
      description: 'Proprietary data meant for internal use only. Exposure would be low-risk but still not intended for the public.',
      examples: [
        'A/B testing results',
        'Internal benchmark data',
        'Sales dashboards',
        'Website clickstream (without PII)'
      ]
    },
    'tier4': {
      label: 'Tier 4 – Public',
      description: 'Meant for public access; no harm if disclosed. Openly available data. No harm if shared or reused. Can be redistributed freely.',
      examples: [
        'Open datasets (e.g., MNIST, COCO, census data)',
        'Published research data',
        'Public web crawl datasets (permitted use)'
      ]
    }
  },

  modelTypes: {
    'GPAI': {
      label: 'General-Purpose AI Models',
      description: 'General-Purpose AI models capable of performing a wide range of tasks (e.g., GPT, Gemini, Claude). Often include LLMs and multimodal capabilities.'
    },
    'Task-Specific': {
      label: 'Task-Specific Model',
      description: 'Narrow models trained for a clearly defined use case (e.g., spam detection, cancer classification).'
    },
    'Domain-Specific': {
      label: 'Domain-Specific Model',
      description: 'Models specialized for specific domains like healthcare, finance, law etc.'
    },
    'Embedding': {
      label: 'Embedding Model',
      description: 'Models that convert inputs (text, image, etc.) into vector representations (e.g., OpenAI\'s text-embedding models).'
    },
    'Fine-Tuned': {
      label: 'Fine-Tuned Model',
      description: 'Any pre-trained model further trained on custom or domain-specific data. Covers Fine-tuned Foundation Model and Personalized Model.'
    },
    'RAG-Based': {
      label: 'RAG-Based Model',
      description: 'Retrieval-Augmented Generation systems that combine retrieval mechanisms with generative models.'
    }
  },

  dataTypes: [
    'Web Scraping Data',
    'News Articles',
    'Blog Posts',
    'Forum Posts',
    'Product Reviews',
    'Wikipedia Content',
    'Academic Papers',
    'Government Documents',
    'Stock Photos',
    'Artistic Images',
    'Satellite Imagery',
    'Medical Images',
    'Source Code',
    'Research Data',
    'Financial Transactions',
    'Biometric Data',
    // Add more as needed
  ]
};

