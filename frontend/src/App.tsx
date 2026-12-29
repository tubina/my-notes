import { useState, useEffect, useRef } from "react";
import {
    getGroups, createGroup, updateGroup, deleteGroup as removeGroup,
    createTask, updateTask, deleteTask as removeTask
} from "./services/api";
import type { Group } from "./services/api";

import { useAuth } from "./contexts/AuthContext";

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
    List,
    PanelLeftClose,
    PanelLeftOpen,
    Folder,
    LogOut
} from "lucide-react";

import "./index.css"; 

export default function App() {
    const [groups, setGroups] = useState<Group[]>([]);
    const [loaded, setLoaded] = useState(false);
    const [status, setStatus] = useState("Carregando...");
    const queue = useRef<Promise<void>>(Promise.resolve());
    const creating = useRef(false);

    const { user, logout } = useAuth();

    const [viewMode, setViewMode] = useState<"grid" | "list">(() =>
        localStorage.getItem("viewMode") === "list" ? "list" : "grid"
    );

    useEffect(() => {
        localStorage.setItem("viewMode", viewMode);
    }, [viewMode]);

    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
    const [scrollTarget, setScrollTarget] = useState<string | null>(null);
    const groupRefs = useRef<Record<string, HTMLElement | null>>({});

    useEffect(() => {
        if (!scrollTarget) return;
        groupRefs.current[scrollTarget]?.scrollIntoView({
            behavior: "smooth", block: "nearest"
        });
        setScrollTarget(null);
    }, [scrollTarget]);

    const [dark, setDark] = useState(false);
    const [search, setSearch] = useState("");
    const [modal, setModal] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [addingTask, setAddingTask] = useState<string | null>(null);
    const [newTask, setNewTask] = useState("");

    useEffect(() => {
        let active = true;
        getGroups().then(data => {
            if (!active) return;
            setGroups(data);
            setLoaded(true);
            setStatus("Salvo no PostgreSQL");
        }).catch(error => {
            if (active) setStatus(String(error));
        });
        return () => { active = false; };
    }, []);

    useEffect(() => {
        document.documentElement.dataset.theme = dark ? "dark" : "light";
    }, [dark]);

    // Serializa as escritas para evitar requisições fora de ordem.
    function save(action: () => Promise<void>) {
        setStatus("Salvando...");
        queue.current = queue.current.then(async () => {
            try {
                await action();
                setStatus("Salvo no PostgreSQL");
            } catch (error) {
                console.error(error);
                setStatus("Erro ao salvar. Recarregue para conferir os dados.");
            }
        });
    }

    function addGroup() {
        const title = newTitle.trim();
        if (!title || creating.current) return;
        creating.current = true;
        save(async () => {
            try {
                const group = await createGroup({
                    id: crypto.randomUUID(), title, expanded: true
                });
                setGroups(previous => [...previous, group]);
                setNewTitle("");
                setSearch("");
                setModal(false);
            } finally {
                creating.current = false;
            }
        });
    }

    function deleteGroup(id: string) {
        if (!window.confirm("Excluir este título?")) return;
        save(async () => {
            await removeGroup(id);
            setGroups(previous => previous.filter(group => group.id !== id));
        });
    }

    function toggleGroup(id: string) {
        const group = groups.find(group => group.id === id);
        if (!group) return;
        const expanded = !group.expanded;
        setGroups(previous => previous.map(g => g.id === id ? { ...g, expanded } : g));
        save(async () => { await updateGroup(id, { expanded }); });
    }

    function selectGroup(id: string) {
        const group = groups.find(group => group.id === id);
        if (!group) return;
        setSearch("");
        setSelectedGroup(id);
        toggleGroup(id);
        if (!group.expanded) setScrollTarget(id);
    }

    function renameGroup(id: string, title: string) {
        setGroups(previous => previous.map(g => g.id === id ? { ...g, title } : g));
    }

    function addTask(groupId: string) {
        const titles = newTask.split(/\r?\n/)
            .map(line => line.trim().replace(/^([-*•]\s*|\d+[.)]\s+)/, "")
                .replace(/^\[[ xX]\]\s*/, "").trim())
            .filter(Boolean);
        if (!titles.length || creating.current) return;
        creating.current = true;
        save(async () => {
            try {
                for (let i = 0; i < titles.length; i++) {
                    const task = await createTask(groupId, {
                        id: crypto.randomUUID(), title: titles[i], completed: false
                    });
                    setGroups(previous => previous.map(g => g.id === groupId
                        ? { ...g, tasks: [...g.tasks, task] } : g));
                    setNewTask(titles.slice(i + 1).join("\n"));
                }
                setAddingTask(null);
            } finally {
                creating.current = false;
            }
        });
    }

    function toggleTask(groupId: string, taskId: string) {
        const task = groups.find(g => g.id === groupId)?.tasks.find(t => t.id === taskId);
        if (!task) return;
        const completed = !task.completed;
        setGroups(previous => previous.map(g => g.id === groupId
            ? { ...g, tasks: g.tasks.map(t => t.id === taskId ? { ...t, completed } : t) } : g));
        save(async () => { await updateTask(taskId, { completed }); });
    }

    function renameTask(groupId: string, taskId: string, title: string) {
        setGroups(previous => previous.map(g => g.id === groupId
            ? { ...g, tasks: g.tasks.map(t => t.id === taskId ? { ...t, title } : t) } : g));
    }

    function deleteTask(groupId: string, taskId: string) {
        save(async () => {
            await removeTask(taskId);
            setGroups(previous => previous.map(g => g.id === groupId
                ? { ...g, tasks: g.tasks.filter(t => t.id !== taskId) } : g));
        });
    }

    function toggleAllGroups() {
        const expanded = !groups.every(g => g.expanded);
        const ids = groups.map(g => g.id);
        setGroups(previous => previous.map(g => ({ ...g, expanded })));
        save(async () => {
            for (const id of ids) await updateGroup(id, { expanded });
        });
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
                    <button type="button" className="icon-button"
                        onClick={() => setSidebarOpen(open => !open)}
                        aria-label="Alternar barra lateral"
                        aria-expanded={sidebarOpen}>
                        {sidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
                    </button>
                    <BookOpen size={22} />
                    <strong>My Workspace</strong>
                </div>

                <div className="header-actions"> 

                    <div className="user-actions">

                        <span className="user-name">
                            Olá, {user?.name}
                        </span>

                        <button className="logout-button" onClick={logout}>
                            <LogOut size={16} />
                            Sair
                        </button>

                    </div>

                    <button
                        className="icon-button"
                        onClick={() => setDark(!dark)}
                        aria-label="Alterar tema"
                    >
                        {dark ? <Sun size={18} /> : <Moon size={18} />}
                    </button>

                </div>

                

            </header>

            <div className="workspace-layout">
                {sidebarOpen && (
                    <aside className="sidebar">
                        <div className="sidebar-header">
                            <span>MEUS GRUPOS</span>
                            <button type="button" className="icon-button"
                                disabled={!loaded} onClick={() => setModal(true)}
                                aria-label="Novo grupo"><Plus size={16} /></button>
                        </div>
                        <nav className="sidebar-groups" aria-label="Meus grupos">
                            {groups.map(group => (
                                <button type="button" key={group.id}
                                    className={`sidebar-group ${selectedGroup === group.id ? "active" : ""}`}
                                    aria-expanded={group.expanded}
                                    onClick={() => selectGroup(group.id)}>
                                    {group.expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                    <Folder size={16} />
                                    <span>{group.title}</span>
                                    <small>{group.tasks.length}</small>
                                </button>
                            ))}
                        </nav>
                    </aside>
                )}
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
                        onClick={toggleAllGroups}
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
                                className={`group ${selectedGroup === group.id ? "selected-group" : ""}`}
                                key={group.id}
                                ref={element => { groupRefs.current[group.id] = element; }}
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
                                        onBlur={e => {
                                            const title = e.currentTarget.value;
                                            save(async () => { await updateGroup(group.id, { title }); });
                                        }}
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
                                                    onBlur={e => {
                                                        const title = e.currentTarget.value;
                                                        save(async () => { await updateTask(task.id, { title }); });
                                                    }}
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
            </div>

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