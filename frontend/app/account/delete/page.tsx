"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api, { apiError } from "@/api/axiosConfig";
import { useAuth } from "@/components/AuthProvider";
import AccountShell from "@/components/AccountShell";
import styles from "@/components/Account.module.css";
export default function DeleteAccount(){const {setUser}=useAuth();const router=useRouter();const [busy,setBusy]=useState(false);const [error,setError]=useState("");return <AccountShell protectedPage><section className={styles.formPanel}><p className={styles.eyebrow}>ACCOUNT SETTINGS</p><h1>Delete your account?</h1><p>This permanently removes your profile and favorite genres. You cannot undo this action. The shared movie catalog will remain available to other users.</p><form onSubmit={async e=>{e.preventDefault();const data=new FormData(e.currentTarget);setBusy(true);setError("");try{await api.delete("/me",{data:{password:data.get("password")}});setUser(null);router.replace("/login");}catch(e){setError(apiError(e));}finally{setBusy(false);}}}><label>Confirm your password<input type="password" name="password" autoComplete="current-password" required /></label><label><span><input type="checkbox" required /> I understand my account will be permanently deleted.</span></label>{error&&<p role="alert" className={styles.error}>{error}</p>}<button className={styles.danger} disabled={busy}>{busy?"Deleting…":"Permanently delete my account"}</button><Link href="/account">Keep my account</Link></form></section></AccountShell>;}
