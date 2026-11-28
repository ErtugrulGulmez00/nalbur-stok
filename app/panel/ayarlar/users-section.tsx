"use client";

import { useState } from "react";

type U = { id: string; name: string; email: string; role: string; createdAt: Date };

export function UsersSection({
  currentUserId,
  users,
  onAdd,
  onRemove,
}: {
  currentUserId: string;
  users: U[];
  onAdd: (f: FormData) => Promise<void>;
  onRemove: (f: FormData) => Promise<void>;
}) {
  const [showForm, setShowForm] = useState(false);

  return (
    <div className="card">
      <div className="card-head">
        <div className="card-title">Kullanıcılar ({users.length})</div>
        <button onClick={() => setShowForm((v) => !v)} className="btn btn-sm">
          {showForm ? "İptal" : "+ Yeni Kullanıcı"}
        </button>
      </div>

      {showForm && (
        <form action={onAdd} style={{ padding: 22, borderBottom: "1px solid var(--line)", background: "var(--surface-2)" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
            <div>
              <label className="label">Ad</label>
              <input name="name" required className="inp" placeholder="Çırak Hasan" />
            </div>
            <div>
              <label className="label">Rol</label>
              <select name="role" className="inp" defaultValue="cashier">
                <option value="cashier">Tezgahtar</option>
                <option value="owner">Patron (tüm yetkiler)</option>
              </select>
            </div>
            <div>
              <label className="label">E-posta</label>
              <input name="email" type="email" required className="inp" placeholder="hasan@eposta.com" />
            </div>
            <div>
              <label className="label">Geçici Şifre</label>
              <input name="password" type="password" required minLength={6} className="inp" placeholder="En az 6 karakter" />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">Kullanıcıyı Ekle</button>
        </form>
      )}

      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Ad</th>
              <th>E-posta</th>
              <th>Rol</th>
              <th style={{ width: 120, textAlign: "right" }}></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td style={{ fontWeight: 500 }}>
                  {u.name}
                  {u.id === currentUserId && <span className="pill good" style={{ marginLeft: 8 }}>Sen</span>}
                </td>
                <td className="muted num">{u.email}</td>
                <td>
                  <span className={"pill " + (u.role === "owner" ? "good" : "neutral")}>
                    {u.role === "owner" ? "Patron" : "Tezgahtar"}
                  </span>
                </td>
                <td style={{ textAlign: "right" }}>
                  {u.id !== currentUserId && (
                    <form action={onRemove} style={{ display: "inline" }}>
                      <input type="hidden" name="id" value={u.id} />
                      <button type="submit" className="btn btn-sm btn-danger">Sil</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
