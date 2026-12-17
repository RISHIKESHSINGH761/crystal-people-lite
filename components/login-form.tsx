"use client";

import { useActionState, useState, useSyncExternalStore } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { signIn } from "@/app/actions";

const subscribeToHydration = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, {});
  const [visible, setVisible] = useState(false);
  const hydrated = useSyncExternalStore(subscribeToHydration, clientReady, serverReady);
  return <form action={action} className="login-form">
    <label htmlFor="email">Work email</label>
    <input id="email" name="email" type="email" autoComplete="username" placeholder="you@example.com" required />
    <label htmlFor="password">Password</label>
    <div className="password-field">
      <input id="password" name="password" type={visible ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" maxLength={128} required />
      <button type="button" disabled={!hydrated} onClick={() => setVisible(!visible)} aria-label={visible ? "Hide password" : "Show password"}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
    </div>
    {state.error && <p className="notice error" role="alert">{state.error}</p>}
    <button className="button primary login-submit" disabled={pending || !hydrated}>
      {pending ? <><LoaderCircle size={17} className="spin" /> Signing in</> : <>Sign in <ArrowRight size={17} /></>}
    </button>
  </form>;
}
