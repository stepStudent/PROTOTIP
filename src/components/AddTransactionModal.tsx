import React, { useState } from 'react';
import { Modal } from './ui/Modal';
import { useApp } from '../store/AppContext';
import { CATEGORY_LABEL } from '../lib/format';
import type {
  PaymentForm,
  TransactionCategory,
  TransactionType,
} from '../types/models';

interface AddTransactionModalProps {
  open: boolean;
  onClose: () => void;
  defaultType?: TransactionType;
}

export const AddTransactionModal: React.FC<AddTransactionModalProps> = ({
  open,
  onClose,
  defaultType = 'expense',
}) => {
  const { data, addTransaction } = useApp();
  const today = new Date().toISOString().slice(0, 10);

  const [type, setType] = useState<TransactionType>(defaultType);
  const [category, setCategory] = useState<TransactionCategory>(
    defaultType === 'income' ? 'freight' : 'fuel'
  );
  const [date, setDate] = useState(today);
  const [amountUah, setAmountUah] = useState('');
  const [paymentForm, setPaymentForm] = useState<PaymentForm>('F3');
  const [vehicleId, setVehicleId] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(amountUah);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Сума має бути більшою за 0');
      return;
    }
    if (!description.trim()) {
      setError('Вкажіть призначення або опис операції');
      return;
    }

    addTransaction({
      date,
      type,
      category,
      amountUah: amount,
      paymentForm,
      status: 'completed',
      description: description.trim(),
      vehicleId: vehicleId || null,
      driverId: null,
      tripId: null,
    });
    setAmountUah('');
    setDescription('');
    setError('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Додати фінансову операцію"
      subtitle="Запис одразу відобразиться у модулі «Фінанси» та на Дашборді"
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setType('expense');
              setCategory('fuel');
            }}
            className={`py-2 text-sm font-semibold rounded-md transition-colors ${
              type === 'expense'
                ? 'bg-white text-red-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Витрата
          </button>
          <button
            type="button"
            onClick={() => {
              setType('income');
              setCategory('freight');
            }}
            className={`py-2 text-sm font-semibold rounded-md transition-colors ${
              type === 'income'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Надходження
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Дата</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Сума (₴) *</label>
            <input
              type="number"
              placeholder="3500"
              value={amountUah}
              onChange={(e) => setAmountUah(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Категорія</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TransactionCategory)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {(Object.keys(CATEGORY_LABEL) as TransactionCategory[]).map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABEL[c]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Форма оплати</label>
            <select
              value={paymentForm}
              onChange={(e) => setPaymentForm(e.target.value as PaymentForm)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="F1">Ф1 (ТОВ ПДВ)</option>
              <option value="F2">Ф2 (ФОП)</option>
              <option value="F3">Ф3 (Готівка)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Прив’язка до ТЗ (опціонально)
          </label>
          <select
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Загальнофірмова операція</option>
            {data.vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.brand} {v.plateNumber}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Опис *</label>
          <input
            type="text"
            placeholder="напр., Купівля AdBlue / Оплата стоянки"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        {error && <p className="text-xs text-red-600">{error}</p>}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Скасувати
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800"
          >
            Зберегти операцію
          </button>
        </div>
      </form>
    </Modal>
  );
};
