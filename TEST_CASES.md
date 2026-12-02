# VLMS Test Cases (`TEST_CASES.md`)

Comprehensive functional, negative, error-handling, and role-based access test suite mapped to the Software Requirements Specification (SRS).

| ID | SRS Section | Module | Description | Input | Expected Output |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | 3.2.1 | Login UI | Verify welcome prompt text on Login page | Open `/login.html` | Page displays exact text: `"Welcome to the Video Library. Please Enter Your User ID and Password."` |
| **TC-02** | 3.2.1 | Auth | Valid login as Administrator | `user_id: "admin"`, `password: "admin123"` | Displays `"Login Successful"`, redirects to `/dashboard.html` showing `Search Video`, `Browse by Category`, and `Manage Videos`. |
| **TC-03** | 3.2.1 | Auth | Valid login as Librarian | `user_id: "librarian1"`, `password: "lib123"` | Displays `"Login Successful"`, redirects to `/dashboard.html` showing `Search Video` and `Browse by Category` (no `Manage Videos`). |
| **TC-04** | 3.2.1 | Auth | Valid login as Member | `user_id: "member1"`, `password: "mem123"` | Displays `"Login Successful"`, redirects to `/dashboard.html` showing `Search Video` and `Browse by Category` (no `Manage Videos`). |
| **TC-05** | 3.2.1 | Auth | Login with non-existent User ID | `user_id: "unknownUser"`, `password: "pass123"` | HTTP 401; UI displays exact error: `"Invalid User ID or Password"`. |
| **TC-06** | 3.2.1 | Auth | Login with wrong password (attempts 1 & 2) | `user_id: "member1"`, `password: "wrong1"` (twice) | HTTP 401; UI displays `"Invalid User ID or Password"` and increments `failed_attempts`. |
| **TC-07** | 3.2.1 | Auth | Counter resets on successful login | Fail twice on `librarian1`, then login with `"lib123"` | Displays `"Login Successful"` and resets `failed_attempts` to `0`. |
| **TC-08** | 3.2.1 | Auth | Account blocked on 3rd consecutive failed login | `user_id: "member1"`, wrong password 3 times in a row | On 3rd failure: HTTP 403; `is_blocked = 1`; UI displays exact error: `"Account Blocked"`. |
| **TC-09** | 3.2.1 | Auth | Blocked account fails even with correct password | `user_id: "member1"` (blocked), `password: "mem123"` | HTTP 403; UI displays exact error: `"Account Blocked"`. |
| **TC-10** | 3.2.1 | CLI Script | Unblock blocked account via npm script | Run `npm run unblock member1`, then login with `mem123` | Script resets `is_blocked = 0, failed_attempts = 0`; login displays `"Login Successful"`. |
| **TC-11** | 3.2.2 | Search | Search by title keyword | Logged in -> `/search.html`, keyword `"Neural"` | Displays matching video (`Introduction to Neural Networks`) with details and colored `Available` badge without page reload. |
| **TC-12** | 3.2.2 | Search | Search by genre, language, director, or year filter | Select `Language = "Hindi"` or `Release Year = "2023"` | Displays all matching videos with colored badges (`Available`, `Issued`, `Reserved`). |
| **TC-13** | 3.2.2 | Search | Search with no matching results | Keyword `"NonExistentXYZ999"` | Displays exact message: `"No Video Found"`. |
| **TC-14** | 3.2.2 | Search | Empty search with no filters selected | Click Search with empty keyword and all dropdowns empty | HTTP 400; displays exact error: `"Invalid Search"`. |
| **TC-15** | 3.2.2 | Search | Search with invalid characters | Keyword `"<script>alert(1)</script>"` or `"test;DROP"` | HTTP 400; displays exact error: `"Invalid Search"`. |
| **TC-16** | 3.2.2 | Search | Search with non-numeric release year | Release Year `"abcd"` | HTTP 400; displays exact error: `"Invalid Search"`. |
| **TC-17** | 3.2.3 | Browse | Browse seeded category (`Education`, `Technology`, etc.) | Click `Technology` tab on `/category.html` | Loads Technology videos via `fetch` without page reload. |
| **TC-18** | 3.2.3 | Browse | Browse empty category created by Admin | Admin adds category `"Documentary"` (0 videos); browse `"Documentary"` | Category appears in browse tabs; displays exact message: `"No Videos Available in This Category"`. |
| **TC-19** | 3.2.3 | Browse | Request non-existent category | Navigate to `/category.html?category=UnknownCat` or `GET /api/categories/UnknownCat/videos` | HTTP 404; displays exact error: `"Category Not Found"`. |
| **TC-20** | 3.2.3 | Browse | Server/DB failure while loading category | Simulate DB read failure in `categoryController` | HTTP 500; displays exact error: `"Unable to Load Category"`. |
| **TC-21** | 3.2.4 | Details | View valid video details | Click `View Details` on Video ID `1` (`/video-details.html?id=1`) | Shows thumbnail, title, description, category, genre, language, director, release year, duration, status badge, and `Play Video` button. |
| **TC-22** | 3.2.4 | Details | View non-existent video ID | Open `/video-details.html?id=9999` or `GET /api/videos/9999` | HTTP 404; displays exact error: `"Video Not Found"`. |
| **TC-23** | 3.2.4 | Details | Server/DB failure loading video details | Simulate DB failure in `getVideoDetails` | HTTP 500; displays exact error: `"Unable to Load Video Details"`. |
| **TC-24** | 3.2.5 | Player | Play valid MP4 video | Open `/player.html?id=1` (`sample-edu.mp4`) | HTML5 `<video>` loads `/api/videos/1/stream` and plays cleanly with controls. |
| **TC-25** | 3.2.5 | Player | Play video with missing file on disk | Play `"Missing Lecture Archive (File Not Found Demo)"` | Server file check returns HTTP 404; UI displays exact error: `"Video File Not Found"`. |
| **TC-26** | 3.2.5 | Player | Play video with unsupported file extension | Play `"Legacy AVI Codec Showcase (Unsupported Format Demo)"` (`.avi`) | Server format check returns HTTP 415; UI displays exact error: `"Unsupported Video Format"`. |
| **TC-27** | 3.2.5 | Player | Play corrupted MP4 stream | Play `"Corrupted Stream Test (Playback Failed Demo)"` (`corrupted-stream.mp4`) | HTML5 `<video>` fires `error` event (`MediaError`); UI displays exact error: `"Video Playback Failed"`. |
| **TC-28** | 3.2.6 / 3.4 | RBAC | Non-admin tries to access Admin UI & APIs | Logged in as `librarian1` or `member1`, request `/admin.html` or `GET /api/admin/videos` | Returns HTTP `403` Forbidden; UI blocks access. |
| **TC-29** | 3.2.6 | Admin | Admin views all stored videos | Logged in as `admin`, open `/admin.html` | Displays table of all stored videos with details, status badge, and Edit/Delete actions. |
| **TC-30** | 3.2.6 | Admin | Admin adds a valid video record | Submit valid Title, Category, Genre, Language, Director, Year `2025`, Duration `10:30`, Status `Issued`, File `/uploads/videos/sample-tech.mp4` | HTTP 201; video added to SQLite and appears in list immediately. |
| **TC-31** | 3.2.6 | Admin | Admin validation: invalid year, duration, missing fields, duplicate title+year | Submit empty title / year `"abc"` / duration `"99:99"` / duplicate title+year | HTTP 400/409; clear validation messages displayed without crashing. |
| **TC-32** | 3.2.6 | Admin | Admin updates and deletes a video record | Click `Edit`, change status to `Reserved`, save; then click `Delete` | Update returns HTTP 200; Delete returns HTTP 200 and removes row. |
| **TC-33** | 3.2.6 | Admin | Admin retrieves empty video list | Delete all videos from DB, load `/admin.html` / `GET /api/admin/videos` | Displays exact message: `"No Videos Available"`. |
| **TC-34** | 3.2.6 | Admin | DB error retrieving admin video list | Simulate DB failure in `adminController.getAllVideos` | HTTP 500; displays exact error: `"Unable to Retrieve Video Records"`. |
