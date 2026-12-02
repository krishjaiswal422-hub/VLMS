# Video Library Management System (VLMS)

A full-stack prototype of the **Video Library Management System (VLMS)** built strictly against the Software Requirements Specification (SRS) using HTML, CSS, vanilla JavaScript, Node.js, Express.js, and SQLite (`better-sqlite3`).

## Setup & Run Instructions

1. Navigate to the project folder:
   ```bash
   cd vlms
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server (automatically creates `backend/db/vlms.db`, executes `schema.sql`, and seeds users, categories, and 22 sample videos on first run):
   ```bash
   npm start
   ```
4. Open the application in your browser:
   ```
   http://localhost:3000
   ```

### Additional Scripts

- **Unblock a blocked account** (after 3 consecutive failed login attempts):
  ```bash
  npm run unblock <userid>
  # Example: npm run unblock member1
  ```
- **Re-run seed script manually** (idempotent):
  ```bash
  npm run seed
  ```

---

## Default User Credentials (SRS 3.4)

| User ID | Password | Role | Permissions |
| :--- | :--- | :--- | :--- |
| `admin` | `admin123` | Administrator | Full access: Search, Browse, View Details, Play Video, and Manage Videos & Categories (3.2.6) |
| `librarian1` | `lib123` | Librarian | Search, Browse, View Details, Play Video (403 Forbidden on Admin management) |
| `member1` | `mem123` | Member | Search, Browse, View Details, Play Video (403 Forbidden on Admin management) |

---

## REST API Endpoints

### Authentication (`backend/routes/authRoutes.js`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | Authenticate user, track failed attempts, block after 3 failures |
| `POST` | `/api/auth/logout` | Public | Destroy current session |
| `GET` | `/api/auth/me` | Authenticated | Get currently logged-in user info |

### Videos & Playback (`backend/routes/videoRoutes.js`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/videos/dashboard` | Authenticated | List catalogue videos for dashboard cards |
| `GET` | `/api/videos/filters` | Authenticated | Get distinct genres, languages, directors, and release years |
| `GET` | `/api/videos/search` | Authenticated | Search videos by `q`, `genre`, `language`, `director`, `year` |
| `GET` | `/api/videos/:id` | Authenticated | Get full details for a specific video |
| `GET` | `/api/videos/:id/stream-info` | Authenticated | Server-side file existence and format validation before playback |
| `GET` | `/api/videos/:id/stream` | Authenticated | Stream video file with HTTP Range (`206`) support |

### Categories (`backend/routes/categoryRoutes.js`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/categories` | Authenticated | List all categories with video counts |
| `GET` | `/api/categories/:identifier/videos` | Authenticated | List videos belonging to a category ID or name |
| `POST` | `/api/categories` | Administrator (`403` otherwise) | Create a new category |
| `PUT` | `/api/categories/:id` | Administrator (`403` otherwise) | Rename an existing category |
| `DELETE` | `/api/categories/:id` | Administrator (`403` otherwise) | Delete an empty category |

### Video Management (`backend/routes/adminRoutes.js`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/videos` | Administrator (`403` otherwise) | Retrieve all video records |
| `POST` | `/api/admin/videos` | Administrator (`403` otherwise) | Add a new validated video record |
| `PUT` | `/api/admin/videos/:id` | Administrator (`403` otherwise) | Update an existing video record |
| `DELETE` | `/api/admin/videos/:id` | Administrator (`403` otherwise) | Delete a video record |

---

## SRS Traceability Matrix

| SRS Section | Requirement | Implementing Files |
| :--- | :--- | :--- |
| **3.2.1** | Login, Greeting, 3-Attempt Account Block & Main Menu | `frontend/login.html`, `frontend/js/login.js`, `frontend/dashboard.html`, `frontend/js/dashboard.js`, `backend/controllers/authController.js`, `backend/routes/authRoutes.js`, `backend/scripts/unblock.js` |
| **3.2.2** | Search Video (keyword + filters, status badge, validation) | `frontend/search.html`, `frontend/js/search.js`, `backend/controllers/videoController.js` (`searchVideos`, `getFilterOptions`), `backend/utils/validators.js` |
| **3.2.3** | Browse Videos by Category | `frontend/category.html`, `frontend/js/category.js`, `backend/controllers/categoryController.js`, `backend/routes/categoryRoutes.js` |
| **3.2.4** | View Video Details | `frontend/video-details.html`, `frontend/js/video-details.js`, `backend/controllers/videoController.js` (`getVideoDetails`) |
| **3.2.5** | Play Video (HTML5 `<video>` + server file/format check) | `frontend/player.html`, `frontend/js/player.js`, `backend/controllers/videoController.js` (`checkVideoStream`, `streamVideo`), `uploads/videos/*` |
| **3.2.6** | View All Videos & Manage Videos/Categories (Admin) | `frontend/admin.html`, `frontend/js/admin.js`, `backend/controllers/adminController.js`, `backend/routes/adminRoutes.js`, `backend/controllers/categoryController.js` |
| **3.3.1** | Correctness (Client + Server Input Validation) | `backend/utils/validators.js`, `frontend/js/search.js`, `frontend/js/admin.js` |
| **3.3.2** | Portability (Responsive Layout & Cross-Browser HTML5) | `frontend/css/styles.css`, all `frontend/*.html` |
| **3.3.3** | Efficiency (SQL Indexes & `fetch` without page reload) | `backend/db/schema.sql`, `frontend/js/search.js`, `frontend/js/category.js`, `frontend/js/admin.js` |
| **3.3.4** | Usability (Dashboard Video Cards, Navigation, Clear Alerts) | `frontend/dashboard.html`, `frontend/js/common.js`, `frontend/css/styles.css` |
| **3.3.5** | Reusability (Modular Controllers, Validators, Shared JS) | `frontend/js/common.js`, `backend/utils/validators.js`, `backend/middleware/auth.js` |
| **3.3.6** | Reliability (`try/catch` wrapping & friendly SRS errors) | `backend/server.js`, all `backend/controllers/*.js`, `frontend/js/common.js` |
| **3.3.7** | Maintainability (Separated Frontend, Backend, DB, Config) | `backend/config.js`, `backend/db/database.js`, `backend/routes/*`, `backend/controllers/*` |
| **3.4** | User Roles & Permissions (Admin, Librarian, Member) | `backend/db/seed.js`, `backend/middleware/auth.js`, `backend/server.js`, `frontend/js/common.js` |
| **3.5** | Security (bcrypt, Parameterized SQL, Sessions, Guards) | `backend/controllers/authController.js`, `backend/db/schema.sql`, `backend/middleware/auth.js`, `backend/server.js` |

> **Deployment Note (SRS 4.4 / 3.5):** This prototype runs over HTTP (`http://localhost:3000`) for local evaluation. In a production deployment, place the application behind HTTPS/TLS (e.g., Nginx or reverse proxy) and set `cookie.secure = true` on `express-session`.
