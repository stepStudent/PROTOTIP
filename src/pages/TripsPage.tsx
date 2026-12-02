import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, RotateCcw, AlertTriangle, TrendingDown } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { formatDate, formatMoney, formatNumber } from '../lib/format';
import { PaymentFormBadge, PaymentStatusBadge } from '../components/ui/Badges';
import { EmptyState } from '../components/ui/EmptyState';
import { AddTripModal } from '../components/AddTripModal';
import type { PaymentForm, PaymentStatus } from '../types/models';

export const TripsPage: React.FC = () => {
  const { data } = useApp();
  const [search, setSearch] = useState('');
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [driverFilter, setDriverFilter] = useState('');
  const [formFilter, setFormFilter] = useState<PaymentForm | ''>('');
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | ''>('');
  const [modalOpen, setModalOpen] = useState(false);

  const filteredTrips = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.trips.filter((t) => {
      if (vehicleFilter && t.vehicleId !== vehicleFilter) return false;
      if (driverFilter && t.driverId !== driverFilter) return false;
      if (formFilter && t.paymentForm !== formFilter) return false;
      if (statusFilter && t.paymentStatus !== statusFilter) return false;
      if (q) {
        const cp = data.counterparties.find((c) => c.id === t.counterpartyId);
        const hay = `${t.tripNumber} ${t.origin} ${t.destination} ${t.cargoDescription} ${cp?.name ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.trips, data.counterparties, search, vehicleFilter, driverFilter, formFilter, statusFilter]);

  const hasFilters = Boolean(
    search || vehicleFilter || driverFilter || formFilter || statusFilter
  );

  const resetFilters = () => {
    setSearch('');
    setVehicleFilter('');
    setDriverFilter('');
    setFormFilter('');
    setStatusFilter('');
  };

  const totals = useMemo(() => {
    return {
      freight: filteredTrips.reduce((s, t) => s + t.freightAmount, 0),
      profit: filteredTrips.reduce((s, t) => s + t.netProfitUah, 0),
      km: filteredTrips.reduce((s, t) => s + t.distanceLoadedKm + t.distanceEmptyKm, 0),
    };
  }, [filteredTrips]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Рейси</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Реєстр перевезень, контроль кілометражу, тоннажу та чистого прибутку
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Додати рейс</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Пошук маршруту, вантажу, фірми..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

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
            value={driverFilter}
            onChange={(e) => setDriverFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Усі водії</option>
            {data.drivers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.fullName} {d.isArchived ? '(архів)' : ''}
              </option>
            ))}
          </select>

          <select
            value={formFilter}
            onChange={(e) => setFormFilter(e.target.value as PaymentForm | '')}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Усі форми (Ф1/Ф2/Ф3)</option>
            <option value="F1">Ф1 (ТОВ ПДВ)</option>
            <option value="F2">Ф2 (ФОП)</option>
            <option value="F3">Ф3 (Готівка)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as PaymentStatus | '')}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Усі статуси оплати</option>
            <option value="paid">Оплачено</option>
            <option value="pending">Очікує оплати</option>
            <option value="overdue">Прострочено</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
          <div className="flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
            <span>
              Знайдено: <strong className="text-slate-900">{filteredTrips.length}</strong> рейсів
            </span>
            <span>
              Пробіг: <strong className="text-slate-900">{formatNumber(totals.km)} км</strong>
            </span>
            <span>
              Фрахт: <strong className="text-slate-900">{formatMoney(totals.freight)}</strong>
            </span>
            <span>
              Чистий прибуток:{' '}
              <strong className={totals.profit < 0 ? 'text-red-600' : 'text-emerald-700'}>
                {formatMoney(totals.profit)}
              </strong>
            </span>
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-800 font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Скинути фільтри
            </button>
          )}
        </div>
      </div>

      {/* Content: EmptyState | Mobile Cards | Desktop Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {filteredTrips.length === 0 ? (
          <EmptyState
            title="За обраними фільтрами рейсів не знайдено"
            description="Спробуйте змінити критерії пошуку або скиньте активні фільтри, щоб побачити весь реєстр."
            onReset={hasFilters ? resetFilters : undefined}
          />
        ) : (
          <>
            {/* Mobile Cards (Iteration 2) */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredTrips.map((trip) => {
                const vehicle = data.vehicles.find((v) => v.id === trip.vehicleId);
                const driver = data.drivers.find((d) => d.id === trip.driverId);
                const cp = data.counterparties.find((c) => c.id === trip.counterpartyId);
                return (
                  <Link
                    key={trip.id}
                    to={`/trips/${trip.id}`}
                    className="block p-4 hover:bg-slate-50 transition-colors space-y-2.5"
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

                    <div>
                      <div className="font-semibold text-slate-900 text-sm">
                        {trip.origin} → {trip.destination}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {cp?.name} · {trip.cargoDescription}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
                      <span>
                        {vehicle?.brand} {vehicle?.plateNumber}
                      </span>
                      <span>·</span>
                      <span>{driver?.fullName}</span>
                      <span>·</span>
                      <span>{formatNumber(trip.distanceLoadedKm + trip.distanceEmptyKm)} км</span>
                    </div>

                    {(trip.weightDiffTons < 0 || trip.netProfitUah < 0) && (
                      <div className="flex flex-wrap gap-1.5">
                        {trip.weightDiffTons < 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                            <AlertTriangle className="w-3 h-3" />
                            Нестача {trip.weightDiffTons} т
                          </span>
                        )}
                        {trip.netProfitUah < 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 text-[11px] font-semibold">
                            <TrendingDown className="w-3 h-3" />
                            Збитковий рейс
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs tabular-nums">
                      <span className="text-slate-500">
                        Фрахт:{' '}
                        <strong className="text-slate-900">{formatMoney(trip.freightAmount)}</strong>
                      </span>
                      <span
                        className={`text-sm font-bold ${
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
                    <th className="px-4 py-3">Номер / Дата</th>
                    <th className="px-4 py-3">Маршрут · Замовник</th>
                    <th className="px-4 py-3">ТЗ · Водій</th>
                    <th className="px-4 py-3 text-right">Км (платн./хол.)</th>
                    <th className="px-4 py-3 text-right">Тоннаж (зав./вив.)</th>
                    <th className="px-4 py-3 text-right">Фрахт</th>
                    <th className="px-4 py-3">Оплата</th>
                    <th className="px-4 py-3 text-right">Чистий прибуток</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTrips.map((trip) => {
                    const vehicle = data.vehicles.find((v) => v.id === trip.vehicleId);
                    const driver = data.drivers.find((d) => d.id === trip.driverId);
                    const cp = data.counterparties.find((c) => c.id === trip.counterpartyId);
                    return (
                      <tr key={trip.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Link
                            to={`/trips/${trip.id}`}
                            className="font-semibold text-blue-700 hover:underline block"
                          >
                            {trip.tripNumber}
                          </Link>
                          <span className="text-xs text-slate-500">
                            {formatDate(trip.startDate)}
                          </span>
                        </td>
                        <td className="px-4 py-3 min-w-[210px]">
                          <Link
                            to={`/trips/${trip.id}`}
                            className="font-medium text-slate-900 hover:text-blue-700"
                          >
                            {trip.origin} → {trip.destination}
                          </Link>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {cp?.name} · {trip.cargoDescription}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Link
                            to={`/fleet/${trip.vehicleId}`}
                            className="font-medium text-slate-800 hover:text-blue-700 block"
                          >
                            {vehicle?.brand} {vehicle?.plateNumber}
                          </Link>
                          <Link
                            to={`/drivers/${trip.driverId}`}
                            className="text-xs text-slate-500 hover:text-blue-700"
                          >
                            {driver?.fullName}
                          </Link>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-right tabular-nums">
                          <div className="font-medium text-slate-900">
                            {formatNumber(trip.distanceLoadedKm + trip.distanceEmptyKm)} км
                          </div>
                          <div className="text-xs text-slate-500">
                            {trip.distanceLoadedKm} / +{trip.distanceEmptyKm} хол.
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-right tabular-nums">
                          <div className="text-slate-900">
                            {trip.weightLoadedTons} / {trip.weightUnloadedTons ?? '—'} т
                          </div>
                          {trip.weightDiffTons < 0 && (
                            <span className="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                              <AlertTriangle className="w-3 h-3" />
                              Нестача {trip.weightDiffTons} т
                            </span>
                          )}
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
                          <div
                            className={`font-bold tabular-nums ${
                              trip.netProfitUah < 0 ? 'text-red-600' : 'text-emerald-700'
                            }`}
                          >
                            {trip.netProfitUah >= 0 ? '+' : ''}
                            {formatMoney(trip.netProfitUah)}
                          </div>
                          {trip.netProfitUah < 0 && (
                            <span className="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 text-[11px] font-semibold">
                              <TrendingDown className="w-3 h-3" />
                              Збитковий
                            </span>
                          )}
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

      <AddTripModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
};
