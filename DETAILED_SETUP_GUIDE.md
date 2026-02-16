# 🚀 CareOps - Complete Setup Guide

**Step-by-step instructions to get CareOps running on your machine**

---

## 📋 Prerequisites Check

Before starting, make sure you have these installed:

### 1. Python 3.10 or higher

**Check if installed:**
```bash
python3 --version
# Should show: Python 3.10.x or higher
```

**If not installed:**
- **macOS**: `brew install python@3.10`
- **Ubuntu/Debian**: `sudo apt update && sudo apt install python3.10 python3.10-venv python3-pip`
- **Windows**: Download from https://www.python.org/downloads/

### 2. Node.js 18 or higher

**Check if installed:**
```bash
node --version
# Should show: v18.x.x or higher

npm --version
# Should show: 9.x.x or higher
```

**If not installed:**
- **macOS**: `brew install node`
- **Ubuntu/Debian**: 
  ```bash
  curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
  sudo apt-get install -y nodejs
  ```
- **Windows**: Download from https://nodejs.org/

### 3. PostgreSQL 14 or higher

**Check if installed:**
```bash
psql --version
# Should show: psql (PostgreSQL) 14.x or higher
```

**If not installed:**
- **macOS**: `brew install postgresql@14`
- **Ubuntu/Debian**: 
  ```bash
  sudo apt update
  sudo apt install postgresql postgresql-contrib
  ```
- **Windows**: Download from https://www.postgresql.org/download/windows/

---

## 📂 Project Structure

After downloading, your folder should look like this:

```
CareOps/
├── backend/
│   ├── main.py
│   ├── schema.sql
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
├── README.md
└── QUICK_START.md
```

---

## 🗄️ STEP 1: Database Setup (5 minutes)

### 1.1 Start PostgreSQL Service

**macOS:**
```bash
brew services start postgresql@14
# Or if already running:
brew services restart postgresql@14
```

**Ubuntu/Debian:**
```bash
sudo systemctl start postgresql
sudo systemctl enable postgresql  # Start on boot
```

**Windows:**
- Open Services (Win + R → `services.msc`)
- Find "PostgreSQL" service
- Right-click → Start

### 1.2 Verify PostgreSQL is Running

```bash
pg_isready
# Should output: /var/run/postgresql:5432 - accepting connections
```

If you get "no response" or "connection refused":
```bash
# Check if PostgreSQL is running
ps aux | grep postgres

# If not running, start it again
# macOS:
brew services start postgresql@14

# Linux:
sudo systemctl start postgresql
```

### 1.3 Create Database User (if needed)

**First time setup only:**

```bash
# Switch to postgres user (Linux only)
sudo -u postgres psql

# Or on macOS/Windows, just run:
psql postgres
```

Inside psql, create a password for the postgres user:
```sql
ALTER USER postgres WITH PASSWORD 'your_secure_password';
\q
```

**Remember this password!** You'll need it in Step 2.3.

### 1.4 Create the CareOps Database

```bash
# Connect to PostgreSQL
psql -U postgres
# Enter your password when prompted

# Create database
CREATE DATABASE careops;

# Verify it was created
\l
# You should see 'careops' in the list

# Exit
\q
```

### 1.5 Load the Database Schema

Navigate to your project folder, then:

```bash
# Make sure you're in the main project directory
cd /path/to/CareOps

# Load the schema
psql -U postgres -d careops -f backend/schema.sql
# Enter your password when prompted
```

**Expected output:**
```
CREATE TABLE
CREATE TABLE
...
INSERT 0 1
INSERT 0 2
...
┌─────────────────────────────────┬────────────┬───────┬──────────┬─────────┬─────────────────┐
│ status                          │ workspaces │ users │ contacts │ bookings│ inventory_items │
├─────────────────────────────────┼────────────┼───────┼──────────┼─────────┼─────────────────┤
│ CareOps database initialized... │          1 │     2 │        3 │       3 │               3 │
└─────────────────────────────────┴────────────┴───────┴──────────┴─────────┴─────────────────┘
```

### 1.6 Verify Database Setup

```bash
psql -U postgres -d careops

# Inside psql, run:
\dt
# Should show 13 tables

SELECT * FROM workspaces;
# Should show 1 demo workspace

SELECT * FROM bookings;
# Should show 3 sample bookings

\q
```

✅ **Database setup complete!**

---

## 🐍 STEP 2: Backend Setup (5 minutes)

### 2.1 Navigate to Backend Folder

```bash
cd /path/to/CareOps/backend
```

### 2.2 Create Python Virtual Environment

**macOS/Linux:**
```bash
python3 -m venv venv
source venv/bin/activate
```

**Windows (Command Prompt):**
```cmd
python -m venv venv
venv\Scripts\activate
```

**Windows (PowerShell):**
```powershell
python -m venv venv
venv\Scripts\Activate.ps1
```

Your terminal should now show `(venv)` at the beginning of the line.

### 2.3 Install Python Dependencies

```bash
pip install --upgrade pip
pip install -r requirements.txt
```

**Expected output:**
```
Successfully installed fastapi-0.109.0 uvicorn-0.27.0 psycopg2-binary-2.9.9 ...
```

If you get errors:
- **macOS**: May need to install Xcode tools: `xcode-select --install`
- **Linux**: May need to install: `sudo apt-get install python3-dev libpq-dev`
- **Windows**: Make sure Microsoft C++ Build Tools are installed

### 2.4 Configure Database Connection

Open `backend/main.py` in a text editor.

Find line 25 (around line 25):
```python
DB_CONFIG = {
    "host": "localhost",
    "database": "careops",
    "user": "postgres",
    "password": "your_password",  # CHANGE THIS
    "port": 5432
}
```

**Change `"your_password"`** to the PostgreSQL password you set in Step 1.3.

Save the file.

### 2.5 Start the Backend Server

```bash
python main.py
```

**Expected output:**
```
INFO:     Started server process [12345]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

### 2.6 Test Backend is Running

**Open a NEW terminal window** (keep the server running in the first one).

Test the health endpoint:
```bash
curl http://localhost:8000/api/health
```

**Expected response:**
```json
{
  "status": "healthy",
  "database": "connected",
  "timestamp": "2026-02-14T12:00:00.123456"
}
```

✅ **Backend is running!**

**Optional:** View API documentation at http://localhost:8000/docs

---

## ⚛️ STEP 3: Frontend Setup (5 minutes)

### 3.1 Open a New Terminal

Keep the backend server running in the previous terminal.

Open a **new terminal window/tab**.

### 3.2 Navigate to Frontend Folder

```bash
cd /path/to/CareOps/frontend
```

### 3.3 Install Node Dependencies

```bash
npm install
```

**Expected output:**
```
added 234 packages in 45s
```

This may take 1-2 minutes.

**If you get errors:**
```bash
# Try clearing npm cache
npm cache clean --force
npm install

# Or use legacy peer deps
npm install --legacy-peer-deps
```

### 3.4 Start Frontend Development Server

```bash
npm run dev
```

**Expected output:**
```
VITE v5.0.8  ready in 1234 ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
➜  press h to show help
```

### 3.5 Open in Browser

The browser should open automatically at http://localhost:5173

If not, manually open: **http://localhost:5173**

✅ **Frontend is running!**

---

## 🎯 STEP 4: Verify Everything Works

You should now have **3 terminals running**:

1. **Terminal 1**: Backend server (port 8000)
2. **Terminal 2**: Frontend dev server (port 5173)
3. **Terminal 3**: Available for testing

### 4.1 Check the Dashboard

In your browser at http://localhost:5173, you should see:

1. **Header** with "CareOps" logo
2. **Role selector** (Owner/Staff)
3. **Dark mode toggle**
4. **Sidebar navigation** (Dashboard, Inbox, Bookings, etc.)
5. **Dashboard stats**:
   - Today's Bookings: 0
   - Open Conversations: 3
   - Pending Forms: ~2
   - Low Stock Items: 1

### 4.2 Test Inbox Module

1. Click **"Inbox"** in the sidebar
2. You should see **3 conversations**:
   - Alice Johnson
   - Bob Smith
   - Carol White
3. Click on **Alice Johnson**
4. You should see message history on the right
5. Type a message: "Hello, how can I help?"
6. Click **Send**
7. Message should appear in the conversation

### 4.3 Test Bookings Module

1. Click **"Bookings"** in the sidebar
2. You should see **3 sample bookings** in a table
3. Each booking shows:
   - Contact name
   - Service type
   - Scheduled time
   - Status (confirmed/pending)

### 4.4 Test Role Switching

1. Click the **role dropdown** (top right)
2. Switch from **Owner** to **Staff**
3. Notice:
   - UI updates
   - Some features may be hidden/disabled
4. Switch back to **Owner**

### 4.5 Test Inventory

1. Click **"Inventory"** in the sidebar
2. You should see **3 items**:
   - Medical Gloves: 15 boxes (OK)
   - Face Masks: 8 boxes (OK)
   - Hand Sanitizer: 3 bottles (⚠️ LOW STOCK)
3. The low stock item should have a warning indicator

### 4.6 Test Automation Logs

1. Click **"Automation"** in the sidebar
2. You should see automation events:
   - contact_created → send_welcome_email
   - booking_created → send_confirmation_email
   - All marked as "completed"

✅ **Everything is working!**

---

## 🧪 STEP 5: Test API Directly (Optional)

Open a new terminal and try these commands:

### Get Dashboard Stats
```bash
curl http://localhost:8000/api/dashboard
```

### Get All Contacts
```bash
curl http://localhost:8000/api/contacts
```

### Get All Bookings
```bash
curl http://localhost:8000/api/bookings
```

### Create a New Contact
```bash
curl -X POST http://localhost:8000/api/contacts \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "email": "test@example.com",
    "phone": "555-9999",
    "message": "I need an appointment"
  }'
```

Then refresh the dashboard and check the Inbox - you should see the new contact!

---

## 🔧 Troubleshooting

### Problem: Backend won't start

**Error: "Connection refused" or "could not connect to server"**

Solution:
```bash
# Check PostgreSQL is running
pg_isready

# If not running, start it
# macOS:
brew services start postgresql@14

# Linux:
sudo systemctl start postgresql

# Check port 5432 is not blocked
lsof -i :5432
```

**Error: "password authentication failed"**

Solution:
- Double-check the password in `backend/main.py` line 25
- Make sure it matches your PostgreSQL password
- Try resetting the password:
  ```bash
  psql -U postgres
  ALTER USER postgres WITH PASSWORD 'newpassword';
  \q
  ```

**Error: "database careops does not exist"**

Solution:
```bash
# Create the database
psql -U postgres -c "CREATE DATABASE careops;"

# Load schema
psql -U postgres -d careops -f backend/schema.sql
```

**Error: "Port 8000 already in use"**

Solution:
```bash
# Find what's using port 8000
lsof -i :8000

# Kill the process (replace PID with actual number)
kill -9 PID

# Or change the port in main.py (last line):
# uvicorn.run(app, host="0.0.0.0", port=8001)
```

---

### Problem: Frontend won't start

**Error: "EADDRINUSE: address already in use :::5173"**

Solution:
```bash
# Kill the process on port 5173
lsof -i :5173
kill -9 PID

# Or change the port in vite.config.js:
# server: { port: 5174 }
```

**Error: "Cannot find module"**

Solution:
```bash
# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

**Error: npm install fails**

Solution:
```bash
# Try with legacy peer deps
npm install --legacy-peer-deps

# Or update npm
npm install -g npm@latest
```

---

### Problem: Frontend loads but can't connect to backend

**Symptoms:**
- Dashboard shows "No data" or loading forever
- Browser console shows "Failed to fetch" errors

**Solution:**

1. Check backend is running:
   ```bash
   curl http://localhost:8000/api/health
   ```

2. Check CORS settings in `backend/main.py` (around line 23):
   ```python
   app.add_middleware(
       CORSMiddleware,
       allow_origins=["http://localhost:3000", "http://localhost:5173"],
       # Make sure 5173 is in the list ↑
   ```

3. Check browser console (F12 → Console) for errors

4. Try hard refresh: Ctrl+Shift+R (Cmd+Shift+R on Mac)

---

### Problem: Database errors

**Error: "Table doesn't exist"**

Solution:
```bash
# Verify tables exist
psql -U postgres -d careops -c "\dt"

# If tables missing, reload schema
psql -U postgres -d careops -f backend/schema.sql
```

**Error: "No sample data"**

Solution:
```bash
# Check if data was loaded
psql -U postgres -d careops -c "SELECT * FROM workspaces;"

# If empty, reload schema
psql -U postgres -d careops -f backend/schema.sql
```

---

### Problem: "Module not found" errors in backend

Solution:
```bash
# Make sure virtual environment is activated
# You should see (venv) in your terminal

# If not:
source venv/bin/activate  # macOS/Linux
venv\Scripts\activate     # Windows

# Reinstall dependencies
pip install -r requirements.txt
```

---

## 📊 Verification Checklist

Use this checklist to confirm everything is working:

- [ ] PostgreSQL is running (`pg_isready` returns "accepting connections")
- [ ] Database "careops" exists (check with `psql -U postgres -l`)
- [ ] 13 tables created (check with `psql -U postgres -d careops -c "\dt"`)
- [ ] Sample data loaded (check with `psql -U postgres -d careops -c "SELECT COUNT(*) FROM bookings;"` returns 3)
- [ ] Backend starts without errors
- [ ] Backend health check works: `curl http://localhost:8000/api/health`
- [ ] Frontend installs without errors
- [ ] Frontend dev server starts
- [ ] Browser opens at http://localhost:5173
- [ ] Dashboard shows stats (not blank)
- [ ] Inbox shows 3 conversations
- [ ] Bookings shows 3 appointments
- [ ] Inventory shows 3 items
- [ ] Role switching works (Owner ↔ Staff)
- [ ] Dark mode toggle works

If all items are checked, you're ready to demo! 🎉

---

## 🎬 Next Steps

Now that everything is running:

1. **Explore the UI**
   - Try each module (Inbox, Bookings, Inventory, etc.)
   - Switch between Owner and Staff roles
   - Try dark mode

2. **Test API endpoints**
   - Visit http://localhost:8000/docs
   - Try creating a contact
   - Try creating a booking
   - Watch automation cascade

3. **Read the documentation**
   - `README.md` - Full project overview
   - `QUICK_START.md` - Quick reference
   - API docs at http://localhost:8000/docs

4. **Prepare your demo**
   - Practice the user flow
   - Prepare talking points
   - Test with fresh data

---

## 🚀 Running the System Again

After the initial setup, to run CareOps:

**Terminal 1 - Backend:**
```bash
cd /path/to/CareOps/backend
source venv/bin/activate  # Windows: venv\Scripts\activate
python main.py
```

**Terminal 2 - Frontend:**
```bash
cd /path/to/CareOps/frontend
npm run dev
```

**That's it!** Open http://localhost:5173

---

## 🛑 Shutting Down

To stop the servers:

1. **Frontend**: Press `Ctrl+C` in the terminal running `npm run dev`
2. **Backend**: Press `Ctrl+C` in the terminal running `python main.py`
3. **PostgreSQL** (optional):
   - macOS: `brew services stop postgresql@14`
   - Linux: `sudo systemctl stop postgresql`
   - Windows: Stop via Services

---

## 💡 Pro Tips

1. **Keep terminals organized**
   - Use terminal tabs or split panes
   - Label them: "Backend", "Frontend", "Testing"

2. **Use an IDE**
   - VS Code is recommended
   - Install Python and React extensions
   - Use integrated terminal

3. **Hot reload is enabled**
   - Frontend auto-refreshes when you edit code
   - Backend auto-restarts with uvicorn

4. **Check logs for errors**
   - Backend logs appear in backend terminal
   - Frontend logs in browser console (F12)

---

## 📞 Still Having Issues?

If you're stuck:

1. **Check all terminals for error messages**
2. **Verify all prerequisites are installed** (Python, Node, PostgreSQL)
3. **Make sure ports are available** (8000, 5173, 5432)
4. **Try restarting everything** (backend, frontend, PostgreSQL)
5. **Check file paths** - make sure you're in the right directory

Common causes:
- Wrong PostgreSQL password in `main.py`
- PostgreSQL not running
- Missing Python/Node dependencies
- Port conflicts
- File permission issues

---

**You should now have CareOps fully running! 🎉**

Open http://localhost:5173 and start exploring!
