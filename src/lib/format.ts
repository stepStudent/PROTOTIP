import type {
  CargoType,
  Driver,
  MaintenanceType,
  OrderSource,
  PaymentForm,
  PaymentStatus,
  PayoutType,
  SalaryScheme,
  TransactionCategory,
  TripStatus,
  VehicleStatus,
  AppSettings,
} from '../types/models';

export function formatMoney(amount: number): string {
  const formatted = new Intl.NumberFormat('uk-UA', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `${formatted} ₴`;
}

export function formatNumber(num: number, decimals = 0): string {
  return new Intl.NumberFormat('uk-UA', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

export function formatDate(isoDate: string | null): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.slice(0, 10).split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}.${m}.${y}`;
}

export function getTaxRate(form: PaymentForm, settings: AppSettings): number {
  if (form === 'F1') return settings.taxRateF1Percent;
  if (form === 'F2') return settings.taxRateF2Percent;
  return settings.taxRateF3Percent;
}

export function calcDriverSalary(
  driver: Driver | undefined,
  freightAmount: number,
  totalKm: number
): number {
  if (!driver) return 0;
  if (driver.salaryScheme === 'percent_freight') {
    return Math.round((freightAmount * driver.salaryRate) / 100);
  }
  if (driver.salaryScheme === 'per_km') {
    return Math.round(totalKm * driver.salaryRate);
  }
  return Math.round(driver.salaryRate);
}

export const PAYMENT_FORM_LABEL: Record<PaymentForm, string> = {
  F1: 'Ф1 (ТОВ ПДВ)',
  F2: 'Ф2 (ФОП)',
  F3: 'Ф3 (Готівка)',
};

export const PAYMENT_FORM_SHORT: Record<PaymentForm, string> = {
  F1: 'Ф1',
  F2: 'Ф2',
  F3: 'Ф3',
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  paid: 'Оплачено',
  pending: 'Очікує оплати',
  overdue: 'Прострочено',
};

export const TRIP_STATUS_LABEL: Record<TripStatus, string> = {
  planned: 'Заплановано',
  in_progress: 'У рейсі',
  completed: 'Завершено',
  cancelled: 'Скасовано',
};

export const VEHICLE_STATUS_LABEL: Record<VehicleStatus, string> = {
  active: 'Вільний',
  in_trip: 'У рейсі',
  maintenance: 'На СТО',
};

export const SALARY_SCHEME_LABEL: Record<SalaryScheme, string> = {
  percent_freight: '% від фрахту',
  per_km: 'грн / км',
  fixed_trip: 'Фікс за рейс',
};

export const CARGO_TYPE_LABEL: Record<CargoType, string> = {
  standard: 'Тент / Стандарт',
  bulk: 'Сипучий / Зерно',
  refrigerated: 'Рефрижератор',
  adr: 'ADR (Небезпечний)',
  oversized: 'Негабарит',
  palletized: 'Палети',
};

export const CATEGORY_LABEL: Record<TransactionCategory, string> = {
  freight: 'Фрахт',
  fuel: 'ПММ (Пальне)',
  salary: 'ЗП водію',
  per_diem: 'Відрядні',
  bonus: 'Премія',
  repair: 'Ремонт / СТО',
  parking: 'Стоянка',
  toll: 'Платні дороги',
  other: 'Інше',
};

export const MAINTENANCE_TYPE_LABEL: Record<MaintenanceType, string> = {
  planned_to: 'Планове ТО',
  repair: 'Ремонт',
  parts_purchase: 'Запчастини',
  tires: 'Шиномонтаж / Шини',
};

export const PAYOUT_TYPE_LABEL: Record<PayoutType, string> = {
  salary: 'Зарплата за рейс',
  per_diem: 'Відрядні (добові)',
  bonus: 'Премія',
  advance: 'Аванс',
  deduction: 'Утримання',
};

export const SOURCE_LABEL: Record<OrderSource, string> = {
  direct: 'Прямий клієнт',
  lardi: 'Lardi-Trans',
  della: 'Della',
  forwarder: 'Експедитор',
  other: 'Інше',
};
