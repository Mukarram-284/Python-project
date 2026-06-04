import sqlite3
from pathlib import Path

from flask import Flask, jsonify, render_template, request

app = Flask(__name__)
DB_PATH = Path(__file__).parent / "todos.db"


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS todos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                text TEXT NOT NULL,
                done INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            )
            """
        )


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/todos", methods=["GET"])
def list_todos():
    with get_db() as conn:
        rows = conn.execute(
            "SELECT id, text, done, created_at FROM todos ORDER BY done ASC, id DESC"
        ).fetchall()
    return jsonify([dict(row) for row in rows])


@app.route("/api/todos", methods=["POST"])
def create_todo():
    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "").strip()
    if not text:
        return jsonify({"error": "Text is required"}), 400

    with get_db() as conn:
        cur = conn.execute("INSERT INTO todos (text) VALUES (?)", (text,))
        row = conn.execute(
            "SELECT id, text, done, created_at FROM todos WHERE id = ?",
            (cur.lastrowid,),
        ).fetchone()
    return jsonify(dict(row)), 201


@app.route("/api/todos/<int:todo_id>", methods=["PATCH"])
def update_todo(todo_id):
    data = request.get_json(silent=True) or {}
    with get_db() as conn:
        row = conn.execute(
            "SELECT id, text, done, created_at FROM todos WHERE id = ?", (todo_id,)
        ).fetchone()
        if not row:
            return jsonify({"error": "Not found"}), 404

        if "done" in data:
            conn.execute(
                "UPDATE todos SET done = ? WHERE id = ?",
                (1 if data["done"] else 0, todo_id),
            )
        if "text" in data:
            text = data["text"].strip()
            if not text:
                return jsonify({"error": "Text is required"}), 400
            conn.execute("UPDATE todos SET text = ? WHERE id = ?", (text, todo_id))

        row = conn.execute(
            "SELECT id, text, done, created_at FROM todos WHERE id = ?", (todo_id,)
        ).fetchone()
    return jsonify(dict(row))


@app.route("/api/todos/<int:todo_id>", methods=["DELETE"])
def delete_todo(todo_id):
    with get_db() as conn:
        cur = conn.execute("DELETE FROM todos WHERE id = ?", (todo_id,))
        if cur.rowcount == 0:
            return jsonify({"error": "Not found"}), 404
    return "", 204


@app.route("/api/todos/clear-completed", methods=["DELETE"])
def clear_completed():
    with get_db() as conn:
        conn.execute("DELETE FROM todos WHERE done = 1")
    return "", 204


if __name__ == "__main__":
    init_db()
    app.run(debug=True, port=5000)
