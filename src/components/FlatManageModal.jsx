"use client";

import { useState } from "react";
import { api } from "@/lib/api";

export default function FlatManageModal({ isOpen, onClose, flats = [], isAdmin = false, onEditFlat, onSuccess }) {
  const [tab, setTab] = useState("list");
  const [place, setPlace] = useState("");
  const [owner, setOwner] = useState("");
  const [tenant, setTenant] = useState("");
  const [phone, setPhone] = useState("");
  const [charge, setCharge] = useState("500");
  const [vacant, setVacant] = useState(false);

  const [busyId, setBusyId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  

  if (!isOpen) return null;

  async function handleToggleVacant(flat) {
    setError("");
    setBusyId(String(flat._id));
    try {
      await api.updateFlat(flat._id, { vacant: !flat.vacant });
      onSuccess?.();
    } catch (err) {
      setError(err.message || "স্ট্যাটাস আপডেট করা যায়নি");
    } finally {
      setBusyId("");
    }
  }

  async function handleDeleteFlat(flat) {
    if (!window.confirm(`"${flat.place}" ফ্ল্যাটটি মুছে ফেলতে চান?`)) return;
    setError("");
    setBusyId(String(flat._id));
    try {
      await api.deleteFlat(flat._id);
      onSuccess?.();
    } catch (err) {
      setError(err.message || "ফ্ল্যাট মুছে ফেলা যায়নি");
    } finally {
      setBusyId("");
    }
  }

  async function handleAddFlat(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.createFlat({
        place: place.trim(),
        owner: owner.trim(),
        tenant: tenant.trim(),
        phone: phone.trim(),
        charge: Number(charge),
        vacant,
      });
      setPlace("");
      setOwner("");
      setTenant("");
      setPhone("");
      setCharge("500");
      setVacant(false);
      setTab("list");
      onSuccess?.();
    } catch (err) {
      setError(err.message || "নতুন ফ্ল্যাট যোগ করা যায়নি");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-3">
      <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">ফ্ল্যাট ম্যানেজমেন্ট</h2>
          <button type="button" onClick={onClose} className="text-sm text-slate-500">
            বন্ধ
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("list")}
            className={`rounded-xl px-3 py-1.5 text-sm ${
              tab === "list" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
            }`}
          >
            সব ফ্ল্যাট ({flats.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("add")}
            className={`rounded-xl px-3 py-1.5 text-sm ${
              tab === "add" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
            }`}
          >
            + নতুন ফ্ল্যাট
          </button>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        )}

        {tab === "list" ? (
          <div className="divide-y divide-slate-100">
            {flats.map((flat) => (
              <div
                key={flat._id}
                className="py-2.5 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-medium">{flat.place}</p>
                  <p className="text-xs text-slate-500">
                    {flat.owner} • চার্জ: ৳{flat.charge}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyId === String(flat._id)}
                    onClick={() => handleToggleVacant(flat)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                      flat.vacant
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {busyId === String(flat._id)
                      ? "..."
                      : flat.vacant
                      ? "খালি"
                      : "চালু"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === String(flat._id)}
                    onClick={() => handleDeleteFlat(flat)}
                    className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs text-rose-700"
                  >
                    মুছুন
                  </button>
                  {isAdmin && (
                        <button
                            type="button"
                            onClick={() => onEditFlat?.(flat)}
                            className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                        >
                            এডিট
                        </button>
                        )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <form onSubmit={handleAddFlat} className="space-y-3">
            <input
              type="text"
              required
              placeholder="ফ্ল্যাট/ইউনিটের নাম (যেমন: ৭ তলা উত্তর)"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="মালিকের নাম"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="ভাড়াটিয়া (ঐচ্ছিক)"
                value={tenant}
                onChange={(e) => setTenant(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="ফোন (ঐচ্ছিক)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <input
                type="number"
                required
                min="0"
                value={charge}
                onChange={(e) => setCharge(e.target.value)}
                className="w-36 rounded-lg border px-3 py-2 text-sm"
              />
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={vacant}
                  onChange={(e) => setVacant(e.target.checked)}
                />
                খালি (Vacant)
              </label>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-medium text-white disabled:opacity-60"
            >
              {submitting ? "যোগ হচ্ছে..." : "ফ্ল্যাট সেভ করুন"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}