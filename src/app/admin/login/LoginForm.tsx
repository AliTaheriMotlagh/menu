"use client";

import { useActionState, useState } from "react";
import { Icon } from "@/components/Icon";
import { loginAction, type LoginState } from "./actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(
    loginAction,
    null
  );
  const [visible, setVisible] = useState(false);

  return (
    <form action={formAction} className="login-form">
      <div className="field">
        <label htmlFor="password">رمز عبور</label>
        <div className="password-wrap">
          <input
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            className="input"
            placeholder="••••••••"
            autoComplete="current-password"
            required
            autoFocus
            dir="ltr"
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() => setVisible((current) => !current)}
            aria-label={visible ? "پنهان کردن رمز" : "نمایش رمز"}
          >
            <Icon name={visible ? "eye-off" : "eye"} size={16} />
          </button>
        </div>
      </div>

      {state && !state.ok ? (
        <p className="form-message form-message-error" role="alert">
          <Icon name="close" size={14} />
          {state.message}
        </p>
      ) : null}

      <button type="submit" className="btn btn-primary login-submit" disabled={pending}>
        {pending ? "در حال ورود…" : "ورود به پنل"}
        {pending ? null : <Icon name="arrow" size={16} />}
      </button>
    </form>
  );
}
