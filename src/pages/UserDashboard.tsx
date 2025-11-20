import { useState, useEffect } from 'react';
import api from '../api';
import { User, Booking } from '../types';

interface UserDashboardProps {
  user: User;
  onLogout: () => void;
}

function UserDashboard({ user, onLogout }: UserDashboardProps) {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [qrCode, setQrCode] = useState('');
  const [qrAmount, setQrAmount] = useState(0);
  const [qrPromptPay, setQrPromptPay] = useState('');
  const [showQR, setShowQR] = useState(false);

  useEffect(() => {
    loadUserBooking();
  }, []);

  const loadUserBooking = async () => {
    try {
      const response = await api.get('/bookings');
      const userBookings = response.data.bookings?.filter(
        (b: Booking) => b.guest_phone === user.phone && b.status !== 'cancelled'
      );
      if (userBookings && userBookings.length > 0) {
        setBooking(userBookings[0]);
      }
    } catch (error) {
      console.error('Error loading booking:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateQR = async () => {
    if (!booking) return;
    
    try {
      const checkIn = new Date(booking.check_in_date);
      const checkOut = new Date(booking.check_out_date);
      const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
      const amount = (booking.room?.price || 1000) * nights;

      const response = await api.post('/settings/qrcode', { amount });
      setQrCode(response.data.qrCode);
      setQrAmount(response.data.amount);
      setQrPromptPay(response.data.promptpay);
      setShowQR(true);
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาดในการสร้าง QR Code');
    }
  };

  const handleUploadSlip = async (file: File) => {
    if (!booking) return;
    
    try {
      const formData = new FormData();
      formData.append('slip', file);
      formData.append('booking_id', booking.id.toString());
      
      await api.post('/settings/upload-slip', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      alert('อัพโหลดสลิปสำเร็จ! กรุณารอเจ้าหน้าที่ตรวจสอบ ✅');
      setShowQR(false);
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาดในการอัพโหลดสลิป');
    }
  };

  const handleCallStaff = async () => {
    if (!booking) return;

    try {
      await api.post('/notifications', {
        booking_id: booking.id,
        room_number: booking.room?.name || 'Unknown',
        guest_phone: booking.guest_phone,
        message: 'ผู้เข้าพักขอความช่วยเหลือ'
      });
      alert('เรียกพนักงานสำเร็จ! พนักงานจะมาช่วยเหลือในไม่ช้า');
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    }
  };

  if (loading) {
    return <div className="loading">กำลังโหลด...</div>;
  }

  return (
    <div>
      <nav>
        <div className="container">
          <h1>ระบบจัดการโรงแรม - ผู้เข้าพัก</h1>
          <button className="btn btn-danger" onClick={onLogout}>
            ออกจากระบบ
          </button>
        </div>
      </nav>

      <div className="container">
        {booking ? (
          <div>
            <h2>ข้อมูลการเข้าพัก</h2>
            
            <div className="card">
              <h3>ห้อง: {booking.room?.name || '-'}</h3>
              <div style={{ margin: '20px 0' }}>
                <p><strong>ชื่อผู้จอง:</strong> {booking.guest_name}</p>
                <p><strong>เบอร์โทร:</strong> {booking.guest_phone}</p>
                <p><strong>วันที่เข้าพัก:</strong> {new Date(booking.check_in_date).toLocaleDateString('th-TH')}</p>
                <p><strong>วันที่ออก:</strong> {new Date(booking.check_out_date).toLocaleDateString('th-TH')}</p>
                <p><strong>สถานะ:</strong> <span className={`status-badge status-${booking.status}`}>
                  {booking.status === 'pending' ? 'รอยืนยัน' :
                   booking.status === 'confirmed' ? 'ยืนยันแล้ว' :
                   booking.status === 'completed' ? 'เสร็จสิ้น' : booking.status}
                </span></p>
              </div>

              <div style={{ marginTop: '30px', padding: '20px', backgroundColor: '#f8f9fa', borderRadius: '8px' }}>
                <h4>รายละเอียดห้อง</h4>
                <p>{booking.room?.detail || 'ไม่มีข้อมูล'}</p>
                <p><strong>จำนวนผู้เข้าพักสูงสุด:</strong> {booking.room?.max_guests || '-'} คน</p>
                <p><strong>ราคา:</strong> ฿{booking.room?.price || 0}/คืน</p>
              </div>
            </div>

            <div className="card">
              <h3>สิทธิ์และบริการ</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '15px' }}>
                <button 
                  className="btn btn-primary" 
                  style={{ width: '100%' }}
                  onClick={handleGenerateQR}
                >
                  💳 แสดง QR Code ชำระเงิน
                </button>
                
                <div style={{ padding: '10px', backgroundColor: '#d4edda', borderRadius: '4px' }}>
                  ✅ ใช้อินเทอร์เน็ตฟรี Wi-Fi
                </div>
                <div style={{ padding: '10px', backgroundColor: '#d4edda', borderRadius: '4px' }}>
                  ✅ เรียกพนักงานเมื่อต้องการความช่วยเหลือ
                </div>
                <div style={{ padding: '10px', backgroundColor: '#d4edda', borderRadius: '4px' }}>
                  ✅ ใช้สิ่งอำนวยความสะดวกภายในโรงแรม
                </div>
                <div style={{ padding: '10px', backgroundColor: '#f8d7da', borderRadius: '4px' }}>
                  ❌ ห้ามสูบบุหรี่ในห้องพัก
                </div>
                <div style={{ padding: '10px', backgroundColor: '#f8d7da', borderRadius: '4px' }}>
                  ❌ ห้ามนำสัตว์เลี้ยงเข้าพัก
                </div>
              </div>
            </div>

            <div className="card" style={{ textAlign: 'center' }}>
              <h3>ต้องการความช่วยเหลือ?</h3>
              <p style={{ margin: '15px 0', color: '#666' }}>
                กดปุ่มด้านล่างเพื่อเรียกพนักงาน พนักงานจะรับทราบและมาช่วยเหลือทันที
              </p>
              <button 
                className="btn btn-primary"
                style={{ fontSize: '18px', padding: '15px 40px' }}
                onClick={handleCallStaff}
              >
                🔔 เรียกพนักงาน
              </button>
            </div>

            {showQR && (
              <div className="modal-overlay" onClick={() => setShowQR(false)}>
                <div className="modal" onClick={(e) => e.stopPropagation()}>
                  <h2>💳 QR Code ชำระเงิน PromptPay</h2>
                  <div style={{ textAlign: 'center', margin: '20px 0' }}>
                    <div style={{ 
                      backgroundColor: '#f8f9fa', 
                      padding: '20px', 
                      borderRadius: '10px',
                      marginBottom: '20px'
                    }}>
                      <p style={{ fontSize: '24px', color: '#2196F3', fontWeight: 'bold' }}>
                        ฿{qrAmount.toLocaleString()}
                      </p>
                      <p style={{ fontSize: '14px', color: '#666', marginTop: '10px' }}>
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
                            display: 'block',
                            border: '2px solid #ddd',
                            borderRadius: '10px',
                            padding: '10px',
                            backgroundColor: 'white'
                          }} 
                        />
                        <p style={{ marginTop: '20px', color: '#4CAF50', fontWeight: 'bold' }}>
                          ✅ สแกน QR Code ด้วย Mobile Banking
                        </p>
                        <p style={{ marginTop: '10px', color: '#666', fontSize: '14px' }}>
                          หลังโอนเงินแล้ว กรุณาอัพโหลดสลิป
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
                          handleUploadSlip(e.target.files[0]);
                        }
                      }}
                    />
                  </div>
                  <div className="modal-actions">
                    <button className="btn btn-secondary" onClick={() => setShowQR(false)}>
                      ปิด
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
            <h3>ยังไม่มีการจอง</h3>
            <p style={{ color: '#666' }}>คุณยังไม่มีการจองห้องพักในระบบ</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default UserDashboard;
