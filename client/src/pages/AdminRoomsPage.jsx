import { useState } from 'react';
import { api } from '../api/client.js';
import { useResource } from '../api/useResource.js';
import { useAuth } from '../store/auth.js';

const EMPTY = { name: '', capacity: 6, floor: 1, description: '' };

export function AdminRoomsPage() {
  const token = useAuth((s) => s.token);
  const rooms = useResource('/api/rooms');
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  function resetForm() {
    setEditing(null);
    setForm(EMPTY);
  }

  async function mutate(path, options, success) {
    setPending(true);
    setError('');
    setMessage('');
    try {
      await api(path, { ...options, token });
      setMessage(success);
      rooms.reload();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setPending(false);
    }
  }

  async function save(event) {
    event.preventDefault();
    const body = { ...form, name: form.name.trim(), capacity: Number(form.capacity), floor: Number(form.floor) };
    const saved = await mutate(editing ? `/api/rooms/${editing}` : '/api/rooms',
      { method: editing ? 'PATCH' : 'POST', body }, editing ? 'Изменения сохранены.' : 'Аудитория создана.');
    if (saved) resetForm();
  }

  async function uploadPhoto(roomId, file) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setMessage('');
      setError('Выберите фото в формате JPEG, PNG или WebP.');
      return;
    }
    const formData = new FormData();
    formData.append('photo', file);
    await mutate(`/api/rooms/${roomId}/photo`, { method: 'POST', form: formData }, 'Фотография обновлена.');
  }

  function field(name) {
    return { value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) };
  }

  return (
    <section>
      <h1>Управление аудиториями</h1>
      <form className="panel" onSubmit={save}>
        <fieldset disabled={pending}>
          <legend>{editing ? 'Редактирование аудитории' : 'Новая аудитория'}</legend>
          <div className="toolbar">
            <label>Название<input {...field('name')} minLength={2} maxLength={100} required /></label>
            <label>Вместимость<input type="number" {...field('capacity')} min={1} max={500} required /></label>
            <label>Этаж<input type="number" {...field('floor')} min={0} max={20} required /></label>
          </div>
          <label>Описание<textarea {...field('description')} maxLength={1000} rows={3} /></label>
          <div className="actions">
            <button type="submit">{editing ? 'Сохранить' : 'Создать'}</button>
            {editing && <button type="button" className="secondary" onClick={resetForm}>Отмена</button>}
          </div>
        </fieldset>
      </form>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {rooms.loading && <p role="status">Загрузка аудиторий…</p>}
      {rooms.error && <p role="alert">{rooms.error} <button onClick={rooms.reload}>Повторить</button></p>}
      {rooms.data?.length === 0 && <p>Нет опубликованных аудиторий.</p>}
      {rooms.data?.length > 0 && <div className="table-wrap"><table>
        <thead><tr><th>Название</th><th>Мест</th><th>Этаж</th><th>Фотография</th><th>Действия</th></tr></thead>
        <tbody>{rooms.data.map((room) => <tr key={room.id}>
          <td>{room.name}</td><td>{room.capacity}</td><td>{room.floor}</td>
          <td>
            {room.photoUrl && <img className="thumbnail" src={room.photoUrl} alt={room.name} />}
            <input type="file" aria-label={`Фото: ${room.name}`} accept="image/jpeg,image/png,image/webp" disabled={pending}
              onChange={(e) => { const [file] = e.target.files; e.target.value = ''; uploadPhoto(room.id, file); }} />
          </td>
          <td><div className="actions">
            <button className="secondary" disabled={pending} onClick={() => {
              const { name, capacity, floor, description } = room;
              setEditing(room.id);
              setForm({ name, capacity, floor, description });
              setError('');
              setMessage('');
            }}>Редактировать</button>
            <button className="danger" disabled={pending} onClick={async () => {
              if (!confirm(`Снять с публикации «${room.name}»? История броней сохранится.`)) return;
              const removed = await mutate(`/api/rooms/${room.id}`, { method: 'DELETE' }, 'Аудитория снята с публикации.');
              if (removed && editing === room.id) resetForm();
            }}>Снять с публикации</button>
          </div></td>
        </tr>)}</tbody>
      </table></div>}
    </section>
  );
}
