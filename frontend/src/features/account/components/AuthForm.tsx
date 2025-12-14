/**
 * @file AuthForm.tsx
 * @author Lukáš Dudek (xdudekl00)
 * 
 * Login and registration form component.
 */
import { type FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { useAuth } from '@/providers/AuthProvider';

interface AuthFormProps {
  mode: 'login' | 'register';
}

export function AuthForm({ mode }: AuthFormProps) {
  const { login, register, guestLogin } = useAuth();
  const navigate = useNavigate();
  const [formState, setFormState] = useState({
    email: '',
    nickname: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    try {
      if (mode === 'login') {
        await login({ identifier: formState.email, password: formState.password });
        navigate('/');
      } else {
        if (formState.password !== formState.confirmPassword) {
          setError('Passwords must match');
          return;
        }
        await register({
          email: formState.email,
          nickname: formState.nickname,
          password: formState.password,
        });
        navigate('/');
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Action not implemented. Backend wiring pending.',
      );
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-200">
          Email or username
        </label>
        <input
          className="w-full rounded-lg border border-white/10 bg-slate-900/80 px-4 py-2 text-white focus:border-brand-mint focus:outline-none"
          value={formState.email}
          onChange={(event) =>
            setFormState((prev) => ({ ...prev, email: event.target.value }))
          }
          placeholder={mode === 'login' ? 'Email or nickname' : 'Email address'}
          required
        />
      </div>
      {mode === 'register' && (
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-200">
            Nickname
          </label>
          <input
            className="w-full rounded-lg border border-white/10 bg-slate-900/80 px-4 py-2 text-white focus:border-brand-mint focus:outline-none"
            value={formState.nickname}
            onChange={(event) =>
              setFormState((prev) => ({ ...prev, nickname: event.target.value }))
            }
            placeholder="Admiral Nova"
            required
          />
        </div>
      )}
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-200">Password</label>
        <input
          className="w-full rounded-lg border border-white/10 bg-slate-900/80 px-4 py-2 text-white focus:border-brand-mint focus:outline-none"
          type="password"
          value={formState.password}
          onChange={(event) =>
            setFormState((prev) => ({ ...prev, password: event.target.value }))
          }
          required
        />
      </div>
      {mode === 'register' && (
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-200">
            Confirm password
          </label>
          <input
            className="w-full rounded-lg border border-white/10 bg-slate-900/80 px-4 py-2 text-white focus:border-brand-mint focus:outline-none"
            type="password"
            value={formState.confirmPassword}
            onChange={(event) =>
              setFormState((prev) => ({
                ...prev,
                confirmPassword: event.target.value,
              }))
            }
            required
          />
        </div>
      )}
      {error && <p className="text-sm text-red-300">{error}</p>}
      <Button type="submit" variant='outline' className="w-full">
        {mode === 'login' ? 'Enter command center' : 'Create fleet account'}
      </Button>

      {mode === 'login' && (
        <>
          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-white/10" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-[#0f172a] px-2 text-slate-500">Or</span>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            className="w-full text-slate-400 hover:text-white hover:bg-white/5"
            onClick={async () => {
              try {
                await guestLogin();
                navigate('/');
              } catch (err) {
                setError('Guest login failed');
              }
            }}
          >
            🕵️ Play as Guest
          </Button>
        </>
      )}
    </form>
  );
}
