import sqlite3
from pathlib import Path

DATABASE = Path(__file__).parent / "DBsqlite.db"


def get_connection():
    connection = sqlite3.connect(DATABASE)

    connection.row_factory = sqlite3.Row

    connection.execute("PRAGMA foreign_keys = ON")

    return connection


def create_tables():
    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS groups (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                expanded BOOLEAN NOT NULL DEFAULT TRUE
            )
        """)

        cursor.execute("""
            CREATE TABLE IF NOT EXISTS tasks (
                id TEXT PRIMARY KEY,
                group_id TEXT NOT NULL,
                title TEXT NOT NULL,
                completed BOOLEAN NOT NULL DEFAULT FALSE,

                FOREIGN KEY (group_id)
                    REFERENCES groups(id)
                    ON DELETE CASCADE
            )
        """)

        connection.commit()

        print("Banco de dados criado com sucesso!")

    finally:
        connection.close()


if __name__ == "__main__":
    create_tables()