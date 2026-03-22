from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from app.routes.chat_routes import router as chat_router

app = FastAPI(title="Fitness Copilot AI Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(chat_router)
@app.get("/api/health")
def health_check():
    return {
        "success": True,
        "message": "AI service is running"
    }

def main():
    uvicorn.run("app.main:app", host="0.0.0.0", port=8001)

if __name__ == "__main__":
    main()
