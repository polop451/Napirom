import AdminDashboard from './AdminDashboard';
import { useState, useEffect } from 'react';
import api from '../api';
import { User } from '../types';

// Manager มีสิทธิ์เหมือน Admin + ดูรายงานสรุป + ตั้งค่า PromptPay
interface ManagerDashboardProps {
  user: User;
  onLogout: () => void;
}

function ManagerDashboard({ user, onLogout }: ManagerDashboardProps) {
  const [showManagerView, setShowManagerView] = useState(false);
  const [activeTab, setActiveTab] = useState('summary');
  const [promptpay, setPromptpay] = useState('0874461556');
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<any>(null);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());

  useEffect(() => {
    if (showManagerView) {
      loadPromptPay();
      if (activeTab === 'summary') {
        loadFinancialSummary();
      }
    }
  }, [showManagerView, activeTab, month, year]);

  const loadPromptPay = async () => {
    try {
      const response = await api.get('/settings/promptpay');
      setPromptpay(response.data.settings?.promptpay_number || '0874461556');
    } catch (error) {
      console.error('Error loading PromptPay:', error);
    }
  };

  const handleUpdatePromptPay = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.put('/settings/promptpay', { promptpay_number: promptpay });
      alert('อัปเดตบัญชี PromptPay สำเร็จ!');
    } catch (error: any) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    } finally {
      setLoading(false);
    }
  };

  const loadFinancialSummary = async () => {
    try {
      const response = await api.get(`/settings/financial-summary?month=${month}&year=${year}`);
      setSummary(response.data);
    } catch (error) {
      console.error('Error loading summary:', error);
    }
  };

  if (!showManagerView) {
    return (
      <div>
        <AdminDashboard user={user} onLogout={onLogout} />
        <div style={{ 
          position: 'fixed', 
          bottom: '20px', 
          right: '20px',
          zIndex: 1000
        }}>
          <button
            className="btn btn-primary"
            style={{ padding: '15px 30px', fontSize: '16px' }}
            onClick={() => setShowManagerView(true)}
          >
            📊 เมนู Manager
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <nav>
        <div className="container">
          <h1>ระบบจัดการโรงแรม - Manager</h1>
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
            className={`btn ${activeTab === 'summary' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('summary')}
          >
            📊 สรุปรายรับ-รายจ่าย
          </button>
          <button
            className={`btn ${activeTab === 'settings' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveTab('settings')}
          >
            ⚙️ ตั้งค่า PromptPay
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => setShowManagerView(false)}
          >
            ← กลับสู่เมนูหลัก
          </button>
        </div>

        {activeTab === 'summary' && (
          <div>
            <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
              <h2>สรุปรายรับ-รายจ่าย</h2>
              <select 
                value={month} 
                onChange={(e) => setMonth(parseInt(e.target.value))}
                style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {new Date(2000, i, 1).toLocaleString('th-TH', { month: 'long' })}
                  </option>
                ))}
              </select>
              <select 
                value={year} 
                onChange={(e) => setYear(parseInt(e.target.value))}
                style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
              >
                {Array.from({ length: 5 }, (_, i) => (
                  <option key={i} value={new Date().getFullYear() - i}>
                    {new Date().getFullYear() - i + 543}
                  </option>
                ))}
              </select>
            </div>

            {summary && (
              <>
                <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))' }}>
                  <div className="card" style={{ backgroundColor: '#d4edda' }}>
                    <h3>รายรับทั้งหมด</h3>
                    <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#155724', margin: '10px 0' }}>
                      ฿{summary.summary?.total_income?.toLocaleString() || 0}
                    </p>
                    <p style={{ color: '#666' }}>จำนวน {summary.summary?.total_payments || 0} รายการ</p>
                  </div>
                  
                  <div className="card" style={{ backgroundColor: '#f8d7da' }}>
                    <h3>รายจ่ายทั้งหมด</h3>
                    <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#721c24', margin: '10px 0' }}>
                      ฿{summary.summary?.total_expenses?.toLocaleString() || 0}
                    </p>
                    <p style={{ color: '#666' }}>จำนวน {summary.summary?.total_expense_records || 0} รายการ</p>
                  </div>
                  
                  <div className="card" style={{ backgroundColor: '#d1ecf1' }}>
                    <h3>กำไร/ขาดทุน</h3>
                    <p style={{ 
                      fontSize: '32px', 
                      fontWeight: 'bold', 
                      color: (summary.summary?.net_profit || 0) >= 0 ? '#155724' : '#721c24',
                      margin: '10px 0' 
                    }}>
                      ฿{summary.summary?.net_profit?.toLocaleString() || 0}
                    </p>
                    <p style={{ color: '#666' }}>
                      {(summary.summary?.net_profit || 0) >= 0 ? '📈 กำไร' : '📉 ขาดทุน'}
                    </p>
                  </div>
                </div>

                <div style={{ marginTop: '30px' }}>
                  <h3>รายละเอียดรายรับ</h3>
                  <div className="card">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>วันที่</th>
                          <th>ชื่อผู้จอง</th>
                          <th>ห้อง</th>
                          <th>จำนวนเงิน</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.income_details?.map((item: any) => (
                          <tr key={item.id}>
                            <td>{new Date(item.created_at).toLocaleDateString('th-TH')}</td>
                            <td>{item.guest_name || '-'}</td>
                            <td>{item.room_name || '-'}</td>
                            <td>฿{parseFloat(item.amount).toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div style={{ marginTop: '30px' }}>
                  <h3>รายละเอียดรายจ่าย</h3>
                  <div className="card">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>วันที่</th>
                          <th>หัวเรื่อง</th>
                          <th>เลขใบกำกับภาษี</th>
                          <th>จำนวนเงิน</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.expense_details?.map((item: any) => (
                          <tr key={item.id}>
                            <td>{new Date(item.created_at).toLocaleDateString('th-TH')}</td>
                            <td>{item.title}</td>
                            <td>{item.tax_invoice_number || '-'}</td>
                            <td>฿{parseFloat(item.amount).toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <div>
            <h2>ตั้งค่าบัญชี PromptPay</h2>
            <div className="card" style={{ maxWidth: '500px' }}>
              <form onSubmit={handleUpdatePromptPay}>
                <div className="form-group">
                  <label>เลขบัญชี PromptPay</label>
                  <input
                    type="text"
                    value={promptpay}
                    onChange={(e) => setPromptpay(e.target.value)}
                    required
                    placeholder="0874461556"
                    maxLength={13}
                  />
                  <small style={{ color: '#666', marginTop: '5px', display: 'block' }}>
                    ใส่เบอร์โทรศัพท์หรือเลขประจำตัวผู้เสียภาษี
                  </small>
                </div>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'กำลังบันทึก...' : 'บันทึก'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ManagerDashboard;

