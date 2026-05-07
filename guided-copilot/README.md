# 🤖 Guided Copilot — AI Platform

An AI-powered multi-intent chat assistant that guides users through structured conversations using role-based dropdowns, intelligent responses, and dynamic follow-up questions.

**Live Demo:** [your-app.vercel.app](https://your-app.vercel.app) *(update after deploy)*  
**Backend API:** [your-api.onrender.com](https://your-api.onrender.com) *(update after deploy)*

---

## 👥 Team Roles

| # | Role | Responsibilities |
|---|------|----------------|
| 1 | Data Engineer | Dataset collection, knowledge base preparation, COPILOT corpus |
| 2 | Guided Input Developer | Dropdown UI, multi-step forms, input validation, user journey |
| 3 | Intelligence Layer Developer | Rule-based intent engine, AI integration (Groq/Llama 3.1), follow-up logic, debugging |
| 4 | Frontend UI/UX Developer | Chat interface, response cards, styling, animations |
| 5 | Backend Developer | REST API endpoints, Express server, session management, test debugging |
| 6 | DevOps & Deployment Engineer | GitHub repo, Render/Vercel deployment, production setup |

---

## 🏗️ Project Structure

```
guided-copilot/
├── backend/
│   ├── server.js          # Express server + Groq AI integration
│   ├── package.json       # Node.js dependencies
│   ├── test_backend.js    # Backend test suite
│   └── .env               # Environment variables (NOT committed)
├── frontend/
│   ├── index.html         # Landing/role selection page
│   ├── main.html          # Main chat interface
│   ├── loading.html       # Loading screen
│   ├── script.js          # Frontend logic + API calls
│   ├── style.css          # Global styles
│   └── landing.js         # Landing page interactions
├── .env.example           # Environment variable template
├── .gitignore             # Files to exclude from git
└── README.md              # This file
```

---

## ⚙️ Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend:** Node.js, Express.js
- **AI Model:** Groq SDK — Llama 3.1 8B Instant
- **Deployment:** Render (backend) + Vercel (frontend)

---

## 🚀 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/intents` | Returns all roles and their dropdown options |
| POST | `/api/chat` | Main conversation — returns structured AI response |
| POST | `/api/followup` | Generates 4 follow-up questions based on last answer |
| GET | `/api/test` | Health check — confirms Groq API is connected |

---

## 🔧 Local Setup

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/guided-copilot.git
cd guided-copilot

# 2. Install backend dependencies
cd backend
npm install

# 3. Create .env file
cp ../.env.example .env
# Add your GROQ_API_KEY in .env

# 4. Start backend
npm start

# 5. Open frontend/index.html in browser
```

---

## 🌐 Deployment

- **Backend** → [Render.com](https://render.com) (Free Web Service)
- **Frontend** → [Vercel.com](https://vercel.com) (Free Static Site)

---

## 📄 Environment Variables

```
PORT=3000
GROQ_API_KEY=your_groq_api_key_here
```

Get your free Groq API key at: https://console.groq.com
