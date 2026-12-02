import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Route as RouteIcon,
  Wallet,
  Clock,
  TrendingUp,
  ArrowUpRight,
  AlertTriangle,
  BarChart3,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { formatDate, formatMoney, formatNumber } from '../lib/format';
import { PaymentFormBadge, PaymentStatusBadge } from '../components/ui/Badges';
import { AddTripModal } from '../components/AddTripModal';
import { AddTransactionModal } from '../components/AddTransactionModal';
import type { PaymentForm } from '../types/models';

export const DashboardPage: React.FC = () => {
  const { data } = useApp();
  const [period, setPeriod] = useState<'all' | 'nov' | 'last14'>('all');
  const [tripModalOpen, setTripModalOpen] = useState(false);
  const [txModalOpen, setTxModalOpen] = useState(false);

  const filteredTrips = useMemo(() => {
    if (period === 'all') return data.trips;
    if (period === 'nov') {
      return data.trips.filter((t) => t.startDate.startsWith('2026-11'));
    }
    return data.trips.filter((t) => t.startDate >= '2026-11-18');
  }, [data.trips, period]);

  const filteredTxs = useMemo(() => {
    if (period === 'all') return data.transactions;
    if (period === 'nov') {
      return data.transactions.filter((t) => t.date.startsWith('2026-11'));
    }
    return data.transactions.filter((t) => t.date >= '2026-11-18');
  }, [data.transactions, period]);

  const kpi = useMemo(() => {
    const totalKm = filteredTrips.reduce(
      (sum, t) => sum + t.distanceLoadedKm + t.distanceEmptyKm,
      0
    );
    const actualIncome = filteredTxs
      .filter((t) => t.type === 'income' && t.status === 'completed')
      .reduce((s, t) => s + t.amountUah, 0);
    const receivables = filteredTxs
      .filter((t) => t.type === 'income' && t.status === 'pending')
      .reduce((s, t) => s + t.amountUah, 0);
    const totalExpenses = filteredTxs
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amountUah, 0);
    const netProfit = filteredTrips.reduce((s, t) => s + t.netProfitUah, 0);

    const byForm: Record<PaymentForm, { income: number; pending: number; expense: number }> = {
      F1: { income: 0, pending: 0, expense: 0 },
      F2: { income: 0, pending: 0, expense: 0 },
      F3: { income: 0, pending: 0, expense: 0 },
    };

    for (const tx of filteredTxs) {
      if (tx.type === 'income') {
        if (tx.status === 'completed') byForm[tx.paymentForm].income += tx.amountUah;
        else byForm[tx.paymentForm].pending += tx.amountUah;
      } else {
        byForm[tx.paymentForm].expense += tx.amountUah;
      }
    }

    const maxBarValue = Math.max(
      1,
      ...(['F1', 'F2', 'F3'] as PaymentForm[]).flatMap((f) => [
        byForm[f].income,
        byForm[f].pending,
        byForm[f].expense,
      ])
    );

    return { totalKm, actualIncome, receivables, totalExpenses, netProfit, byForm, maxBarValue };
  }, [filteredTrips, filteredTxs]);

  const recentTrips = filteredTrips.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Головна панель</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Фінансовий і операційний зріз вашого автопарку в реальному часі
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as typeof period)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Увесь період</option>
            <option value="nov">Листопад 2026</option>
            <option value="last14">Останні 14 днів</option>
          </select>

          <button
            type="button"
            onClick={() => setTxModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Витрата</span>
          </button>

          <button
            type="button"
            onClick={() => setTripModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Додати рейс</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Рейси та пробіг</span>
            <RouteIcon className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums">
            {filteredTrips.length} рейсів
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            Загальний пробіг:{' '}
            <strong className="text-slate-700">{formatNumber(kpi.totalKm)} км</strong>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Фактичні надходження</span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-700 tabular-nums">
            {formatMoney(kpi.actualIncome)}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            Витрати: <strong className="text-slate-700">{formatMoney(kpi.totalExpenses)}</strong>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Очікує оплати (Дебіторка)</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-700 tabular-nums">
            {formatMoney(kpi.receivables)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {filteredTrips.filter((t) => t.paymentStatus !== 'paid').length} неоплачених рейсів
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Чистий прибуток рейсів</span>
            <TrendingUp className="w-4 h-4 text-blue-700" />
          </div>
          <div
            className={`text-2xl font-bold tabular-nums ${
              kpi.netProfit < 0 ? 'text-red-600' : 'text-slate-900'
            }`}
          >
            {formatMoney(kpi.netProfit)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            З урахуванням податків Ф1/Ф2/Ф3 та ПММ
          </div>
        </div>
      </div>

      {/* Visual Chart + Balance by F1 / F2 / F3 (Iteration 2) */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-700" />
              <h2 className="text-base font-semibold text-slate-900">
                Розподіл доходів, дебіторки та витрат по Ф1 / Ф2 / Ф3
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Візуальне порівняння грошових потоків за формами оплати
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
              Надходження
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" />
              Дебіторка
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
              Витрати
            </span>
            <Link
              to="/finance"
              className="font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-0.5 ml-1"
            >
              Фінанси
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Visual Bar Chart */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['F1', 'F2', 'F3'] as PaymentForm[]).map((form) => {
            const row = kpi.byForm[form];
            const net = row.income - row.expense;
            const incPct = Math.round((row.income / kpi.maxBarValue) * 100);
            const pendPct = Math.round((row.pending / kpi.maxBarValue) * 100);
            const expPct = Math.round((row.expense / kpi.maxBarValue) * 100);
            const title =
              form === 'F1'
                ? `ТОВ ПДВ (${data.settings.taxRateF1Percent}%)`
                : form === 'F2'
                  ? `ФОП (${data.settings.taxRateF2Percent}%)`
                  : `Готівка (${data.settings.taxRateF3Percent}%)`;

            return (
              <div
                key={form}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <PaymentFormBadge form={form} />
                    <span className="text-xs font-medium text-slate-600">{title}</span>
                  </div>
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      net < 0 ? 'text-red-600' : 'text-slate-900'
                    }`}
                  >
                    {net >= 0 ? '+' : ''}
                    {formatMoney(net)}
                  </span>
                </div>

                {/* Proportional Horizontal Bars */}
                <div className="space-y-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-0.5">
                      <span className="text-slate-500">Надходження</span>
                      <span className="font-semibold text-emerald-700 tabular-nums">
                        {formatMoney(row.income)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${incPct}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-0.5">
                      <span className="text-slate-500">Дебіторка</span>
                      <span className="font-semibold text-amber-700 tabular-nums">
                        {formatMoney(row.pending)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-400 transition-all duration-300"
                        style={{ width: `${pendPct}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-0.5">
                      <span className="text-slate-500">Витрати</span>
                      <span className="font-semibold text-rose-600 tabular-nums">
                        {formatMoney(row.expense)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-rose-500 transition-all duration-300"
                        style={{ width: `${expPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent 5 trips — Desktop Table + Mobile Cards */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Останні 5 рейсів</h2>
          <Link
            to="/trips"
            className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1"
          >
            Усі рейси
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Mobile Cards (Iteration 2) */}
        <div className="md:hidden divide-y divide-slate-100">
          {recentTrips.map((trip) => {
            const vehicle = data.vehicles.find((v) => v.id === trip.vehicleId);
            const driver = data.drivers.find((d) => d.id === trip.driverId);
            return (
              <Link
                key={trip.id}
                to={`/trips/${trip.id}`}
                className="block p-4 hover:bg-slate-50 transition-colors space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-blue-700">
                    {trip.tripNumber} · {formatDate(trip.startDate)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <PaymentFormBadge form={trip.paymentForm} />
                    <PaymentStatusBadge status={trip.paymentStatus} />
                  </div>
                </div>
                <div className="font-semibold text-slate-900 text-sm">
                  {trip.origin} → {trip.destination}
                </div>
                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                  <span>
                    {vehicle?.brand} {vehicle?.plateNumber}
                  </span>
                  <span>·</span>
                  <span>{driver?.fullName}</span>
                  {trip.weightDiffTons < 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                      <AlertTriangle className="w-3 h-3" />
                      {trip.weightDiffTons} т
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 text-xs">
                  <span className="text-slate-500 tabular-nums">
                    Фрахт: <strong className="text-slate-800">{formatMoney(trip.freightAmount)}</strong>
                  </span>
                  <span
                    className={`font-bold text-sm tabular-nums ${
                      trip.netProfitUah < 0 ? 'text-red-600' : 'text-emerald-700'
                    }`}
                  >
                    {trip.netProfitUah >= 0 ? '+' : ''}
                    {formatMoney(trip.netProfitUah)}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Рейс / Дата</th>
                <th className="px-4 py-3">Маршрут</th>
                <th className="px-4 py-3">ТЗ · Водій</th>
                <th className="px-4 py-3 text-right">Фрахт</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3 text-right">Чистий прибуток</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentTrips.map((trip) => {
                const vehicle = data.vehicles.find((v) => v.id === trip.vehicleId);
                const driver = data.drivers.find((d) => d.id === trip.driverId);
                return (
                  <tr key={trip.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Link
                        to={`/trips/${trip.id}`}
                        className="font-semibold text-blue-700 hover:underline block"
                      >
                        {trip.tripNumber}
                      </Link>
                      <span className="text-xs text-slate-500">{formatDate(trip.startDate)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {trip.origin} → {trip.destination}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                        <span>{trip.cargoDescription}</span>
                        {trip.weightDiffTons < 0 && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                            <AlertTriangle className="w-3 h-3" />
                            {trip.weightDiffTons} т
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-slate-900 font-medium">
                        {vehicle?.brand} {vehicle?.plateNumber}
                      </div>
                      <div className="text-xs text-slate-500">{driver?.fullName}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <div className="font-semibold text-slate-900 tabular-nums">
                        {formatMoney(trip.freightAmount)}
                      </div>
                      <div className="mt-0.5 flex justify-end">
                        <PaymentFormBadge form={trip.paymentForm} />
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <PaymentStatusBadge status={trip.paymentStatus} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <span
                        className={`font-bold tabular-nums ${
                          trip.netProfitUah < 0 ? 'text-red-600' : 'text-emerald-700'
                        }`}
                      >
                        {trip.netProfitUah >= 0 ? '+' : ''}
                        {formatMoney(trip.netProfitUah)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <AddTripModal open={tripModalOpen} onClose={() => setTripModalOpen(false)} />
      <AddTransactionModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        defaultType="expense"
      />
    </div>
  );
};
