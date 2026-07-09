#!/bin/bash
# Resilient service manager for School Admin Dashboard
# Starts FastAPI (3001) and Next.js production server (3000)

cd /home/z/my-project

copy_static() {
  # Ensure static files are available for standalone server
  if [ ! -d ".next/standalone/.next/static" ]; then
    cp -r .next/static .next/standalone/.next/static 2>/dev/null
  fi
  if [ ! -d ".next/standalone/public" ]; then
    cp -r public .next/standalone/public 2>/dev/null
  fi
}

start_fastapi() {
  cd /home/z/my-project/mini-services/backend-api
  source venv/bin/activate
  exec uvicorn main:app --host 0.0.0.0 --port 3001
}

start_nextjs() {
  cd /home/z/my-project
  copy_static
  exec node .next/standalone/server.js
}

# Start FastAPI in background
(start_fastapi >> /home/z/my-project/fastapi.log 2>&1) &
FASTAPI_PID=$!

# Start Next.js in background
(start_nextjs >> /home/z/my-project/nextjs.log 2>&1) &
NEXT_PID=$!

echo "Started: FastAPI=$FASTAPI_PID Next.js=$NEXT_PID"

# Health check loop with auto-restart
while true; do
  sleep 10
  
  # Check FastAPI
  if ! kill -0 $FASTAPI_PID 2>/dev/null; then
    echo "$(date): Restarting FastAPI" >> /home/z/my-project/fastapi.log
    (start_fastapi >> /home/z/my-project/fastapi.log 2>&1) &
    FASTAPI_PID=$!
  fi
  
  # Check Next.js
  if ! kill -0 $NEXT_PID 2>/dev/null; then
    echo "$(date): Restarting Next.js" >> /home/z/my-project/nextjs.log
    (start_nextjs >> /home/z/my-project/nextjs.log 2>&1) &
    NEXT_PID=$!
  fi
done