export interface User {
  id: number;
  username: string;
  email: string;
  phone?: string;
  role: 'user' | 'admin' | 'manager';
}

export interface Room {
  id: number;
  name: string;
  detail: string;
  price: number;
  max_guests: number;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: number;
  room_id: number;
  user_id: number;
  guest_name: string;
  guest_phone: string;
  guest_id_card: string;
  check_in_date: string;
  check_out_date: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  created_at: string;
  updated_at: string;
  room?: Room;
  room_name?: string;
  user?: User;
  username?: string;
}

export interface Payment {
  id: number;
  booking_id: number;
  amount: number;
  qr_code?: string;
  slip_image?: string;
  status: 'pending' | 'completed' | 'failed';
  created_at: string;
  updated_at: string;
  booking?: Booking;
}

export interface Expense {
  id: number;
  title: string;
  amount: number;
  receipt_image?: string;
  tax_invoice_number?: string;
  created_by: number;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: number;
  user_id: number;
  booking_id: number;
  room_number: string;
  guest_phone: string;
  message: string;
  status: 'pending' | 'read' | 'resolved';
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  success: boolean;
  token: string;
  user: User;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  [key: string]: any;
}
