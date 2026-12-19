import { useState } from 'react';
import { api } from '../api/client.js';
import { useResource } from '../api/useResource.js';
import { useAuth } from '../store/auth.js';

export function Bookings({ admin = false }) {
  const token = useAuth((s) => s.token);
  const [filters, setFilters] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const bookings = useResource(`/api/bookings${admin ? '' : '/my'}?${filters}`);

  function filter(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    for (const [name, value] of new FormData(event.currentTarget)) {
      if (value) params.set(name, value);
    }
    setFilters(params.toString());
    setError('');
    setMessage('');
  }

  async function cancel(booking) {
    if (!confirm(`Отменить бронь «${booking.roomName}», ${booking.date.slice(0, 10)}, ${booking.slot}:00?`)) return;
    setPending(true);
    setError('');
    setMessage('');
    try {
      await api(`/api/bookings/${booking.id}/cancel`, { method: 'POST', token });
      setMessage('Бронь отменена. Слот снова доступен для бронирования, если время ещё не наступило.');
      bookings.reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <section>
      <h1>{admin ? 'Все бронирования' : 'Мои бронирования'}</h1>
      <form className="toolbar" onSubmit={filter} onReset={() => {
        setFilters('');
        setError('');
        setMessage('');
      }}>
        {admin ? <>
          <label>Дата<input type="date" name="date" disabled={pending} /></label>
          <label>ID аудитории<input type="number" name="roomId" min="1" max="2147483647" disabled={pending} /></label>
        </> : <label>Статус<select name="status" disabled={pending}>
          <option value="">Все</option><option value="active">Активные</option><option value="cancelled">Отменённые</option>
        </select></label>}
        <button disabled={pending}>Применить фильтры</button>
        <button type="reset" className="secondary" disabled={pending}>Сбросить</button>
      </form>
      {bookings.loading && <p role="status">Загрузка броней…</p>}
      {bookings.error && <p role="alert">{bookings.error} <button onClick={bookings.reload}>Повторить</button></p>}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {bookings.data?.length === 0 && <p>Бронирований по выбранным фильтрам нет.</p>}
      {bookings.data?.length > 0 && <div className="table-wrap"><table>
        <thead><tr><th>Дата</th><th>Время</th><th>Аудитория</th>{admin && <th>Пользователь</th>}<th>Цель</th><th>Статус</th><th>Действие</th></tr></thead>
        <tbody>{bookings.data.map((booking) => <tr key={booking.id}>
          <td>{booking.date.slice(0, 10)}</td>
          <td>{String(booking.slot).padStart(2, '0')}:00</td>
          <td>{booking.roomName}{admin && ` (#${booking.roomId})`}</td>
          {admin && <td>{booking.userName}</td>}
          <td>{booking.purpose || '—'}</td>
          <td>{booking.status === 'active' ? 'Активна' : 'Отменена'}</td>
          <td>{booking.status === 'active' && <button className="danger" disabled={pending} onClick={() => cancel(booking)}>Отменить</button>}</td>
        </tr>)}</tbody>
      </table></div>}
    </section>
  );
}
