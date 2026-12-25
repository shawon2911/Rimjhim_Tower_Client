"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function FlatEditModal({
  isOpen,
  flat,
  onClose,
  onSuccess,
}) {
  const [owner, setOwner] = useState("");
  const [tenant, setTenant] = useState("");
  const [phone, setPhone] = useState("");
  const [charge, setCharge] = useState("500");
  const [vacant, setVacant] = useState(false);
  const [note, setNote] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen || !flat) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setError("");
    setOwner(flat.owner || "");
    setTenant(flat.tenant || "");
    setPhone(flat.phone || "");
    setCharge(String(flat.charge ?? 500));
    setVacant(Boolean(flat.vacant));
    setNote(flat.note || "");
  }, [isOpen, flat]);

  if (!isOpen || !flat) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.updateFlat(flat._id, {
        owner: owner.trim(),
        tenant: tenant.trim(),
        phone: phone.trim(),
        charge: Number(charge),
        vacant,
        note: note.trim(),
      });
      onSuccess?.();
      onClose?.();
    } catch (err) {
      setError(err.message || "ফ্ল্যাটের তথ্য আপডেট করা যায়নি");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-3">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">
            ফ্ল্যাট এডিট — {flat.place}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-slate-500"
          >
            বন্ধ
          </button>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs text-slate-600">মালিকের নাম *</label>
            <input
              type="text"
              required
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs text-slate-600">ভাড়াটিয়া (ঐচ্ছিক)</label>
              <input
                type="text"
                value={tenant}
                onChange={(e) => setTenant(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-600">ফোন নম্বর</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-600">মাসিক সার্ভিস চার্জ (৳)</label>
            <input
              type="number"
              required
              min="0"
              value={charge}
              onChange={(e) => setCharge(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-600">নোট (ঐচ্ছিক)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={vacant}
              onChange={(e) => setVacant(e.target.checked)}
            />
            ফ্ল্যাটটি বর্তমানে খালি (Vacant)
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-medium text-white disabled:opacity-60"
          >
            {submitting ? "সেভ হচ্ছে..." : "পরিবর্তন সেভ করুন"}
          </button>
        </form>
      </div>
    </div>
  );
}