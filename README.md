# BriefReady

### Know what they mean, before you build.

**BriefReady** is an AI-assisted project requirement analysis platform that transforms vague client requests into clear, structured, and actionable project briefs.

It identifies missing information, highlights ambiguous requirements, generates follow-up questions, and creates an automated development roadmap — helping clients and builders establish a shared understanding before development begins.

Developed for the **Code Astra Hackathon** by **Team Remi**.

---

## Key Features

### 1. Project Management & Collaboration
- Role-based access for Clients and Builders.
- User registration and login.
- Dashboard for managing multiple projects.
- Built-in client–builder chat, questions, and nudges.
- Demo account with sample projects.

### 2. Intelligent Requirement Analysis
- Converts natural-language requests into structured requirements.
- Classifies each requirement as **Confirmed, Unclear, or Missing**.
- Provides supporting quotes, explanations, and follow-up questions.
- Highlights relevant sections of the original request.
- Allows manual editing and status updates.

### 3. AI-Powered Extraction
- Optional integration with the Google Gemini API.
- Supports multiple Gemini models with fallback options.
- Verifies extracted quotes against the original request.
- Unsupported requirements are automatically marked as Missing.
- Built-in rules-based analyzer works when AI is unavailable.

### 4. Automated Roadmap & Progress Tracking
- Dynamic progress tracking based on requirement statuses.
- Automatically generates development phases and tasks.
- Identifies tasks as **Ready** or **Blocked**.
- Explains what information is still needed to unblock tasks.

### 5. Additional Features
- Detection and clarification of vague terms such as "modern" and "clean".
- Priority-based follow-up question generation.
- Editable project briefs.
- Copy and print functionality.
- Dark and light themes.
- Responsive interface with GSAP-powered animations and interactive effects.

---

## Responsible AI

BriefReady follows a human-centred approach to AI:

- **Humans confirm, AI drafts:** AI never assumes missing requirements are confirmed.
- **Evidence-based extraction:** Every AI-generated Confirmed or Unclear requirement must include a verifiable quote from the original request.
- **Transparent uncertainty:** Missing information remains explicitly marked until clarified.
- **User-controlled AI:** Users provide their own Gemini API key, which is stored in browser storage and sent directly to Google's API.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and responsive layouts |
| JavaScript | Application logic and state management |
| Google Gemini API | AI-powered requirement extraction |
| GSAP & ScrollTrigger | Animations and interactive effects |
| localStorage | Browser-based data persistence |
| Render | Static website hosting |
| GitHub | Version control and deployment source |

---

## Project Architecture

BriefReady is a client-side **Single Page Application (SPA)** built using vanilla JavaScript. It does not require a backend or a build process.

```text
BriefReady/
│
├── index.html
│
├── css/
│   ├── style.css
│   └── theme.css
│
└── js/
    ├── app.js
    ├── engine.js
    ├── ai.js
    ├── fx.js
    ├── gsap.min.js
    └── ScrollTrigger.min.js
```

### Core Modules

- **app.js** – Application state, authentication, dashboard, navigation, and UI interactions.
- **engine.js** – Rules-based analysis, vague-term detection, question generation, and roadmap creation.
- **ai.js** – Gemini integration, prompt generation, and evidence verification.
- **fx.js** – Theme management and visual effects.

---

## Getting Started

### Clone the Repository

```bash
git clone https://github.com/amalbijum-dev/BriefReady.git
```

### Navigate to the Project

```bash
cd BriefReady
```

### Run Locally

No installation or build process is required. You can open `index.html` in a browser or run a local development server:

```bash
npx serve .
```

---

## Deployment

BriefReady can be deployed as a static website using [Render](https://render.com).

1. Create a new **Static Site** on Render.
2. Connect the GitHub repository.
3. Leave the build command empty.
4. Set the publish directory to `.`.
5. Deploy the application.

---

## Data Storage & Limitations

BriefReady currently uses browser `localStorage` to store accounts, projects, sessions, AI settings, and theme preferences.

**Current limitations:**
- Data is restricted to the browser and device where it was created.
- Client–Builder collaboration works within the same browser storage.
- There is no shared database or backend authentication.
- Gemini API usage requires the user's own API key.

A future production version could introduce a Node.js backend, a shared database, and secure authentication to support collaboration across multiple users and devices.

---

## Future Scope

- Backend integration and centralized database.
- Secure authentication and role-based authorization.
- Real-time collaboration across devices.
- Cloud-based project storage and synchronization.
- Enhanced AI-powered requirement analysis and project planning.

---

## Development Team — Team Remi

Developed for the **Code Astra Hackathon**.

- Ayush Narayanankattil
- Antony Stephen
- Amal Biju M
- Shantanu Raj Pillai

---

**BriefReady — Turning unclear ideas into clear plans.**

**Repository:** [github.com/amalbijum-dev/BriefReady](https://github.com/amalbijum-dev/BriefReady)
