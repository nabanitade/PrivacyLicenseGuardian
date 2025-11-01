/**
 * Enforcement Instructions Generator
 * Generates comprehensive enforcement instructions for 10+ integration methods
 */

export class EnforcementGenerator {
  generate(formData) {
    const baseUrl = this.extractBaseUrl(formData.websiteUrl);
    const licenseUrl = `${baseUrl}/license/AiPrivacyLicense-1.0`;

    return `AI PRIVACY LICENSE ENFORCEMENT GUIDE
====================================

Generated from: https://www.aiprivacylicense.com
Date: ${new Date().toLocaleDateString()}

WHERE TO HOST THE AI PRIVACY LICENSE FILE
==========================================

To activate protection, your license file must be publicly accessible at a consistent URL. All enforcement methods (robots.txt, HTTP headers, meta tags, etc.) must point to this file.

Recommended URL Structure:
${licenseUrl}

You may also offer optional formats for download:
${licenseUrl}.txt
${licenseUrl}.md
${licenseUrl}.pdf

📁 How to Host the File

🌐 If You're Using a Static Site (e.g. Vercel, Netlify, GitHub Pages, Cloudflare Pages):
1. Create a folder called "license" in your public/ directory.
2. Add your license file as: /public/license/AiPrivacyLicense-1.0
3. This will make the license publicly available at: ${licenseUrl}

⚙️ If You're Using a Backend Framework (e.g. Next.js, Express, Flask):
1. Create a static route to serve the license file from /license/AiPrivacyLicense-1.0.
2. Example (Node.js + Express):
   app.use('/license', express.static('license'));
3. Place your license file in a folder named "license" at your project root.

🧾 File Format
You can host your license as:
- .txt (plaintext)
- .md (Markdown)
- .html (rich content page with license terms + download link)
- .pdf (optional download)

Make sure it's:
- Publicly accessible
- Not behind authentication
- Not blocked by rate limiting, robots.txt, or headers

Why This Matters
All of the following reference this license URL to enforce your license:
- robots.txt
- ai-privacy-license-link HTTP header
- <meta> tags
- JSON-LD Schema
- SPDX tags
- GitHub badges

If the file is missing or inaccessible at the specified URL, these tools will not know where to find your license and license enforcement fails.


INTEGRATION METHODS
===================

1. ROBOTS.TXT
---------------
Add this line to your robots.txt file to your website's root to indicate the AI Privacy License to crawlers:

# AI Privacy License Enforcement
ai-privacy-license-link: ${licenseUrl}


2. HTTP HEADER
---------------
Add this HTTP header to your server configuration to signal AI Privacy License to automated systems:

ai-privacy-license-link: ${licenseUrl}


3. HTML META TAG
-----------------
Add this tag to your site's <head> to signal license terms to scrapers or bots not honoring robots.txt:

<meta name="ai-privacy-license-link" content="${licenseUrl}" />


4. JSON-LD LICENSE DECLARATION
--------------------------------
Use this for semantic web crawlers and structured data compliance on data marketplaces or scientific datasets:

{
  "@context": "https://schema.org",
  "@type": "Dataset",
  "license": "${licenseUrl}"
}


5. SPDX TAG
------------
Add this line to dataset files, code repos, or documentation to clearly declare this license programmatically:

SPDX-License-Identifier: AiPrivacyLicense-1.0


6. LICENSE BADGE
-----------------
Add this to your GitHub README, dataset page, or API docs to display license compliance:

[![AI Privacy License](https://img.shields.io/badge/AI%20Privacy%20License-AiPrivacyLicense--1.0-blue)](${licenseUrl})


7. CLOUDFLARE HEADER
---------------------
Add this header in your Cloudflare dashboard to automatically broadcast your AI Privacy License to all bots, crawlers, and users at the edge:

ai-privacy-license-link: ${licenseUrl}

How to Add It in Cloudflare:
1. Go to your Cloudflare Dashboard
2. Select your domain
3. Navigate to Rules → Transform Rules → Response Header Modification
4. Click Create Rule
5. Condition: URI Path matches *
6. Action: Set Response Header
   - Header Name: ai-privacy-license-link
   - Value: ${licenseUrl}
7. Save and deploy

This ensures your license travels with every request — even through cached responses, APIs, or CDNs.


8. INTEGRATE INTO TERMS OF USE
-------------------------------
Add the "AI Privacy License – Website & Asset Governance Terms" section into your Terms of Use. Immediately following this section, embed your full generated AI Privacy License in your Terms of Service to ensure your parameters are visible and legally enforceable.

AI Privacy License – Website & Asset Governance Terms

All or part of the content, datasets, or materials provided on this website ("Licensed Data") are governed by the AI Privacy License (https://www.aiprivacylicense.com), provided by Privacy License (https://www.privacylicense.ai). The AI Privacy License is a standardized, machine-readable, legally enforceable framework that specifies governance parameters for how Licensed Data may be used, including (but not limited to) restrictions on AI training, requirements for attribution, commercial use permissions, pre-clearance requirements, non-disclosure obligations, and model registration rules.

Website-Wide Application
Unless otherwise stated, all Licensed Data on this website is governed by the website-wide Data Governance Profile set out in the AI Privacy License section below. By accessing, downloading, copying, using, or distributing any Licensed Data, you agree to comply with the most current version of the applicable Data Governance Profile and the AI Privacy License in full.

Individual Asset Profiles
Certain specific content items (including datasets, downloadable files, articles, images, videos, or other media) may carry their own AI Privacy License parameters, which will be displayed:
1. On the page where the content appears; or
2. In an accompanying "Data Governance Profile" section linked directly from the asset.

When an Individual Asset Profile is provided, those parameters override the website-wide settings for that specific asset.

Your Obligations
By accessing, downloading, copying, using, or distributing any Licensed Data, you agree to comply with:
1. The applicable Data Governance Profile (website-wide or individual asset-specific) and the AI Privacy License in full.
2. All AI Privacy License restrictions, including attribution, training permissions, commercial use limitations, pre-clearance requirements, NDA compliance, and model registration obligations.

Any breach of the AI Privacy License or the applicable Data Governance Profile immediately terminates your rights to use the Licensed Data and any derivatives thereof, without prejudice to the Data Owner's legal remedies. The AI Privacy License format is provided by Privacy License (https://www.privacylicense.ai) solely as a standardized framework; Privacy License is not a party to any agreement between you and the Data Owner and assumes no liability for enforcement, disputes, or damages.


PLATFORM INTEGRATIONS
=====================

HUGGING FACE INTEGRATION
-------------------------

To integrate the AI Privacy License into your Hugging Face dataset or model repo:

1. Upload the License File
   Add your license file (AiPrivacyLicense-1.0.txt) directly to the root of your dataset or model repository.

2. Update the README or Dataset Card
   In your README.md (for models) or dataset_card.md (for datasets), include the following badge and license declaration:

## 🛡️ AI Privacy License

[![AI Privacy License](https://img.shields.io/badge/AI%20Privacy%20License-AiPrivacyLicense--1.0-blue)](https://huggingface.co/datasets/yourusername/yourdataset/blob/main/AiPrivacyLicense-1.0.txt)

This dataset is protected under the **AI Privacy License (AiPrivacyLicense-1.0)** by [https://www.aiprivacylicense.com](https://www.aiprivacylicense.com).

See the included \`AiPrivacyLicense-1.0.txt\` for full legal terms.  
For questions, licensing, or model registration, visit [aiprivacylicense.com](https://www.aiprivacylicense.com).

SPDX-License-Identifier: AiPrivacyLicense-1.0

Example Hugging Face Repo Structure:
/your-hf-dataset-or-model-repo
├── AiPrivacyLicense-1.0.txt
├── README.md              # (for models)
├── dataset_card.md        # (for datasets)
├── config/
│   └── config.json
├── data/
│   ├── train.csv
│   └── test.csv
├── model/
│   └── model.bin
└── scripts/
    └── preprocess.py


KAGGLE INTEGRATION
-------------------

To integrate the AI Privacy License into your Kaggle dataset or notebook:

1. Upload the License File
   Add your license file (AiPrivacyLicense-1.0.txt) directly to your Kaggle dataset or notebook files during upload.

2. Add AI Privacy License Info to the Dataset or Notebook Description
   Include the following badge and license text in your dataset or notebook description:

## 🛡️ AI Privacy License

[![AI Privacy License](https://img.shields.io/badge/AI%20Privacy%20License-AiPrivacyLicense--1.0-blue)](https://www.kaggle.com/datasets/yourusername/yourdataset/code)

This dataset is protected under the **AI Privacy License (AiPrivacyLicense-1.0)** by [https://www.aiprivacylicense.com](https://www.aiprivacylicense.com).

See the included \`AiPrivacyLicense-1.0.txt\` for full legal terms.  
For licensing inquiries or model registration, visit [aiprivacylicense.com](https://www.aiprivacylicense.com).

SPDX-License-Identifier: AiPrivacyLicense-1.0

Notes for Kaggle Users:
- Kaggle does not support custom headers (like ai-privacy-license-link) or JSON-LD structured data.
- Therefore, it's critical to:
  a. Upload the actual .txt license file.
  b. Clearly mention the license in the description.
  c. Include the badge and SPDX tag for discoverability and enforceability.


GITHUB INTEGRATION
-------------------

Integrate the AI Privacy License into your GitHub repository to protect datasets, documentation, or models.

Step-by-Step GitHub Integration:

1. Add Your License File
   Include your AI Privacy License in the root of your repo as: AiPrivacyLicense-1.0.txt
   Make sure it includes the full license text with metadata. This allows GitHub users and crawlers to easily locate your license terms.

2. Add License to Your README.md
   Assuming your license file is in the root of the repo, include the following section in your README file:

## 🛡️ AI Privacy License

[![AI Privacy License](https://img.shields.io/badge/AI%20Privacy%20License-AiPrivacyLicense--1.0-blue)](./AiPrivacyLicense-1.0.txt)

This repository is protected under the **AI Privacy License (AiPrivacyLicense-1.0)**

See \`AiPrivacyLicense-1.0.txt\` for full legal terms.  
Learn more: [AIPrivacyLicense.com](https://www.aiprivacylicense.com)

3. Add SPDX Identifier
   You can add a comment to code or data files:
   SPDX-License-Identifier: AiPrivacyLicense-1.0
   
   GitHub and SPDX-aware tools will recognize and tag this license automatically.

Example Repo Structure:
/my-project
  ├── AiPrivacyLicense-1.0.txt
  ├── README.md
  ├── data/
  ├── model/
  └── scripts/


END OF ENFORCEMENT GUIDE
========================

For the most up-to-date information and additional resources, visit:
https://www.aiprivacylicense.com

Support: https://privacylicense.ai/contact
`;
  }

  extractBaseUrl(websiteUrl) {
    if (!websiteUrl) {
      return '<your-website-url>';
    }

    try {
      const url = new URL(websiteUrl.startsWith('http') ? websiteUrl : `https://${websiteUrl}`);
      return url.origin;
    } catch (e) {
      // If URL parsing fails, try to clean it up
      return websiteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
    }
  }
}

