import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useResource } from '../api/useResource.js';
import { useAuth } from '../store/auth.js';

function RoomSchedule({ id }) {
  const token = useAuth((s) => s.token);
  const room = useResource(`/api/rooms/${id}`);
  const window = useResource('/api/bookings/window');
  const [pickedDate, setPickedDate] = useState('');
  const [purpose, setPurpose] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const { today, lastDate, currentHour } = window.data ?? {};
  const date = pickedDate >= today && pickedDate <= lastDate ? pickedDate : today;
  const slots = useResource(date && `/api/rooms/${id}/slots?date=${encodeURIComponent(date)}`);
  const fetchError = room.error || window.error || slots.error;

  function refresh() {
    window.reload();
    slots.reload();
    if (room.error) room.reload();
  }

  async function book(slot) {
    setPending(true);
    setMessage('');
    setError('');
    try {
      await api('/api/bookings', { method: 'POST', token, body: { roomId: Number(id), date, slot: slot.slot, purpose: purpose.trim() } });
      setMessage(`Бронь создана на ${slot.label}.`);
      setPurpose('');
      refresh();
    } catch (e) {
      setError(e.status === 409 ? 'Этот слот уже заняли. Расписание обновлено — выберите другое время.' : e.message);
      if (e.status === 409 || e.status === 400) refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <section>
      <Link to="/">← К каталогу</Link>
      <h1>{room.data?.name ?? 'Расписание аудитории'}</h1>
      {room.data?.description && <p className="muted">{room.data.description}</p>}
      {window.data && <div className="toolbar">
        <label>Дата по времени сервера<input type="date" value={date} min={today} max={lastDate} disabled={pending}
          onChange={(e) => {
            setPickedDate(e.target.value);
            setMessage('');
            setError('');
          }} /></label>
        <label>Цель брони (необязательно)<input value={purpose} maxLength={200} disabled={pending} onChange={(e) => setPurpose(e.target.value)} /></label>
        <button className="secondary" disabled={pending} onClick={refresh}>Обновить</button>
      </div>}
      {(room.loading || window.loading || slots.loading) && <p role="status">Загрузка расписания…</p>}
      {fetchError && <p role="alert">{fetchError} <button onClick={refresh}>Повторить</button></p>}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message} <Link to="/my">Мои брони</Link></p>}
      <ul className="slots">
        {slots.data?.map((slot) => {
          const state = slot.isMine ? 'mine' : slot.status === 'busy' ? 'busy'
            : date === today && slot.slot <= currentHour ? 'past' : 'free';
          const labels = { mine: 'Моя бронь', busy: 'Занято', past: 'Недоступно · слот уже начался', free: 'Свободно' };
          return <li key={slot.slot} className={`slot slot--${state}`}>
            <strong>{slot.label}</strong>
            <span>{labels[state]}</span>
            {state === 'free' && <button disabled={pending} onClick={() => book(slot)} aria-label={`Забронировать ${slot.label}`}>Забронировать</button>}
          </li>;
        })}
      </ul>
    </section>
  );
}

export function RoomSlotsPage() {
  const { id } = useParams();
  return <RoomSchedule key={id} id={id} />;
}
