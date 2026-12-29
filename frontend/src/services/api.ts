const API = "/api";


// Gerenciamento do token
export function setToken(token: string) {
    sessionStorage.setItem("access_token", token);
}

export function getToken(): string | null {
    return sessionStorage.getItem("access_token");
}

export function removeToken() {
    sessionStorage.removeItem("access_token");
}


// Função genérica para realizar requisições
async function request<T>(
    endpoint: string,
    options: RequestInit = {},
    authenticated: boolean = true
): Promise<T> {

    const token = getToken();

    const headers = new Headers(options.headers);

    headers.set("Content-Type", "application/json");

    if (authenticated && token) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    const response = await fetch(`${API}${endpoint}`, {
        ...options,
        headers
    });

    if (response.status === 401 && authenticated) {
        removeToken();

        window.dispatchEvent(new Event("auth:unauthorized"));
    }

    if (!response.ok) {
        const error = await response.json().catch(() => null);

        throw new Error(
            typeof error?.detail === "string"
                ? error.detail
                : `Erro HTTP: ${response.status}`
        );
    }

    if (response.status === 204) {
        return undefined as T;
    }

    return response.json();
}


// Interfaces
export interface Task {
    id: string;
    title: string;
    completed: boolean;
    position: number;
}

export interface Group {
    id: string;
    title: string;
    expanded: boolean;
    position: number;
    tasks: Task[];
}

export interface User {
    id: string;
    name: string;
    email: string;
}

export interface TokenResponse {
    access_token: string;
    token_type: string;
}


// ================================
// AUTENTICAÇÃO
// ================================


// Login
export async function login(data: {
    email: string;
    password: string;
}) {
    const response = await request<TokenResponse>(
        "/auth/login",
        {
            method: "POST",
            body: JSON.stringify(data)
        },
        false
    );

    setToken(response.access_token);

    return response;
}


// Cadastro
export function register(data: {
    name: string;
    email: string;
    password: string;
}) {
    return request<User>(
        "/auth/register",
        {
            method: "POST",
            body: JSON.stringify(data)
        },
        false
    );
}


// Consultar usuário autenticado
export function getMe() {
    return request<User>("/auth/me");
}


// Logout
export function logout() {
    removeToken();
}


// ================================
// GRUPOS
// ================================


// Consultar grupos
export function getGroups() {
    return request<Group[]>("/groups");
}


// Criar grupo
export function createGroup(data: {
    id: string;
    title: string;
    expanded: boolean;
}) {
    return request<Group>("/groups", {
        method: "POST",
        body: JSON.stringify(data)
    });
}


// Atualizar grupo
export function updateGroup(
    id: string,
    data: Partial<Pick<Group, "title" | "expanded" | "position">>
) {
    return request<Group>(`/groups/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data)
    });
}


// Excluir grupo
export function deleteGroup(id: string) {
    return request<void>(`/groups/${id}`, {
        method: "DELETE"
    });
}


// ================================
// TAREFAS
// ================================


// Criar tarefa
export function createTask(
    groupId: string,
    data: {
        id: string;
        title: string;
        completed: boolean;
    }
) {
    return request<Task>(`/groups/${groupId}/tasks`, {
        method: "POST",
        body: JSON.stringify(data)
    });
}


// Atualizar tarefa
export function updateTask(
    id: string,
    data: Partial<Pick<Task, "title" | "completed" | "position">>
) {
    return request<Task>(`/tasks/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data)
    });
}


// Excluir tarefa
export function deleteTask(id: string) {
    return request<void>(`/tasks/${id}`, {
        method: "DELETE"
    });
}


// ================================
// Forgot Password
// ================================

export interface MessageResponse {
    message: string;
}

export function forgotPassword(email: string) {
    return request<MessageResponse>(
        "/auth/forgot-password",
        {
            method: "POST",
            body: JSON.stringify({ email })
        },
        false
    );
}

export function resetPassword(token: string, password: string) {
    return request<MessageResponse>(
        "/auth/reset-password",
        {
            method: "POST",
            body: JSON.stringify({ token, password })
        },
        false
    );
}