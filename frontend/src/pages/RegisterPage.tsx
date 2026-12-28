import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, getApiErrorMessage } from '../api';

export default function RegisterPage() {
  const nav = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function register() {
    setError('');

    if (!name.trim()) return setError('Vpiši ime');
    if (!email.trim()) return setError('Vpiši email');
    if (password.length < 6)
      return setError('Geslo mora imeti vsaj 6 znakov');

    setLoading(true);
    try {
      await api.post('/auth/register', {
        name: name.trim(),
        email: email.trim(),
        password,
      });

      // po registraciji preusmeri na login
      nav('/login');
    } catch (e) {
      setError(getApiErrorMessage(e, 'Registracija ni uspela'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card" style={{ maxWidth: 420 }}>
      <h2>Registracija</h2>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          register();
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ime"
          autoComplete="name"
        />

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
          placeholder="Geslo (min 6)"
          type="password"
          autoComplete="new-password"
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Pošiljam...' : 'Registriraj'}
        </button>
      </form>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}

      <p style={{ marginTop: 12 }}>
        Že imaš račun? <Link to="/login">Prijava</Link>
      </p>
    </div>
  );
}
