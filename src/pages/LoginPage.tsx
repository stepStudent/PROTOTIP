import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Truck, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useApp } from '../store/AppContext';

export const LoginPage: React.FC = () => {
  const { login, demoLogin } = useApp();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (login(password)) {
      navigate('/');
    } else {
      setError('Невірний пароль. Спробуйте ще раз (демо-пароль: 1234).');
      setPassword('');
    }
  };

  const handleDemo = () => {
    demoLogin();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-7 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-xl bg-blue-700 text-white flex items-center justify-center shadow-sm">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">My-LOGIST</h1>
            <p className="text-xs text-slate-500">Аудит автопарку та перевезень</p>
          </div>
        </div>

        <h2 className="text-base font-semibold text-slate-900 mb-1">Вхід власника</h2>
        <p className="text-sm text-slate-500 mb-6">
          Введіть пароль доступу до фінансового обліку (Ф1 / Ф2 / Ф3) або запустіть демо-режим.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Пароль власника
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPass ? 'text' : 'password'}
                placeholder="Введіть пароль (1234)"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                className="w-full rounded-lg border border-slate-300 pl-9 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                aria-label="Показати пароль"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {error && <p className="text-xs text-red-600 mt-1.5">{error}</p>}
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <span>Увійти в систему</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="px-2 bg-white text-slate-400">або</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDemo}
          className="w-full py-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
        >
          Швидкий демо-вхід (4 ТЗ · 6 рейсів)
        </button>

        <p className="text-[11px] text-slate-400 text-center mt-6">
          Усі зміни прототипу зберігаються локально у вашому браузері
        </p>
      </div>
    </div>
  );
};
