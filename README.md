<div align="center">

# BriefReady

**Turn vague client requests into clear, confirmed project briefs.**

Code Astra Hackathon · Round 2 · Team Remi

[Live site]([https://YOUR-SITE.onrender.com](https://briefready-anw3.onrender.com)) · [Try the demo]([https://YOUR-SITE.onrender.com/#demo](https://briefready-anw3.onrender.com/#demo))

</div>

---

## The problem

Freelancers and small teams get project requests over chat or email, usually something like *"Build a modern website quickly."* That request doesn't say how many pages are needed, what the site must do, who provides the content, what "quickly" means, or what "done" looks like. Builder and client each fill the gaps with their own assumptions, and the gaps only show up after work has started, as rework and disputes.

Existing approaches don't fix this:

- Chat and email have no structure, so nobody can see what is confirmed and what is still open.
- Vague words like "simple", "modern" or "niche" are accepted without being defined.
- Builders write their own questionnaires every time, which is slow and often incomplete.
- AI tools tend to silently invent missing details instead of asking the client.

## The solution

BriefReady is a third-party website that sits between client and builder. The client pastes or writes a request. The AI turns it into a checklist of details, marks each one **confirmed**, **unclear** or **missing**, flags vague words, and only then sends the checked brief to the builder. A roadmap and completion status are generated automatically.

**The tool never invents requirements.** Anything not stated in the request is shown as missing, and the client is asked.

### Workflow

| 1. Request | 2. AI checklist | 3. Client fills in | 4. Vague-term check | 5. Sent to builder | 6. Roadmap and status |
|---|---|---|---|---|---|
| Client pastes the request | Every needed detail is listed and status-marked | Client edits and completes items; can be nudged | Vague words are flagged and must be defined | Builder reviews, adds questions, gets edit notifications | Roadmap generated; completion updates as items are confirmed |

## Planned features

- Builder and client chat attached to the project and its details
- AI checklist generated from the request, quoting the client's own words
- Status on every detail: confirmed, unclear or missing
- Editable checklist for both client and builder
- Edit notifications when the client changes a detail
- Completion status showing how much of the brief is confirmed
- AI-generated builder roadmap built from the confirmed brief
- Extra checklist items sent by the builder to the client
- Multi-project dashboard
- Pressure button that reminds the client to finish open items
- Vague-term flagging (simple, modern, niche…) with a request for a definition

## What's in this repo

This repository is the **marketing and demo website** for BriefReady: a static site built with HTML, CSS and vanilla JavaScript, with GSAP for animation.

The **live demo** section is a rule-based simulation of the planned Gemini-powered analysis. It runs entirely in the browser, sends nothing anywhere, and follows the core rule: unstated details stay *missing* until a person answers.

```
.
├── index.html        # single-page site
├── css/style.css     # dark "Midnight Brief" theme
├── js/
│   ├── main.js       # GSAP animations + demo UI
│   ├── demo.js       # rule-based checklist and vague-term detection
│   ├── bg.js         # animated node-network background
│   ├── gsap.min.js
│   └── ScrollTrigger.min.js
└── render.yaml       # Render static-site config
```

## Run locally

No build step needed.

```bash
# option 1: just open index.html in your browser
# option 2: serve it
npx serve .
```

## Deploy

Hosted as a **Static Site on Render**: build command empty, publish directory `.` (see `render.yaml`). Every push to `main` redeploys automatically.

## Planned tech stack

| Layer | Technology |
|---|---|
| Frontend | React with Tailwind CSS |
| Backend | Node.js with Express, REST API |
| Database | PostgreSQL or Firebase |
| AI | Gemini API (checklist, status labelling, vague-term detection, roadmap) |
| Notifications | In-app (email as a stretch goal) |
| Hosting | Vercel / Render |

## Responsible design

- **Privacy:** requests are visible only to the client and builder on that project; collect only what is needed; users can delete their projects and data.
- **Security:** secure login, role-based access, encryption in storage and transfer, and an edit history of who changed what and when.
- **Human oversight:** AI suggests, people confirm. Missing stays missing until a person answers, and any AI suggestion can be accepted, edited or removed.
- **Transparency:** every checklist item quotes the original request, flagged terms show why, and AI output is marked as a draft.

## Development plan

1. **Planning:** requirements, features, vague-term list, UI design
2. **Frontend:** request page, editable checklist, dashboard, chat UI
3. **Backend:** APIs, database, project and notification logic
4. **AI integration:** Gemini for checklist, status, vague-term flagging and roadmap
5. **Testing:** sample requests, accuracy, edit flow, notifications
6. **Deployment:** deploy and prepare the final demonstration

## Expected impact

Fewer misunderstandings, less rework, time saved, better collaboration and clear expectations, so client and builder start every project with the same confirmed understanding.

## Team Remi

- Ayush Narayanankattil
- Antony Stephen
- Amal Biju M
- Shantanu Raj Pillai
