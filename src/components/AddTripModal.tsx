import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Plus,
  History,
  Trash2,
  X,
} from 'lucide-react';
import { Modal } from './ui/Modal';
import { useApp } from '../store/AppContext';
import {
  CARGO_TYPE_LABEL,
  SALARY_SCHEME_LABEL,
  calcDriverSalary,
  formatMoney,
  getTaxRate,
} from '../lib/format';
import type {
  CargoType,
  PaymentForm,
  PaymentStatus,
  SalaryScheme,
} from '../types/models';

const DRAFT_KEY = 'my_logist_trip_draft_v1';

interface TripDraft {
  vehicleId: string;
  driverId: string;
  counterpartyId: string;
  origin: string;
  destination: string;
  startDate: string;
  endDate: string;
  tripDays: string;
  distanceLoadedKm: string;
  distanceEmptyKm: string;
  cargoDescription: string;
  cargoType: CargoType;
  cargoQuantity: string;
  weightLoadedTons: string;
  weightUnloadedTons: string;
  shortageNote: string;
  freightAmount: string;
  paymentForm: PaymentForm | '';
  paymentStatus: PaymentStatus;
  fuelCostUah: string;
  fuelLiters: string;
  fuelStationName: string;
  otherExpensesUah: string;
  otherExpensesNote: string;
  savedAt: string;
}

interface AddTripModalProps {
  open: boolean;
  onClose: () => void;
}

type QuickPanel = 'none' | 'vehicle' | 'driver' | 'counterparty';

export const AddTripModal: React.FC<AddTripModalProps> = ({ open, onClose }) => {
  const { data, addTrip, addVehicle, addDriver, addCounterparty, showToast } = useApp();
  const activeVehicles = data.vehicles.filter((v) => !v.isArchived);
  const activeDrivers = data.drivers.filter((d) => !d.isArchived);
  const activeCounterparties = data.counterparties.filter((c) => !c.isArchived);
  const today = new Date().toISOString().slice(0, 10);

  const [vehicleId, setVehicleId] = useState(activeVehicles[0]?.id ?? '');
  const [driverId, setDriverId] = useState(activeDrivers[0]?.id ?? '');
  const [counterpartyId, setCounterpartyId] = useState(activeCounterparties[0]?.id ?? '');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [tripDays, setTripDays] = useState('2');
  const [distanceLoadedKm, setDistanceLoadedKm] = useState('');
  const [distanceEmptyKm, setDistanceEmptyKm] = useState('0');
  const [cargoDescription, setCargoDescription] = useState('');
  const [cargoType, setCargoType] = useState<CargoType>('standard');
  const [cargoQuantity, setCargoQuantity] = useState('');
  const [weightLoadedTons, setWeightLoadedTons] = useState('20');
  const [weightUnloadedTons, setWeightUnloadedTons] = useState('20');
  const [shortageNote, setShortageNote] = useState('');
  const [freightAmount, setFreightAmount] = useState('');
  const [paymentForm, setPaymentForm] = useState<PaymentForm | ''>('F2');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('pending');
  const [fuelCostUah, setFuelCostUah] = useState('');
  const [fuelLiters, setFuelLiters] = useState('');
  const [fuelStationName, setFuelStationName] = useState('WOG');
  const [otherExpensesUah, setOtherExpensesUah] = useState('0');
  const [otherExpensesNote, setOtherExpensesNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Draft recovery state (Iteration 3)
  const [pendingDraft, setPendingDraft] = useState<TripDraft | null>(null);
  const [draftDismissed, setDraftDismissed] = useState(false);

  // Quick-Create state (Iteration 1)
  const [quickPanel, setQuickPanel] = useState<QuickPanel>('none');
  const [qError, setQError] = useState('');
  // Quick Vehicle
  const [qvBrand, setQvBrand] = useState('');
  const [qvModel, setQvModel] = useState('');
  const [qvPlate, setQvPlate] = useState('');
  const [qvVin, setQvVin] = useState('');
  // Quick Driver
  const [qdName, setQdName] = useState('');
  const [qdPhone, setQdPhone] = useState('');
  const [qdScheme, setQdScheme] = useState<SalaryScheme>('percent_freight');
  const [qdRate, setQdRate] = useState('12');
  // Quick Counterparty
  const [qcName, setQcName] = useState('');
  const [qcForm, setQcForm] = useState<PaymentForm>('F2');
  const [qcTerms, setQcTerms] = useState('10');

  const formRef = useRef<HTMLFormElement>(null);

  // Check for saved draft on modal open
  useEffect(() => {
    if (!open) return;
    setDraftDismissed(false);
    setQuickPanel('none');
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as TripDraft;
        if (parsed && (parsed.origin || parsed.destination || parsed.freightAmount || parsed.cargoDescription)) {
          setPendingDraft(parsed);
        } else {
          setPendingDraft(null);
        }
      } else {
        setPendingDraft(null);
      }
    } catch {
      setPendingDraft(null);
    }
  }, [open]);

  // Auto-save draft when user enters meaningful data
  useEffect(() => {
    if (!open) return;
    if (!origin && !destination && !freightAmount && !cargoDescription && !distanceLoadedKm) {
      return;
    }
    const draft: TripDraft = {
      vehicleId,
      driverId,
      counterpartyId,
      origin,
      destination,
      startDate,
      endDate,
      tripDays,
      distanceLoadedKm,
      distanceEmptyKm,
      cargoDescription,
      cargoType,
      cargoQuantity,
      weightLoadedTons,
      weightUnloadedTons,
      shortageNote,
      freightAmount,
      paymentForm,
      paymentStatus,
      fuelCostUah,
      fuelLiters,
      fuelStationName,
      otherExpensesUah,
      otherExpensesNote,
      savedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // ignore
    }
  }, [
    open,
    vehicleId,
    driverId,
    counterpartyId,
    origin,
    destination,
    startDate,
    endDate,
    tripDays,
    distanceLoadedKm,
    distanceEmptyKm,
    cargoDescription,
    cargoType,
    cargoQuantity,
    weightLoadedTons,
    weightUnloadedTons,
    shortageNote,
    freightAmount,
    paymentForm,
    paymentStatus,
    fuelCostUah,
    fuelLiters,
    fuelStationName,
    otherExpensesUah,
    otherExpensesNote,
  ]);

  const restoreDraft = () => {
    if (!pendingDraft) return;
    setVehicleId(pendingDraft.vehicleId || activeVehicles[0]?.id || '');
    setDriverId(pendingDraft.driverId || activeDrivers[0]?.id || '');
    setCounterpartyId(pendingDraft.counterpartyId || activeCounterparties[0]?.id || '');
    setOrigin(pendingDraft.origin);
    setDestination(pendingDraft.destination);
    setStartDate(pendingDraft.startDate);
    setEndDate(pendingDraft.endDate);
    setTripDays(pendingDraft.tripDays);
    setDistanceLoadedKm(pendingDraft.distanceLoadedKm);
    setDistanceEmptyKm(pendingDraft.distanceEmptyKm);
    setCargoDescription(pendingDraft.cargoDescription);
    setCargoType(pendingDraft.cargoType);
    setCargoQuantity(pendingDraft.cargoQuantity);
    setWeightLoadedTons(pendingDraft.weightLoadedTons);
    setWeightUnloadedTons(pendingDraft.weightUnloadedTons);
    setShortageNote(pendingDraft.shortageNote);
    setFreightAmount(pendingDraft.freightAmount);
    setPaymentForm(pendingDraft.paymentForm);
    setPaymentStatus(pendingDraft.paymentStatus);
    setFuelCostUah(pendingDraft.fuelCostUah);
    setFuelLiters(pendingDraft.fuelLiters);
    setFuelStationName(pendingDraft.fuelStationName);
    setOtherExpensesUah(pendingDraft.otherExpensesUah);
    setOtherExpensesNote(pendingDraft.otherExpensesNote);
    setPendingDraft(null);
    setDraftDismissed(true);
    showToast('Чернетку рейсу відновлено');
  };

  const clearDraft = () => {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
    setPendingDraft(null);
    setDraftDismissed(true);
  };

  const selectedDriver = data.drivers.find((d) => d.id === driverId);

  const preview = useMemo(() => {
    const freight = Number(freightAmount) || 0;
    const kmLoaded = Number(distanceLoadedKm) || 0;
    const kmEmpty = Number(distanceEmptyKm) || 0;
    const days = Math.max(1, Number(tripDays) || 1);
    const fuel = Number(fuelCostUah) || 0;
    const other = Number(otherExpensesUah) || 0;
    const taxRate = paymentForm ? getTaxRate(paymentForm, data.settings) : 0;
    const taxUah = Math.round((freight * taxRate) / 100);
    const salaryUah = calcDriverSalary(selectedDriver, freight, kmLoaded + kmEmpty);
    const perDiemUah =
      days * (selectedDriver?.perDiemRateUah ?? data.settings.defaultPerDiemUah);
    const totalExpenses = fuel + salaryUah + perDiemUah + other;
    const netProfit = freight - taxUah - totalExpenses;
    const loadedW = Number(weightLoadedTons) || 0;
    const unloadedW = Number(weightUnloadedTons) || 0;
    const weightDiff = Number((unloadedW - loadedW).toFixed(2));
    return {
      freight,
      taxRate,
      taxUah,
      salaryUah,
      perDiemUah,
      fuel,
      other,
      totalExpenses,
      netProfit,
      weightDiff,
    };
  }, [
    freightAmount,
    distanceLoadedKm,
    distanceEmptyKm,
    tripDays,
    fuelCostUah,
    otherExpensesUah,
    paymentForm,
    selectedDriver,
    data.settings,
    weightLoadedTons,
    weightUnloadedTons,
  ]);

  const handleQuickCreateVehicle = () => {
    setQError('');
    if (!qvBrand.trim() || !qvModel.trim() || !qvPlate.trim()) {
      setQError('Вкажіть марку, модель і держномер тягача');
      return;
    }
    const autoVin =
      qvVin.trim().length === 17
        ? qvVin.trim().toUpperCase()
        : `XLR${Date.now().toString().slice(-14)}`.slice(0, 17);
    const res = addVehicle({
      brand: qvBrand,
      model: qvModel,
      year: 2018,
      plateNumber: qvPlate,
      trailerPlateNumber: '',
      vin: autoVin,
      currentOdometerKm: 400000,
      fuelNormPer100Km: 32,
      status: 'active',
      notes: 'Швидке додавання з форми рейсу',
    });
    if (!res.ok || !res.vehicle) {
      setQError(res.error ?? 'Помилка створення ТЗ');
      return;
    }
    setVehicleId(res.vehicle.id);
    setQvBrand('');
    setQvModel('');
    setQvPlate('');
    setQvVin('');
    setQuickPanel('none');
  };

  const handleQuickCreateDriver = () => {
    setQError('');
    if (!qdName.trim() || !qdPhone.trim()) {
      setQError('Вкажіть ПІБ і телефон водія');
      return;
    }
    const created = addDriver({
      fullName: qdName,
      phone: qdPhone,
      address: '',
      defaultVehicleId: vehicleId || null,
      salaryScheme: qdScheme,
      salaryRate: Number(qdRate) || 12,
      perDiemRateUah: data.settings.defaultPerDiemUah,
      notes: 'Швидке додавання з форми рейсу',
    });
    setDriverId(created.id);
    setQdName('');
    setQdPhone('');
    setQuickPanel('none');
  };

  const handleQuickCreateCounterparty = () => {
    setQError('');
    if (!qcName.trim()) {
      setQError('Вкажіть назву фірми-замовника');
      return;
    }
    const created = addCounterparty({
      name: qcName,
      edrpou: '',
      contactPerson: '',
      phone: '',
      sourceChannel: 'lardi',
      defaultPaymentForm: qcForm,
      paymentTermsDays: Math.max(0, Number(qcTerms) || 10),
    });
    setCounterpartyId(created.id);
    setPaymentForm(created.defaultPaymentForm);
    setQcName('');
    setQuickPanel('none');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!vehicleId) nextErrors.vehicleId = 'Оберіть транспортний засіб';
    if (!driverId) nextErrors.driverId = 'Оберіть водія';
    if (!counterpartyId) nextErrors.counterpartyId = 'Оберіть замовника';
    if (!origin.trim()) nextErrors.origin = 'Вкажіть місце завантаження (Точка А)';
    if (!destination.trim()) nextErrors.destination = 'Вкажіть місце вивантаження (Точка Б)';
    if (!cargoDescription.trim()) nextErrors.cargoDescription = 'Вкажіть опис вантажу';

    const kmLoaded = Number(distanceLoadedKm);
    if (!Number.isFinite(kmLoaded) || kmLoaded <= 0) {
      nextErrors.distanceLoadedKm = 'Кілометраж має бути більшим за 0';
    }
    const kmEmpty = Number(distanceEmptyKm);
    if (!Number.isFinite(kmEmpty) || kmEmpty < 0) {
      nextErrors.distanceEmptyKm = 'Холостий пробіг не може бути від’ємним';
    }

    const freight = Number(freightAmount);
    if (!Number.isFinite(freight) || freight <= 0) {
      nextErrors.freightAmount = 'Ціна доставки має бути більшою за 0';
    }

    if (!paymentForm) {
      nextErrors.paymentForm = 'Оберіть форму оплати: Ф1, Ф2 або Ф3';
    }

    const wLoaded = Number(weightLoadedTons);
    if (!Number.isFinite(wLoaded) || wLoaded <= 0) {
      nextErrors.weightLoadedTons = 'Тоннаж має бути більшим за 0';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      showToast('Перевірте виділені поля форми рейсу', 'error');
      const firstKey = Object.keys(nextErrors)[0];
      const el = formRef.current?.querySelector<HTMLElement>(`[data-field="${firstKey}"]`);
      el?.focus();
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    addTrip({
      vehicleId,
      driverId,
      counterpartyId,
      origin,
      destination,
      startDate,
      endDate: endDate || startDate,
      tripDays: Math.max(1, Number(tripDays) || 1),
      distanceLoadedKm: kmLoaded,
      distanceEmptyKm: Math.max(0, kmEmpty || 0),
      cargoDescription,
      cargoType,
      cargoQuantity,
      weightLoadedTons: wLoaded,
      weightUnloadedTons: Number(weightUnloadedTons) || wLoaded,
      shortageNote,
      freightAmount: freight,
      paymentForm: paymentForm as PaymentForm,
      paymentStatus,
      fuelCostUah: Math.max(0, Number(fuelCostUah) || 0),
      fuelLiters: Math.max(0, Number(fuelLiters) || 0),
      fuelStationName,
      otherExpensesUah: Math.max(0, Number(otherExpensesUah) || 0),
      otherExpensesNote,
    });

    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
    setPendingDraft(null);
    setErrors({});
    setOrigin('');
    setDestination('');
    setDistanceLoadedKm('');
    setDistanceEmptyKm('0');
    setCargoDescription('');
    setFreightAmount('');
    setFuelCostUah('');
    setFuelLiters('');
    setOtherExpensesUah('0');
    setOtherExpensesNote('');
    setShortageNote('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Додати новий рейс"
      subtitle="Авторозрахунок податків (Ф1/Ф2/Ф3), ЗП водія, швидке додавання довідників та автозбереження чернетки"
      maxWidthClass="max-w-3xl"
    >
      <form ref={formRef} onSubmit={handleSubmit} className="space-y-5">
        {/* Draft Recovery Banner (Iteration 3) */}
        {pendingDraft && !draftDismissed && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-blue-700 shrink-0" />
              <span>
                Знайдено незбережену чернетку рейсу
                {pendingDraft.origin || pendingDraft.destination
                  ? ` (${pendingDraft.origin || '...'} → ${pendingDraft.destination || '...'})`
                  : ''}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={restoreDraft}
                className="px-2.5 py-1 rounded-md bg-blue-700 text-white font-semibold hover:bg-blue-800"
              >
                Відновити чернетку
              </button>
              <button
                type="button"
                onClick={clearDraft}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-blue-700 hover:bg-blue-100"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Очистити
              </button>
            </div>
          </div>
        )}

        {/* Main references with Quick-Create (Iteration 1) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-700">Транспортний засіб *</label>
              <button
                type="button"
                onClick={() => {
                  setQError('');
                  setQuickPanel(quickPanel === 'vehicle' ? 'none' : 'vehicle');
                }}
                className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-blue-700 hover:text-blue-800"
              >
                <Plus className="w-3 h-3" />
                Швидко додати
              </button>
            </div>
            <select
              data-field="vehicleId"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {activeVehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.brand} {v.plateNumber}
                </option>
              ))}
            </select>
            {errors.vehicleId && (
              <p className="text-xs text-red-600 mt-1">{errors.vehicleId}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-700">Водій *</label>
              <button
                type="button"
                onClick={() => {
                  setQError('');
                  setQuickPanel(quickPanel === 'driver' ? 'none' : 'driver');
                }}
                className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-blue-700 hover:text-blue-800"
              >
                <Plus className="w-3 h-3" />
                Швидко додати
              </button>
            </div>
            <select
              data-field="driverId"
              value={driverId}
              onChange={(e) => setDriverId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {activeDrivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.fullName}
                </option>
              ))}
            </select>
            {errors.driverId && (
              <p className="text-xs text-red-600 mt-1">{errors.driverId}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-700">Фірма-замовник *</label>
              <button
                type="button"
                onClick={() => {
                  setQError('');
                  setQuickPanel(quickPanel === 'counterparty' ? 'none' : 'counterparty');
                }}
                className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-blue-700 hover:text-blue-800"
              >
                <Plus className="w-3 h-3" />
                Швидко додати
              </button>
            </div>
            <select
              data-field="counterpartyId"
              value={counterpartyId}
              onChange={(e) => {
                setCounterpartyId(e.target.value);
                const cp = data.counterparties.find((c) => c.id === e.target.value);
                if (cp) setPaymentForm(cp.defaultPaymentForm);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {activeCounterparties.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {errors.counterpartyId && (
              <p className="text-xs text-red-600 mt-1">{errors.counterpartyId}</p>
            )}
          </div>
        </div>

        {/* Inline Quick-Create Panel (preserves all trip form fields!) */}
        {quickPanel !== 'none' && (
          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-blue-900">
                {quickPanel === 'vehicle' && 'Швидке додавання ТЗ (поля рейсу збережуться)'}
                {quickPanel === 'driver' && 'Швидке додавання водія (поля рейсу збережуться)'}
                {quickPanel === 'counterparty' &&
                  'Швидке додавання фірми-замовника (поля рейсу збережуться)'}
              </div>
              <button
                type="button"
                onClick={() => setQuickPanel('none')}
                className="p-1 text-slate-500 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {quickPanel === 'vehicle' && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  placeholder="Марка (DAF)"
                  value={qvBrand}
                  onChange={(e) => setQvBrand(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                />
                <input
                  type="text"
                  placeholder="Модель (XF 105)"
                  value={qvModel}
                  onChange={(e) => setQvModel(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                />
                <input
                  type="text"
                  placeholder="Номер (AA 9900 BB)"
                  value={qvPlate}
                  onChange={(e) => setQvPlate(e.target.value.toUpperCase())}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm uppercase"
                />
                <input
                  type="text"
                  maxLength={17}
                  placeholder="VIN (17 симв. опц.)"
                  value={qvVin}
                  onChange={(e) => setQvVin(e.target.value.toUpperCase())}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-mono uppercase"
                />
              </div>
            )}

            {quickPanel === 'driver' && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  placeholder="ПІБ водія *"
                  value={qdName}
                  onChange={(e) => setQdName(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                />
                <input
                  type="text"
                  placeholder="Телефон *"
                  value={qdPhone}
                  onChange={(e) => setQdPhone(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                />
                <select
                  value={qdScheme}
                  onChange={(e) => setQdScheme(e.target.value as SalaryScheme)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                >
                  {(Object.keys(SALARY_SCHEME_LABEL) as SalaryScheme[]).map((s) => (
                    <option key={s} value={s}>
                      {SALARY_SCHEME_LABEL[s]}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  placeholder="Ставка (12)"
                  value={qdRate}
                  onChange={(e) => setQdRate(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm tabular-nums"
                />
              </div>
            )}

            {quickPanel === 'counterparty' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  placeholder="Назва фірми (ТОВ «Схід-Транс») *"
                  value={qcName}
                  onChange={(e) => setQcName(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                />
                <select
                  value={qcForm}
                  onChange={(e) => setQcForm(e.target.value as PaymentForm)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                >
                  <option value="F1">Типова форма: Ф1</option>
                  <option value="F2">Типова форма: Ф2</option>
                  <option value="F3">Типова форма: Ф3</option>
                </select>
                <input
                  type="number"
                  placeholder="Відстрочка (дн.)"
                  value={qcTerms}
                  onChange={(e) => setQcTerms(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm tabular-nums"
                />
              </div>
            )}

            {qError && <p className="text-xs text-red-600 font-medium">{qError}</p>}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQuickPanel('none')}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-white"
              >
                Скасувати
              </button>
              <button
                type="button"
                onClick={
                  quickPanel === 'vehicle'
                    ? handleQuickCreateVehicle
                    : quickPanel === 'driver'
                      ? handleQuickCreateDriver
                      : handleQuickCreateCounterparty
                }
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800"
              >
                Створити та обрати
              </button>
            </div>
          </div>
        )}

        {/* Route & dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Точка А (Завантаження) *
            </label>
            <input
              data-field="origin"
              type="text"
              placeholder="напр., Вінниця (Елеватор)"
              value={origin}
              onChange={(e) => {
                setOrigin(e.target.value);
                if (errors.origin) setErrors((p) => ({ ...p, origin: '' }));
              }}
              className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.origin ? 'border-red-500 bg-red-50/40 ring-1 ring-red-400' : 'border-slate-300'
              }`}
            />
            {errors.origin && <p className="text-xs text-red-600 mt-1">{errors.origin}</p>}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Точка Б (Вивантаження) *
            </label>
            <input
              data-field="destination"
              type="text"
              placeholder="напр., Одеса (Порт)"
              value={destination}
              onChange={(e) => {
                setDestination(e.target.value);
                if (errors.destination) setErrors((p) => ({ ...p, destination: '' }));
              }}
              className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.destination
                  ? 'border-red-500 bg-red-50/40 ring-1 ring-red-400'
                  : 'border-slate-300'
              }`}
            />
            {errors.destination && (
              <p className="text-xs text-red-600 mt-1">{errors.destination}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Дата старту</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Дата фінішу</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Днів у рейсі</label>
            <input
              type="number"
              min="1"
              value={tripDays}
              onChange={(e) => setTripDays(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Платний км *</label>
            <input
              data-field="distanceLoadedKm"
              type="number"
              placeholder="450"
              value={distanceLoadedKm}
              onChange={(e) => {
                setDistanceLoadedKm(e.target.value);
                if (errors.distanceLoadedKm) setErrors((p) => ({ ...p, distanceLoadedKm: '' }));
              }}
              className={`w-full rounded-lg border px-3 py-2 text-sm tabular-nums ${
                errors.distanceLoadedKm
                  ? 'border-red-500 bg-red-50/40 ring-1 ring-red-400'
                  : 'border-slate-300'
              }`}
            />
            {errors.distanceLoadedKm && (
              <p className="text-xs text-red-600 mt-1">{errors.distanceLoadedKm}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Холостий км</label>
            <input
              data-field="distanceEmptyKm"
              type="number"
              value={distanceEmptyKm}
              onChange={(e) => setDistanceEmptyKm(e.target.value)}
              className={`w-full rounded-lg border px-3 py-2 text-sm tabular-nums ${
                errors.distanceEmptyKm ? 'border-red-500 bg-red-50/40' : 'border-slate-300'
              }`}
            />
            {errors.distanceEmptyKm && (
              <p className="text-xs text-red-600 mt-1">{errors.distanceEmptyKm}</p>
            )}
          </div>
        </div>

        {/* Cargo & tonnage */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Опис вантажу *
            </label>
            <input
              data-field="cargoDescription"
              type="text"
              placeholder="напр., Пшениця 2 класу"
              value={cargoDescription}
              onChange={(e) => {
                setCargoDescription(e.target.value);
                if (errors.cargoDescription) setErrors((p) => ({ ...p, cargoDescription: '' }));
              }}
              className={`w-full rounded-lg border px-3 py-2 text-sm ${
                errors.cargoDescription
                  ? 'border-red-500 bg-red-50/40 ring-1 ring-red-400'
                  : 'border-slate-300'
              }`}
            />
            {errors.cargoDescription && (
              <p className="text-xs text-red-600 mt-1">{errors.cargoDescription}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Характер</label>
            <select
              value={cargoType}
              onChange={(e) => setCargoType(e.target.value as CargoType)}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white"
            >
              {(Object.keys(CARGO_TYPE_LABEL) as CargoType[]).map((ct) => (
                <option key={ct} value={ct}>
                  {CARGO_TYPE_LABEL[ct]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Кількість</label>
            <input
              type="text"
              placeholder="33 палети / насипом"
              value={cargoQuantity}
              onChange={(e) => setCargoQuantity(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Тоннаж завантаження (т)
            </label>
            <input
              data-field="weightLoadedTons"
              type="number"
              step="0.1"
              value={weightLoadedTons}
              onChange={(e) => {
                setWeightLoadedTons(e.target.value);
                setWeightUnloadedTons(e.target.value);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Тоннаж вивантаження (т)
            </label>
            <input
              type="number"
              step="0.1"
              value={weightUnloadedTons}
              onChange={(e) => setWeightUnloadedTons(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Примітка щодо ваги (при нестачі)
            </label>
            <input
              type="text"
              placeholder="Акт переважування / похибка вагів"
              value={shortageNote}
              onChange={(e) => setShortageNote(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {preview.weightDiff < 0 && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>
              Виявлено нестачу тоннажу:{' '}
              <strong className="tabular-nums">{preview.weightDiff} т</strong> (завантаження{' '}
              {weightLoadedTons} т → вивантаження {weightUnloadedTons} т).
            </span>
          </div>
        )}

        {/* Finance & Expenses */}
        <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Ціна доставки (Фрахт, ₴) *
            </label>
            <input
              data-field="freightAmount"
              type="number"
              placeholder="42000"
              value={freightAmount}
              onChange={(e) => {
                setFreightAmount(e.target.value);
                if (errors.freightAmount) setErrors((p) => ({ ...p, freightAmount: '' }));
              }}
              className={`w-full rounded-lg border px-3 py-2 text-sm font-medium tabular-nums ${
                errors.freightAmount
                  ? 'border-red-500 bg-red-50/40 ring-1 ring-red-400'
                  : 'border-slate-300'
              }`}
            />
            {errors.freightAmount && (
              <p className="text-xs text-red-600 mt-1">{errors.freightAmount}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Форма оплати *
            </label>
            <select
              data-field="paymentForm"
              value={paymentForm}
              onChange={(e) => {
                setPaymentForm(e.target.value as PaymentForm | '');
                if (errors.paymentForm) setErrors((p) => ({ ...p, paymentForm: '' }));
              }}
              className={`w-full rounded-lg border px-3 py-2 text-sm bg-white ${
                errors.paymentForm
                  ? 'border-red-500 bg-red-50/40 ring-1 ring-red-400'
                  : 'border-slate-300'
              }`}
            >
              <option value="">Оберіть...</option>
              <option value="F1">Ф1 — ТОВ з ПДВ ({data.settings.taxRateF1Percent}%)</option>
              <option value="F2">Ф2 — ФОП ({data.settings.taxRateF2Percent}%)</option>
              <option value="F3">Ф3 — Готівка ({data.settings.taxRateF3Percent}%)</option>
            </select>
            {errors.paymentForm && (
              <p className="text-xs text-red-600 mt-1">{errors.paymentForm}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Статус оплати
            </label>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="pending">Очікує оплати (Дебіторка)</option>
              <option value="paid">Оплачено</option>
              <option value="overdue">Прострочено</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">ПММ (сума, ₴)</label>
            <input
              type="number"
              placeholder="11200"
              value={fuelCostUah}
              onChange={(e) => setFuelCostUah(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Літри ДП</label>
            <input
              type="number"
              placeholder="200"
              value={fuelLiters}
              onChange={(e) => setFuelLiters(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">АЗС</label>
            <input
              type="text"
              value={fuelStationName}
              onChange={(e) => setFuelStationName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Інші витрати (₴)
            </label>
            <input
              type="number"
              value={otherExpensesUah}
              onChange={(e) => setOtherExpensesUah(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
            />
          </div>
        </div>

        {/* Live Margin Preview */}
        <div
          className={`rounded-xl border p-4 ${
            preview.netProfit < 0
              ? 'bg-red-50/70 border-red-200'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 uppercase tracking-wide">
              <Calculator className="w-4 h-4 text-blue-700" />
              Попередній розрахунок прибутковості
            </div>
            <div
              className={`text-lg font-bold tabular-nums ${
                preview.netProfit < 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {preview.netProfit >= 0 ? '+' : ''}
              {formatMoney(preview.netProfit)}
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs text-slate-600 tabular-nums">
            <div>
              Фрахт: <strong className="text-slate-900">{formatMoney(preview.freight)}</strong>
            </div>
            <div>
              Податок ({preview.taxRate}%):{' '}
              <strong className="text-slate-900">−{formatMoney(preview.taxUah)}</strong>
            </div>
            <div>
              ПММ: <strong className="text-slate-900">−{formatMoney(preview.fuel)}</strong>
            </div>
            <div>
              ЗП водія:{' '}
              <strong className="text-slate-900">−{formatMoney(preview.salaryUah)}</strong>
            </div>
            <div>
              Відрядні + інше:{' '}
              <strong className="text-slate-900">
                −{formatMoney(preview.perDiemUah + preview.other)}
              </strong>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <span className="text-[11px] text-slate-400 hidden sm:inline">
            Чернетка автозберігається локально
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Скасувати
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 shadow-sm transition-colors"
            >
              Зберегти рейс
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
