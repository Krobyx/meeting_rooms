import { useEffect, useMemo, useState } from 'react';
import { api, getApiErrorMessage } from '../api';
import { isAdmin } from '../auth';

type Room = {
  id: number;
  name: string;
  capacity: number;
  location: string | null;
};

export default function RoomsPage() {
  const admin = useMemo(() => isAdmin(), []);

  const [rooms, setRooms] = useState<Room[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // form
  const [editId, setEditId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState('10');
  const [location, setLocation] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const res = await api.get<Room[]>('/rooms');
      setRooms(res.data);
    } catch (e) {
      setError(getApiErrorMessage(e, 'Napaka pri nalaganju sob.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function resetForm() {
    setEditId(null);
    setName('');
    setCapacity('10');
    setLocation('');
  }

  function startEdit(r: Room) {
    setError('');
    setEditId(r.id);
    setName(r.name);
    setCapacity(String(r.capacity));
    setLocation(r.location ?? '');
  }

  async function saveRoom() {
    setError('');
    const parsedCapacity = Number(capacity);

    if (!name.trim()) return setError('Vpiši ime sobe');
    if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
      return setError('Kapaciteta mora biti celo število vsaj 1');
    }

    const payload = {
      name: name.trim(),
      capacity: parsedCapacity,
      ...(location.trim() ? { location: location.trim() } : {}),
    };

    try {
      if (editId !== null) {
        await api.patch(`/rooms/${editId}`, payload);
      } else {
        await api.post('/rooms', payload);
      }

      resetForm();
      await load();
    } catch (e) {
      setError(
        getApiErrorMessage(
          e,
          editId !== null
            ? 'Napaka pri posodabljanju sobe.'
            : 'Napaka pri ustvarjanju sobe.',
        ),
      );
    }
  }

  async function deleteRoom(id: number) {
    setError('');
    const ok = confirm(
      'Res želiš izbrisati to sobo? Izbrisane bodo tudi vse njene rezervacije.',
    );
    if (!ok) return;

    try {
      await api.delete(`/rooms/${id}`);
      if (editId === id) resetForm();
      await load();
    } catch (e) {
      setError(getApiErrorMessage(e, 'Brisanje sobe ni uspelo.'));
    }
  }

  return (
    <div>
      <h2>Sobe</h2>

      {error && (
        <p style={{ color: 'crimson', marginBottom: '1rem' }}>{error}</p>
      )}

      {admin && (
        <div className="card">
          <h3>{editId !== null ? `Uredi sobo #${editId}` : 'Dodaj sobo'}</h3>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveRoom();
            }}
          >
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ime sobe"
            />
            <input
              type="number"
              min={1}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder="Kapaciteta"
            />
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Lokacija (npr. 1. nadstropje)"
            />

            <button type="submit">
              {editId !== null ? 'Shrani' : 'Ustvari'}
            </button>
            {editId !== null && (
              <button type="button" onClick={resetForm}>
                Prekliči
              </button>
            )}
          </form>
        </div>
      )}

      <h3>Seznam</h3>

      {loading ? (
        <p>Nalaganje...</p>
      ) : (
        <div className="card">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left' }}>
                <th>Soba</th>
                <th>Kap.</th>
                <th>Lokacija</th>
                <th style={{ width: 1 }}></th>
              </tr>
            </thead>
            <tbody>
              {rooms.map((r) => (
                <tr key={r.id} style={{ borderTop: '1px solid #eee' }}>
                  <td>{r.name}</td>
                  <td>{r.capacity}</td>
                  <td>{r.location || '—'}</td>
                  <td
                    style={{
                      display: 'flex',
                      gap: 8,
                      justifyContent: 'flex-end',
                    }}
                  >
                    {admin && (
                      <>
                        <button type="button" onClick={() => startEdit(r)}>
                          Uredi
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteRoom(r.id)}
                          style={{ background: 'crimson' }}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}

              {rooms.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ padding: 12, opacity: 0.7 }}>
                    Ni sob.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
