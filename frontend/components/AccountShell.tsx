"use client";
import Link from "next/link";
import { useEffect, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import styles from "./Account.module.css";
export default function AccountShell({ children, protectedPage = false }: { children: ReactNode; protectedPage?: boolean }) {
 const { user, loading } = useAuth(); const router = useRouter();
 useEffect(() => { if (protectedPage && !loading && !user) router.replace("/login"); }, [protectedPage, loading, user, router]);
 return <main className={styles.shell}><header className={styles.nav}><Link href="/" className={styles.logo}>▶ PixelPlay.</Link><nav><Link href="/movies">Discover</Link><Link href={user ? "/account" : "/login"}>{user ? "My account" : "Log in"}</Link></nav></header>{protectedPage && (loading || !user) ? <p role="status">Opening your cinema…</p> : children}</main>;
}
