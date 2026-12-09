import {
    createContext,
    useEffect,
    useState,
    type ReactNode,
} from "react";

import type {
    Session,
    User,
} from "@supabase/supabase-js";

import { supabase } from "../lib/supabase";

export interface AuthContextValue {
    user: User | null;
    session: Session | null;
    loading: boolean;
    error: string | null;

    signIn: (
        email: string,
        password: string
    ) => Promise<void>;

    signUp: (
        email: string,
        password: string,
        fullName: string
    ) => Promise<boolean>;

    signOut: () => Promise<void>;
}

export const AuthContext =
    createContext<AuthContextValue | undefined>(
        undefined
    );

export function AuthProvider({
    children,
}: {
    children: ReactNode;
}) {
    const [session, setSession] =
        useState<Session | null>(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] =
        useState<string | null>(null);

    useEffect(() => {
        let active = true;
        let authEventReceived = false;

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange(
            (_, nextSession) => {
                if (!active) return;

                authEventReceived = true;
                setSession(nextSession);
                setError(null);
                setLoading(false);
            }
        );

        void supabase.auth.getSession().then(
            ({ data, error }) => {
                if (!active || authEventReceived) return;

                setSession(data.session);
                setError(error?.message ?? null);
                setLoading(false);
            },
            (error: unknown) => {
                if (!active || authEventReceived) return;

                setError(
                    error instanceof Error
                        ? error.message
                        : "Unable to restore session."
                );

                setLoading(false);
            }
        );

        return () => {
            active = false;
            subscription.unsubscribe();
        };
    }, []);

    async function signIn(
        email: string,
        password: string
    ) {
        const { error } =
            await supabase.auth.signInWithPassword({
                email: email.trim(),
                password,
            });

        if (error) throw error;
    }

    async function signUp(
        email: string,
        password: string,
        fullName: string
    ): Promise<boolean> {
        const { data, error } =
            await supabase.auth.signUp({
                email: email.trim(),
                password,
                options: {
                    data: {
                        full_name: fullName.trim(),
                    },
                    emailRedirectTo:
                        `${window.location.origin}/auth/callback`,
                },
            });

        if (error) throw error;

        return Boolean(data.session);
    }

    async function signOut() {
        const { error } =
            await supabase.auth.signOut();

        if (error) throw error;

        setSession(null);
    }

    return (
        <AuthContext.Provider
            value={{
                user: session?.user ?? null,
                session,
                loading,
                error,
                signIn,
                signUp,
                signOut,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}