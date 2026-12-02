import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, CheckCircle2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import {
  PAYOUT_TYPE_LABEL,
  SALARY_SCHEME_LABEL,
  formatDate,
  formatMoney,
} from '../lib/format';
import { PaymentFormBadge } from '../components/ui/Badges';
import { Modal } from '../components/ui/Modal';
import type { PaymentForm, PayoutType } from '../types/models';

export const DriverDetailPage: React.FC = () => {
  const { id } = useParams();
  const { data, addPayout, markPayoutPaid } = useApp();
  const driver = data.drivers.find((d) => d.id === id);

  const [modalOpen, setModalOpen] = useState(false);
  const [payoutType, setPayoutType] = useState<PayoutType>('bonus');
  const [amount, setAmount] = useState('');
  const [paymentForm, setPaymentForm] = useState<PaymentForm>('F3');
  const [isPaid, setIsPaid] = useState(false);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  if (!driver) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-3">
        <h1 className="text-lg font-semibold">Водія не знайдено</h1>
        <Link to="/drivers" className="text-sm font-semibold text-blue-700 hover:underline">
          Повернутися до списку водіїв
        </Link>
      </div>
    );
  }

  const payouts = data.payouts.filter((p) => p.driverId === driver.id);
  const salaryTotal = payouts
    .filter((p) => p.payoutType === 'salary')
    .reduce((s, p) => s + p.amountUah, 0);
  const perDiemTotal = payouts
    .filter((p) => p.payoutType === 'per_diem')
    .reduce((s, p) => s + p.amountUah, 0);
  const bonusTotal = payouts
    .filter((p) => p.payoutType === 'bonus')
    .reduce((s, p) => s + p.amountUah, 0);
  const advancesTotal = payouts
    .filter((p) => p.payoutType === 'advance' || p.payoutType === 'deduction')
    .reduce((s, p) => s + p.amountUah, 0);
  const unpaidTotal = payouts
    .filter(
      (p) =>
        !p.isPaid &&
        (p.payoutType === 'salary' || p.payoutType === 'per_diem' || p.payoutType === 'bonus')
    )
    .reduce((s, p) => s + p.amountUah, 0);
  const balanceDue = Math.max(0, unpaidTotal - advancesTotal);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Вкажіть суму більшу за 0');
      return;
    }
    addPayout({
      driverId: driver.id,
      tripId: null,
      date: new Date().toISOString().slice(0, 10),
      payoutType,
      amountUah: amt,
      paymentForm,
      isPaid: payoutType === 'advance' ? true : isPaid,
      comment,
    });
    setAmount('');
    setComment('');
    setError('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            to="/drivers"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Назад до водіїв
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">{driver.fullName}</h1>
          <p className="text-sm text-slate-500">
            {driver.phone} · {SALARY_SCHEME_LABEL[driver.salaryScheme]} ({driver.salaryRate}) ·
            Добові {formatMoney(driver.perDiemRateUah)}/дн.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Премія / Виплата
        </button>
      </div>

      {/* Formula Breakdown */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">ЗП за рейси</div>
          <div className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
            {formatMoney(salaryTotal)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Відрядні</div>
          <div className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
            {formatMoney(perDiemTotal)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Премії</div>
          <div className="text-lg font-bold text-emerald-700 mt-1 tabular-nums">
            +{formatMoney(bonusTotal)}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Аванси / утримання</div>
          <div className="text-lg font-bold text-red-600 mt-1 tabular-nums">
            −{formatMoney(advancesTotal)}
          </div>
        </div>
        <div className="bg-blue-50 rounded-xl border border-blue-200 p-4 col-span-2 lg:col-span-1">
          <div className="text-xs font-medium text-blue-700">Залишок до виплати</div>
          <div className="text-xl font-bold text-blue-900 mt-1 tabular-nums">
            {formatMoney(balanceDue)}
          </div>
        </div>
      </div>

      {/* Payouts Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">
            Історія нарахувань та виплат
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Дата</th>
                <th className="px-4 py-3">Тип</th>
                <th className="px-4 py-3">Коментар</th>
                <th className="px-4 py-3">Форма</th>
                <th className="px-4 py-3 text-right">Сума</th>
                <th className="px-4 py-3 text-right">Статус</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payouts.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                    {formatDate(p.date)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-800">
                    {PAYOUT_TYPE_LABEL[p.payoutType]}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{p.comment ?? '—'}</td>
                  <td className="px-4 py-3">
                    <PaymentFormBadge form={p.paymentForm} />
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">
                    <span
                      className={
                        p.payoutType === 'advance' || p.payoutType === 'deduction'
                          ? 'text-red-600'
                          : 'text-slate-900'
                      }
                    >
                      {p.payoutType === 'advance' || p.payoutType === 'deduction' ? '−' : '+'}
                      {formatMoney(p.amountUah)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {p.isPaid ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Виплачено
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => markPayoutPaid(p.id)}
                        className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold border border-blue-200"
                      >
                        Виплатити
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Payout Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Нарахувати премію або виплату"
        subtitle={driver.fullName}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Тип операції</label>
              <select
                value={payoutType}
                onChange={(e) => setPayoutType(e.target.value as PayoutType)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="bonus">Премія</option>
                <option value="advance">Аванс</option>
                <option value="per_diem">Відрядні</option>
                <option value="deduction">Утримання</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Форма виплати</label>
              <select
                value={paymentForm}
                onChange={(e) => setPaymentForm(e.target.value as PaymentForm)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="F3">Ф3 (Готівка)</option>
                <option value="F2">Ф2 (ФОП)</option>
                <option value="F1">Ф1</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Сума (₴) *</label>
            <input
              type="number"
              placeholder="2000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Коментар</label>
            <input
              type="text"
              placeholder="напр., За економію пального"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {payoutType !== 'advance' && payoutType !== 'deduction' && (
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={isPaid}
                onChange={(e) => setIsPaid(e.target.checked)}
                className="rounded border-slate-300"
              />
              Одразу позначити як виплачено (відобразити у «Фінансах»)
            </label>
          )}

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
              Зберегти
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
