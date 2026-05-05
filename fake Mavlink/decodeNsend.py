from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import asyncio
import json
from pymavlink import mavutil

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create MAVLink connection once at startup (not blocking in async context)
master = None

@app.on_event("startup")
async def startup_event():
    global master
    loop = asyncio.get_running_loop()
    try:
        master = await loop.run_in_executor(
            None, lambda: mavutil.mavlink_connection('udpin:0.0.0.0:14550')
        )
        print("MAVLink UDP listener ready on port 14550.")
    except Exception as e:
        print(f"Failed to initialize MAVLink: {e}")

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    print("WebSocket client connected.")

    if not master:
        print("No MAVLink connection available.")
        await websocket.close()
        return

    queue = asyncio.Queue(maxsize=100)
    loop = asyncio.get_running_loop()
    stop_event = asyncio.Event()

    def mavlink_receiver():
        while not stop_event.is_set():
            try:
                msg = master.recv_match(blocking=True, timeout=0.5)
                if msg and msg.get_type() != 'BAD_DATA':
                    try:
                        loop.call_soon_threadsafe(queue.put_nowait, msg.to_dict())
                    except asyncio.QueueFull:
                        try:
                            queue.get_nowait()
                            loop.call_soon_threadsafe(queue.put_nowait, msg.to_dict())
                        except Exception:
                            pass
            except Exception as e:
                if not stop_event.is_set():
                    print(f"MAVLink receiver error: {e}")

    receiver_future = loop.run_in_executor(None, mavlink_receiver)

    try:
        while True:
            try:
                mav_data = await asyncio.wait_for(queue.get(), timeout=2.0)
                await websocket.send_json(mav_data)
                queue.task_done()
            except asyncio.TimeoutError:
                # Send a ping to keep the connection alive
                try:
                    await websocket.send_json({"_type": "PING"})
                except Exception:
                    break
    except (WebSocketDisconnect, ConnectionResetError):
        print("WebSocket client disconnected.")
    except Exception as e:
        print(f"WebSocket handler error: {e}")
    finally:
        stop_event.set()
        receiver_future.cancel()
        print("Receiver stopped.")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)