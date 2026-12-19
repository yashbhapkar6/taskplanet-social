# TaskPlanet Social — Mini Social Post Application

A clean, modern, mobile-friendly social post application inspired by the **Social Page** in the **TaskPlanet** app. Built with **React.js**, **Node.js + Express**, **MongoDB**, and **Basic CSS** (strictly **no TailwindCSS**).

---

## Features

- **Account Creation & Auth**
  - Sign up and log in with email and password (plus username on signup).
  - Passwords hashed securely with `bcryptjs` and sessions managed via JWT.
  - Stored inside the MongoDB `users` collection.
- **Create Post (Text, Image, or Both)**
  - Neither text nor image is mandatory — **either one is enough** to publish.
  - Upload photos directly from device (auto-compressed client-side and stored cleanly as data URLs so images persist even on Render's ephemeral filesystem) **or** paste an external image URL.
  - Delete your own posts anytime.
- **Public Social Feed**
  - Displays all posts from all users with author avatar, username, timestamp, text/image content, likes count, and comments count.
  - Filter tabs: **Latest**, **Trending**, **Photos**, and **My Posts**.
  - Live search across post text, usernames, and comments.
  - Community Pulse stats, Top Contributors leaderboard, and Recent Activity panel computed directly from the two collections.
  - Responsive desktop 3-column layout and TaskPlanet-style **mobile bottom navigation bar** with raised `+` create button.
- **Instant Likes & Comments**
  - **Optimistic UI updates** so likes and comments reflect immediately with automatic rollback on error.
  - Saves the **usernames** of everyone who liked or commented directly inside each post document.
  - Clickable **"Liked by ..."** summary opens a modal listing every username who liked the post.
  - Delete your own comments (or comments on your own post).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, Basic CSS (no TailwindCSS), `lucide-react` |
| Backend | Node.js, Express, JWT, `bcryptjs`, CORS |
| Database | MongoDB (Mongoose) — **strictly 2 collections: `users` and `posts`** |
| Deployment | Frontend: Vercel / Netlify · Backend: Render · DB: MongoDB Atlas |

---

## Folder Structure

```text
taskplanet-social/
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/db.js
│       ├── controllers/
│       │   ├── authController.js
│       │   └── postController.js
│       ├── middleware/auth.js
│       ├── models/
│       │   ├── User.js      # MongoDB collection: "users"
│       │   └── Post.js      # MongoDB collection: "posts"
│       ├── routes/
│       │   ├── authRoutes.js
│       │   └── postRoutes.js
│       └── server.js
├── frontend/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── public/
│   │   ├── _redirects       # Netlify SPA rewrite
│   │   └── favicon.svg
│   ├── vercel.json          # Vercel SPA rewrite
│   ├── vite.config.js
│   └── src/
│       ├── api/client.js
│       ├── components/
│       ├── context/AuthContext.jsx
│       ├── styles/
│       │   ├── global.css   # Pure CSS design tokens & base styles
│       │   └── components.css
│       ├── utils/
│       ├── App.jsx
│       └── main.jsx
├── render.yaml              # Render blueprint config
├── .gitignore
└── README.md
```

---

## MongoDB Collections (Strictly 2)

1. **`users`**: Stores `username`, `email`, hashed `password`, `bio`, `avatarColor`, `createdAt`, `updatedAt`.
2. **`posts`**: Stores `author`, `username`, `authorAvatarColor`, `text`, `image`, embedded `likes` array (`[{ user, username, createdAt }]`), `likesCount`, embedded `comments` array (`[{ user, username, avatarColor, text, createdAt }]`), `commentsCount`, `createdAt`, `updatedAt`.

No extra collections are created for likes, comments, activity, or sessions.

---

## Local Development Setup

### Prerequisites
- Node.js 18+
- MongoDB Atlas connection string **or** local MongoDB instance

### 1. Start the Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MONGODB_URI and JWT_SECRET
npm run dev
```
The API runs at `http://localhost:5000`. Check `http://localhost:5000/api/health`.

### 2. Start the Frontend
```bash
cd frontend
npm install
cp .env.example .env
# Default VITE_API_URL=http://localhost:5000
npm run dev
```
The app opens at `http://localhost:5173`.

---

## API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server & MongoDB health status |
| `POST` | `/api/auth/signup` | Public | Register user (`username`, `email`, `password`) |
| `POST` | `/api/auth/login` | Public | Log in (`email`, `password`) |
| `GET` | `/api/auth/me` | Bearer | Get current authenticated user |
| `PUT` | `/api/auth/profile` | Bearer | Update bio |
| `GET` | `/api/posts` | Optional | Public feed (`?filter=all\|trending\|images\|my&search=&page=1`) |
| `GET` | `/api/posts/:id` | Public | Fetch single post |
| `POST` | `/api/posts` | Bearer | Create post (`text` and/or `image`) |
| `DELETE` | `/api/posts/:id` | Bearer | Delete own post |
| `POST` | `/api/posts/:id/like` | Bearer | Toggle like/unlike (saves username) |
| `POST` | `/api/posts/:id/comments` | Bearer | Add comment (saves username) |
| `DELETE` | `/api/posts/:id/comments/:commentId` | Bearer | Delete own comment |

---

## Deployment Guide

### Step 1: MongoDB Atlas (Database)
1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and password under **Database Access**.
3. Under **Network Access**, allow access from anywhere (`0.0.0.0/0`) so Render can connect.
4. Copy the connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/taskplanet_social?retryWrites=true&w=majority
   ```

### Step 2: Push to a Public GitHub Repository
From inside `taskplanet-social/`:
```bash
git init
git add .
git commit -m "Initial commit: TaskPlanet Mini Social Post App"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

### Step 3: Deploy Backend on Render
1. Go to [Render](https://render.com) → **New → Web Service** and connect your GitHub repo.
2. Configure:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
3. Add Environment Variables:
   - `MONGODB_URI`: your Atlas connection string
   - `JWT_SECRET`: a strong random secret string
   - `CLIENT_URL`: your Vercel/Netlify URL (you can update this right after deploying the frontend)
4. Copy your deployed Render backend URL (e.g. `https://taskplanet-social-backend.onrender.com`).

### Step 4: Deploy Frontend on Vercel (or Netlify)
1. **Vercel**: Import the GitHub repo, set **Root Directory** to `frontend`, **Framework Preset** to `Vite`, and add Environment Variable:
   - `VITE_API_URL`: `https://<your-render-backend>.onrender.com`
2. **Netlify**: Import the GitHub repo, set **Base directory** to `frontend`, **Build command** to `npm run build`, **Publish directory** to `dist`, and add `VITE_API_URL`.
3. Update `CLIENT_URL` on Render with your live frontend URL (no trailing slash) and redeploy Render if needed.

---

## Notes
- **No TailwindCSS**: All styling lives in pure CSS files (`frontend/src/styles/global.css` and `frontend/src/styles/components.css`).
- **Image Persistence on Render**: Uploaded images are compressed client-side and stored inside the `posts` MongoDB document as base64 data URLs, so they never vanish when Render restarts free-tier dynos.
