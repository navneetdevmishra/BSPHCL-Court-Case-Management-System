# BSPHCL Court Case Management System (CCMS)

Full-stack institutional litigation tracking and governance portal for **Bihar State Power Holding Company Limited (BSPHCL)** and its subsidiaries (**NBPDCL**, **SBPDCL**, **BSPTCL**, **BSPGCL**), built with an eCourts India / NIC-inspired enterprise interface and strict JWT Role-Based Access Control (RBAC).

## Tech Stack

- **Frontend (`/client`)**: React 18 (Vite), Tailwind CSS v4, Lucide Icons, Recharts, Axios
- **Backend (`/server`)**: Node.js, Express.js REST API, JSON Web Tokens (`jsonwebtoken`), Multer (PDF uploads)
- **Database**: MongoDB Atlas with Mongoose ODM

## Role-Based Access Control (4 Dashboards)

| Role | Capabilities |
| :--- | :--- |
| **Super Admin** | Manage Admins, Lawyers, and Users (create, edit, activate/deactivate), global department litigation breakdown, Master Data (Courts & Categories), and immutable System Audit Log |
| **Admin (Legal Cell)** | Full CRUD on Cases, assign/reassign panel advocates, review/approve uploaded PDF court orders, approve/reject Staff Case Requests, upcoming hearings, and CSV export |
| **Lawyer** | Restricted view scoped strictly to cases assigned to their `lawyerId`; log hearing remarks, update `nextHearingDate` & status, and upload court order PDFs |
| **User (Staff/Viewer)** | Read-only portal to search cases, view hearing dates & assigned counsel contacts, and submit new Case Requests for Admin approval |

## Seeded Demo Accounts

Run `npm run seed` in `/server` to populate Bihar power-sector litigation cases (Patna High Court CWJC/LPA, CGRF Patna/Muzaffarpur/Gaya, Electricity Ombudsman Bihar, and District/Special Electricity Courts) along with demo accounts (password: `password123`):

- `superadmin@bsphcl.co.in` — **Super Admin**
- `admin@bsphcl.co.in` — **Admin**
- `lawyer@bsphcl.co.in` — **Lawyer** (linked to assigned BSPHCL cases)
- `user@bsphcl.co.in` — **User**

## Local Setup

1. Configure `server/.env` based on `server/.env.example`:
   ```env
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/bsphcl_ccms?retryWrites=true&w=majority
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/bsphcl_ccms?retryWrites=true&w=majority
   PORT=5000
   CLIENT_ORIGIN=http://localhost:5173
   JWT_SECRET=replace_with_a_strong_secret
   JWT_EXPIRES_IN=12h
   ```
2. Install dependencies & seed the database:
   ```bash
   cd server && npm install && npm run seed
   cd ../client && npm install
   ```
3. Start development servers:
   ```bash
   # Terminal 1
   cd server && npm run dev

   # Terminal 2
   cd client && npm run dev
   ```
