export interface User {
    id: string;
    name: string;
    email: string;
    email_verified_at?: string;
    currency?: string;
    timezone?: string;
    locale?: string;
    is_suspended?: boolean;
    avatar_url?: string | null;
    has_password?: boolean;
    auth_provider?: string;
}

export type PageProps<
    T extends Record<string, unknown> = Record<string, unknown>,
> = T & {
    auth: {
        user: User;
    };
};
