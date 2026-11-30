# WorkMind React frontend

Role-based Vite + React + TypeScript UI for:
- Team Leads: upload documents, view library, inspect extracted content and edit structured JSON, verify and release.
- Employees: ChatGPT-style workplace Q&A.
- Admins: create, edit and remove users / assign roles.

## Run
```bash
npm install
cp .env.example .env
npm run dev
```
Production builds always use the API. In local development, demo mode is enabled unless `VITE_DEMO_MODE=false`; demo uploads and edits are not persisted across refresh.

## FastAPI integration
Production builds use the same-origin API at `/api/v1` by default; set `VITE_API_BASE_URL` to override it when the API is hosted elsewhere. A configured `/api` base is normalized to `/api/v1`. Production always uses the API; local development can use demo mode by leaving `VITE_DEMO_MODE` unset or setting it to `true`. The API adapter in `src/App.tsx` expects:
- POST `/auth/login` -> `{access_token,user}`
- GET `/documents`
- POST `/documents/upload` multipart fields `file`, `category`
- PATCH `/documents/{id}` with `{extracted: ...}`
- POST `/documents/{id}/release`
- DELETE `/documents/{id}`
- POST `/chat/ask` with `{message}` -> `{answer,sources}`
- GET `/admin/users`
- POST `/admin/users`
- PATCH `/admin/users/{id}`
- DELETE `/admin/users/{id}`

Adapt the API adapter to the exact routes and response schema in your FastAPI project. Document fields expected by this UI: `id, filename, category, status, size, uploaded, extracted, markdown`. Status values: `review, processing, released, failed`.

## Security / production notes
Frontend role guards are not security. FastAPI must enforce roles on every protected endpoint. Only released documents may enter the employee retrieval index. Release should validate reviewed JSON, create chunks/embeddings, index the content, and record who released it and when. Admin changes should be audited. Use proper authentication and secure token handling; demo login is not production authentication.
