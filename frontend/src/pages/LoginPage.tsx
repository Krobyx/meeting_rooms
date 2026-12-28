import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, getApiErrorMessage } from '../api';
import { getRoleFromToken, setToken } from '../auth';

export default function LoginPage() {
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const login = async () => {
    setMsg('');
    if (!email.trim() || !password) {
      setMsg('Vpiši email in geslo.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/login', {
        email: email.trim(),
        password,
      });

      setToken(res.data.access_token);

      if (getRoleFromToken() === 'ADMIN') {
        nav('/rooms');
      } else {
        nav('/reservations');
      }
    } catch (e) {
      setMsg(getApiErrorMessage(e, 'Prijava ni uspela.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 420 }}>
      <h2>Prijava</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          login();
        }}
      >
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          type="email"
          autoComplete="email"
        />
        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Geslo"
          type="password"
          autoComplete="current-password"
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Prijavljam...' : 'Prijava'}
        </button>
      </form>
      {msg && <p style={{ color: 'crimson' }}>{msg}</p>}
      <p style={{ marginTop: 12 }}>
        Nimaš računa? <Link to="/register">Registracija</Link>
      </p>
    </div>
  );
}
