# 🔥 IRON.FIT — Premium AI Fitness Planner SaaS

> Earn the strongest version of you.

A production-ready full-stack AI fitness platform built with Next.js 16, TypeScript, Tailwind CSS, MongoDB, Mongoose, NextAuth v5, Zustand, TanStack Query, and silent AI provider support with deterministic fallback generation.

---

## ✨ What's Included

| Feature | Status |
|---|---|
| AI Workout Plan Generation | ✅ |
| Multi-step Profile Form | ✅ |
| Goal Cards (Fat Loss, Muscle Gain, Recomp, General Fitness) | ✅ |
| 7-Day Schedule View with Day Navigator | ✅ |
| Save / View / Rename / Delete Plans | ✅ |
| PDF Export (dark branded layout) | ✅ |
| Dashboard Stats Cards | ✅ |
| Auth (Email/Password + Google OAuth) | ✅ |
| MongoDB Atlas + Mongoose | ✅ |
| Zustand Plan Store (persisted) | ✅ |
| TanStack Query (caching & mutations) | ✅ |
| Dark tactical fitness UI | ✅ |
| Mobile responsive navbar | ✅ |
| Toast notifications (success/error) | ✅ |
| Loading skeletons | ✅ |
| Empty states | ✅ |
| Vercel ready | ✅ |

---

## 🛠 Tech Stack

| Layer | Tech |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS + CSS Variables |
| Database | MongoDB Atlas + Mongoose |
| Auth | NextAuth v5 Beta |
| AI | Silent backend AI provider |
| State | Zustand (persisted) |
| Data Fetching | TanStack Query v5 |
| PDF | jsPDF |
| Icons | Lucide React |
| Deployment | Vercel |

---

## 🚀 Getting Started

### 1. Install

```bash
cd iron-fit-nextjs
npm install
```

### 2. Environment Variables

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

```env
# MongoDB Atlas
MONGODB_URI="mongodb+srv://user:password@cluster.mongodb.net/ironfit?retryWrites=true&w=majority"

# NextAuth — run: openssl rand -base64 32
AUTH_SECRET="your-secret-here"
NEXTAUTH_SECRET="your-secret-here"
NEXTAUTH_URL="http://localhost:3000"

# Google OAuth (optional)
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."

# AI provider (optional)
ANTHROPIC_API_KEY="replace-with-provider-key"
ANTHROPIC_MODEL="claude-sonnet-4-20250514"
```

### 3. Database Setup

Create a MongoDB Atlas database and set `MONGODB_URI`. Mongoose creates the required collections and indexes at runtime.

### 4. Run

```bash
npm run dev
# → http://localhost:3000
```

---

## 🗄 Database Options

| Provider | Free Tier | Link |
|---|---|---|
| **MongoDB Atlas** | Shared cluster | [mongodb.com/atlas](https://www.mongodb.com/atlas) |
| Railway MongoDB | Usage-based | [railway.app](https://railway.app) |

---

## ☁️ Deploy to Vercel

```bash
npm i -g vercel
vercel
```

Add all env vars in Vercel dashboard → Settings → Environment Variables.

Set `NEXTAUTH_URL` to your production domain.

---

## 📁 Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/   # NextAuth handler
│   │   ├── auth/register/        # User registration
│   │   ├── generate/             # AI plan generation
│   │   ├── plans/[id]/           # CRUD + progress for saved plans
│   │   └── user/                 # Profile management
│   ├── dashboard/                # User dashboard
│   ├── generate/                 # AI Coach multi-step form
│   ├── library/                  # Program browser
│   ├── plans/[id]/               # Plan details + progress
│   ├── settings/                 # User settings
│   ├── login/ signup/            # Auth pages
│   └── layout.tsx / globals.css
├── components/
│   ├── ui/                       # Toast system
│   ├── AuthForm.tsx              # Login/signup with password toggle
│   ├── DashboardClient.tsx       # Stats cards + plan list
│   ├── FeaturesSection.tsx
│   ├── Footer.tsx
│   ├── GenerateClient.tsx        # Generate flow + animated loader
│   ├── HeroSection.tsx
│   ├── NavBar.tsx                # Mobile responsive
│   ├── PlanView.tsx              # Plan display + PDF export
│   ├── ProfileForm.tsx           # 3-step form with goal cards
│   └── WeaponGrid.tsx            # Goal cards (Fat Loss, Muscle Gain etc)
├── hooks/
│   └── usePlans.ts               # TanStack Query hooks
├── lib/
│   ├── ai.ts                     # Silent AI provider integration
│   ├── auth.ts                   # NextAuth config
│   ├── pdf.ts                    # jsPDF export
│   ├── db.ts / mongodb.ts        # Mongo clients
│   ├── models.ts                 # Mongoose models
│   ├── validation.ts             # Zod validation
│   └── utils.ts
├── store/
│   └── planStore.ts              # Zustand persisted store
├── types/
│   └── index.ts                  # All TypeScript types
└── middleware.ts                  # Route protection
```

---

## 📝 NPM Scripts

```bash
npm run dev         # Development server
npm run build       # Production build
npm run start       # Production server
npm run lint        # ESLint
```
