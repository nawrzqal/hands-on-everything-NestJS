# Stellora: A Celestial Space for Ideas

**Stellora** is a celestial space for thinkers, storytellers, and curious minds. Inspired by the stars and powered by words, it provides a seamless, distraction-free platform for publishing profound thoughts and sharing experiences.

---

## Core Features & User Capabilities

Stellora is designed as a fully interactive ecosystem, blending an immersive reading experience with powerful publishing and community tools—bringing the best industry-standard features into one platform.

### 1. Reading Experience & Discovery
* **Personalized Feed:** A dynamic homepage featuring a "For You" algorithm tailored to user interests, alongside a chronological "Following" feed.
* **Topics to Follow:** Users can follow specific domains (e.g., Technology, Philosophy, Design) rather than just individual writers, ensuring their feed is populated with highly relevant content.
* **Text Highlighting:** Readers can highlight specific sentences or paragraphs that resonate with them, saving them to their profile and making those highlights visible to the writer and other readers.
* **Reading Lists & Bookmarks:** The ability to save articles for later and curate personalized reading lists or collections.
* **Estimated Reading Time:** Automated calculation of read time (e.g., "5 min read") displayed on every article card.

### 2. Content Creation & Publishing
* **Advanced Block Editor:** A frictionless, Medium-style WYSIWYG editor supporting rich text, code blocks, embedded media, and seamless image uploads.
* **Drafts & Scheduled Publishing:** Writers can safely store works-in-progress and schedule articles to go live at a specific date and time.
* **Publications (Spaces):** The ability for users to create or collaborate on shared publications—dedicated hubs with their own branding, editors, and contributing writers.
* **SEO & Meta Data:** Built-in tools for writers to customize article slugs, meta descriptions, and cover images to optimize search engine visibility.

### 3. Social Engagement & Community
* **Nuanced Appreciation (Claps/Likes):** Instead of a binary "like," readers can express the degree to which they enjoyed an article by offering multiple claps or tiered reactions.
* **Deep Discussions (Responses):** A structured thread system where comments are treated as mini-articles, encouraging thoughtful debate rather than simple remarks.
* **Following System:** Users can follow both their favorite writers and active publications to receive instant updates.

### 4. Writer Analytics & Monetization
* **Writer Dashboard:** Comprehensive analytics providing writers with deep insights into their performance, including total views, actual reads, read-ratio percentages, and audience demographics.
* **Premium Content (Paywall):** An optional system allowing writers to place select articles behind a paywall, offering exclusive content to subscribed readers.

### 5. Comprehensive Admin Panel
* **Centralized Dashboard:** A high-level overview of platform metrics, including user growth, article counts, financial analytics (if monetized), and daily engagement rates.
* **User & Role Management:** Administrators can view all registered users, assign specific roles (e.g., Admin, Editor, Premium User), and manage account suspensions.
* **Content Moderation:** A dedicated interface for reviewing flagged articles, comments, and users, ensuring the platform remains a high-quality, safe environment.
* **Topic & Tag Management:** Admin controls to curate, merge, or feature specific topics within the ecosystem.

---

## Technical Architecture Overview

To ensure high performance, security, and scalability, Stellora's backend is engineered using production-grade patterns:

* **Framework & Language:** Built with NestJS and strict TypeScript, adhering to SOLID principles and a modular, clean architecture design.
* **Database Management:** Relational data is structured in PostgreSQL, utilizing Prisma ORM for robust schema design, safe migrations, and highly efficient queries.
* **API Design:** A strictly typed REST API utilizing DTOs, `class-validator`, and centralized error handling to ensure data integrity and seamless frontend communication.