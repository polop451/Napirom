import { useState, useEffect } from 'react';
import api from '../api';
import { User, Room, Booking, Payment, Expense, Notification } from '../types';

interface AdminDashboardProps {
  user: User;
  onLogout: () => void;
}

function AdminDashboard({ user, onLogout }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState('rooms');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [availableRooms, setAvailableRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'room' | 'expense' | 'booking' | 'qr'>('room');
  const [loading, setLoading] = useState(false);
  const [qrCode, setQrCode] = useState('');
  const [qrAmount, setQrAmount] = useState(0);
  const [qrPromptPay, setQrPromptPay] = useState('');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  // Room form state
  const [roomForm, setRoomForm] = useState({
    name: '',
    detail: '',
    price: '',
    max_guests: ''
  });

  // Booking form state
  const [bookingForm, setBookingForm] = useState({
    room_id: '',
    guest_name: '',
    guest_phone: '',
    guest_id_card: '',
    check_in_date: '',
    check_out_date: ''
  });

  // Expense form state
  const [expenseForm, setExpenseForm] = useState({
    title: '',
    amount: '',
    tax_invoice_number: ''
  });

  useEffect(() => {
    if (activeTab === 'rooms') loadRooms();
    else if (activeTab === 'available') loadAvailableRooms();
    else if (activeTab === 'bookings') loadBookings();
    else if (activeTab === 'payments') loadPayments();
    else if (activeTab === 'expenses') loadExpenses();
    else if (activeTab === 'notifications') loadNotifications();
  }, [activeTab]);

  const loadAvailableRooms = async () => {
    try {
      const response = await api.get('/rooms/available/today');
      setAvailableRooms(response.data.rooms || []);
    } catch (error) {
      console.error('Error loading available rooms:', error);
    }
  };

  const loadRooms = async () => {
    try {
      const response = await api.get('/rooms');
      setRooms(response.data.rooms || []);
    } catch (error) {
      console.error('Error loading rooms:', error);
    }
  };

  const loadBookings = async () => {
    try {
      const response = await api.get('/bookings');
      setBookings(response.data.bookings || []);
    } catch (error) {
      console.error('Error loading bookings:', error);
    }
  };

  const loadPayments = async () => {
    try {
      const response = await api.get('/payments');
      setPayments(response.data.payments || response.data.data || []);
    } catch (error) {
      console.error('Error loading payments:', error);
    }
  };

  const loadExpenses = async () => {
    try {
      const response = await api.get('/expenses');
      setExpenses(response.data.expenses || []);
    } catch (error) {
      console.error('Error loading expenses:', error);
    }
  };

  const loadNotifications = async () => {
    try {
      const response = await api.get('/notifications');
      setNotifications(response.data.notifications || []);
    } catch (error) {
      console.error('Error loading notifications:', error);
    }
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/rooms', {
        ...roomForm,
        price: parseFloat(roomForm.price),
        max_guests: parseInt(roomForm.max_guests)
      });
      setShowModal(false);
      setRoomForm({ name: '', detail: '', price: '', max_guests: '' });
      loadRooms();
      alert('เพิ่มห้องสำเร็จ!');
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    } finally {
      setLoading(false);
    }
  };

  const handleAddBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/bookings', {
        ...bookingForm,
        room_id: parseInt(bookingForm.room_id),
        user_id: user.id,
        status: 'confirmed'
      });
      setShowModal(false);
      setBookingForm({
        room_id: '',
        guest_name: '',
        guest_phone: '',
        guest_id_card: '',
        check_in_date: '',
        check_out_date: ''
      });
      await loadBookings();
      setActiveTab('bookings'); // Switch to bookings tab to see the result
      alert('จองห้องสำเร็จ! ✅');
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateQR = async (booking: Booking) => {
    setLoading(true);
    try {
      const roomPrice = rooms.find(r => r.id === booking.room_id)?.price || 1000;
      const checkIn = new Date(booking.check_in_date);
      const checkOut = new Date(booking.check_out_date);
      const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
      const amount = roomPrice * nights;

      const response = await api.post('/settings/qrcode', { amount });
      setQrCode(response.data.qrCode);
      setQrAmount(response.data.amount);
      setQrPromptPay(response.data.promptpay);
      setSelectedBooking(booking);
      setModalType('qr');
      setShowModal(true);
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาดในการสร้าง QR Code');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadSlip = async (bookingId: number, file: File) => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('slip', file);
      formData.append('booking_id', bookingId.toString());
      
      await api.post('/settings/upload-slip', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      alert('อัพโหลดสลิปสำเร็จ! ✅');
      loadPayments();
      setShowModal(false);
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาดในการอัพโหลดสลิป');
    } finally {
      setLoading(false);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/expenses', {
        ...expenseForm,
        amount: parseFloat(expenseForm.amount)
      });
      setShowModal(false);
      setExpenseForm({ title: '', amount: '', tax_invoice_number: '' });
      loadExpenses();
      alert('เพิ่มรายจ่ายสำเร็จ!');
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async (id: number) => {
    if (!confirm('ต้องการยกเลิกการจองนี้?')) return;
    
    try {
      await api.patch(`/bookings/${id}/cancel`);
      loadBookings();
      alert('ยกเลิกการจองสำเร็จ!');
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    }
  };

  const handleDeleteRoom = async (id: number) => {
    if (!confirm('ต้องการลบห้องนี้?')) return;
    
    try {
      await api.delete(`/rooms/${id}`);
      loadRooms();
      alert('ลบห้องสำเร็จ!');
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    }
  };

  const handleMarkAsRead = async (id: number) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      loadNotifications();
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    }
  };

  return (
    <div>
      <nav>
        <div className="container">
          <h1>ระบบจัดการโรงแรม - Admin</h1>
          <div>
            <span style={{ marginRight: '20px' }}>สวัสดี, {user.username}</span>
            <button className="btn btn-danger" onClick={onLogout}>
              ออกจากระบบ
            </button>
          </div>
        </div>
      </nav>

      <div className="container">
        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
          <button
            className={`btn ${activeTab === 'rooms' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('rooms')}
          >
            🏨 จัดการห้องพัก
          </button>
          <button
            className={`btn ${activeTab === 'available' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('available')}
          >
            ✅ ห้องว่างวันนี้
          </button>
          <button
            className={`btn ${activeTab === 'bookings' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('bookings')}
          >
            📅 การจองทั้งหมด
          </button>
          <button
            className={`btn ${activeTab === 'payments' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('payments')}
          >
            💳 ชำระเงิน
          </button>
          <button
            className={`btn ${activeTab === 'expenses' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('expenses')}
          >
            💰 รายจ่าย
          </button>
          <button
            className={`btn ${activeTab === 'notifications' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('notifications')}
          >
            🔔 การแจ้งเตือน
            {notifications.filter(n => n.status === 'pending').length > 0 && (
              <span style={{ 
                marginLeft: '5px', 
                backgroundColor: '#f44336', 
                color: 'white', 
                borderRadius: '10px', 
                padding: '2px 8px',
                fontSize: '12px'
              }}>
                {notifications.filter(n => n.status === 'pending').length}
              </span>
            )}
          </button>
        </div>

        {/* Rooms Tab */}
        {activeTab === 'rooms' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2>จัดการห้องพัก</h2>
              <button className="btn btn-primary" onClick={() => { setModalType('room'); setShowModal(true); }}>
                + เพิ่มห้องใหม่
              </button>
            </div>

            <div className="grid">
              {rooms.map((room) => (
                <div key={room.id} className="card">
                  <h3>{room.name}</h3>
                  <p style={{ color: '#666', margin: '10px 0' }}>{room.detail}</p>
                  <p><strong>ราคา:</strong> ฿{room.price}/คืน</p>
                  <p><strong>จำนวนผู้เข้าพักสูงสุด:</strong> {room.max_guests} คน</p>
                  <div style={{ marginTop: '15px', display: 'flex', gap: '10px' }}>
                    <button className="btn btn-danger" onClick={() => handleDeleteRoom(room.id)}>
                      ลบ
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {showModal && modalType === 'room' && (
              <div className="modal-overlay" onClick={() => setShowModal(false)}>
                <div className="modal" onClick={(e) => e.stopPropagation()}>
                  <h2>เพิ่มห้องใหม่</h2>
                  <form onSubmit={handleAddRoom}>
                    <div className="form-group">
                      <label>ชื่อห้อง</label>
                      <input
                        type="text"
                        value={roomForm.name}
                        onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>รายละเอียด</label>
                      <textarea
                        value={roomForm.detail}
                        onChange={(e) => setRoomForm({ ...roomForm, detail: e.target.value })}
                        required
                        rows={3}
                      />
                    </div>
                    <div className="form-group">
                      <label>ราคา (บาท/คืน)</label>
                      <input
                        type="number"
                        value={roomForm.price}
                        onChange={(e) => setRoomForm({ ...roomForm, price: e.target.value })}
                        required
                        min="0"
                      />
                    </div>
                    <div className="form-group">
                      <label>จำนวนผู้เข้าพักสูงสุด</label>
                      <input
                        type="number"
                        value={roomForm.max_guests}
                        onChange={(e) => setRoomForm({ ...roomForm, max_guests: e.target.value })}
                        required
                        min="1"
                      />
                    </div>
                    <div className="modal-actions">
                      <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                        ยกเลิก
                      </button>
                      <button type="submit" className="btn btn-primary" disabled={loading}>
                        {loading ? 'กำลังบันทึก...' : 'บันทึก'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Available Rooms Tab */}
        {activeTab === 'available' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2>ห้องว่างวันนี้</h2>
              <button className="btn btn-primary" onClick={() => { setModalType('booking'); setShowModal(true); }}>
                + จองห้อง
              </button>
            </div>

            <div className="grid">
              {availableRooms.map((room) => (
                <div key={room.id} className="card" style={{ borderLeft: '4px solid #4CAF50' }}>
                  <h3>{room.name}</h3>
                  <p style={{ color: '#666', margin: '10px 0' }}>{room.detail}</p>
                  <p><strong>ราคา:</strong> ฿{room.price}/คืน</p>
                  <p><strong>จำนวนผู้เข้าพักสูงสุด:</strong> {room.max_guests} คน</p>
                  <div style={{ marginTop: '15px' }}>
                    <button 
                      className="btn btn-primary" 
                      onClick={() => {
                        setBookingForm({ ...bookingForm, room_id: room.id.toString() });
                        setModalType('booking');
                        setShowModal(true);
                      }}
                    >
                      จองห้องนี้
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {availableRooms.length === 0 && (
              <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                <h3>ไม่มีห้องว่างในวันนี้</h3>
                <p style={{ color: '#666' }}>ห้องทั้งหมดถูกจองหมดแล้ว</p>
              </div>
            )}

            {showModal && modalType === 'booking' && (
              <div className="modal-overlay" onClick={() => setShowModal(false)}>
                <div className="modal" onClick={(e) => e.stopPropagation()}>
                  <h2>จองห้องพัก</h2>
                  <form onSubmit={handleAddBooking}>
                    <div className="form-group">
                      <label>เลือกห้อง</label>
                      <select
                        value={bookingForm.room_id}
                        onChange={(e) => setBookingForm({ ...bookingForm, room_id: e.target.value })}
                        required
                      >
                        <option value="">-- เลือกห้อง --</option>
                        {availableRooms.map((room) => (
                          <option key={room.id} value={room.id}>
                            {room.name} - ฿{room.price}/คืน
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>ชื่อผู้จอง</label>
                      <input
                        type="text"
                        value={bookingForm.guest_name}
                        onChange={(e) => setBookingForm({ ...bookingForm, guest_name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>เบอร์โทรติดต่อ</label>
                      <input
                        type="tel"
                        value={bookingForm.guest_phone}
                        onChange={(e) => setBookingForm({ ...bookingForm, guest_phone: e.target.value })}
                        required
                        placeholder="0812345678"
                      />
                    </div>
                    <div className="form-group">
                      <label>เลขบัตรประชาชน</label>
                      <input
                        type="text"
                        value={bookingForm.guest_id_card}
                        onChange={(e) => setBookingForm({ ...bookingForm, guest_id_card: e.target.value })}
                        required
                        placeholder="1234567890123"
                        maxLength={13}
                      />
                    </div>
                    <div className="form-group">
                      <label>วันที่เข้าพัก</label>
                      <input
                        type="date"
                        value={bookingForm.check_in_date}
                        onChange={(e) => setBookingForm({ ...bookingForm, check_in_date: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>วันที่ออก</label>
                      <input
                        type="date"
                        value={bookingForm.check_out_date}
                        onChange={(e) => setBookingForm({ ...bookingForm, check_out_date: e.target.value })}
                        required
                      />
                    </div>
                    <div className="modal-actions">
                      <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                        ยกเลิก
                      </button>
                      <button type="submit" className="btn btn-primary" disabled={loading}>
                        {loading ? 'กำลังจอง...' : 'จองห้อง'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Bookings Tab */}
        {activeTab === 'bookings' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2>การจองทั้งหมด</h2>
              <button className="btn btn-primary" onClick={() => { setModalType('booking'); setShowModal(true); }}>
                + จองห้องใหม่
              </button>
            </div>

            {bookings.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                <h3>ยังไม่มีการจอง</h3>
                <p style={{ color: '#666' }}>เมื่อมีการจองห้องพักจะแสดงที่นี่</p>
              </div>
            ) : (
              <div className="card">
                <table className="table">
                  <thead>
                    <tr>
                      <th>ห้อง</th>
                      <th>ชื่อผู้จอง</th>
                      <th>เบอร์โทร</th>
                      <th>วันที่เข้าพัก</th>
                      <th>วันที่ออก</th>
                      <th>สถานะ</th>
                      <th>จัดการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((booking) => (
                      <tr key={booking.id}>
                        <td>{booking.room_name || booking.room?.name || `ห้อง #${booking.room_id}`}</td>
                        <td>{booking.guest_name}</td>
                        <td>{booking.guest_phone}</td>
                        <td>{new Date(booking.check_in_date).toLocaleDateString('th-TH')}</td>
                        <td>{new Date(booking.check_out_date).toLocaleDateString('th-TH')}</td>
                        <td>
                          <span className={`status-badge status-${booking.status}`}>
                            {booking.status === 'pending' ? 'รอยืนยัน' :
                             booking.status === 'confirmed' ? 'ยืนยันแล้ว' :
                             booking.status === 'cancelled' ? 'ยกเลิก' : 'เสร็จสิ้น'}
                          </span>
                        </td>
                        <td>
                          {booking.status !== 'cancelled' && (
                            <button 
                              className="btn btn-danger"
                              onClick={() => handleCancelBooking(booking.id)}
                            >
                              ยกเลิก
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {showModal && modalType === 'booking' && (
              <div className="modal-overlay" onClick={() => setShowModal(false)}>
                <div className="modal" onClick={(e) => e.stopPropagation()}>
                  <h2>จองห้องพัก</h2>
                  <form onSubmit={handleAddBooking}>
                    <div className="form-group">
                      <label>เลือกห้อง</label>
                      <select
                        value={bookingForm.room_id}
                        onChange={(e) => setBookingForm({ ...bookingForm, room_id: e.target.value })}
                        required
                      >
                        <option value="">-- เลือกห้อง --</option>
                        {rooms.map((room) => (
                          <option key={room.id} value={room.id}>
                            {room.name} - ฿{room.price}/คืน
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>ชื่อผู้จอง</label>
                      <input
                        type="text"
                        value={bookingForm.guest_name}
                        onChange={(e) => setBookingForm({ ...bookingForm, guest_name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>เบอร์โทรติดต่อ</label>
                      <input
                        type="tel"
                        value={bookingForm.guest_phone}
                        onChange={(e) => setBookingForm({ ...bookingForm, guest_phone: e.target.value })}
                        required
                        placeholder="0812345678"
                      />
                    </div>
                    <div className="form-group">
                      <label>เลขบัตรประชาชน</label>
                      <input
                        type="text"
                        value={bookingForm.guest_id_card}
                        onChange={(e) => setBookingForm({ ...bookingForm, guest_id_card: e.target.value })}
                        required
                        placeholder="1234567890123"
                        maxLength={13}
                      />
                    </div>
                    <div className="form-group">
                      <label>วันที่เข้าพัก</label>
                      <input
                        type="date"
                        value={bookingForm.check_in_date}
                        onChange={(e) => setBookingForm({ ...bookingForm, check_in_date: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>วันที่ออก</label>
                      <input
                        type="date"
                        value={bookingForm.check_out_date}
                        onChange={(e) => setBookingForm({ ...bookingForm, check_out_date: e.target.value })}
                        required
                      />
                    </div>
                    <div className="modal-actions">
                      <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                        ยกเลิก
                      </button>
                      <button type="submit" className="btn btn-primary" disabled={loading}>
                        {loading ? 'กำลังจอง...' : 'จองห้อง'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Payments Tab */}
        {activeTab === 'payments' && (
          <div>
            <h2>การชำระเงิน</h2>

            {payments.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
                <h3>ยังไม่มีการชำระเงิน</h3>
                <p style={{ color: '#666' }}>เมื่อมีการชำระเงินจะแสดงที่นี่</p>
              </div>
            ) : (
              <div className="card">
                <table className="table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Booking ID</th>
                      <th>จำนวนเงิน</th>
                      <th>สถานะ</th>
                      <th>วันที่</th>
                      <th>จัดการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((payment) => (
                      <tr key={payment.id}>
                        <td>{payment.id}</td>
                        <td>{payment.booking_id}</td>
                        <td>฿{payment.amount.toLocaleString()}</td>
                        <td>
                          <span className={`status-badge status-${payment.status}`}>
                            {payment.status === 'pending' ? 'รอชำระ' :
                             payment.status === 'completed' ? 'ชำระแล้ว' : 'ไม่สำเร็จ'}
                          </span>
                        </td>
                        <td>{new Date(payment.created_at).toLocaleDateString('th-TH')}</td>
                        <td>
                          {payment.slip_image ? (
                            <a href={payment.slip_image} target="_blank" rel="noreferrer" style={{ color: '#2196F3' }}>
                              📄 ดูสลิป
                            </a>
                          ) : (
                            <span style={{ color: '#999' }}>ยังไม่อัพโหลด</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="card" style={{ marginTop: '20px' }}>
              <h3>สร้าง QR Code สำหรับการจอง</h3>
              <div className="grid">
                {bookings.filter(b => b.status === 'confirmed').map((booking) => (
                  <div key={booking.id} className="card" style={{ borderLeft: '4px solid #2196F3' }}>
                    <h4>การจอง #{booking.id}</h4>
                    <p><strong>ผู้จอง:</strong> {booking.guest_name}</p>
                    <p><strong>ห้อง:</strong> {booking.room_name}</p>
                    <p><strong>เบอร์:</strong> {booking.guest_phone}</p>
                    <button 
                      className="btn btn-primary" 
                      onClick={() => handleGenerateQR(booking)}
                      disabled={loading}
                    >
                      🔲 สร้าง QR Code
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {showModal && modalType === 'qr' && selectedBooking && (
              <div className="modal-overlay" onClick={() => setShowModal(false)}>
                <div className="modal" onClick={(e) => e.stopPropagation()}>
                  <h2>💳 QR Code ชำระเงิน PromptPay</h2>
                  <div style={{ textAlign: 'center', margin: '20px 0' }}>
                    <div style={{ 
                      backgroundColor: '#f8f9fa', 
                      padding: '20px', 
                      borderRadius: '10px',
                      marginBottom: '20px'
                    }}>
                      <p><strong>การจอง #{selectedBooking.id}</strong></p>
                      <p>ผู้จอง: {selectedBooking.guest_name}</p>
                      <p>ห้อง: {selectedBooking.room_name}</p>
                      <hr style={{ margin: '15px 0' }} />
                      <p style={{ fontSize: '24px', color: '#2196F3', fontWeight: 'bold' }}>
                        ฿{qrAmount.toLocaleString()}
                      </p>
                      <p style={{ fontSize: '14px', color: '#666' }}>
                        PromptPay: {qrPromptPay}
                      </p>
                    </div>
                    {qrCode && (
                      <div>
                        <img 
                          src={qrCode} 
                          alt="QR Code PromptPay" 
                          style={{ 
                            maxWidth: '300px', 
                            margin: '20px auto', 
                            border: '2px solid #ddd',
                            borderRadius: '10px',
                            padding: '10px',
                            backgroundColor: 'white'
                          }} 
                        />
                        <p style={{ color: '#4CAF50', fontWeight: 'bold', marginTop: '10px' }}>
                          ✅ สแกน QR Code เพื่อชำระเงินผ่าน Mobile Banking
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="form-group">
                    <label>📎 อัพโหลดสลิปการโอน</label>
                    <input 
                      type="file" 
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleUploadSlip(selectedBooking.id, e.target.files[0]);
                        }
                      }}
                    />
                    <p style={{ fontSize: '12px', color: '#666', marginTop: '5px' }}>
                      หลังจากโอนเงินแล้ว กรุณาอัพโหลดสลิปเพื่อยืนยันการชำระเงิน
                    </p>
                  </div>
                  <div className="modal-actions">
                    <button className="btn btn-secondary" onClick={() => setShowModal(false)}>
                      ปิด
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Expenses Tab */}
        {activeTab === 'expenses' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2>รายจ่าย</h2>
              <button className="btn btn-primary" onClick={() => { setModalType('expense'); setShowModal(true); }}>
                + เพิ่มรายจ่าย
              </button>
            </div>

            <div className="card">
              <table className="table">
                <thead>
                  <tr>
                    <th>หัวเรื่อง</th>
                    <th>จำนวนเงิน</th>
                    <th>เลขใบกำกับภาษี</th>
                    <th>วันที่</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((expense) => (
                    <tr key={expense.id}>
                      <td>{expense.title}</td>
                      <td>฿{expense.amount.toLocaleString()}</td>
                      <td>{expense.tax_invoice_number || '-'}</td>
                      <td>{new Date(expense.created_at).toLocaleDateString('th-TH')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {showModal && modalType === 'expense' && (
              <div className="modal-overlay" onClick={() => setShowModal(false)}>
                <div className="modal" onClick={(e) => e.stopPropagation()}>
                  <h2>เพิ่มรายจ่าย</h2>
                  <form onSubmit={handleAddExpense}>
                    <div className="form-group">
                      <label>หัวเรื่อง</label>
                      <input
                        type="text"
                        value={expenseForm.title}
                        onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>จำนวนเงิน (บาท)</label>
                      <input
                        type="number"
                        value={expenseForm.amount}
                        onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                        required
                        min="0"
                      />
                    </div>
                    <div className="form-group">
                      <label>เลขใบกำกับภาษี (ถ้ามี)</label>
                      <input
                        type="text"
                        value={expenseForm.tax_invoice_number}
                        onChange={(e) => setExpenseForm({ ...expenseForm, tax_invoice_number: e.target.value })}
                      />
                    </div>
                    <div className="modal-actions">
                      <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                        ยกเลิก
                      </button>
                      <button type="submit" className="btn btn-primary" disabled={loading}>
                        {loading ? 'กำลังบันทึก...' : 'บันทึก'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Notifications Tab */}
        {activeTab === 'notifications' && (
          <div>
            <h2>การแจ้งเตือน</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {notifications.map((notification) => (
                <div 
                  key={notification.id} 
                  className="card"
                  style={{ 
                    backgroundColor: notification.status === 'pending' ? '#fff3cd' : 'white',
                    borderLeft: notification.status === 'pending' ? '4px solid #f44336' : 'none'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                    <div>
                      <h4>ห้อง: {notification.room_number}</h4>
                      <p><strong>เบอร์โทร:</strong> {notification.guest_phone}</p>
                      <p>{notification.message}</p>
                      <small style={{ color: '#666' }}>
                        {new Date(notification.created_at).toLocaleString('th-TH')}
                      </small>
                    </div>
                    {notification.status === 'pending' && (
                      <button 
                        className="btn btn-primary"
                        onClick={() => handleMarkAsRead(notification.id)}
                      >
                        ทำเครื่องหมายว่าอ่านแล้ว
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminDashboard;
