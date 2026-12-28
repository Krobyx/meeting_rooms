import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL, api, getApiErrorMessage } from '../api';
import { clearToken } from '../auth';

type Me = {
  id: number;
  name: string;
  email: string;
  role: 'ADMIN' | 'USER';
  avatarUrl: string | null;
  createdAt: string;
};

export default function ProfilePage() {
  const nav = useNavigate();

  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadMe() {
    setError('');
    try {
      const res = await api.get<Me>('/users/me');
      setMe(res.data);
    } catch (e) {
      setError(getApiErrorMessage(e, 'Ne morem naložiti profila.'));
    }
  }

  useEffect(() => {
    loadMe();
  }, []);

  async function uploadAvatar() {
    setError('');
    setMsg('');

    if (!file) {
      setError('Izberi sliko (JPG/PNG/WEBP).');
      return;
    }

    try {
      setLoading(true);
      const fd = new FormData();
      fd.append('file', file);

      const res = await api.post<Me>('/users/me/avatar', fd);
      setMe(res.data);
      setMsg('Avatar uspešno naložen.');
      setFile(null);
    } catch (e) {
      setError(getApiErrorMessage(e, 'Nalaganje avatarja ni uspelo.'));
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    clearToken();
    nav('/login');
  }

  const avatarSrc = me?.avatarUrl ? `${API_URL}${me.avatarUrl}` : '';

  return (
    <div>
      <h2>Profil</h2>

      <div className="card" style={{ display: 'grid', gap: 16 }}>
        {!me ? (
          error ? (
            <p style={{ color: 'crimson' }}>{error}</p>
          ) : (
            <p>Nalaganje...</p>
          )
        ) : (
          <>
            {/* HEADER */}
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <div
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  overflow: 'hidden',
                  background: '#eee',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                {me.avatarUrl ? (
                  <img
                    src={avatarSrc}
                    alt="avatar"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                ) : (
                  <span style={{ opacity: 0.6 }}>No avatar</span>
                )}
              </div>

              <div style={{ display: 'grid', gap: 4 }}>
                <div style={{ fontSize: 18, fontWeight: 700 }}>{me.name}</div>
                <div style={{ opacity: 0.8 }}>{me.email}</div>
                <div style={{ fontSize: 12, opacity: 0.7 }}>{me.role}</div>
              </div>
            </div>

            <hr />

            {/* AVATAR UPLOAD + LOGOUT */}
            <div style={{ display: 'grid', gap: 10, maxWidth: 480 }}>
              <label style={{ display: 'grid', gap: 6 }}>
                Naloži avatar (JPG/PNG/WEBP, max 2MB)
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </label>

              <button type="button" onClick={uploadAvatar} disabled={loading}>
                {loading ? 'Nalaganje...' : 'Naloži avatar'}
              </button>

              <button type="button" onClick={logout}>
                Logout
              </button>

              {msg && <p style={{ color: 'green' }}>{msg}</p>}
              {error && <p style={{ color: 'crimson' }}>{error}</p>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
