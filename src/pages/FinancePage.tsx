import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, RotateCcw } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { CATEGORY_LABEL, formatDate, formatMoney } from '../lib/format';
import { PaymentFormBadge } from '../components/ui/Badges';
import { EmptyState } from '../components/ui/EmptyState';
import { AddTransactionModal } from '../components/AddTransactionModal';
import type { PaymentForm, TransactionCategory } from '../types/models';

export const FinancePage: React.FC = () => {
  const { data } = useApp();
  const [period, setPeriod] = useState<'all' | 'nov' | 'last14' | '2025'>('all');
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<TransactionCategory | ''>('');
  const [formFilter, setFormFilter] = useState<PaymentForm | ''>('');
  const [modalOpen, setModalOpen] = useState(false);

  const filtered = useMemo(() => {
    return data.transactions.filter((tx) => {
      if (period === 'nov' && !tx.date.startsWith('2026-11')) return false;
      if (period === 'last14' && tx.date < '2026-11-18') return false;
      if (period === '2025' && !tx.date.startsWith('2025')) return false;
      if (vehicleFilter && tx.vehicleId !== vehicleFilter) return false;
      if (categoryFilter && tx.category !== categoryFilter) return false;
      if (formFilter && tx.paymentForm !== formFilter) return false;
      return true;
    });
  }, [data.transactions, period, vehicleFilter, categoryFilter, formFilter]);

  const summary = useMemo(() => {
    const actualIncome = filtered
      .filter((t) => t.type === 'income' && t.status === 'completed')
      .reduce((s, t) => s + t.amountUah, 0);
    const pendingIncome = filtered
      .filter((t) => t.type === 'income' && t.status === 'pending')
      .reduce((s, t) => s + t.amountUah, 0);
    const expenses = filtered
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amountUah, 0);
    return {
      actualIncome,
      pendingIncome,
      expenses,
      balance: actualIncome - expenses,
    };
  }, [filtered]);

  const hasFilters = Boolean(
    period !== 'all' || vehicleFilter || categoryFilter || formFilter
  );

  const resetFilters = () => {
    setPeriod('all');
    setVehicleFilter('');
    setCategoryFilter('');
    setFormFilter('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Фінанси</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Журнал усіх доходів, витрат і дебіторки в розрізі форм оплати Ф1 / Ф2 / Ф3
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Додати операцію</span>
        </button>
      </div>

      {/* 4 Dynamic Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Фактичні надходження</div>
          <div className="text-xl sm:text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            +{formatMoney(summary.actualIncome)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Дебіторка</div>
          <div className="text-xl sm:text-2xl font-bold text-amber-700 mt-1 tabular-nums">
            {formatMoney(summary.pendingIncome)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Витрати</div>
          <div className="text-xl sm:text-2xl font-bold text-red-600 mt-1 tabular-nums">
            −{formatMoney(summary.expenses)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Чистий баланс</div>
          <div
            className={`text-xl sm:text-2xl font-bold mt-1 tabular-nums ${
              summary.balance < 0 ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            {formatMoney(summary.balance)}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as typeof period)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="all">Увесь період</option>
            <option value="nov">Листопад 2026</option>
            <option value="last14">Останні 14 днів</option>
            <option value="2025">2025 рік (тест Empty State)</option>
          </select>

          <select
            value={vehicleFilter}
            onChange={(e) => setVehicleFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Усі ТЗ</option>
            {data.vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.brand} {v.plateNumber} {v.isArchived ? '(архів)' : ''}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as TransactionCategory | '')}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Усі категорії</option>
            {(Object.keys(CATEGORY_LABEL) as TransactionCategory[]).map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABEL[c]}
              </option>
            ))}
          </select>

          <select
            value={formFilter}
            onChange={(e) => setFormFilter(e.target.value as PaymentForm | '')}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Усі форми (Ф1 / Ф2 / Ф3)</option>
            <option value="F1">Ф1 (ТОВ ПДВ)</option>
            <option value="F2">Ф2 (ФОП)</option>
            <option value="F3">Ф3 (Готівка)</option>
          </select>
        </div>

        {hasFilters && (
          <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Показано операцій: {filtered.length}</span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-blue-700 font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Скинути фільтри
            </button>
          </div>
        )}
      </div>

      {/* Ledger Content */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            title="За обраними фільтрами операцій не знайдено"
            description="Змініть параметри фільтрації або скиньте фільтри, щоб повернутися до повного журналу."
            onReset={hasFilters ? resetFilters : undefined}
          />
        ) : (
          <>
            {/* Mobile Cards (Iteration 2) */}
            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map((tx) => {
                const vehicle = data.vehicles.find((v) => v.id === tx.vehicleId);
                const trip = data.trips.find((t) => t.id === tx.tripId);
                return (
                  <div key={tx.id} className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-500">
                        {formatDate(tx.date)} ·{' '}
                        <strong className="text-slate-700">
                          {CATEGORY_LABEL[tx.category]}
                        </strong>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <PaymentFormBadge form={tx.paymentForm} />
                        {tx.status === 'pending' && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                            Очікує
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-sm font-medium text-slate-900">{tx.description}</div>
                    <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 text-xs">
                      <div className="text-slate-500">
                        {vehicle && (
                          <Link
                            to={`/fleet/${vehicle.id}`}
                            className="text-slate-700 font-medium mr-2"
                          >
                            {vehicle.plateNumber}
                          </Link>
                        )}
                        {trip && (
                          <Link to={`/trips/${trip.id}`} className="text-blue-700 font-medium">
                            {trip.tripNumber}
                          </Link>
                        )}
                      </div>
                      <span
                        className={`text-sm font-bold tabular-nums ${
                          tx.type === 'income'
                            ? tx.status === 'pending'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                            : 'text-red-600'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '−'}
                        {formatMoney(tx.amountUah)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Дата</th>
                    <th className="px-4 py-3">Категорія</th>
                    <th className="px-4 py-3">Опис</th>
                    <th className="px-4 py-3">ТЗ / Рейс</th>
                    <th className="px-4 py-3">Форма</th>
                    <th className="px-4 py-3">Статус</th>
                    <th className="px-4 py-3 text-right">Сума</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((tx) => {
                    const vehicle = data.vehicles.find((v) => v.id === tx.vehicleId);
                    const trip = data.trips.find((t) => t.id === tx.tripId);
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                          {formatDate(tx.date)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-800">
                          {CATEGORY_LABEL[tx.category]}
                        </td>
                        <td className="px-4 py-3 text-slate-700">{tx.description}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-xs">
                          {vehicle && (
                            <Link
                              to={`/fleet/${vehicle.id}`}
                              className="text-slate-700 hover:text-blue-700 font-medium block"
                            >
                              {vehicle.brand} {vehicle.plateNumber}
                            </Link>
                          )}
                          {trip && (
                            <Link
                              to={`/trips/${trip.id}`}
                              className="text-blue-700 hover:underline"
                            >
                              {trip.tripNumber}
                            </Link>
                          )}
                          {!vehicle && !trip && <span className="text-slate-400">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          <PaymentFormBadge form={tx.paymentForm} />
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {tx.status === 'pending' ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                              Очікує оплати
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                              Проведено
                            </span>
                          )}
                        </td>
                        <td
                          className={`px-4 py-3 whitespace-nowrap text-right font-bold tabular-nums ${
                            tx.type === 'income'
                              ? tx.status === 'pending'
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                              : 'text-red-600'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '−'}
                          {formatMoney(tx.amountUah)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <AddTransactionModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
};
