import React from 'react';
import {
  PAYMENT_FORM_SHORT,
  PAYMENT_STATUS_LABEL,
  VEHICLE_STATUS_LABEL,
} from '../../lib/format';
import type { PaymentForm, PaymentStatus, VehicleStatus } from '../../types/models';

export const PaymentFormBadge: React.FC<{ form: PaymentForm }> = ({ form }) => {
  const styles: Record<PaymentForm, string> = {
    F1: 'bg-blue-50 text-blue-700 border-blue-200',
    F2: 'bg-purple-50 text-purple-700 border-purple-200',
    F3: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-md border ${styles[form]}`}
    >
      {PAYMENT_FORM_SHORT[form]}
    </span>
  );
};

export const PaymentStatusBadge: React.FC<{ status: PaymentStatus }> = ({ status }) => {
  const styles: Record<PaymentStatus, string> = {
    paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    overdue: 'bg-red-50 text-red-700 border-red-200',
  };
  const dot: Record<PaymentStatus, string> = {
    paid: 'bg-emerald-500',
    pending: 'bg-amber-500',
    overdue: 'bg-red-500',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium rounded-full border ${styles[status]}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dot[status]}`} />
      {PAYMENT_STATUS_LABEL[status]}
    </span>
  );
};

export const VehicleStatusBadge: React.FC<{ status: VehicleStatus }> = ({ status }) => {
  const styles: Record<VehicleStatus, string> = {
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    in_trip: 'bg-blue-50 text-blue-700 border-blue-200',
    maintenance: 'bg-amber-50 text-amber-700 border-amber-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-full border ${styles[status]}`}
    >
      {VEHICLE_STATUS_LABEL[status]}
    </span>
  );
};
