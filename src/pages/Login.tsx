import { useState } from 'react';
import api from '../api';
import { AuthResponse } from '../types';

interface LoginProps {
  onLogin: (user: any, token: string) => void;
}

function Login({ onLogin }: LoginProps) {
  const [isAdmin, setIsAdmin] = useState(true);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    phone: '',
    id_card: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload = isAdmin 
        ? { username: formData.username, password: formData.password }
        : { phone: formData.phone, id_card: formData.id_card };

      const response = await api.post<AuthResponse>('/auth/login', payload);
      
      if (response.data.success) {
        onLogin(response.data.user, response.data.token);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'เข้าสู่ระบบไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    }}>
      <div className="card" style={{ maxWidth: '400px', width: '90%' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '30px' }}>
          ระบบจัดการโรงแรม Napirom
        </h2>

        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
          <button
            className={`btn ${isAdmin ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1 }}
            onClick={() => setIsAdmin(true)}
          >
            Admin/Manager
          </button>
          <button
            className={`btn ${!isAdmin ? 'btn-primary' : 'btn-secondary'}`}
            style={{ flex: 1 }}
            onClick={() => setIsAdmin(false)}
          >
            ผู้เข้าพัก
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {isAdmin ? (
            <>
              <div className="form-group">
                <label>ชื่อผู้ใช้</label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  required
                  placeholder="NAPIROM_ADMIN"
                />
              </div>
              <div className="form-group">
                <label>รหัสผ่าน</label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  placeholder="Napirom172804"
                />
              </div>
            </>
          ) : (
            <>
              <div className="form-group">
                <label>เบอร์โทรศัพท์</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                  placeholder="0812345678"
                />
              </div>
              <div className="form-group">
                <label>เลขบัตรประชาชน</label>
                <input
                  type="text"
                  value={formData.id_card}
                  onChange={(e) => setFormData({ ...formData, id_card: e.target.value })}
                  required
                  placeholder="1234567890123"
                  maxLength={13}
                />
              </div>
            </>
          )}

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', marginTop: '20px' }}
            disabled={loading}
          >
            {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
          </button>
        </form>

        {isAdmin && (
          <div style={{ marginTop: '20px', fontSize: '12px', color: '#666' }}>
            <p><strong>Admin:</strong> NAPIROM_ADMIN / Napirom172804</p>
            <p><strong>Manager:</strong> NAPIROM_manager / Napirom172804</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Login;
