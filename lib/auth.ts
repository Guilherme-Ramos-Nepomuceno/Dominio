import { fetchApi, ApiError } from './api';
import { USER_SESSION_KEY } from './entry';

const CONNECTION_ERROR_MESSAGE = "Não foi possível conectar ao servidor. Tente novamente.";

export interface User {
    id: string;
    name: string;
    email: string;
    avatar?: string; // Optional URL or base64
    createdAt: string;
    // Versão dos termos aceita (nula = precisa aceitar; ver lib/legal.ts).
    termsVersion?: string | null;
    // Conta do modo demo (PRD-002, 5.9): fictícia, some em 24 h.
    isDemo?: boolean;
}

const AUTH_KEYS = {
    USER_SESSION: USER_SESSION_KEY,
} as const;

// --- Auth Actions ---

// Regra de senha do cadastro — a mesma da API (auth.validator.ts).
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_HINT = `Use pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`

export async function registerUser(name: string, email: string, password: string): Promise<{ success: boolean; message?: string }> {
    try {
        const response = await fetchApi('/auth/register', {
            method: 'POST',
            // O formulário só envia com a caixa de aceite marcada (PRD-002, 5.3).
            body: JSON.stringify({ name, email, password, acceptTerms: true })
        });

        if (response?.token) {
            localStorage.setItem('finance-token', response.token);
            localStorage.setItem(AUTH_KEYS.USER_SESSION, JSON.stringify(response.user));
            markReturning();
            return { success: true };
        }

        return { success: false, message: "Não foi possível criar sua conta. Tente novamente." };
    } catch (e: any) {
        if (e instanceof ApiError) {
            const message =
                e.status === 409
                    ? "Este e-mail já está cadastrado."
                    : (e.status === 400 || e.status === 422) && e.message
                        ? e.message
                        : "Não foi possível criar sua conta. Tente novamente."
            return { success: false, message };
        }
        return { success: false, message: CONNECTION_ERROR_MESSAGE };
    }
}

export async function loginUser(email: string, password: string): Promise<{ success: boolean; message?: string }> {
    try {
        const response = await fetchApi('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });

        if (response?.token) {
            localStorage.setItem('finance-token', response.token);
            localStorage.setItem(AUTH_KEYS.USER_SESSION, JSON.stringify(response.user));
            markReturning();
            return { success: true };
        }
        return { success: false, message: "E-mail ou senha incorretos." };
    } catch (e: any) {
        if (e instanceof ApiError) {
            return { success: false, message: "E-mail ou senha incorretos." };
        }
        return { success: false, message: CONNECTION_ERROR_MESSAGE };
    }
}

// Este navegador já entrou com uma conta de verdade (não o demo). Depois de
// sair, quem abre "/" vai direto para o login em vez da página pública.
const RETURNING_KEY = "finance-returning";

function markReturning() {
    try {
        localStorage.setItem(RETURNING_KEY, "1");
    } catch {
        // Sem localStorage, "/" só mostra a página pública.
    }
}

export function isReturningVisitor(): boolean {
    try {
        return localStorage.getItem(RETURNING_KEY) === "1";
    } catch {
        return false;
    }
}

export function logoutUser() {
    if (getCurrentUser() && !isDemoSession()) markReturning();
    localStorage.removeItem(AUTH_KEYS.USER_SESSION);
    localStorage.removeItem('finance-token');
    localStorage.removeItem('finance-active-account');
    window.dispatchEvent(new Event("auth-change"));
}

// Exclui a conta de quem fez login (a API ignora a conta do casal ativa) e
// encerra a sessão. Senha errada volta como ApiError 403. Sem conta, "/"
// volta a mostrar a página pública.
export async function deleteAccount(password: string) {
    await fetchApi('/users/me', { method: 'DELETE', body: JSON.stringify({ password }) });
    logoutUser();
    localStorage.removeItem(RETURNING_KEY);
}

// Modo demo (PRD-002, 5.9): a API cria um casal fictício só para esta visita
// e devolve a sessão da Ana. Sem cadastro e sem dado de ninguém.
export async function startDemo(): Promise<{ success: boolean; message?: string }> {
    try {
        const response = await fetchApi('/auth/demo', { method: 'POST' });
        localStorage.setItem('finance-token', response.token);
        localStorage.setItem(AUTH_KEYS.USER_SESSION, JSON.stringify(response.user));
        window.dispatchEvent(new Event("auth-change"));
        return { success: true };
    } catch (e: any) {
        if (e instanceof ApiError) return { success: false, message: e.message };
        return { success: false, message: CONNECTION_ERROR_MESSAGE };
    }
}

export function isDemoSession(): boolean {
    return getCurrentUser()?.isDemo === true;
}

// Veio do demo para criar a conta: marca para contar a conversão depois do
// cadastro (evento demo_converted, sinal de demanda do PRD-002, 3.1).
export const FROM_DEMO_KEY = "finance-from-demo";

// "Criar conta grátis" da página pública: o login abre direto no cadastro.
export const SIGNUP_INTENT_KEY = "finance-open-signup";

// Aceita a versão vigente dos termos e atualiza a sessão guardada.
export async function acceptCurrentTerms(version: string) {
    const updated = await fetchApi('/users/me/terms', { method: 'POST', body: JSON.stringify({ version }) });
    const current = getCurrentUser();
    if (current) localStorage.setItem(AUTH_KEYS.USER_SESSION, JSON.stringify({ ...current, ...updated }));
}

// Relê o perfil na API (ex.: o aceite foi feito em outro aparelho).
export async function refreshCurrentUser(): Promise<User | null> {
    const current = getCurrentUser();
    if (!current) return null;
    const profile = await fetchApi('/users/me');
    const merged = { ...current, ...profile };
    localStorage.setItem(AUTH_KEYS.USER_SESSION, JSON.stringify(merged));
    return merged;
}

// "Sair de todos os aparelhos": derruba todas as sessões, inclusive esta.
export async function logoutAllDevices() {
    await fetchApi('/auth/logout-all', { method: 'POST' });
    logoutUser();
}

export function getCurrentUser(): User | null {
    if (typeof window === "undefined") return null;
    const session = localStorage.getItem(AUTH_KEYS.USER_SESSION);
    return session ? JSON.parse(session) : null;
}

export function isAuthenticated(): boolean {
    return !!getCurrentUser();
}

// Trocar o e-mail pede a senha atual (lib/profile.ts). Senha errada volta como
// ApiError 403; e-mail em uso, 409.
export async function updateCurrentUser(updates: Partial<User>, currentPassword?: string) {
    const current = getCurrentUser();
    if (!current) return;

    const updated = await fetchApi('/users/me', {
        method: 'PUT',
        body: JSON.stringify({
            name: updates.name,
            email: updates.email,
            currentPassword
        })
    });

    localStorage.setItem(AUTH_KEYS.USER_SESSION, JSON.stringify({ ...current, ...updated }));
    window.dispatchEvent(new Event("auth-change"));
}
