import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Truck,
  User,
  Building2,
  Package,
  Receipt,
  Fuel,
  Save,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import {
  CARGO_TYPE_LABEL,
  CATEGORY_LABEL,
  formatDate,
  formatMoney,
  formatNumber,
} from '../lib/format';
import { PaymentFormBadge, PaymentStatusBadge } from '../components/ui/Badges';
import { Modal } from '../components/ui/Modal';
import type { PaymentForm, TransactionCategory } from '../types/models';

export const TripDetailPage: React.FC = () => {
  const { id } = useParams();
  const { data, addTripExpense, markTripPaid, updateTripShortageNote } = useApp();

  const trip = data.trips.find((t) => t.id === id);
  const [shortageDraft, setShortageDraft] = useState(trip?.shortageNote ?? '');
  const [expenseModal, setExpenseModal] = useState(false);
  const [expCategory, setExpCategory] = useState<TransactionCategory>('fuel');
  const [expAmount, setExpAmount] = useState('');
  const [expForm, setExpForm] = useState<PaymentForm>('F3');
  const [expDesc, setExpDesc] = useState('');
  const [expLiters, setExpLiters] = useState('');
  const [expStation, setExpStation] = useState('WOG');
  const [expError, setExpError] = useState('');

  if (!trip) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-3">
        <h1 className="text-lg font-semibold text-slate-900">Рейс не знайдено</h1>
        <Link
          to="/trips"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 text-white text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Повернутися до реєстру рейсів
        </Link>
      </div>
    );
  }

  const vehicle = data.vehicles.find((v) => v.id === trip.vehicleId);
  const driver = data.drivers.find((d) => d.id === trip.driverId);
  const cp = data.counterparties.find((c) => c.id === trip.counterpartyId);
  const tripExpenses = data.transactions.filter(
    (tx) => tx.tripId === trip.id && tx.type === 'expense'
  );
  const tripPayouts = data.payouts.filter((p) => p.tripId === trip.id);
  const taxUah = Math.round((trip.freightAmount * trip.taxRatePercent) / 100);
  const totalKm = trip.distanceLoadedKm + trip.distanceEmptyKm;

  // Detailed Receipt Breakdown (Iteration 3)
  const fuelExpenses = tripExpenses.filter((tx) => tx.category === 'fuel');
  const fuelCostTotal = fuelExpenses.reduce((s, tx) => s + tx.amountUah, 0);
  const fuelLitersTotal = fuelExpenses.reduce((s, tx) => s + (tx.fuelLiters ?? 0), 0);
  const actualFuelPer100 =
    totalKm > 0 && fuelLitersTotal > 0 ? (fuelLitersTotal / totalKm) * 100 : null;
  const fuelNormDiff =
    actualFuelPer100 !== null && vehicle
      ? actualFuelPer100 - vehicle.fuelNormPer100Km
      : null;

  const driverCostTotal = tripPayouts
    .filter((p) => p.payoutType === 'salary' || p.payoutType === 'per_diem' || p.payoutType === 'bonus')
    .reduce((s, p) => s + p.amountUah, 0);

  const repairsAndOtherTotal = tripExpenses
    .filter(
      (tx) =>
        tx.category === 'repair' ||
        tx.category === 'parking' ||
        tx.category === 'toll' ||
        tx.category === 'other'
    )
    .reduce((s, tx) => s + tx.amountUah, 0);

  const marginPercent =
    trip.freightAmount > 0 ? (trip.netProfitUah / trip.freightAmount) * 100 : 0;
  const costPerKm = totalKm > 0 ? (trip.totalExpensesUah + taxUah) / totalKm : 0;

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setExpError('Вкажіть суму більшу за 0');
      return;
    }
    if (!expDesc.trim()) {
      setExpError('Вкажіть опис витрати');
      return;
    }
    addTripExpense(trip.id, {
      date: new Date().toISOString().slice(0, 10),
      category: expCategory,
      amountUah: amt,
      paymentForm: expForm,
      description: expDesc.trim(),
      fuelLiters: expCategory === 'fuel' ? Number(expLiters) || undefined : undefined,
      fuelStationName: expCategory === 'fuel' ? expStation : undefined,
    });
    setExpAmount('');
    setExpDesc('');
    setExpLiters('');
    setExpError('');
    setExpenseModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/trips"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Назад до реєстру рейсів
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">{trip.tripNumber}</h1>
            <PaymentFormBadge form={trip.paymentForm} />
            <PaymentStatusBadge status={trip.paymentStatus} />
            {trip.paidAt && (
              <span className="text-xs text-emerald-700 font-medium">
                (оплачено {formatDate(trip.paidAt)})
              </span>
            )}
          </div>
          <p className="text-sm text-slate-600">
            {trip.origin} → {trip.destination} · {formatDate(trip.startDate)} —{' '}
            {formatDate(trip.endDate)} ({trip.tripDays} дн.)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {trip.paymentStatus !== 'paid' && (
            <button
              type="button"
              onClick={() => markTripPaid(trip.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              Позначити як оплачений
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpenseModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Додати витрату
          </button>
        </div>
      </div>

      {/* Shortage Alert with inline editable note (Iteration 3) */}
      {trip.weightDiffTons < 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-sm">
              <div className="font-semibold">
                Зафіксовано нестачу тоннажу:{' '}
                <span className="tabular-nums">
                  {trip.weightDiffTons} т (
                  {((trip.weightDiffTons / trip.weightLoadedTons) * 100).toFixed(2)}%)
                </span>
              </div>
              <div className="text-amber-800 text-xs mt-0.5 tabular-nums">
                Завантаження: {trip.weightLoadedTons} т → Вивантаження:{' '}
                {trip.weightUnloadedTons} т
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pl-0 sm:pl-8">
            <input
              type="text"
              placeholder="Додайте примітку щодо причини нестачі або номер акта..."
              value={shortageDraft}
              onChange={(e) => setShortageDraft(e.target.value)}
              className="flex-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="button"
              onClick={() => updateTripShortageNote(trip.id, shortageDraft)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              Зберегти примітку
            </button>
          </div>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Trip Specs & Expenses */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              to={`/fleet/${trip.vehicleId}`}
              className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 hover:bg-blue-50/60 border border-slate-100 transition-colors"
            >
              <Truck className="w-5 h-5 text-blue-700 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs text-slate-500">Транспортний засіб</div>
                <div className="font-semibold text-slate-900 truncate">
                  {vehicle?.brand} {vehicle?.model}
                </div>
                <div className="text-xs text-slate-600">
                  {vehicle?.plateNumber}{' '}
                  {vehicle?.isArchived && (
                    <span className="text-amber-700 font-medium">(В архіві)</span>
                  )}
                </div>
              </div>
            </Link>

            <Link
              to={`/drivers/${trip.driverId}`}
              className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 hover:bg-blue-50/60 border border-slate-100 transition-colors"
            >
              <User className="w-5 h-5 text-blue-700 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs text-slate-500">Водій</div>
                <div className="font-semibold text-slate-900 truncate">
                  {driver?.fullName}
                </div>
                <div className="text-xs text-slate-600">
                  {driver?.phone}{' '}
                  {driver?.isArchived && (
                    <span className="text-amber-700 font-medium">(В архіві)</span>
                  )}
                </div>
              </div>
            </Link>

            <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 border border-slate-100">
              <Building2 className="w-5 h-5 text-slate-600 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs text-slate-500">Замовник</div>
                <div className="font-semibold text-slate-900 truncate">{cp?.name}</div>
                <div className="text-xs text-slate-600">
                  {cp?.contactPerson ?? '—'} {cp?.phone ? `· ${cp.phone}` : ''}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 border border-slate-100">
              <Package className="w-5 h-5 text-slate-600 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs text-slate-500">Вантаж і пробіг</div>
                <div className="font-semibold text-slate-900">{trip.cargoDescription}</div>
                <div className="text-xs text-slate-600 tabular-nums">
                  {CARGO_TYPE_LABEL[trip.cargoType]} · {formatNumber(totalKm)} км (
                  {trip.distanceLoadedKm} платн. / {trip.distanceEmptyKm} хол.)
                </div>
              </div>
            </div>
          </div>

          {/* Trip Expenses Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Витрати та нарахування по рейсу
              </h2>
              <span className="text-xs text-slate-500">
                {tripExpenses.length} операцій · {tripPayouts.length} нарахувань водію
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Дата</th>
                    <th className="px-4 py-3">Категорія</th>
                    <th className="px-4 py-3">Опис</th>
                    <th className="px-4 py-3">Форма</th>
                    <th className="px-4 py-3 text-right">Сума</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tripExpenses.map((tx) => (
                    <tr key={tx.id}>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                        {formatDate(tx.date)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-800">
                        {CATEGORY_LABEL[tx.category]}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {tx.description}
                        {tx.fuelLiters && (
                          <span className="text-xs text-slate-400 ml-1">
                            ({tx.fuelLiters} л)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <PaymentFormBadge form={tx.paymentForm} />
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-red-600 tabular-nums">
                        −{formatMoney(tx.amountUah)}
                      </td>
                    </tr>
                  ))}
                  {tripPayouts
                    .filter((p) => !p.isPaid)
                    .map((p) => (
                      <tr key={p.id} className="bg-amber-50/40">
                        <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                          {formatDate(p.date)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-medium text-amber-900">
                          ЗП (нараховано)
                        </td>
                        <td className="px-4 py-3 text-slate-600">{p.comment}</td>
                        <td className="px-4 py-3">
                          <PaymentFormBadge form={p.paymentForm} />
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-amber-800 tabular-nums">
                          −{formatMoney(p.amountUah)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Step-by-Step Financial Receipt (Iteration 3) */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 h-fit space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-dashed border-slate-200">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-blue-700" />
              <h2 className="text-base font-semibold text-slate-900">
                Фінансовий чек рейсу
              </h2>
            </div>
            <PaymentFormBadge form={trip.paymentForm} />
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-slate-600">Фрахт (брудний дохід)</span>
              <span className="font-bold text-slate-900 tabular-nums">
                +{formatMoney(trip.freightAmount)}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-600">
                Податок по формі ({trip.taxRatePercent}%)
              </span>
              <span className="font-medium text-red-600 tabular-nums">
                −{formatMoney(taxUah)}
              </span>
            </div>

            {/* Fuel line with actual l/100km vs vehicle norm */}
            <div className="pt-2 border-t border-slate-100 space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-slate-600 inline-flex items-center gap-1.5">
                  <Fuel className="w-3.5 h-3.5 text-slate-400" />
                  ПММ ({fuelLitersTotal > 0 ? `${fuelLitersTotal} л` : 'без літрів'})
                </span>
                <span className="font-medium text-red-600 tabular-nums">
                  −{formatMoney(fuelCostTotal)}
                </span>
              </div>
              {actualFuelPer100 !== null && (
                <div className="flex items-center justify-between text-xs pl-5">
                  <span className="text-slate-500 tabular-nums">
                    Витрата: <strong>{actualFuelPer100.toFixed(1)} л/100 км</strong>
                    {vehicle ? ` (норма ${vehicle.fuelNormPer100Km})` : ''}
                  </span>
                  {fuelNormDiff !== null && (
                    <span
                      className={`px-1.5 py-0.5 rounded font-semibold text-[11px] tabular-nums ${
                        fuelNormDiff > 2
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}
                    >
                      {fuelNormDiff > 2
                        ? `+${fuelNormDiff.toFixed(1)} перевитрата`
                        : 'В нормі'}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-600">ЗП водія та відрядні</span>
              <span className="font-medium text-red-600 tabular-nums">
                −{formatMoney(driverCostTotal)}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-slate-600">Ремонти, стоянки та інше</span>
              <span className="font-medium text-red-600 tabular-nums">
                −{formatMoney(repairsAndOtherTotal)}
              </span>
            </div>
          </div>

          <div
            className={`pt-3 border-t-2 border-dashed ${
              trip.netProfitUah < 0 ? 'border-red-200' : 'border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900">Чистий прибуток</span>
              <span
                className={`text-xl font-bold tabular-nums ${
                  trip.netProfitUah < 0 ? 'text-red-600' : 'text-emerald-700'
                }`}
              >
                {trip.netProfitUah >= 0 ? '+' : ''}
                {formatMoney(trip.netProfitUah)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs mt-1">
              <span className="text-slate-500">Рентабельність рейсу</span>
              <span
                className={`font-bold tabular-nums ${
                  marginPercent < 0 ? 'text-red-600' : 'text-emerald-700'
                }`}
              >
                {marginPercent.toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-50">
              <div className="text-slate-500">Дохід / 1 км</div>
              <div className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                {totalKm > 0 ? `${(trip.freightAmount / totalKm).toFixed(1)} ₴/км` : '—'}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50">
              <div className="text-slate-500">Собівартість / 1 км</div>
              <div className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                {totalKm > 0 ? `${costPerKm.toFixed(1)} ₴/км` : '—'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Trip Expense Modal */}
      <Modal
        open={expenseModal}
        onClose={() => setExpenseModal(false)}
        title="Додати витрату до рейсу"
        subtitle={`Рейс ${trip.tripNumber} · автоматично перерахує чистий прибуток`}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleAddExpense} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Категорія</label>
              <select
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value as TransactionCategory)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="fuel">ПММ (Пальне)</option>
                <option value="repair">Ремонт у дорозі</option>
                <option value="parking">Стоянка</option>
                <option value="toll">Платні дороги</option>
                <option value="other">Інше</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Форма оплати
              </label>
              <select
                value={expForm}
                onChange={(e) => setExpForm(e.target.value as PaymentForm)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="F1">Ф1</option>
                <option value="F2">Ф2</option>
                <option value="F3">Ф3</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Сума (₴) *</label>
              <input
                type="number"
                placeholder="1850"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            {expCategory === 'fuel' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Літри ДП</label>
                <input
                  type="number"
                  placeholder="100"
                  value={expLiters}
                  onChange={(e) => setExpLiters(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
            )}
          </div>

          {expCategory === 'fuel' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">АЗС</label>
              <input
                type="text"
                value={expStation}
                onChange={(e) => setExpStation(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Опис *</label>
            <input
              type="text"
              placeholder="напр., Шиномонтаж колеса причепа на трасі М-05"
              value={expDesc}
              onChange={(e) => setExpDesc(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {expError && <p className="text-xs text-red-600">{expError}</p>}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setExpenseModal(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Скасувати
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800"
            >
              Додати витрату
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
