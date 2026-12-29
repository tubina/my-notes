from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import groups, tasks, auth 


app = FastAPI(
    title="My Notion API",
    version="2.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8080",
        "http://127.0.0.1:8080"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


app.include_router(groups.router)
app.include_router(tasks.router)
app.include_router(auth.router)

@app.get("/")
def index():
    return {"message": "Servidor funcionando!"}