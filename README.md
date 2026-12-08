# Campus Lost & Found with Image Matching

Students report lost items, staff log found items with photos, and the app ranks the closest-looking found items for every lost report using pretrained CNN embeddings and cosine similarity.

## Architecture

| Folder | Stack | Role |
|---|---|---|
| `frontend/` | React 18, React Router, Vite | Image upload, category/location filters, claim tracking |
| `backend/` | Node.js, Express, MongoDB (Mongoose), JWT, Multer | REST API, roles (student/staff), stores items + embeddings |
| `ml-service/` | Python, FastAPI, PyTorch, OpenCV | `POST /embed` returns an L2-normalised 512-d ResNet-18 vector |

Flow: photo upload -> backend saves it -> ML service embeds it (OpenCV preprocessing, ResNet-18 features) -> embedding stored in MongoDB -> `GET /api/items/:id/matches` computes cosine similarity against open items of the opposite type and returns the top 5 above 0.5.

Claim status: `open -> claim_pending -> returned`. A student submits a claim with a verification note; staff approve it (returned) or reject it (item reopens).

## Run locally

Prerequisites: Node 18+, Python 3.10+, MongoDB running locally (or use Docker below).

```bash
# 1. ML service (first run downloads ResNet-18 weights, ~45 MB)
cd ml-service
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --port 8000

# 2. Backend (new terminal)
cd backend
npm install
npm run seed        # optional demo accounts
npm run dev

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev         # http://localhost:5173
```

Edit `backend/.env` if your MongoDB URI differs.

### Docker for MongoDB + ML + API
```bash
docker compose up --build
cd frontend && npm install && npm run dev
```

## Demo accounts (after `npm run seed`)
- Staff: `staff@campus.edu` / `password123`
- Student: `student@campus.edu` / `password123`

Anyone can register as staff by entering `STAFF_SIGNUP_CODE` from `.env` (default `campus-staff-2026`). Change it before deploying.

## Try it
1. Sign in as staff, log 3-4 found items with photos (a bag, a bottle, keys...).
2. Sign in as the student, report a lost item with a photo of something similar.
3. The report page lists the closest found items with similarity scores.
4. Claim a found item as the student, then approve it from the staff Claims page.

## API summary
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/items?type=&category=&location=&q=&status=`
- `POST /api/items` (multipart: type, title, description, category, location, date, image)
- `GET /api/items/:id`, `GET /api/items/:id/matches`
- `POST /api/items/:id/claim`, `POST /api/items/:id/resolve` (staff), `POST /api/items/:id/close`
- `GET /api/items/mine/list`, `GET /api/items/claims/pending` (staff)

## Notes
- If the ML service is down, items still save but have no embedding and are skipped in matching.
- Possible upgrades: CLIP embeddings, MongoDB Atlas Vector Search or FAISS for large catalogues, email notifications on new matches.
