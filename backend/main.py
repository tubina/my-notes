from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from contextlib import asynccontextmanager
from database import get_connection, create_tables


# Inicialização do banco de dados
@asynccontextmanager
async def lifespan(app: FastAPI):
    create_tables()
    yield


app = FastAPI(lifespan=lifespan)


# Configuração do CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174"
    ],
    allow_methods=["*"],
    allow_headers=["*"]
)


# Modelo das tarefas
class Task(BaseModel):
    id: str
    title: str
    completed: bool


# Modelo dos grupos
class Group(BaseModel):
    id: str
    title: str
    expanded: bool
    tasks: list[Task]


# Rota principal
@app.get("/")
def index():

    return {
        "message": "Servidor funcionando!"
    }


# Buscar todos os grupos e tarefas
@app.get("/groups")
def get_groups():

    connection = get_connection()

    try:

        cursor = connection.cursor()

        cursor.execute("""
            SELECT * FROM groups
            ORDER BY rowid
        """)

        groups = cursor.fetchall()

        result = []

        for group in groups:

            cursor.execute(
                """
                SELECT * FROM tasks
                WHERE group_id = ?
                ORDER BY rowid
                """,
                (group["id"],)
            )

            tasks = cursor.fetchall()

            result.append({
                "id": group["id"],
                "title": group["title"],
                "expanded": bool(group["expanded"]),
                "tasks": [
                    {
                        "id": task["id"],
                        "title": task["title"],
                        "completed": bool(task["completed"])
                    }
                    for task in tasks
                ]
            })

        return result

    finally:

        connection.close()


# Salvar todos os grupos e tarefas
@app.put("/groups")
def save_groups(groups: list[Group]):

    connection = get_connection()

    try:

        with connection:

            cursor = connection.cursor()

            # Remover registros anteriores
            cursor.execute("DELETE FROM tasks")
            cursor.execute("DELETE FROM groups")

            # Salvar grupos
            for group in groups:

                cursor.execute(
                    """
                    INSERT INTO groups (
                        id,
                        title,
                        expanded
                    )
                    VALUES (?, ?, ?)
                    """,
                    (
                        group.id,
                        group.title,
                        group.expanded
                    )
                )

                # Salvar tarefas do grupo
                for task in group.tasks:

                    cursor.execute(
                        """
                        INSERT INTO tasks (
                            id,
                            group_id,
                            title,
                            completed
                        )
                        VALUES (?, ?, ?, ?)
                        """,
                        (
                            task.id,
                            group.id,
                            task.title,
                            task.completed
                        )
                    )

        return {
            "success": True,
            "message": "Dados salvos com sucesso!"
        }

    finally:

        connection.close()