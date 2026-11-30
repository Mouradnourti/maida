"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { loginAction } from "@/app/actions";

const DEMO = [
  { role: "Manager", email: "admin@maida.test", password: "Admin123!" },
  { role: "Kitchen", email: "kitchen@maida.test", password: "Kitchen123!" },
];

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="w-full max-w-sm">
      <h2 className="font-display text-3xl font-semibold">Staff login</h2>
      <p className="mt-1 text-ink-2">Kitchen display and manager dashboard.</p>
      <input type="hidden" name="next" value={next} />
      <label className="mt-8 block"><span className="label">Email</span>
        <input id="email" name="email" type="email" required autoComplete="username" defaultValue={typeof state?.values?.email === "string" ? state.values.email : ""} className="field" /></label>
      <label className="mt-4 block"><span className="label">Password</span>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="field" /></label>
      {state?.error && <p className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700" role="alert">{state.error}</p>}
      <button disabled={pending} className="btn btn-primary mt-6 w-full">{pending && <Loader2 size={16} className="animate-spin" />} Sign in</button>

      <div className="mt-8 rounded-2xl border border-dashed border-line bg-white p-4">
        <p className="text-[13px] font-semibold text-ink-2">Demo accounts — click to fill</p>
        <div className="mt-2 space-y-1.5">
          {DEMO.map((d) => (
            <button key={d.email} type="button"
              onClick={() => {
                (document.getElementById("email") as HTMLInputElement).value = d.email;
                (document.getElementById("password") as HTMLInputElement).value = d.password;
              }}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-sand">
              <span className="font-semibold">{d.role}</span>
              <span className="text-ink-2">{d.email} · {d.password}</span>
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}
