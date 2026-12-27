"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function PaymentModal({
  isOpen,
  onClose,
  flats = [],
  defaultMonth,
  payment = null,
  onSuccess,
}) {
  const isEdit = Boolean(payment?._id);

  const [flatId, setFlatId] = useState("");
  const [payer, setPayer] = useState("");
  const [date, setDate] = useState(`${defaultMonth || "2026-12"}-01`);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [waterAmount, setWaterAmount] = useState(500);
  const [repairAmount, setRepairAmount] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setError("");

    if (isEdit) {
      setFlatId(String(payment.flatId || flats[0]?._id || ""));
      setPayer(payment.payer || "");
      setDate(payment.date || `${defaultMonth || "2026-12"}-01`);
      setNote(payment.note || "");

      const breakdown = Array.isArray(payment.breakdown) ? payment.breakdown : [];
      const waterItem = breakdown.find((b) => b.label === "পানি");
      const otherItem = breakdown.find((b) => b.label !== "পানি");

      if (breakdown.length > 0) {
        setWaterAmount(Number(waterItem?.amount ?? 0));
        setRepairAmount(Number(otherItem?.amount ?? 0));
      } else {
        setWaterAmount(Number(payment.amount ?? 0));
        setRepairAmount(0);
      }
      return;
    }

    const first = flats[0];
    if (first) {
      setFlatId(String(first._id));
      setPayer(first.tenant || first.owner || "");
      setWaterAmount(Number(first.charge ?? 500));
    } else {
      setWaterAmount(500);
    }
    setRepairAmount(0);
    setDate(`${defaultMonth || "2026-12"}-01`);
    setNote("");
  }, [isOpen, isEdit, payment, flats, defaultMonth]);

  if (!isOpen) return null;

  function handleFlatChange(nextId) {
    setFlatId(nextId);
    if (isEdit) return;
    const selected = flats.find((f) => String(f._id) === String(nextId));
    if (selected) {
      setPayer(selected.tenant || selected.owner || "");
      if (selected.due > 0) {
        setWaterAmount(Number(selected.due));
        setRepairAmount(0);
      } else if (selected.charge) {
        setWaterAmount(Number(selected.charge));
        setRepairAmount(0);
      }
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const water = Number(waterAmount || 0);
    const repair = Number(repairAmount || 0);
    const totalAmount = water + repair;

    if (totalAmount < 0 || Number.isNaN(totalAmount)) {
      setError("সঠিক টাকার পরিমাণ লিখুন");
      return;
    }
    if (!isEdit && totalAmount <= 0) {
      setError("সঠিক টাকার পরিমাণ লিখুন");
      return;
    }

    const breakdown = [
      water > 0 ? { label: "পানি", amount: water } : null,
      repair > 0 ? { label: "অন্যান্য", amount: repair } : null,
    ].filter(Boolean);

    const payload = {
      flatId,
      payer: payer.trim(),
      amount: totalAmount,
      breakdown,
      date,
      note: note.trim(),
    };

    setSubmitting(true);
    try {
      if (isEdit) {
        await api.updatePayment(payment._id, payload);
      } else {
        await api.createPayment(payload);
      }
      onSuccess?.();
      onClose?.();
    } catch (err) {
      setError(err.message || "জমা সেভ করা যায়নি");
    } finally {
      setSubmitting(false);
    }
  }

  return (
   <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-3">
  <form
    onSubmit={handleSubmit}
    className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xl space-y-3.5"
  >
    {/* Header */}
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E] text-sm">
          {isEdit ? "✏️" : "💳"}
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-900 leading-tight truncate">
            {isEdit ? "জমা এডিট করুন" : "সার্ভিস চার্জ জমা নিন"}
          </h2>
          <p className="text-[11px] text-slate-500">
            {isEdit ? "বিদ্যমান জমার তথ্য আপডেট" : "ফ্ল্যাটের মাসিক জমা রেকর্ড"}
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

    {/* Flat Select */}
    <div>
      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
        ফ্ল্যাট / ইউনিট
      </label>
      <select
        value={flatId}
        onChange={(e) => handleFlatChange(e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
      >
        {flats.map((f) => (
          <option key={f._id} value={f._id}>
            {f.place} — {f.owner} {f.vacant ? "(খালি)" : ""}
          </option>
        ))}
      </select>
    </div>

    {/* Payer */}
    <div>
      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
        জমাদানকারীর নাম *
      </label>
      <input
        type="text"
        required
        placeholder="জমাদানকারীর নাম"
        value={payer}
        onChange={(e) => setPayer(e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
      />
    </div>

    {/* Amounts & Date */}
    <div className="grid grid-cols-2 gap-2.5">
      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          পানি (৳) *
        </label>
        <input
          type="number"
          min="0"
          required
          value={waterAmount}
          onChange={(e) => setWaterAmount(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 tabular-nums outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
        />
      </div>

      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          অন্যান্য (৳)
        </label>
        <input
          type="number"
          min="0"
          value={repairAmount}
          onChange={(e) => setRepairAmount(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 tabular-nums outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
        />
      </div>

      <div className="col-span-2">
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          তারিখ *
        </label>
        <input
          type="date"
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
        />
      </div>
    </div>

    {/* Note */}
    <div>
      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
        নোট (ঐচ্ছিক)
      </label>
      <input
        type="text"
        placeholder="নোট (ঐচ্ছিক)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
      />
    </div>

    {/* Submit */}
    <button
      type="submit"
      disabled={submitting}
      className="w-full rounded-xl bg-[#0F766E] py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0d645d] active:scale-[0.99] disabled:opacity-60"
    >
      {submitting
        ? "সেভ হচ্ছে..."
        : isEdit
          ? "আপডেট করুন"
          : "জমা নিশ্চিত করুন"}
    </button>
  </form>
</div>
  );
}