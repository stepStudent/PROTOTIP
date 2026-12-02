import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  ArrowUpRight,
  Archive,
  RotateCcw,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { SALARY_SCHEME_LABEL, formatMoney } from '../lib/format';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import type { Driver, SalaryScheme } from '../types/models';

export const DriversPage: React.FC = () => {
  const { data, addDriver, deleteOrArchiveDriver, restoreDriver } = useApp();
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<Driver | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [defaultVehicleId, setDefaultVehicleId] = useState('');
  const [salaryScheme, setSalaryScheme] = useState<SalaryScheme>('percent_freight');
  const [salaryRate, setSalaryRate] = useState('12');
  const [perDiemRate, setPerDiemRate] = useState(String(data.settings.defaultPerDiemUah));
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const archivedCount = data.drivers.filter((d) => d.isArchived).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.drivers.filter((d) => {
      if (!showArchived && d.isArchived) return false;
      if (q && !`${d.fullName} ${d.phone}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data.drivers, search, showArchived]);

  const calcBalanceDue = (driverId: string) => {
    const payouts = data.payouts.filter((p) => p.driverId === driverId);
    const unpaidAccruals = payouts
      .filter(
        (p) =>
          !p.isPaid &&
          (p.payoutType === 'salary' || p.payoutType === 'per_diem' || p.payoutType === 'bonus')
      )
      .reduce((s, p) => s + p.amountUah, 0);
    const advances = payouts
      .filter((p) => p.payoutType === 'advance' || p.payoutType === 'deduction')
      .reduce((s, p) => s + p.amountUah, 0);
    return Math.max(0, unpaidAccruals - advances);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      setError('Вкажіть ПІБ та номер телефону водія');
      return;
    }
    addDriver({
      fullName,
      phone,
      address,
      defaultVehicleId: defaultVehicleId || null,
      salaryScheme,
      salaryRate: Number(salaryRate) || 0,
      perDiemRateUah: Number(perDiemRate) || data.settings.defaultPerDiemUah,
      notes,
    });
    setFullName('');
    setPhone('');
    setAddress('');
    setNotes('');
    setError('');
    setModalOpen(false);
  };

  const confirmTripCount = confirmTarget
    ? data.trips.filter((t) => t.driverId === confirmTarget.id).length
    : 0;
  const confirmHasHistory = confirmTarget
    ? confirmTripCount > 0 || data.payouts.some((p) => p.driverId === confirmTarget.id)
    : false;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Водії</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            База водіїв, схеми нарахування ЗП, відрядних та баланс до виплати
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Додати водія</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Пошук за ПІБ або телефоном..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer select-none whitespace-nowrap">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="rounded border-slate-300"
          />
          Показати архівних ({archivedCount})
        </label>
      </div>

      {/* Content */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            title="За обраним пошуком водіїв не знайдено"
            description="Перевірте правопис ПІБ або скиньте пошуковий фільтр."
            onReset={search ? () => setSearch('') : undefined}
          />
        ) : (
          <>
            {/* Mobile Cards (Iteration 2) */}
            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map((d) => {
                const vehicle = data.vehicles.find((v) => v.id === d.defaultVehicleId);
                const tripsCount = data.trips.filter((t) => t.driverId === d.id).length;
                const due = calcBalanceDue(d.id);
                const rateLabel =
                  d.salaryScheme === 'percent_freight'
                    ? `${d.salaryRate}% від фрахту`
                    : d.salaryScheme === 'per_km'
                      ? `${d.salaryRate} ₴/км`
                      : `${formatMoney(d.salaryRate)} / рейс`;
                return (
                  <div
                    key={d.id}
                    className={`p-4 space-y-2.5 ${d.isArchived ? 'bg-slate-50/70 opacity-80' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/drivers/${d.id}`}
                          className="font-semibold text-slate-900 text-sm hover:text-blue-700"
                        >
                          {d.fullName}
                        </Link>
                        <div className="text-xs text-slate-500">{d.phone}</div>
                      </div>
                      {d.isArchived && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-200 text-slate-700">
                          <Archive className="w-3 h-3" />
                          Архів
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-600 flex flex-wrap gap-2">
                      <span>{vehicle ? `${vehicle.brand} ${vehicle.plateNumber}` : 'Без авто'}</span>
                      <span>·</span>
                      <span>{rateLabel}</span>
                      <span>·</span>
                      <span>{tripsCount} рейсів</span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                      <span className="text-slate-500 tabular-nums">
                        До виплати:{' '}
                        <strong className={due > 0 ? 'text-amber-700' : 'text-emerald-700'}>
                          {formatMoney(due)}
                        </strong>
                      </span>
                      <div className="flex items-center gap-3">
                        {d.isArchived ? (
                          <button
                            type="button"
                            onClick={() => restoreDriver(d.id)}
                            className="font-semibold text-emerald-700"
                          >
                            Відновити
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmTarget(d)}
                            className="text-slate-500 hover:text-red-600"
                          >
                            Видалити
                          </button>
                        )}
                        <Link
                          to={`/drivers/${d.id}`}
                          className="font-semibold text-blue-700 inline-flex items-center gap-0.5"
                        >
                          Картка ЗП
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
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
                    <th className="px-4 py-3">ПІБ / Телефон</th>
                    <th className="px-4 py-3">Закріплений ТЗ</th>
                    <th className="px-4 py-3">Схема ЗП</th>
                    <th className="px-4 py-3 text-right">Рейсів</th>
                    <th className="px-4 py-3 text-right">До виплати</th>
                    <th className="px-4 py-3 text-right">Дії</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((d) => {
                    const vehicle = data.vehicles.find((v) => v.id === d.defaultVehicleId);
                    const tripsCount = data.trips.filter((t) => t.driverId === d.id).length;
                    const due = calcBalanceDue(d.id);
                    const rateLabel =
                      d.salaryScheme === 'percent_freight'
                        ? `${d.salaryRate}% від фрахту`
                        : d.salaryScheme === 'per_km'
                          ? `${d.salaryRate} ₴/км`
                          : `${formatMoney(d.salaryRate)} / рейс`;
                    return (
                      <tr
                        key={d.id}
                        className={`hover:bg-slate-50/70 ${d.isArchived ? 'bg-slate-50/60 opacity-75' : ''}`}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/drivers/${d.id}`}
                              className="font-semibold text-slate-900 hover:text-blue-700"
                            >
                              {d.fullName}
                            </Link>
                            {d.isArchived && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-200 text-slate-700">
                                <Archive className="w-3 h-3" />
                                В архіві
                              </span>
                            )}
                          </div>
                          <span className="text-xs text-slate-500">{d.phone}</span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-slate-700">
                          {vehicle ? `${vehicle.brand} ${vehicle.plateNumber}` : 'Не закріплено'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-medium text-slate-800">{rateLabel}</div>
                          <div className="text-xs text-slate-500">
                            Добові: {formatMoney(d.perDiemRateUah)}/дн.
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-800">
                          {tripsCount}
                        </td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums">
                          <span className={due > 0 ? 'text-amber-700' : 'text-emerald-700'}>
                            {formatMoney(due)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-3">
                            {d.isArchived ? (
                              <button
                                type="button"
                                onClick={() => restoreDriver(d.id)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Відновити
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmTarget(d)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-600"
                                title="Видалити або перевести в архів"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <Link
                              to={`/drivers/${d.id}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800"
                            >
                              Картка ЗП
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>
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

      {/* Soft Delete / Archive Confirmation Modal (Iteration 1) */}
      <Modal
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title={confirmHasHistory ? 'Перевести водія в архів?' : 'Видалити водія?'}
        maxWidthClass="max-w-md"
      >
        {confirmTarget && (
          <div className="space-y-4">
            {confirmHasHistory ? (
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">
                    Водій {confirmTarget.fullName} має {confirmTripCount} рейсів в історії
                  </div>
                  <p className="text-xs text-amber-800 mt-1">
                    Замість видалення запис буде переведено в статус <strong>«В архіві»</strong>{' '}
                    (Soft Delete), щоб зберегти історію нарахувань ЗП та фінансових звітів.
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-600">
                Водій <strong>{confirmTarget.fullName}</strong> не має пов’язаних рейсів і буде
                видалений назавжди.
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
                  deleteOrArchiveDriver(confirmTarget.id);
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

      {/* Add Driver Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Додати нового водія"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">ПІБ водія *</label>
            <input
              type="text"
              placeholder="Петренко Василь Іванович"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Телефон *</label>
              <input
                type="text"
                placeholder="+380 67 000 00 00"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Закріплене авто
              </label>
              <select
                value={defaultVehicleId}
                onChange={(e) => setDefaultVehicleId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="">Без закріплення</option>
                {data.vehicles
                  .filter((v) => !v.isArchived)
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.brand} {v.plateNumber}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Адреса</label>
            <input
              type="text"
              placeholder="м. Київ..."
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Схема ЗП</label>
              <select
                value={salaryScheme}
                onChange={(e) => setSalaryScheme(e.target.value as SalaryScheme)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white"
              >
                {(Object.keys(SALARY_SCHEME_LABEL) as SalaryScheme[]).map((s) => (
                  <option key={s} value={s}>
                    {SALARY_SCHEME_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Ставка</label>
              <input
                type="number"
                value={salaryRate}
                onChange={(e) => setSalaryRate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Добові (₴)</label>
              <input
                type="number"
                value={perDiemRate}
                onChange={(e) => setPerDiemRate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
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
              Зберегти водія
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
