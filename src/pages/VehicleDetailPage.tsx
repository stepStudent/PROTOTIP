import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import { useApp } from '../store/AppContext';
import {
  MAINTENANCE_TYPE_LABEL,
  formatDate,
  formatMoney,
  formatNumber,
} from '../lib/format';
import { PaymentFormBadge, VehicleStatusBadge } from '../components/ui/Badges';
import { Modal } from '../components/ui/Modal';
import type { MaintenanceType, PaymentForm } from '../types/models';

export const VehicleDetailPage: React.FC = () => {
  const { id } = useParams();
  const { data, addMaintenance } = useApp();
  const vehicle = data.vehicles.find((v) => v.id === id);

  const [modalOpen, setModalOpen] = useState(false);
  const [serviceType, setServiceType] = useState<MaintenanceType>('planned_to');
  const [description, setDescription] = useState('');
  const [station, setStation] = useState('');
  const [odometerKm, setOdometerKm] = useState(String(vehicle?.currentOdometerKm ?? 0));
  const [partsCost, setPartsCost] = useState('');
  const [laborCost, setLaborCost] = useState('');
  const [paymentForm, setPaymentForm] = useState<PaymentForm>('F3');
  const [error, setError] = useState('');

  if (!vehicle) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-3">
        <h1 className="text-lg font-semibold">Транспортний засіб не знайдено</h1>
        <Link to="/fleet" className="text-sm font-semibold text-blue-700 hover:underline">
          Повернутися до автопарку
        </Link>
      </div>
    );
  }

  const maintenanceList = data.maintenance.filter((m) => m.vehicleId === vehicle.id);
  const trips = data.trips.filter((t) => t.vehicleId === vehicle.id);
  const totalRepairs = maintenanceList.reduce((s, m) => s + m.totalCostUah, 0);

  const handleAddMaintenance = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = Math.max(0, Number(partsCost) || 0);
    const labor = Math.max(0, Number(laborCost) || 0);
    if (!description.trim() || parts + labor <= 0) {
      setError('Вкажіть опис робіт та вартість запчастин/робіт більше 0');
      return;
    }

    addMaintenance({
      vehicleId: vehicle.id,
      tripId: null,
      date: new Date().toISOString().slice(0, 10),
      serviceType,
      description,
      serviceStationName: station,
      odometerKm: Number(odometerKm) || vehicle.currentOdometerKm,
      partsCostUah: parts,
      laborCostUah: labor,
      paymentForm,
    });
    setDescription('');
    setStation('');
    setPartsCost('');
    setLaborCost('');
    setError('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/fleet"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Назад до автопарку
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">
              {vehicle.brand} {vehicle.model} · {vehicle.plateNumber}
            </h1>
            <VehicleStatusBadge status={vehicle.status} />
          </div>
          <p className="text-xs text-slate-500 font-mono">
            VIN: {vehicle.vin} {vehicle.trailerPlateNumber ? `· Причіп: ${vehicle.trailerPlateNumber}` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Додати ремонт / ТО
        </button>
      </div>

      {/* Specs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Поточний одометр</div>
          <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatNumber(vehicle.currentOdometerKm)} км
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Норма ПММ</div>
          <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {vehicle.fuelNormPer100Km} л / 100 км
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Виконано рейсів</div>
          <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">{trips.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Сума ремонтів та ТО</div>
          <div className="text-xl font-bold text-red-600 mt-1 tabular-nums">
            {formatMoney(totalRepairs)}
          </div>
        </div>
      </div>

      {/* Maintenance Log */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">
            Журнал ремонтів, ТО та запчастин
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs font-medium text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Дата</th>
                <th className="px-4 py-3">Тип</th>
                <th className="px-4 py-3">Опис робіт і запчастин</th>
                <th className="px-4 py-3 text-right">Пробіг</th>
                <th className="px-4 py-3">Форма</th>
                <th className="px-4 py-3 text-right">Сума</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {maintenanceList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Записів про ремонти ще немає
                  </td>
                </tr>
              ) : (
                maintenanceList.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                      {formatDate(m.date)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-800">
                      {MAINTENANCE_TYPE_LABEL[m.serviceType]}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800">{m.description}</div>
                      {m.serviceStationName && (
                        <div className="text-xs text-slate-500">{m.serviceStationName}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                      {formatNumber(m.odometerKm)} км
                    </td>
                    <td className="px-4 py-3">
                      <PaymentFormBadge form={m.paymentForm} />
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-red-600 tabular-nums">
                      {formatMoney(m.totalCostUah)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Maintenance Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Додати ремонт / ТО"
        subtitle="Витрата автоматично відобразиться у модулі «Фінанси»"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleAddMaintenance} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Тип робіт</label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value as MaintenanceType)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {(Object.keys(MAINTENANCE_TYPE_LABEL) as MaintenanceType[]).map((mt) => (
                  <option key={mt} value={mt}>
                    {MAINTENANCE_TYPE_LABEL[mt]}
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
                <option value="F1">Ф1</option>
                <option value="F2">Ф2</option>
                <option value="F3">Ф3</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Опис робіт і запчастин *
            </label>
            <input
              type="text"
              placeholder="напр., Заміна мастила і фільтрів"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">СТО / Постачальник</label>
              <input
                type="text"
                placeholder="СТО DAF-Сервіс"
                value={station}
                onChange={(e) => setStation(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Пробіг (км)</label>
              <input
                type="number"
                value={odometerKm}
                onChange={(e) => setOdometerKm(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Запчастини (₴)</label>
              <input
                type="number"
                placeholder="8400"
                value={partsCost}
                onChange={(e) => setPartsCost(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Робота СТО (₴)</label>
              <input
                type="number"
                placeholder="2600"
                value={laborCost}
                onChange={(e) => setLaborCost(e.target.value)}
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
              Зберегти ремонт
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
