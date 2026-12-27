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
   <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-3">
  <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xl space-y-4">
    {/* Header */}
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E] text-sm">
          🏠
        </span>
        <div>
          <h2 className="text-base font-bold text-slate-900 leading-tight">
            ফ্ল্যাট ম্যানেজমেন্ট
          </h2>
          <p className="text-[11px] text-slate-500">
            ফ্ল্যাট তালিকা, স্ট্যাটাস ও নতুন ইউনিট
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
      >
        বন্ধ
      </button>
    </div>

    {/* Sub-tabs */}
    <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100/90 p-1 border border-slate-200/70">
      <button
        type="button"
        onClick={() => setTab("list")}
        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
          tab === "list"
            ? "bg-[#0F766E] text-white shadow-2xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        সব ফ্ল্যাট ({flats.length})
      </button>
      <button
        type="button"
        onClick={() => setTab("add")}
        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
          tab === "add"
            ? "bg-[#0F766E] text-white shadow-2xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        + নতুন ফ্ল্যাট
      </button>
    </div>

    {/* Error */}
    {error && (
      <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
        {error}
      </div>
    )}

    {tab === "list" ? (
      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-slate-50/40 px-3">
        {flats.map((flat) => (
          <div
            key={flat._id}
            className="py-3 flex items-center justify-between gap-2.5"
          >
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">
                {flat.place}
              </p>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {flat.owner} • চার্জ: <span className="font-semibold text-slate-700 tabular-nums">৳{flat.charge}</span>
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={busyId === String(flat._id)}
                onClick={() => handleToggleVacant(flat)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition active:scale-95 ${
                  flat.vacant
                    ? "bg-amber-100 text-amber-800 hover:bg-amber-200/80"
                    : "bg-emerald-100 text-[#047857] hover:bg-emerald-200/80"
                }`}
              >
                {busyId === String(flat._id)
                  ? "..."
                  : flat.vacant
                    ? "খালি"
                    : "চালু"}
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onEditFlat?.(flat)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-95"
                >
                  এডিট
                </button>
              )}

              <button
                type="button"
                disabled={busyId === String(flat._id)}
                onClick={() => handleDeleteFlat(flat)}
                className="rounded-lg border border-rose-200 bg-rose-50/60 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100 active:scale-95"
              >
                মুছুন
              </button>
            </div>
          </div>
        ))}
      </div>
    ) : (
      <form onSubmit={handleAddFlat} className="space-y-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            ফ্ল্যাট / ইউনিটের নাম
          </label>
          <input
            type="text"
            required
            placeholder="যেমন: ৭ তলা উত্তর"
            value={place}
            onChange={(e) => setPlace(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            মালিকের নাম
          </label>
          <input
            type="text"
            required
            placeholder="মালিকের নাম"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              ভাড়াটিয়া (ঐচ্ছিক)
            </label>
            <input
              type="text"
              placeholder="ভাড়াটিয়া"
              value={tenant}
              onChange={(e) => setTenant(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              ফোন (ঐচ্ছিক)
            </label>
            <input
              type="text"
              placeholder="ফোন"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-0.5">
          <div className="flex-1 max-w-40">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              মাসিক চার্জ (৳)
            </label>
            <input
              type="number"
              required
              min="0"
              value={charge}
              onChange={(e) => setCharge(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 tabular-nums outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
            />
          </div>

          <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-slate-700 cursor-pointer mt-4">
            <input
              type="checkbox"
              checked={vacant}
              onChange={(e) => setVacant(e.target.checked)}
              className="rounded accent-[#0F766E]"
            />
            খালি (Vacant)
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-[#0F766E] py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0d645d] active:scale-[0.99] disabled:opacity-60"
        >
          {submitting ? "যোগ হচ্ছে..." : "ফ্ল্যাট সেভ করুন"}
        </button>
      </form>
    )}
  </div>
</div>
  );
}