#!/bin/bash

# Clean termination of all background processes on exit (Ctrl+C)
trap "kill 0" EXIT

echo "🚀 Launching Welcome Job Market Analytics Platform..."

# 1. Start Backend FastAPI
echo "📦 Initializing FastAPI backend..."
cd backend
source .venv/bin/activate
./.venv/bin/python -m uvicorn main:app --host 127.0.0.1 --port 8000 &
BACKEND_PID=$!
cd ..

# 2. Start Frontend Vite
echo "💻 Initializing Vite React frontend..."
cd frontend
npm run dev &
FRONTEND_PID=$!
cd ..

echo "=================================================="
echo "✅ Both servers are running!"
echo "👉 Backend API Docs: http://127.0.0.1:8000/docs"
echo "👉 Frontend App:      http://localhost:5173"
echo "=================================================="
echo "Press [Ctrl+C] to stop both servers."

# Keep terminal open and wait for child processes
wait
