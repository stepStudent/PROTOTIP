import React, { useState } from 'react';
import { Download, RotateCcw, Plus, Save, Building2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { SOURCE_LABEL, formatDate } from '../lib/format';
import { PaymentFormBadge } from '../components/ui/Badges';
import { Modal } from '../components/ui/Modal';
import type { OrderSource, PaymentForm } from '../types/models';

export const SettingsPage: React.FC = () => {
  const { data, updateSettings, addCounterparty, downloadBackup, resetDemoData } = useApp();

  const [companyName, setCompanyName] = useState(data.settings.companyName);
  const [taxF1, setTaxF1] = useState(String(data.settings.taxRateF1Percent));
  const [taxF2, setTaxF2] = useState(String(data.settings.taxRateF2Percent));
  const [taxF3, setTaxF3] = useState(String(data.settings.taxRateF3Percent));
  const [defaultPerDiem, setDefaultPerDiem] = useState(String(data.settings.defaultPerDiemUah));

  // Add counterparty modal
  const [cpModal, setCpModal] = useState(false);
  const [cpName, setCpName] = useState('');
  const [cpEdrpou, setCpEdrpou] = useState('');
  const [cpContact, setCpContact] = useState('');
  const [cpPhone, setCpPhone] = useState('');
  const [cpSource, setCpSource] = useState<OrderSource>('lardi');
  const [cpForm, setCpForm] = useState<PaymentForm>('F2');
  const [cpTerms, setCpTerms] = useState('10');

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      companyName: companyName.trim() || 'My-LOGIST',
      taxRateF1Percent: Math.max(0, Number(taxF1) || 0),
      taxRateF2Percent: Math.max(0, Number(taxF2) || 0),
      taxRateF3Percent: Math.max(0, Number(taxF3) || 0),
      defaultPerDiemUah: Math.max(0, Number(defaultPerDiem) || 0),
    });
  };

  const handleAddCp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cpName.trim()) return;
    addCounterparty({
      name: cpName,
      edrpou: cpEdrpou,
      contactPerson: cpContact,
      phone: cpPhone,
      sourceChannel: cpSource,
      defaultPaymentForm: cpForm,
      paymentTermsDays: Math.max(0, Number(cpTerms) || 0),
    });
    setCpName('');
    setCpEdrpou('');
    setCpContact('');
    setCpPhone('');
    setCpModal(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Налаштування</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Ставки податків Ф1/Ф2/Ф3, базові добові, довідник фірм-замовників та резервне копіювання
        </p>
      </div>

      {/* Tax & General Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-xl border border-slate-200 p-5 space-y-4"
      >
        <h2 className="text-base font-semibold text-slate-900">
          Параметри фінансового розрахунку (Ф1 / Ф2 / Ф3)
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Назва автопарку / компанії
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full max-w-md rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Податок / комісія Ф1 — ТОВ з ПДВ (%)
            </label>
            <input
              type="number"
              value={taxF1}
              onChange={(e) => setTaxF1(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Податок / комісія Ф2 — ФОП (%)
            </label>
            <input
              type="number"
              value={taxF2}
              onChange={(e) => setTaxF2(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Комісія Ф3 — Готівка (%)
            </label>
            <input
              type="number"
              value={taxF3}
              onChange={(e) => setTaxF3(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Базові добові (відрядні, ₴/день)
            </label>
            <input
              type="number"
              value={defaultPerDiem}
              onChange={(e) => setDefaultPerDiem(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-sm"
          >
            <Save className="w-4 h-4" />
            Зберегти налаштування
          </button>
        </div>
      </form>

      {/* Counterparties Directory */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-700" />
            <h2 className="text-base font-semibold text-slate-900">Довідник фірм-замовників</h2>
          </div>
          <button
            type="button"
            onClick={() => setCpModal(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            Додати замовника
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Фірма / ЄДРПОУ</th>
                <th className="px-4 py-3">Контактна особа</th>
                <th className="px-4 py-3">Канал</th>
                <th className="px-4 py-3">Типова форма</th>
                <th className="px-4 py-3 text-right">Відстрочка</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.counterparties.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{c.name}</div>
                    {c.edrpou && <div className="text-xs text-slate-500">ЄДРПОУ: {c.edrpou}</div>}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <div>{c.contactPerson ?? '—'}</div>
                    <div className="text-xs text-slate-500">{c.phone}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{SOURCE_LABEL[c.sourceChannel]}</td>
                  <td className="px-4 py-3">
                    <PaymentFormBadge form={c.defaultPaymentForm} />
                  </td>
                  <td className="px-4 py-3 text-right text-slate-700 tabular-nums">
                    {c.paymentTermsDays} дн.
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Backup & Reset */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Локальне резервне копіювання БД
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Останній бекап:{' '}
            <strong className="text-slate-700">
              {data.settings.lastBackupAt ? formatDate(data.settings.lastBackupAt) : 'ще не створювався'}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={downloadBackup}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-sm"
          >
            <Download className="w-4 h-4" />
            Завантажити резервну копію БД (JSON)
          </button>
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium"
          >
            <RotateCcw className="w-4 h-4" />
            Скинути демо-дані
          </button>
        </div>
      </div>

      {/* Add Counterparty Modal */}
      <Modal
        open={cpModal}
        onClose={() => setCpModal(false)}
        title="Додати фірму-замовника"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleAddCp} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Назва фірми *</label>
            <input
              type="text"
              placeholder="ТОВ «Схід-Транс»"
              value={cpName}
              onChange={(e) => setCpName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">ЄДРПОУ</label>
              <input
                type="text"
                value={cpEdrpou}
                onChange={(e) => setCpEdrpou(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Відстрочка (дн.)</label>
              <input
                type="number"
                value={cpTerms}
                onChange={(e) => setCpTerms(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Контакт</label>
              <input
                type="text"
                value={cpContact}
                onChange={(e) => setCpContact(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Телефон</label>
              <input
                type="text"
                value={cpPhone}
                onChange={(e) => setCpPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Джерело</label>
              <select
                value={cpSource}
                onChange={(e) => setCpSource(e.target.value as OrderSource)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {(Object.keys(SOURCE_LABEL) as OrderSource[]).map((s) => (
                  <option key={s} value={s}>
                    {SOURCE_LABEL[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Типова форма</label>
              <select
                value={cpForm}
                onChange={(e) => setCpForm(e.target.value as PaymentForm)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="F1">Ф1</option>
                <option value="F2">Ф2</option>
                <option value="F3">Ф3</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setCpModal(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Скасувати
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800"
            >
              Додати
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
