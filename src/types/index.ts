export type TRole = "admin" | "agent" | "user";

export const TUSER_ROLE = {
    admin: "admin",
    agent: "agent",
    user: "user"
} as const;