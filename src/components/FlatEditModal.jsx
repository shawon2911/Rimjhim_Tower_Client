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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-3">
  <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xl space-y-4">
    {/* Header */}
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E] text-sm">
          ✏️
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-900 leading-tight truncate">
            ফ্ল্যাট এডিট — {flat.place}
          </h2>
          <p className="text-[11px] text-slate-500">
            মালিক, ভাড়াটিয়া ও চার্জের তথ্য আপডেট
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
      >
        বন্ধ
      </button>
    </div>

    {/* Error */}
    {error && (
      <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
        {error}
      </div>
    )}

    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
          মালিকের নাম *
        </label>
        <input
          type="text"
          required
          value={owner}
          onChange={(e) => setOwner(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-600">
            ভাড়াটিয়া (ঐচ্ছিক)
          </label>
          <input
            type="text"
            value={tenant}
            onChange={(e) => setTenant(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-slate-600">
            ফোন নম্বর
          </label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
          মাসিক সার্ভিস চার্জ (৳)
        </label>
        <input
          type="number"
          required
          min="0"
          value={charge}
          onChange={(e) => setCharge(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 tabular-nums outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
        />
      </div>

      <div>
        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
          নোট (ঐচ্ছিক)
        </label>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
        />
      </div>

      <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
        <input
          type="checkbox"
          checked={vacant}
          onChange={(e) => setVacant(e.target.checked)}
          className="rounded accent-[#0F766E]"
        />
        ফ্ল্যাটটি বর্তমানে খালি (Vacant)
      </label>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-xl bg-[#0F766E] py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0d645d] active:scale-[0.99] disabled:opacity-60"
      >
        {submitting ? "সেভ হচ্ছে..." : "পরিবর্তন সেভ করুন"}
      </button>
    </form>
  </div>
</div>
  );
}