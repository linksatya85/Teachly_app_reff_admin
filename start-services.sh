#!/bin/bash
# Start all services for the school admin dashboard

cd /home/z/my-project

# Start FastAPI backend
cd /home/z/my-project/mini-services/backend-api
source venv/bin/activate
nohup uvicorn main:app --host 0.0.0.0 --port 3001 > /home/z/my-project/fastapi.log 2>&1 &
echo "FastAPI PID: $!"

# Start Next.js frontend  
cd /home/z/my-project
nohup npx next dev -p 3000 -H 0.0.0.0 --webpack > /home/z/my-project/dev.log 2>&1 &
echo "Next.js PID: $!"

# Wait for startup
echo "Waiting for services to start..."
sleep 20

# Check status
echo "=== Service Status ==="
ss -tlnp 2>/dev/null | grep -E ":(3000|3001) " || echo "No services listening!"
echo ""
echo "=== FastAPI Log ==="
tail -3 /home/z/my-project/fastapi.log
echo ""
echo "=== Next.js Log ==="
tail -5 /home/z/my-project/dev.log

# Keep script running to maintain process group
wait