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

const groupColors = [
    "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/30",
    "border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/30",
    "border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30",
    "border-violet-200 bg-violet-50 dark:border-violet-900 dark:bg-violet-950/30",
    "border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30",
    "border-zinc-200 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900",
];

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

    const [sidebarOpen, setSidebarOpen] = useState(() => window.matchMedia("(min-width: 768px)").matches);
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

    const [dark, setDark] = useState<boolean>(() => {
        return localStorage.getItem("dark") === "true";
    });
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

        localStorage.setItem("dark", String(dark));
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

    const term = search.trim().toLowerCase();

    const filteredGroups = groups.filter(group =>
        group.title.toLowerCase().includes(term) ||
        group.tasks.some(task =>
            task.title.toLowerCase().includes(term)
        )
    );

    

    return (
        <div className="min-h-screen bg-zinc-50 text-zinc-800 dark:bg-zinc-950 dark:text-zinc-100">

            <header className="sticky top-0 z-30 flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-white px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900 sm:px-5">

                <div className="flex items-center gap-2 text-sm font-semibold sm:text-base">
                    <button type="button" className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-500/10 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-blue-500"
                        onClick={() => setSidebarOpen(open => !open)}
                        aria-label="Alternar barra lateral"
                        aria-expanded={sidebarOpen}>
                        {sidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
                    </button>
                    <BookOpen size={22} />
                    <strong>My Workspace</strong>
                </div>

                <div className="flex items-center gap-2"> 

                    <div className="flex items-center gap-3">

                        <span className="hidden max-w-40 truncate text-sm text-zinc-500 dark:text-zinc-400 sm:block">
                            Olá, {user?.name}
                        </span>

                        <button className="flex cursor-pointer items-center gap-1 rounded-md px-2 py-1.5 text-sm hover:bg-zinc-500/10" onClick={logout}>
                            <LogOut size={16} />
                            Sair
                        </button>

                    </div>

                    <button
                        className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-500/10 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-blue-500"
                        onClick={() => setDark(!dark)}
                        aria-label="Alterar tema"
                    >
                        {dark ? <Sun size={18} /> : <Moon size={18} />}
                    </button>

                </div>

                

            </header>

            <div className="flex min-h-[calc(100vh-56px)] items-start">
                {sidebarOpen && (
                    <aside className="fixed inset-y-14 left-0 z-20 w-60 overflow-y-auto border-r border-zinc-200 bg-white p-3 shadow-lg dark:border-zinc-800 dark:bg-zinc-900 md:sticky md:top-14 md:h-[calc(100vh-56px)] md:shrink-0 md:shadow-none">
                        <div className="mb-2 flex items-center justify-between px-2 text-xs font-semibold tracking-wide text-zinc-500">
                            <span>MEUS GRUPOS</span>
                            <button type="button" className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-500/10 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-blue-500"
                                disabled={!loaded} onClick={() => setModal(true)}
                                aria-label="Novo grupo"><Plus size={16} /></button>
                        </div>
                        <nav className="flex flex-col gap-0.5" aria-label="Meus grupos">

                            {groups.map(group => (

                                <div key={group.id} className="min-w-0">

                                    <button
                                        type="button"
                                        className={`flex w-full items-center gap-2 rounded-md
                                            px-2 py-2 text-left text-sm hover:bg-zinc-500/10
                                            ${selectedGroup === group.id
                                                ? "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                                                : ""
                                            }`}
                                        aria-expanded={group.expanded}
                                        onClick={() => selectGroup(group.id)}
                                    >

                                        {group.expanded
                                            ? <ChevronDown size={14} className="shrink-0" />
                                            : <ChevronRight size={14} className="shrink-0" />
                                        }

                                        <Folder size={16} className="shrink-0" />

                                        <span className="min-w-0 flex-1 truncate">
                                            {group.title}
                                        </span>

                                        <small className="shrink-0 text-xs text-zinc-500">
                                            {group.tasks.length}
                                        </small>

                                    </button>

                                    {group.expanded && (

                                        <div className="ml-4 flex flex-col gap-0.5
                                            border-l border-zinc-200 pl-3 dark:border-zinc-700">

                                            {group.tasks.length === 0 && (
                                                <span className="px-2 py-1 text-xs text-zinc-500">
                                                    Nenhuma tarefa
                                                </span>
                                            )}

                                            {group.tasks.map(task => (

                                                <label
                                                    key={task.id}
                                                    className="flex min-w-0 cursor-pointer
                                                        items-start gap-2 rounded px-2 py-1
                                                        text-xs hover:bg-zinc-500/10"
                                                >

                                                    <input
                                                        type="checkbox"
                                                        className="mt-0.5 size-3 shrink-0
                                                            cursor-pointer accent-blue-600"
                                                        checked={task.completed}
                                                        onChange={() =>
                                                            toggleTask(group.id, task.id)
                                                        }
                                                    />

                                                    <span className={`min-w-0 break-words
                                                        ${task.completed
                                                            ? "line-through opacity-50"
                                                            : ""
                                                        }`}
                                                    >
                                                        {task.title}
                                                    </span>

                                                </label>

                                            ))}

                                        </div>

                                    )}

                                </div>

                            ))}

                        </nav>
                    </aside>
                )}
            <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">

                <div className="mb-3 text-xs text-zinc-500">
                    Workspace / Meus estudos
                </div>
 

                <div className="flex flex-wrap items-center justify-between gap-3 [&>h1]:text-2xl [&>h1]:font-bold sm:[&>h1]:text-3xl">

                    <h1>Meus estudos</h1>

                    <button
                        className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-500"
                        disabled={!loaded}
                        onClick={() => setModal(true)}
                    >
                        <Plus size={18} />
                        Novo título
                    </button>

                </div>
 
                 

                <p className="mt-2 mb-5 text-xs text-zinc-500 dark:text-zinc-400" role="status">{status}</p>

                <div className="mb-5 flex flex-wrap items-center gap-2">

                    <div className="flex min-w-0 flex-1 basis-48 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 [&>input]:min-w-0 [&>input]:w-full [&>input]:bg-transparent [&>input]:text-sm [&>input]:outline-none dark:[&>input]:text-zinc-100">

                        <Search size={18} />

                        <input
                            placeholder="Pesquisar tarefas..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />

                    </div>

                    <div className="flex items-center gap-1 rounded-lg border border-zinc-200 p-1 dark:border-zinc-700" aria-label="Visualização">
                        <button type="button" className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-md hover:bg-zinc-500/10 ${viewMode === "grid" ? "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" : "text-zinc-500"}`} onClick={() => setViewMode("grid")} aria-label="Grade" aria-pressed={viewMode === "grid"} title="Grade">
                            <LayoutGrid size={17} />
                        </button>
                        <button type="button" className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-md hover:bg-zinc-500/10 ${viewMode === "list" ? "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" : "text-zinc-500"}`} onClick={() => setViewMode("list")} aria-label="Lista" aria-pressed={viewMode === "list"} title="Lista">
                            <List size={17} />
                        </button>
                    </div>

                    <button
                        className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-zinc-200 px-3 py-2 text-sm hover:bg-zinc-500/10 dark:border-zinc-700"
                        onClick={toggleAllGroups}
                    >
                        {groups.every(group => group.expanded)
                            ? "Recolher tudo"
                            : "Expandir tudo"}
                    </button>

                </div>

                <div className={`grid items-start gap-3 ${viewMode === "grid" ? "grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))]" : "grid-cols-1"}`}>

                    {filteredGroups.map(group => {
                        const color = groupColors[groups.indexOf(group) % groupColors.length];

                        const done = group.tasks.filter(
                            task => task.completed
                        ).length;

                        const visibleTasks =
                            group.title.toLowerCase().includes(term)
                                ? group.tasks
                                : group.tasks.filter(task =>
                                    task.title.toLowerCase().includes(term)
                                );

                        return (

                            <section
                                className={`min-w-0 self-start overflow-hidden rounded-xl border shadow-sm ${color} ${selectedGroup === group.id ? "ring-2 ring-blue-400" : ""}`}
                                key={group.id}
                                ref={element => { groupRefs.current[group.id] = element; }}
                            >

                                <div className="flex items-center gap-1 px-2 py-2 [&>small]:shrink-0 [&>small]:text-xs [&>small]:text-zinc-500 dark:[&>small]:text-zinc-400">

                                    <button
                                        className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-500/10 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-blue-500"
                                        onClick={() => toggleGroup(group.id)}
                                        aria-expanded={group.expanded}
                                        aria-label="Expandir ou recolher"
                                    >
                                        {group.expanded
                                            ? <ChevronDown size={20} />
                                            : <ChevronRight size={20} />}
                                    </button>

                                    <input
                                        className="min-w-0 flex-1 rounded bg-transparent px-1 py-1 text-sm font-semibold outline-none focus:ring-1 focus:ring-blue-400"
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
                                        className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-red-500/10 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-red-500"
                                        onClick={() => deleteGroup(group.id)}
                                        aria-label="Excluir título"
                                    >
                                        <Trash2 size={16} />
                                    </button>

                                </div>

                                {group.expanded && (

                                    <div className="flex flex-col gap-0.5 border-t border-zinc-500/10 px-2 py-2">

                                        {visibleTasks.map(task => (

                                            <div
                                                className="flex min-w-0 items-center gap-2 rounded px-1 hover:bg-zinc-500/5 [&>input[type=checkbox]]:size-4 [&>input[type=checkbox]]:shrink-0 [&>input[type=checkbox]]:cursor-pointer [&>input[type=checkbox]]:accent-blue-600"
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
                                                        `min-w-0 flex-1 rounded bg-transparent px-1 py-1 text-sm outline-none focus:ring-1 focus:ring-blue-400 ${
                                                            task.completed
                                                                ? "line-through opacity-50"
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
                                                    className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-red-500/10 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-red-500"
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
                                                className="mt-2 flex flex-wrap items-start gap-2"
                                                onSubmit={e => {
                                                    e.preventDefault();
                                                    addTask(group.id);
                                                }}
                                            >

                                                <textarea
                                                    autoFocus
                                                    className="w-full resize-y rounded-md border border-zinc-300 bg-white p-2 text-sm outline-none focus:ring-2 focus:ring-blue-400 dark:border-zinc-700 dark:bg-zinc-900"
                                                    placeholder="Digite uma tarefa ou cole uma lista..."
                                                    value={newTask}
                                                    rows={4}
                                                    onChange={e =>
                                                        setNewTask(e.target.value)
                                                    }
                                                />

                                                <button
                                                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-500"
                                                    type="submit"
                                                >
                                                    <Plus size={16} />
                                                </button>

                                                <button
                                                    type="button"
                                                    className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-500/10 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-blue-500"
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
                                                className="mt-1 flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-zinc-500 hover:bg-zinc-500/10 dark:text-zinc-400"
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
                        className="flex min-h-13 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 p-3 text-sm text-zinc-500 hover:bg-zinc-500/5 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-400"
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
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
                    onClick={() => setModal(false)}
                >

                    <form
                        className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-5 shadow-xl dark:border-zinc-700 dark:bg-zinc-900"
                        onClick={e => e.stopPropagation()}
                        onSubmit={e => {
                            e.preventDefault();
                            addGroup();
                        }}
                    >

                        <div className="mb-4 flex items-center justify-between [&>h2]:text-lg [&>h2]:font-semibold">

                            <h2>Novo título</h2>

                            <button
                                type="button"
                                className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-500/10 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-blue-500"
                                onClick={() => setModal(false)}
                            >
                                <X size={20} />
                            </button>

                        </div>

                        <input
                            autoFocus
                            className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:border-zinc-700"
                            placeholder="Ex.: Machine Learning"
                            value={newTitle}
                            onChange={e => setNewTitle(e.target.value)}
                        />

                        <div className="mt-5 flex justify-end gap-2">

                            <button
                                type="button"
                                className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-zinc-200 px-3 py-2 text-sm hover:bg-zinc-500/10 dark:border-zinc-700"
                                onClick={() => setModal(false)}
                            >
                                Cancelar
                            </button>

                            <button
                                type="submit"
                                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-blue-500"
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