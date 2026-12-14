# BriefReady

**Know what they mean, before you build.**

BriefReady turns one vague client request into a confirmed project brief. Every detail is marked **confirmed**, **unclear** or **missing**, and nothing is ever guessed.

Built for the **Code Astra Hackathon** by **Team Remi**.

## Features

### 1. A real app workspace
- Sign up and sign in as a **Client** or a **Builder**
- Manage multiple projects in one dashboard
- Built-in chat, nudges and editing between client and builder
- Demo account available for a quick look

### 2. Live progress and automatic roadmap
- A progress bar tracks every confirmed detail
- The roadmap builds itself from confirmed details, grouped into phases
- Tasks show as **ready** or **blocked**, with what each one still needs

### 3. AI-powered detail extraction
- Add your own Gemini API key to extract details with AI
- Every item must quote the client's request, and quotes are verified against the original text
- Anything without evidence is marked **missing**
- Falls back to the built-in analyzer when AI is unavailable

### Also included
- Vague-term detection: words like "modern" or "clean" must be defined before sending
- Question generator for the client, ranked by priority
- Exportable brief
- Dark and light mode toggle
- GSAP-powered animations: scroll effects, counters, marquee, magnetic buttons and 3D card tilt

## Responsible AI

- **Humans confirm, AI drafts.** Missing stays missing until a person answers.
- **Quoted evidence.** Each item cites the client's own words.
- **Your key, your data.** The Gemini key stays in your browser and is sent only to Google.

## Tech stack

- HTML, CSS and vanilla JavaScript, with no build step
- [GSAP](https://gsap.com) and ScrollTrigger for animation
- Google Gemini API (optional) for AI extraction
- Browser `localStorage` for data (demo only, no backend)

## Project structure

```
index.html
css/
  style.css     core styles
  theme.css     dark mode and visual polish
js/
  app.js        app logic, auth, UI
  engine.js     analyzer, roadmap, questions
  ai.js         Gemini integration
  fx.js         theme toggle and animations
  gsap.min.js
  ScrollTrigger.min.js
```

## Run locally

No install needed. Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
```

## Deploy

It is a static site. On [Render](https://render.com), create a **Static Site**, leave the build command empty and set the publish directory to `.`

## Resetting data

All data is stored in your browser. To reset, open the browser console and run:

```js
localStorage.clear(); location.reload();
```

## Note

Accounts and projects are stored locally in each browser as a demo. They are not shared between users or devices.

## Team Remi

Ayush Narayanankattil · Antony Stephen · Amal Biju M · Shantanu Raj Pillai
