export interface ConfigItem {
  id: string;
  label: string;
  desc: string;
  img: string;
}

export type BookingStatus = 'Pending' | 'Completed' | 'Cancelled';

export interface Booking {
  id: string;
  customerName: string;
  location: string;
  dateTime: string; // ISO string representing Start Date & Time
  endTime: string;  // ISO string representing End Date & Time
  duration: number; // Duration in hours
  bagiOptionId: string; // Reference to ConfigItem.id
  addonIds: string[];   // Array of ConfigItem.id for extras like Jhummar
  phone1: string;
  phone2: string;
  totalPayment: number;
  advancePayment: number;
  balance: number;
  status: BookingStatus;
  createdAt: string;
}
