# CurrencyXchange — Setup from Scratch (No Docker)

Complete step-by-step guide to set up and run CurrencyXchange on a fresh Windows PC with nothing installed.

**Stack**: Node.js + pnpm + MySQL 8 + Koa.js (API) + Vue.js 3 (Frontend)

---

## Step 1: Install Node.js

1. Go to https://nodejs.org/
2. Download the **LTS** version (e.g. Node 20.x)
3. Run the installer — accept all defaults, make sure "Add to PATH" is checked
4. Restart your terminal after installation
5. Verify it works:
   ```
   node --version
   npm --version
   ```
   You should see version numbers for both.

---

## Step 2: Install pnpm

Open a terminal (Command Prompt or PowerShell) and run:

```
npm install -g pnpm
```

Verify:
```
pnpm --version
```

---

## Step 3: Install MySQL 8.0

1. Go to https://dev.mysql.com/downloads/installer/
2. Download **MySQL Installer for Windows** (the smaller "web" version is fine)
3. Run the installer and choose **"Developer Default"** or **"Server only"**
4. During setup:
   - Set the **root password** to something you'll remember (e.g. `root` or `password123`)
   - Keep the default port **3306**
   - Choose **"Start MySQL Server at System Startup"** (recommended)
5. Finish the installation

Verify MySQL is running — open a terminal and run:
```
mysql -u root -p
```
Enter your root password. If you see the `mysql>` prompt, it's working. Type `exit` to leave.

---

## Step 4: Create the Database

Open a terminal and run:
```
mysql -u root -p
```

Enter your root password, then run these commands:
```sql
CREATE DATABASE currency_exchange;
exit;
```

---

## Step 5: Install Git (optional, for cloning from GitHub)

If you're cloning from GitHub:
1. Go to https://git-scm.com/download/win
2. Download and install — accept all defaults

Then clone:
```
git clone https://github.com/your-username/your-repo.git currencyxchange
cd currencyxchange
```

If you downloaded as a ZIP, just extract it and open a terminal in that folder.

---

## Step 6: Install Project Dependencies

In the project root folder, run:
```
pnpm install
```

This installs all packages for both the backend and frontend. It may take 1-2 minutes.

---

## Step 7: Install tsx globally

tsx is needed to run TypeScript scripts (database setup and seeding):
```
npm install -g tsx
```

---

## Step 8: Set Up Environment Variables

The API server needs to know your MySQL credentials. You have two options:

### Option A: Use default values (if your MySQL root password is empty)
No setup needed — the app defaults to `root` with no password on `127.0.0.1:3306`.

### Option B: Set environment variables (if you set a root password)

**On Windows Command Prompt:**
```
set MYSQL_HOST=127.0.0.1
set MYSQL_PORT=3306
set MYSQL_USER=root
set MYSQL_PASSWORD=password123
set MYSQL_DATABASE=currency_exchange
```

**On Windows PowerShell:**
```
$env:MYSQL_HOST="127.0.0.1"
$env:MYSQL_PORT="3306"
$env:MYSQL_USER="root"
$env:MYSQL_PASSWORD="password123"
$env:MYSQL_DATABASE="currency_exchange"
```

> Note: These variables only last for the current terminal session. You'll need to set them again if you close the terminal.

---

## Step 9: Initialize Database Tables

Run from the project root:
```
tsx artifacts/api-server/src/init-db.ts
```

You should see:
```
Initializing database schema...
Database schema initialized
```

---

## Step 10: Seed Demo Data

Run from the project root:
```
tsx artifacts/api-server/src/seed.ts
```

You should see:
```
Seeding complete!
```

This creates:
- **Admin account**: username `admin`, password `admin123`
- **User account**: username `demo`, password `user123`
- Sample currencies (USD, EUR, GBP, JPY, INR)
- Sample exchange rates

---

## Step 11: Start the API Server (Backend)

Open a terminal in the project root and run:
```
cd artifacts/api-server
pnpm run build
pnpm run start
```

You should see:
```
Server running on port 8080
```

**Keep this terminal open** — it's running your backend.

---

## Step 12: Start the Frontend (in a new terminal)

Open a **second terminal** in the project root and run:
```
cd artifacts/currency-exchange
pnpm run dev
```

You should see:
```
VITE v7.x.x  ready in xxx ms

➜  Local:   http://localhost:5173/
```

---

## Step 13: Open the App

Open your browser and go to:

**http://localhost:5173**

Log in with:

| Role  | Username | Password  |
|-------|----------|-----------|
| Admin | admin    | admin123  |
| User  | demo     | user123   |

---

## Step 14: Run Tests (Optional)

Open a **third terminal** in the project root:

**On Command Prompt:**
```
cd artifacts/api-server
set NODE_OPTIONS=--experimental-vm-modules
npx jest --config jest.config.ts --forceExit
```

**On PowerShell:**
```
cd artifacts/api-server
$env:NODE_OPTIONS="--experimental-vm-modules"
npx jest --config jest.config.ts --forceExit
```

All 37 tests should pass.

> Note: Tests clear the database. After running tests, re-seed with:
> ```
> cd ../..
> tsx artifacts/api-server/src/seed.ts
> ```

---

## Quick Reference

| What | Command | Where |
|---|---|---|
| Install dependencies | `pnpm install` | Project root |
| Init database tables | `tsx artifacts/api-server/src/init-db.ts` | Project root |
| Seed demo data | `tsx artifacts/api-server/src/seed.ts` | Project root |
| Start backend | `pnpm run build && pnpm run start` | `artifacts/api-server/` |
| Start frontend | `pnpm run dev` | `artifacts/currency-exchange/` |
| Run tests | `npx jest --config jest.config.ts --forceExit` | `artifacts/api-server/` |
| App URL | http://localhost:5173 | Browser |
| API URL | http://localhost:8080/api | Browser/Postman |

---

## Troubleshooting

**"mysql is not recognized as a command"**
Add MySQL to your system PATH:
1. Find your MySQL install folder (usually `C:\Program Files\MySQL\MySQL Server 8.0\bin`)
2. Search "Environment Variables" in Windows Start
3. Edit the `Path` variable under System Variables
4. Add the MySQL bin folder path
5. Restart your terminal

**"Access denied for user 'root'"**
Make sure you set the `MYSQL_PASSWORD` environment variable to match the password you chose during MySQL installation.

**"ECONNREFUSED 127.0.0.1:3306"**
MySQL isn't running. Open Windows Services (search "Services" in Start), find "MySQL80", and start it.

**"ECONNREFUSED 127.0.0.1:8080" in frontend**
The backend isn't running. Make sure you started the API server first (Step 11) before the frontend.

**Tests fail with "Cannot use import statement outside a module"**
Make sure you set `NODE_OPTIONS=--experimental-vm-modules` before running Jest (see Step 14).
