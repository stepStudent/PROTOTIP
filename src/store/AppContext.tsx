import React, { createContext, useContext, useEffect, useState } from 'react';
import { INITIAL_SEED } from '../data/seed';
import { calcDriverSalary, getTaxRate } from '../lib/format';
import type {
  AppData,
  AppSettings,
  CargoType,
  Counterparty,
  Driver,
  DriverPayout,
  FinancialTransaction,
  MaintenanceRecord,
  MaintenanceType,
  OrderSource,
  PaymentForm,
  PaymentStatus,
  PayoutType,
  SalaryScheme,
  TransactionCategory,
  TransactionType,
  Trip,
  Vehicle,
  VehicleStatus,
} from '../types/models';

const STORAGE_KEY = 'my_logist_proto_v1';
const AUTH_KEY = 'my_logist_auth_v1';

export interface ToastMessage {
  id: string;
  text: string;
  variant: 'success' | 'error' | 'warning';
}

export interface NewTripInput {
  vehicleId: string;
  driverId: string;
  counterpartyId: string;
  origin: string;
  destination: string;
  startDate: string;
  endDate: string;
  tripDays: number;
  distanceLoadedKm: number;
  distanceEmptyKm: number;
  cargoDescription: string;
  cargoType: CargoType;
  cargoQuantity: string;
  weightLoadedTons: number;
  weightUnloadedTons: number;
  shortageNote: string;
  freightAmount: number;
  paymentForm: PaymentForm;
  paymentStatus: PaymentStatus;
  fuelCostUah: number;
  fuelLiters: number;
  fuelStationName: string;
  otherExpensesUah: number;
  otherExpensesNote: string;
  customSalaryUah?: number;
  customPerDiemUah?: number;
}

interface AppContextValue {
  data: AppData;
  isAuthenticated: boolean;
  toasts: ToastMessage[];
  showToast: (text: string, variant?: ToastMessage['variant']) => void;
  login: (password: string) => boolean;
  demoLogin: () => void;
  logout: () => void;
  addTrip: (input: NewTripInput) => Trip;
  addTripExpense: (
    tripId: string,
    expense: {
      date: string;
      category: TransactionCategory;
      amountUah: number;
      paymentForm: PaymentForm;
      description: string;
      fuelLiters?: number;
      fuelStationName?: string;
    }
  ) => void;
  markTripPaid: (tripId: string) => void;
  updateTripShortageNote: (tripId: string, note: string) => void;
  addTransaction: (tx: {
    date: string;
    type: TransactionType;
    category: TransactionCategory;
    amountUah: number;
    paymentForm: PaymentForm;
    status: 'pending' | 'completed';
    description: string;
    vehicleId: string | null;
    driverId: string | null;
    tripId: string | null;
  }) => void;
  addVehicle: (v: {
    plateNumber: string;
    trailerPlateNumber: string;
    brand: string;
    model: string;
    year: number;
    vin: string;
    currentOdometerKm: number;
    fuelNormPer100Km: number;
    status: VehicleStatus;
    notes: string;
  }) => { ok: boolean; error?: string; vehicle?: Vehicle };
  deleteOrArchiveVehicle: (vehicleId: string) => 'archived' | 'deleted';
  restoreVehicle: (vehicleId: string) => void;
  addMaintenance: (m: {
    vehicleId: string;
    tripId: string | null;
    date: string;
    serviceType: MaintenanceType;
    description: string;
    serviceStationName: string;
    odometerKm: number;
    partsCostUah: number;
    laborCostUah: number;
    paymentForm: PaymentForm;
  }) => void;
  addDriver: (d: {
    fullName: string;
    phone: string;
    address: string;
    defaultVehicleId: string | null;
    salaryScheme: SalaryScheme;
    salaryRate: number;
    perDiemRateUah: number;
    notes: string;
  }) => Driver;
  deleteOrArchiveDriver: (driverId: string) => 'archived' | 'deleted';
  restoreDriver: (driverId: string) => void;
  addPayout: (p: {
    driverId: string;
    tripId: string | null;
    date: string;
    payoutType: PayoutType;
    amountUah: number;
    paymentForm: PaymentForm;
    isPaid: boolean;
    comment: string;
  }) => void;
  markPayoutPaid: (payoutId: string) => void;
  addCounterparty: (c: {
    name: string;
    edrpou: string;
    contactPerson: string;
    phone: string;
    sourceChannel: OrderSource;
    defaultPaymentForm: PaymentForm;
    paymentTermsDays: number;
  }) => Counterparty;
  updateSettings: (patch: Partial<AppSettings>) => void;
  downloadBackup: () => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadInitialData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      if (parsed && Array.isArray(parsed.trips) && Array.isArray(parsed.vehicles)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_SEED;
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<AppData>(loadInitialData);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AUTH_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage errors
    }
  }, [data]);

  const showToast = (text: string, variant: ToastMessage['variant'] = 'success') => {
    const id = uid('toast');
    setToasts((prev) => [...prev, { id, text, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const login = (password: string): boolean => {
    if (password.trim() === data.settings.ownerPassword) {
      setIsAuthenticated(true);
      localStorage.setItem(AUTH_KEY, 'true');
      showToast('Вхід виконано успішно');
      return true;
    }
    return false;
  };

  const demoLogin = () => {
    setIsAuthenticated(true);
    localStorage.setItem(AUTH_KEY, 'true');
    showToast('Демо-режим активовано');
  };

  const logout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem(AUTH_KEY);
  };

  const addTrip = (input: NewTripInput): Trip => {
    const driver = data.drivers.find((d) => d.id === input.driverId);
    const totalKm = input.distanceLoadedKm + input.distanceEmptyKm;
    const taxRatePercent = getTaxRate(input.paymentForm, data.settings);
    const taxUah = Math.round((input.freightAmount * taxRatePercent) / 100);
    const salaryUah =
      input.customSalaryUah !== undefined
        ? input.customSalaryUah
        : calcDriverSalary(driver, input.freightAmount, totalKm);
    const perDiemUah =
      input.customPerDiemUah !== undefined
        ? input.customPerDiemUah
        : input.tripDays * (driver?.perDiemRateUah ?? data.settings.defaultPerDiemUah);

    const totalExpensesUah =
      input.fuelCostUah + salaryUah + perDiemUah + input.otherExpensesUah;
    const netProfitUah = input.freightAmount - taxUah - totalExpensesUah;
    const weightDiffTons = Number(
      (input.weightUnloadedTons - input.weightLoadedTons).toFixed(2)
    );

    const nextSeq = 143 + data.trips.length;
    const tripId = uid('trp');
    const tripNumber = `TR-2026-0${nextSeq}`;

    const newTrip: Trip = {
      id: tripId,
      tripNumber,
      vehicleId: input.vehicleId,
      driverId: input.driverId,
      counterpartyId: input.counterpartyId,
      origin: input.origin.trim(),
      destination: input.destination.trim(),
      startDate: input.startDate,
      endDate: input.endDate || input.startDate,
      tripDays: input.tripDays,
      distanceLoadedKm: input.distanceLoadedKm,
      distanceEmptyKm: input.distanceEmptyKm,
      cargoDescription: input.cargoDescription.trim(),
      cargoType: input.cargoType,
      cargoQuantity: input.cargoQuantity.trim() || null,
      weightLoadedTons: input.weightLoadedTons,
      weightUnloadedTons: input.weightUnloadedTons,
      weightDiffTons,
      shortageNote: input.shortageNote.trim() || null,
      freightAmount: input.freightAmount,
      paymentForm: input.paymentForm,
      taxRatePercent,
      status: 'completed',
      paymentStatus: input.paymentStatus,
      paymentDueDate: input.endDate || input.startDate,
      paidAt: input.paymentStatus === 'paid' ? input.endDate || input.startDate : null,
      totalExpensesUah,
      netProfitUah,
    };

    const newTxs: FinancialTransaction[] = [];
    const newPayouts: DriverPayout[] = [];

    // Freight income transaction
    newTxs.push({
      id: uid('tx'),
      date: input.endDate || input.startDate,
      type: 'income',
      category: 'freight',
      amountUah: input.freightAmount,
      paymentForm: input.paymentForm,
      status: input.paymentStatus === 'paid' ? 'completed' : 'pending',
      description: `Фрахт ${tripNumber}: ${input.origin} → ${input.destination}`,
      tripId,
      vehicleId: input.vehicleId,
      driverId: input.driverId,
      counterpartyId: input.counterpartyId,
      fuelLiters: null,
      fuelPricePerLiter: null,
      fuelStationName: null,
      maintenanceRecordId: null,
      driverPayoutId: null,
    });

    // Fuel expense
    if (input.fuelCostUah > 0) {
      newTxs.push({
        id: uid('tx'),
        date: input.startDate,
        type: 'expense',
        category: 'fuel',
        amountUah: input.fuelCostUah,
        paymentForm: input.paymentForm === 'F1' ? 'F1' : 'F3',
        status: 'completed',
        description: `Заправка ДП${input.fuelLiters ? ` ${input.fuelLiters} л` : ''}${input.fuelStationName ? ` (${input.fuelStationName})` : ''} · ${tripNumber}`,
        tripId,
        vehicleId: input.vehicleId,
        driverId: input.driverId,
        counterpartyId: null,
        fuelLiters: input.fuelLiters || null,
        fuelPricePerLiter:
          input.fuelLiters > 0
            ? Number((input.fuelCostUah / input.fuelLiters).toFixed(2))
            : null,
        fuelStationName: input.fuelStationName || null,
        maintenanceRecordId: null,
        driverPayoutId: null,
      });
    }

    // Other trip expenses
    if (input.otherExpensesUah > 0) {
      newTxs.push({
        id: uid('tx'),
        date: input.endDate || input.startDate,
        type: 'expense',
        category: 'other',
        amountUah: input.otherExpensesUah,
        paymentForm: 'F3',
        status: 'completed',
        description: input.otherExpensesNote.trim() || `Інші витрати рейсу ${tripNumber}`,
        tripId,
        vehicleId: input.vehicleId,
        driverId: input.driverId,
        counterpartyId: null,
        fuelLiters: null,
        fuelPricePerLiter: null,
        fuelStationName: null,
        maintenanceRecordId: null,
        driverPayoutId: null,
      });
    }

    // Driver salary accrual
    if (salaryUah > 0) {
      newPayouts.push({
        id: uid('pay'),
        driverId: input.driverId,
        tripId,
        date: input.endDate || input.startDate,
        payoutType: 'salary',
        amountUah: salaryUah,
        paymentForm: 'F3',
        isPaid: false,
        comment: `Зарплата за рейс ${tripNumber}`,
      });
    }

    // Driver per diem (paid upfront on trip start)
    if (perDiemUah > 0) {
      const perDiemId = uid('pay');
      newPayouts.push({
        id: perDiemId,
        driverId: input.driverId,
        tripId,
        date: input.startDate,
        payoutType: 'per_diem',
        amountUah: perDiemUah,
        paymentForm: 'F3',
        isPaid: true,
        comment: `Відрядні: ${input.tripDays} дн. (${tripNumber})`,
      });
      newTxs.push({
        id: uid('tx'),
        date: input.startDate,
        type: 'expense',
        category: 'per_diem',
        amountUah: perDiemUah,
        paymentForm: 'F3',
        status: 'completed',
        description: `Відрядні ${driver?.fullName ?? ''} (${tripNumber})`,
        tripId,
        vehicleId: input.vehicleId,
        driverId: input.driverId,
        counterpartyId: null,
        fuelLiters: null,
        fuelPricePerLiter: null,
        fuelStationName: null,
        maintenanceRecordId: null,
        driverPayoutId: perDiemId,
      });
    }

    setData((prev) => ({
      ...prev,
      trips: [newTrip, ...prev.trips],
      vehicles: prev.vehicles.map((v) =>
        v.id === input.vehicleId
          ? { ...v, currentOdometerKm: v.currentOdometerKm + totalKm }
          : v
      ),
      transactions: [...newTxs, ...prev.transactions],
      payouts: [...newPayouts, ...prev.payouts],
    }));

    showToast(`Рейс ${tripNumber} успішно збережено`);
    return newTrip;
  };

  const addTripExpense: AppContextValue['addTripExpense'] = (tripId, expense) => {
    const trip = data.trips.find((t) => t.id === tripId);
    if (!trip) return;

    let maintenanceRecordId: string | null = null;
    let newMaintenance: MaintenanceRecord | null = null;

    if (expense.category === 'repair') {
      maintenanceRecordId = uid('mnt');
      const vehicle = data.vehicles.find((v) => v.id === trip.vehicleId);
      newMaintenance = {
        id: maintenanceRecordId,
        vehicleId: trip.vehicleId,
        tripId,
        date: expense.date,
        serviceType: 'repair',
        description: expense.description,
        serviceStationName: 'Ремонт у дорозі',
        odometerKm: vehicle?.currentOdometerKm ?? 0,
        partsCostUah: Math.round(expense.amountUah * 0.6),
        laborCostUah: Math.round(expense.amountUah * 0.4),
        totalCostUah: expense.amountUah,
        paymentForm: expense.paymentForm,
      };
    }

    const tx: FinancialTransaction = {
      id: uid('tx'),
      date: expense.date,
      type: 'expense',
      category: expense.category,
      amountUah: expense.amountUah,
      paymentForm: expense.paymentForm,
      status: 'completed',
      description: expense.description,
      tripId,
      vehicleId: trip.vehicleId,
      driverId: trip.driverId,
      counterpartyId: null,
      fuelLiters: expense.fuelLiters ?? null,
      fuelPricePerLiter:
        expense.fuelLiters && expense.fuelLiters > 0
          ? Number((expense.amountUah / expense.fuelLiters).toFixed(2))
          : null,
      fuelStationName: expense.fuelStationName ?? null,
      maintenanceRecordId,
      driverPayoutId: null,
    };

    setData((prev) => ({
      ...prev,
      trips: prev.trips.map((t) =>
        t.id === tripId
          ? {
              ...t,
              totalExpensesUah: t.totalExpensesUah + expense.amountUah,
              netProfitUah: t.netProfitUah - expense.amountUah,
            }
          : t
      ),
      transactions: [tx, ...prev.transactions],
      maintenance: newMaintenance ? [newMaintenance, ...prev.maintenance] : prev.maintenance,
    }));

    showToast('Витрату додано до рейсу та фінансів');
  };

  const markTripPaid = (tripId: string) => {
    const today = new Date().toISOString().slice(0, 10);
    setData((prev) => ({
      ...prev,
      trips: prev.trips.map((t) =>
        t.id === tripId ? { ...t, paymentStatus: 'paid', paidAt: today } : t
      ),
      transactions: prev.transactions.map((tx) =>
        tx.tripId === tripId && tx.category === 'freight'
          ? { ...tx, status: 'completed', date: today }
          : tx
      ),
    }));
    showToast('Оплату підтверджено · перенесено у фактичні надходження');
  };

  const updateTripShortageNote = (tripId: string, note: string) => {
    setData((prev) => ({
      ...prev,
      trips: prev.trips.map((t) =>
        t.id === tripId ? { ...t, shortageNote: note.trim() || null } : t
      ),
    }));
    showToast('Примітку щодо нестачі збережено');
  };

  const addTransaction: AppContextValue['addTransaction'] = (txInput) => {
    const tx: FinancialTransaction = {
      id: uid('tx'),
      ...txInput,
      counterpartyId: null,
      fuelLiters: null,
      fuelPricePerLiter: null,
      fuelStationName: null,
      maintenanceRecordId: null,
      driverPayoutId: null,
    };
    setData((prev) => ({
      ...prev,
      transactions: [tx, ...prev.transactions],
    }));
    showToast('Фінансову операцію збережено');
  };

  const addVehicle: AppContextValue['addVehicle'] = (v) => {
    const plate = v.plateNumber.trim().toUpperCase();
    const vin = v.vin.trim().toUpperCase();

    if (data.vehicles.some((item) => item.plateNumber.toUpperCase() === plate)) {
      return { ok: false, error: `ТЗ із номером ${plate} вже існує в базі` };
    }
    if (vin.length !== 17) {
      return { ok: false, error: 'VIN-код має складатися рівно з 17 символів' };
    }
    if (data.vehicles.some((item) => item.vin.toUpperCase() === vin)) {
      return { ok: false, error: 'ТЗ із таким VIN-кодом вже зареєстровано' };
    }

    const vehicle: Vehicle = {
      id: uid('veh'),
      plateNumber: plate,
      trailerPlateNumber: v.trailerPlateNumber.trim().toUpperCase() || null,
      brand: v.brand.trim(),
      model: v.model.trim(),
      year: v.year,
      vin,
      currentOdometerKm: v.currentOdometerKm,
      fuelNormPer100Km: v.fuelNormPer100Km,
      status: v.status,
      notes: v.notes.trim() || null,
      isArchived: false,
    };

    setData((prev) => ({
      ...prev,
      vehicles: [vehicle, ...prev.vehicles],
    }));
    showToast(`Тягач ${vehicle.brand} ${vehicle.plateNumber} додано`);
    return { ok: true, vehicle };
  };

  const deleteOrArchiveVehicle = (vehicleId: string): 'archived' | 'deleted' => {
    const vehicle = data.vehicles.find((v) => v.id === vehicleId);
    const hasHistory =
      data.trips.some((t) => t.vehicleId === vehicleId) ||
      data.maintenance.some((m) => m.vehicleId === vehicleId) ||
      data.transactions.some((tx) => tx.vehicleId === vehicleId);

    if (hasHistory) {
      setData((prev) => ({
        ...prev,
        vehicles: prev.vehicles.map((v) =>
          v.id === vehicleId ? { ...v, isArchived: true } : v
        ),
      }));
      showToast(
        `ТЗ ${vehicle?.plateNumber ?? ''} переведено в архів (історію рейсів збережено)`,
        'warning'
      );
      return 'archived';
    }

    setData((prev) => ({
      ...prev,
      vehicles: prev.vehicles.filter((v) => v.id !== vehicleId),
    }));
    showToast(`ТЗ ${vehicle?.plateNumber ?? ''} видалено`);
    return 'deleted';
  };

  const restoreVehicle = (vehicleId: string) => {
    const vehicle = data.vehicles.find((v) => v.id === vehicleId);
    setData((prev) => ({
      ...prev,
      vehicles: prev.vehicles.map((v) =>
        v.id === vehicleId ? { ...v, isArchived: false } : v
      ),
    }));
    showToast(`ТЗ ${vehicle?.plateNumber ?? ''} відновлено з архіву`);
  };

  const addMaintenance: AppContextValue['addMaintenance'] = (m) => {
    const totalCostUah = m.partsCostUah + m.laborCostUah;
    const recId = uid('mnt');
    const vehicle = data.vehicles.find((v) => v.id === m.vehicleId);
    const record: MaintenanceRecord = {
      id: recId,
      vehicleId: m.vehicleId,
      tripId: m.tripId,
      date: m.date,
      serviceType: m.serviceType,
      description: m.description.trim(),
      serviceStationName: m.serviceStationName.trim() || null,
      odometerKm: m.odometerKm,
      partsCostUah: m.partsCostUah,
      laborCostUah: m.laborCostUah,
      totalCostUah,
      paymentForm: m.paymentForm,
    };

    const tx: FinancialTransaction = {
      id: uid('tx'),
      date: m.date,
      type: 'expense',
      category: 'repair',
      amountUah: totalCostUah,
      paymentForm: m.paymentForm,
      status: 'completed',
      description: `${record.description} (${vehicle?.plateNumber ?? ''})`,
      tripId: m.tripId,
      vehicleId: m.vehicleId,
      driverId: null,
      counterpartyId: null,
      fuelLiters: null,
      fuelPricePerLiter: null,
      fuelStationName: null,
      maintenanceRecordId: recId,
      driverPayoutId: null,
    };

    setData((prev) => ({
      ...prev,
      maintenance: [record, ...prev.maintenance],
      transactions: [tx, ...prev.transactions],
      vehicles: prev.vehicles.map((v) =>
        v.id === m.vehicleId && m.odometerKm > v.currentOdometerKm
          ? { ...v, currentOdometerKm: m.odometerKm }
          : v
      ),
    }));
    showToast('Ремонт збережено та відображено у «Фінансах»');
  };

  const addDriver: AppContextValue['addDriver'] = (d) => {
    const driver: Driver = {
      id: uid('drv'),
      fullName: d.fullName.trim(),
      phone: d.phone.trim(),
      address: d.address.trim() || null,
      defaultVehicleId: d.defaultVehicleId || null,
      salaryScheme: d.salaryScheme,
      salaryRate: d.salaryRate,
      perDiemRateUah: d.perDiemRateUah,
      status: 'available',
      notes: d.notes.trim() || null,
      isArchived: false,
    };
    setData((prev) => ({
      ...prev,
      drivers: [driver, ...prev.drivers],
    }));
    showToast(`Водія ${driver.fullName} додано`);
    return driver;
  };

  const deleteOrArchiveDriver = (driverId: string): 'archived' | 'deleted' => {
    const driver = data.drivers.find((d) => d.id === driverId);
    const hasHistory =
      data.trips.some((t) => t.driverId === driverId) ||
      data.payouts.some((p) => p.driverId === driverId);

    if (hasHistory) {
      setData((prev) => ({
        ...prev,
        drivers: prev.drivers.map((d) =>
          d.id === driverId ? { ...d, isArchived: true } : d
        ),
      }));
      showToast(
        `Водія ${driver?.fullName ?? ''} переведено в архів (історію ЗП і рейсів збережено)`,
        'warning'
      );
      return 'archived';
    }

    setData((prev) => ({
      ...prev,
      drivers: prev.drivers.filter((d) => d.id !== driverId),
    }));
    showToast(`Водія ${driver?.fullName ?? ''} видалено`);
    return 'deleted';
  };

  const restoreDriver = (driverId: string) => {
    const driver = data.drivers.find((d) => d.id === driverId);
    setData((prev) => ({
      ...prev,
      drivers: prev.drivers.map((d) =>
        d.id === driverId ? { ...d, isArchived: false } : d
      ),
    }));
    showToast(`Водія ${driver?.fullName ?? ''} відновлено з архіву`);
  };

  const addPayout: AppContextValue['addPayout'] = (p) => {
    const payoutId = uid('pay');
    const driver = data.drivers.find((d) => d.id === p.driverId);
    const payout: DriverPayout = {
      id: payoutId,
      driverId: p.driverId,
      tripId: p.tripId,
      date: p.date,
      payoutType: p.payoutType,
      amountUah: p.amountUah,
      paymentForm: p.paymentForm,
      isPaid: p.isPaid,
      comment: p.comment.trim() || null,
    };

    const newTxs: FinancialTransaction[] = [];
    if (p.isPaid && p.payoutType !== 'deduction') {
      const cat: TransactionCategory =
        p.payoutType === 'bonus'
          ? 'bonus'
          : p.payoutType === 'per_diem'
            ? 'per_diem'
            : 'salary';
      newTxs.push({
        id: uid('tx'),
        date: p.date,
        type: 'expense',
        category: cat,
        amountUah: p.amountUah,
        paymentForm: p.paymentForm,
        status: 'completed',
        description: `${p.comment.trim() || 'Виплата водію'} · ${driver?.fullName ?? ''}`,
        tripId: p.tripId,
        vehicleId: driver?.defaultVehicleId ?? null,
        driverId: p.driverId,
        counterpartyId: null,
        fuelLiters: null,
        fuelPricePerLiter: null,
        fuelStationName: null,
        maintenanceRecordId: null,
        driverPayoutId: payoutId,
      });
    }

    setData((prev) => ({
      ...prev,
      payouts: [payout, ...prev.payouts],
      transactions: [...newTxs, ...prev.transactions],
    }));
    showToast('Нарахування водію збережено');
  };

  const markPayoutPaid = (payoutId: string) => {
    const payout = data.payouts.find((p) => p.id === payoutId);
    if (!payout || payout.isPaid) return;
    const driver = data.drivers.find((d) => d.id === payout.driverId);
    const today = new Date().toISOString().slice(0, 10);

    const cat: TransactionCategory =
      payout.payoutType === 'bonus'
        ? 'bonus'
        : payout.payoutType === 'per_diem'
          ? 'per_diem'
          : 'salary';

    const tx: FinancialTransaction = {
      id: uid('tx'),
      date: today,
      type: 'expense',
      category: cat,
      amountUah: payout.amountUah,
      paymentForm: payout.paymentForm,
      status: 'completed',
      description: `Виплата ${driver?.fullName ?? ''}: ${payout.comment ?? ''}`,
      tripId: payout.tripId,
      vehicleId: driver?.defaultVehicleId ?? null,
      driverId: payout.driverId,
      counterpartyId: null,
      fuelLiters: null,
      fuelPricePerLiter: null,
      fuelStationName: null,
      maintenanceRecordId: null,
      driverPayoutId: payout.id,
    };

    setData((prev) => ({
      ...prev,
      payouts: prev.payouts.map((p) => (p.id === payoutId ? { ...p, isPaid: true } : p)),
      transactions: [tx, ...prev.transactions],
    }));
    showToast('Виплату проведено та зафіксовано у «Фінансах»');
  };

  const addCounterparty: AppContextValue['addCounterparty'] = (c) => {
    const cp: Counterparty = {
      id: uid('cnt'),
      name: c.name.trim(),
      edrpou: c.edrpou.trim() || null,
      contactPerson: c.contactPerson.trim() || null,
      phone: c.phone.trim() || null,
      sourceChannel: c.sourceChannel,
      defaultPaymentForm: c.defaultPaymentForm,
      paymentTermsDays: c.paymentTermsDays,
      isArchived: false,
    };
    setData((prev) => ({
      ...prev,
      counterparties: [cp, ...prev.counterparties],
    }));
    showToast(`Замовника «${cp.name}» додано`);
    return cp;
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
    showToast('Налаштування збережено');
  };

  const downloadBackup = () => {
    const now = new Date().toISOString();
    const payload = {
      exportedAt: now,
      app: 'My-LOGIST Prototype',
      data: { ...data, settings: { ...data.settings, lastBackupAt: now } },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-logist-backup-${now.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);

    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, lastBackupAt: now },
    }));
    showToast('Резервну копію БД (JSON) завантажено');
  };

  const resetDemoData = () => {
    setData(INITIAL_SEED);
    showToast('Демо-дані відновлено до початкового стану', 'warning');
  };

  return (
    <AppContext.Provider
      value={{
        data,
        isAuthenticated,
        toasts,
        showToast,
        login,
        demoLogin,
        logout,
        addTrip,
        addTripExpense,
        markTripPaid,
        updateTripShortageNote,
        addTransaction,
        addVehicle,
        deleteOrArchiveVehicle,
        restoreVehicle,
        addMaintenance,
        addDriver,
        deleteOrArchiveDriver,
        restoreDriver,
        addPayout,
        markPayoutPaid,
        addCounterparty,
        updateSettings,
        downloadBackup,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
