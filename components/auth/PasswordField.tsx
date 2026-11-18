"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export function PasswordField({ id = "password", label = "Password", value, onChange, newPassword = false, required = true }: {
  id?: string; label?: string; value: string; onChange: (value: string) => void; newPassword?: boolean; required?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return <label htmlFor={id} className="block text-sm text-slate-300">
    {label}
    <span className="relative mt-2 block">
      <input id={id} name={id} type={visible ? "text" : "password"} autoComplete={newPassword ? "new-password" : "current-password"}
        value={value} onChange={(event) => onChange(event.target.value)} required={required} className="input pr-12" />
      <button type="button" onClick={() => setVisible((current) => !current)} aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        aria-pressed={visible} className="absolute right-1 top-1/2 -translate-y-1/2 rounded-lg p-3 text-slate-400 hover:text-ocean-200 focus-visible:outline focus-visible:outline-ocean-400">
        {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
      </button>
    </span>
  </label>;
}
