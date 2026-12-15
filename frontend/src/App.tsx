import { useState, useEffect, useRef } from "react";

import {
    Plus,
    ChevronDown,
    ChevronRight,
    Trash2,
    Search,
    Sun,
    Moon,
    BookOpen,
    X,
    LayoutGrid,
    List
} from "lucide-react";

import "./index.css";

interface Task {
    id: string;
    title: string;
    completed: boolean;
}

interface Group {
    id: string;
    title: string;
    expanded: boolean;
    tasks: Task[];
}

const API = "http://127.0.0.1:8000/groups";

export default function App() {
    const [groups, setGroups] = useState<Group[]>([]);
    const [loaded, setLoaded] = useState(false);
    const [status, setStatus] = useState("Carregando...");
    const queue = useRef<Promise<void>>(Promise.resolve());
    const lastSaved = useRef("");

    const [viewMode, setViewMode] = useState<"grid" | "list">(() =>
        localStorage.getItem("viewMode") === "list" ? "list" : "grid"
    );

    useEffect(() => {
        localStorage.setItem("viewMode", viewMode);
    }, [viewMode]);

    const [dark, setDark] = useState(false);
    const [search, setSearch] = useState("");
    const [modal, setModal] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [addingTask, setAddingTask] = useState<string | null>(null);
    const [newTask, setNewTask] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        fetch(API, { signal: controller.signal })
            .then(response => {
                if (!response.ok) throw new Error("Erro ao carregar");
                return response.json();
            })
            .then((data: Group[]) => {
                lastSaved.current = JSON.stringify(data);
                setGroups(data);
                setLoaded(true);
                setStatus("Salvo no SQLite");
            })
            .catch(error => {
                if (!controller.signal.aborted) setStatus(String(error));
            });
        return () => controller.abort();
    }, []);

    useEffect(() => {
        if (!loaded) return;
        const body = JSON.stringify(groups);
        if (body === lastSaved.current) return;
        setStatus("Salvando...");
        queue.current = queue.current.then(async () => {
            try {
                const response = await fetch(API, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body
                });
                if (!response.ok) throw new Error("Erro ao salvar");
                setStatus("Salvo no SQLite");
            } catch {
                setStatus("Erro ao salvar. Verifique o backend.");
            }
        });
        lastSaved.current = body;
    }, [groups, loaded]);

    useEffect(() => {
        document.documentElement.dataset.theme =
            dark ? "dark" : "light";
    }, [dark]);

    function addGroup() {
        if (!newTitle.trim()) return;

        setGroups(previous => [
            ...previous,
            {
                id: crypto.randomUUID(),
                title: newTitle.trim(),
                expanded: true,
                tasks: []
            }
        ]);

        setNewTitle("");
        setSearch("");
        setModal(false);
    }

    function deleteGroup(id: string) {
        if (!window.confirm("Excluir este título?")) return;

        setGroups(previous =>
            previous.filter(group => group.id !== id)
        );
    }

    function toggleGroup(id: string) {
        setGroups(previous =>
            previous.map(group =>
                group.id === id
                    ? { ...group, expanded: !group.expanded }
                    : group
            )
        );
    }

    function renameGroup(id: string, title: string) {
        setGroups(previous =>
            previous.map(group =>
                group.id === id
                    ? { ...group, title }
                    : group
            )
        );
    }

    function addTask(groupId: string) {

    const newTasks: Task[] = newTask
        .split(/\r?\n/)
        .map(line =>
            line
                .trim()
                .replace(/^([-*•]\s*|\d+[.)]\s+)/, "")
                .replace(/^\[[ xX]\]\s*/, "")
                .trim()
        )
        .filter(line => line.length > 0)
        .map(title => ({
            id: crypto.randomUUID(),
            title: title,
            completed: false
        }));

    if (newTasks.length === 0) return;

    setGroups(previous =>
        previous.map(group =>
            group.id === groupId
                ? {
                    ...group,
                    tasks: [
                        ...group.tasks,
                        ...newTasks
                    ]
                }
                : group
        )
    );

    setNewTask("");
    setAddingTask(null);
}

    function toggleTask(groupId: string, taskId: string) {
        setGroups(previous =>
            previous.map(group =>
                group.id === groupId
                    ? {
                        ...group,
                        tasks: group.tasks.map(task =>
                            task.id === taskId
                                ? {
                                    ...task,
                                    completed: !task.completed
                                }
                                : task
                        )
                    }
                    : group
            )
        );
    }

    function renameTask(
        groupId: string,
        taskId: string,
        title: string
    ) {
        setGroups(previous =>
            previous.map(group =>
                group.id === groupId
                    ? {
                        ...group,
                        tasks: group.tasks.map(task =>
                            task.id === taskId
                                ? { ...task, title }
                                : task
                        )
                    }
                    : group
            )
        );
    }

    function deleteTask(groupId: string, taskId: string) {
        setGroups(previous =>
            previous.map(group =>
                group.id === groupId
                    ? {
                        ...group,
                        tasks: group.tasks.filter(
                            task => task.id !== taskId
                        )
                    }
                    : group
            )
        );
    }

    const total = groups.flatMap(group => group.tasks).length;

    const completed = groups
        .flatMap(group => group.tasks)
        .filter(task => task.completed).length;

    const progress = total
        ? Math.round(completed / total * 100)
        : 0;

    const term = search.trim().toLowerCase();

    const filteredGroups = groups.filter(group =>
        group.title.toLowerCase().includes(term) ||
        group.tasks.some(task =>
            task.title.toLowerCase().includes(term)
        )
    );

    

    return (
        <div className="app">

            <header className="header">

                <div className="logo">
                    <BookOpen size={22} />
                    <strong>My Workspace</strong>
                </div>

                <button
                    className="icon-button"
                    onClick={() => setDark(!dark)}
                    aria-label="Alterar tema"
                >
                    {dark ? <Sun /> : <Moon />}
                </button>

            </header>

            <main className="container">

                <div className="breadcrumb">
                    Workspace / Meus estudos
                </div>

                <div className="page-emoji">📚</div>

                <div className="page-header">

                    <h1>Meus estudos</h1>

                    <button
                        className="primary-button"
                        disabled={!loaded}
                        onClick={() => setModal(true)}
                    >
                        <Plus size={18} />
                        Novo título
                    </button>

                </div>

                <p className="description">
                    Organize seus conhecimentos e acompanhe seu progresso.
                </p>

                <div className="progress-card">

                    <div className="progress-header">
                        <span>Progresso geral</span>
                        <strong>{progress}%</strong>
                    </div>

                    <div className="progress-track">
                        <div
                            className="progress-fill"
                            style={{ width: `${progress}%` }}
                        />
                    </div>

                    <small>
                        {completed} de {total} tarefas concluídas
                    </small>

                </div>

                <p className="save-status" role="status">{status}</p>

                <div className="toolbar">

                    <div className="search">

                        <Search size={18} />

                        <input
                            placeholder="Pesquisar tarefas..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />

                    </div>

                    <div className="view-options" aria-label="Visualização">
                        <button type="button" className={`view-button ${viewMode === "grid" ? "active" : ""}`} onClick={() => setViewMode("grid")} aria-label="Grade" aria-pressed={viewMode === "grid"} title="Grade">
                            <LayoutGrid size={17} />
                        </button>
                        <button type="button" className={`view-button ${viewMode === "list" ? "active" : ""}`} onClick={() => setViewMode("list")} aria-label="Lista" aria-pressed={viewMode === "list"} title="Lista">
                            <List size={17} />
                        </button>
                    </div>

                    <button
                        className="secondary-button"
                        onClick={() => {
                            setGroups(previous => {
                                const expand = !previous.every(
                                    group => group.expanded
                                );

                                return previous.map(group => ({
                                    ...group,
                                    expanded: expand
                                }));
                            });
                        }}
                    >
                        {groups.every(group => group.expanded)
                            ? "Recolher tudo"
                            : "Expandir tudo"}
                    </button>

                </div>

                <div className={`groups ${viewMode}`}>

                    {filteredGroups.map(group => {

                        const done = group.tasks.filter(
                            task => task.completed
                        ).length;

                        const percentage = group.tasks.length
                            ? done / group.tasks.length * 100
                            : 0;

                        const visibleTasks =
                            group.title.toLowerCase().includes(term)
                                ? group.tasks
                                : group.tasks.filter(task =>
                                    task.title.toLowerCase().includes(term)
                                );

                        return (

                            <section
                                className="group"
                                key={group.id}
                            >

                                <div className="group-header">

                                    <button
                                        className="icon-button"
                                        onClick={() => toggleGroup(group.id)}
                                        aria-expanded={group.expanded}
                                        aria-label="Expandir ou recolher"
                                    >
                                        {group.expanded
                                            ? <ChevronDown size={20} />
                                            : <ChevronRight size={20} />}
                                    </button>

                                    <input
                                        className="group-title"
                                        value={group.title}
                                        onChange={e =>
                                            renameGroup(group.id, e.target.value)
                                        }
                                    />

                                    <small>
                                        {done}/{group.tasks.length}
                                    </small>

                                    <button
                                        className="icon-button delete"
                                        onClick={() => deleteGroup(group.id)}
                                        aria-label="Excluir título"
                                    >
                                        <Trash2 size={16} />
                                    </button>

                                </div>

                                <div className="group-progress">

                                    <div
                                        className="progress-fill"
                                        style={{ width: `${percentage}%` }}
                                    />

                                </div>

                                {group.expanded && (

                                    <div className="tasks">

                                        {visibleTasks.map(task => (

                                            <div
                                                className="task"
                                                key={task.id}
                                            >

                                                <input
                                                    type="checkbox"
                                                    checked={task.completed}
                                                    onChange={() =>
                                                        toggleTask(
                                                            group.id,
                                                            task.id
                                                        )
                                                    }
                                                />

                                                <input
                                                    className={
                                                        `task-title ${
                                                            task.completed
                                                                ? "completed"
                                                                : ""
                                                        }`
                                                    }
                                                    value={task.title}
                                                    onChange={e =>
                                                        renameTask(
                                                            group.id,
                                                            task.id,
                                                            e.target.value
                                                        )
                                                    }
                                                />

                                                <button
                                                    className="icon-button delete"
                                                    onClick={() =>
                                                        deleteTask(
                                                            group.id,
                                                            task.id
                                                        )
                                                    }
                                                    aria-label="Excluir tarefa"
                                                >
                                                    <X size={15} />
                                                </button>

                                            </div>

                                        ))}

                                        {addingTask === group.id ? (

                                            <form
                                                className="task-form"
                                                onSubmit={e => {
                                                    e.preventDefault();
                                                    addTask(group.id);
                                                }}
                                            >

                                                <textarea
                                                    autoFocus
                                                    className="task-textarea"
                                                    placeholder="Digite uma tarefa ou cole uma lista..."
                                                    value={newTask}
                                                    rows={4}
                                                    onChange={e =>
                                                        setNewTask(e.target.value)
                                                    }
                                                />

                                                <button
                                                    className="primary-button"
                                                    type="submit"
                                                >
                                                    <Plus size={16} />
                                                </button>

                                                <button
                                                    type="button"
                                                    className="icon-button"
                                                    onClick={() => {
                                                        setAddingTask(null);
                                                        setNewTask("");
                                                    }}
                                                >
                                                    <X size={16} />
                                                </button>

                                            </form>

                                        ) : (

                                            <button
                                                className="add-task"
                                                onClick={() => {
                                                    setAddingTask(group.id);
                                                    setNewTask("");
                                                }}
                                            >
                                                <Plus size={16} />
                                                Adicionar tarefa
                                            </button>

                                        )}

                                    </div>

                                )}

                            </section>

                        );

                    })}

                    <button
                        className="new-group"
                        disabled={!loaded}
                        onClick={() => setModal(true)}
                    >
                        <Plus size={24} />
                        Novo título
                    </button>

                </div>

            </main>

            {modal && (

                <div
                    className="modal-overlay"
                    onClick={() => setModal(false)}
                >

                    <form
                        className="modal"
                        onClick={e => e.stopPropagation()}
                        onSubmit={e => {
                            e.preventDefault();
                            addGroup();
                        }}
                    >

                        <div className="modal-header">

                            <h2>Novo título</h2>

                            <button
                                type="button"
                                className="icon-button"
                                onClick={() => setModal(false)}
                            >
                                <X size={20} />
                            </button>

                        </div>

                        <input
                            autoFocus
                            className="modal-input"
                            placeholder="Ex.: Machine Learning"
                            value={newTitle}
                            onChange={e => setNewTitle(e.target.value)}
                        />

                        <div className="modal-actions">

                            <button
                                type="button"
                                className="secondary-button"
                                onClick={() => setModal(false)}
                            >
                                Cancelar
                            </button>

                            <button
                                type="submit"
                                className="primary-button"
                                disabled={!newTitle.trim()}
                            >
                                Criar título
                            </button>

                        </div>

                    </form>

                </div>

            )}

        </div>
    );
}