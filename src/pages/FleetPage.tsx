import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Truck,
  Wrench,
  ArrowUpRight,
  Archive,
  RotateCcw,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { formatMoney, formatNumber } from '../lib/format';
import { VehicleStatusBadge } from '../components/ui/Badges';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import type { Vehicle, VehicleStatus } from '../types/models';

export const FleetPage: React.FC = () => {
  const { data, addVehicle, deleteOrArchiveVehicle, restoreVehicle } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | ''>('');
  const [showArchived, setShowArchived] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<Vehicle | null>(null);

  // Add vehicle form state
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('2018');
  const [plateNumber, setPlateNumber] = useState('');
  const [trailerPlateNumber, setTrailerPlateNumber] = useState('');
  const [vin, setVin] = useState('');
  const [odometer, setOdometer] = useState('450000');
  const [fuelNorm, setFuelNorm] = useState('32');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const archivedCount = data.vehicles.filter((v) => v.isArchived).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.vehicles.filter((v) => {
      if (!showArchived && v.isArchived) return false;
      if (statusFilter && v.status !== statusFilter) return false;
      if (q) {
        const hay = `${v.brand} ${v.model} ${v.plateNumber} ${v.vin}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.vehicles, search, statusFilter, showArchived]);

  const hasFilters = Boolean(search || statusFilter);

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('');
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brand.trim() || !model.trim() || !plateNumber.trim()) {
      setError('Заповніть марку, модель та держномер');
      return;
    }
    const res = addVehicle({
      brand,
      model,
      year: Number(year) || 2018,
      plateNumber,
      trailerPlateNumber,
      vin,
      currentOdometerKm: Math.max(0, Number(odometer) || 0),
      fuelNormPer100Km: Math.max(1, Number(fuelNorm) || 32),
      status: 'active',
      notes,
    });
    if (!res.ok) {
      setError(res.error ?? 'Помилка створення ТЗ');
      return;
    }
    setBrand('');
    setModel('');
    setPlateNumber('');
    setTrailerPlateNumber('');
    setVin('');
    setNotes('');
    setError('');
    setModalOpen(false);
  };

  const confirmTripCount = confirmTarget
    ? data.trips.filter((t) => t.vehicleId === confirmTarget.id).length
    : 0;
  const confirmHasHistory = confirmTarget
    ? confirmTripCount > 0 ||
      data.maintenance.some((m) => m.vehicleId === confirmTarget.id) ||
      data.transactions.some((tx) => tx.vehicleId === confirmTarget.id)
    : false;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Автопарк</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Реєстр тягачів, пробігів, норм пального та витрат на обслуговування
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Додати ТЗ</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Пошук за маркою, номером або VIN..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as VehicleStatus | '')}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">Усі статуси</option>
          <option value="active">Вільний</option>
          <option value="in_trip">У рейсі</option>
          <option value="maintenance">На СТО</option>
        </select>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none whitespace-nowrap">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="rounded border-slate-300"
          />
          Показати архівні ({archivedCount})
        </label>
      </div>

      {/* Cards Grid or EmptyState */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200">
          <EmptyState
            title="За обраними фільтрами ТЗ не знайдено"
            description="Змініть параметри пошуку або скиньте фільтри, щоб побачити всі машини автопарку."
            onReset={hasFilters ? resetFilters : undefined}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((v) => {
            const tripCount = data.trips.filter((t) => t.vehicleId === v.id).length;
            const repairSum = data.maintenance
              .filter((m) => m.vehicleId === v.id)
              .reduce((s, m) => s + m.totalCostUah, 0);
            const profitSum = data.trips
              .filter((t) => t.vehicleId === v.id)
              .reduce((s, t) => s + t.netProfitUah, 0);

            return (
              <div
                key={v.id}
                className={`bg-white rounded-xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                  v.isArchived
                    ? 'border-slate-200 bg-slate-50/70 opacity-80'
                    : 'border-slate-200 hover:border-blue-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        v.isArchived
                          ? 'bg-slate-200 text-slate-500'
                          : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      <Truck className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <Link
                        to={`/fleet/${v.id}`}
                        className="text-base font-bold text-slate-900 hover:text-blue-700 block truncate"
                      >
                        {v.brand} {v.model} ({v.year})
                      </Link>
                      <div className="text-xs text-slate-600 mt-0.5 flex flex-wrap gap-2">
                        <span className="font-semibold text-slate-800">{v.plateNumber}</span>
                        {v.trailerPlateNumber && <span>Причіп: {v.trailerPlateNumber}</span>}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5 truncate">
                        VIN: {v.vin}
                      </div>
                    </div>
                  </div>
                  {v.isArchived ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-200 text-slate-700 shrink-0">
                      <Archive className="w-3 h-3" />
                      В архіві
                    </span>
                  ) : (
                    <VehicleStatusBadge status={v.status} />
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <div className="text-slate-500">Пробіг</div>
                    <div className="font-semibold text-slate-900 tabular-nums mt-0.5">
                      {formatNumber(v.currentOdometerKm)} км
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Норма ПММ</div>
                    <div className="font-semibold text-slate-900 tabular-nums mt-0.5">
                      {v.fuelNormPer100Km} л/100 км
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Ремонти</div>
                    <div className="font-semibold text-red-600 tabular-nums mt-0.5">
                      {formatMoney(repairSum)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
                  <div className="text-slate-600 tabular-nums">
                    {tripCount} рейсів · Прибуток:{' '}
                    <strong className={profitSum < 0 ? 'text-red-600' : 'text-emerald-700'}>
                      {formatMoney(profitSum)}
                    </strong>
                  </div>
                  <div className="flex items-center gap-3">
                    {v.isArchived ? (
                      <button
                        type="button"
                        onClick={() => restoreVehicle(v.id)}
                        className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Відновити
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmTarget(v)}
                        className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-red-600"
                        title="Видалити або перевести в архів"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Видалити</span>
                      </button>
                    )}
                    <Link
                      to={`/fleet/${v.id}`}
                      className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-800"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      Картка ТЗ
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Soft Delete / Archive Confirmation Modal (Iteration 1) */}
      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title={confirmHasHistory ? 'Перевести ТЗ в архів?' : 'Видалити ТЗ?'}
        maxWidthClass="max-w-md"
      >
        {confirmTarget && (
          <div className="space-y-4">
            {confirmHasHistory ? (
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">
                    Автомобіль {confirmTarget.brand} {confirmTarget.plateNumber} має{' '}
                    {confirmTripCount} рейсів в історії
                  </div>
                  <p className="text-xs text-amber-800 mt-1">
                    Замість фізичного видалення запис буде переведено в статус{' '}
                    <strong>«В архіві»</strong> (Soft Delete): він зникне зі списку вибору нових
                    рейсів, але залишиться видимим у всіх минулих рейсах і фінансових звітах.
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-600">
                Тягач{' '}
                <strong>
                  {confirmTarget.brand} {confirmTarget.plateNumber}
                </strong>{' '}
                не має пов’язаних рейсів і буде повністю видалений з бази.
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Скасувати
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteOrArchiveVehicle(confirmTarget.id);
                  setConfirmTarget(null);
                }}
                className={`px-4 py-2 rounded-lg text-sm font-semibold text-white ${
                  confirmHasHistory
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {confirmHasHistory ? 'Перевести в архів' : 'Видалити назавжди'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Vehicle Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Додати транспортний засіб"
        subtitle="VIN-код має містити рівно 17 символів, держномер — бути унікальним"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Марка *</label>
              <input
                type="text"
                placeholder="DAF"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Модель *</label>
              <input
                type="text"
                placeholder="XF 105.460"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Держномер тягача *
              </label>
              <input
                type="text"
                placeholder="AA 5511 BB"
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Номер причепа
              </label>
              <input
                type="text"
                placeholder="AA 2201 XT"
                value={trailerPlateNumber}
                onChange={(e) => setTrailerPlateNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              VIN-код (17 символів) *
            </label>
            <input
              type="text"
              maxLength={17}
              placeholder="XLRTE47MS0E123456"
              value={vin}
              onChange={(e) => setVin(e.target.value.toUpperCase())}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Рік</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Одометр (км)</label>
              <input
                type="number"
                value={odometer}
                onChange={(e) => setOdometer(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Норма (л/100)
              </label>
              <input
                type="number"
                step="0.5"
                value={fuelNorm}
                onChange={(e) => setFuelNorm(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Примітки</label>
            <input
              type="text"
              placeholder="Страховка, інтервал ТО..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {error && <p className="text-xs text-red-600">{error}</p>}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Скасувати
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800"
            >
              Додати ТЗ
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
