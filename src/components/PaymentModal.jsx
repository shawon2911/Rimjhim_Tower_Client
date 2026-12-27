"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function PaymentModal({
  isOpen,
  onClose,
  flats = [],
  defaultMonth,
  onSuccess,
}) {
  const [flatId, setFlatId] = useState("");
  const [payer, setPayer] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(`${defaultMonth || "2026-12"}-01`);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [waterAmount, setWaterAmount] = useState(500);
  const [repairAmount, setRepairAmount] = useState(0);

  const totalAmount = Number(waterAmount || 0) + Number(repairAmount || 0);

  useEffect(() => {
    if (!isOpen) return;
    const first = flats[0];
    if (first) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
      setFlatId(String(first._id));
      setPayer(first.tenant || first.owner || "");
      setAmount(String(first.charge ?? 500));
    }
    setDate(`${defaultMonth || "2026-12"}-01`);
    setNote("");
    setError("");
  }, [isOpen, flats, defaultMonth]);

  if (!isOpen) return null;

  function handleFlatChange(nextId) {
    setFlatId(nextId);
    const selected = flats.find((f) => String(f._id) === String(nextId));
    if (selected) {
      setPayer(selected.tenant || selected.owner || "");
      if (selected.due > 0) {
        setAmount(String(selected.due));
      } else if (selected.charge) {
        setAmount(String(selected.charge));
      }
    }
  }

  async function handleSubmit(e) {
  e.preventDefault();
  setError("");

  const water = Number(waterAmount || 0);
  const repair = Number(repairAmount || 0);
  const totalAmount = water + repair;

  if (totalAmount <= 0) {
    setError("সঠিক টাকার পরিমাণ লিখুন");
    return;
  }

  const breakdown = [
    water > 0 ? { label: "পানি", amount: water } : null,
    repair > 0 ? { label: "অন্যান্য", amount: repair } : null,
  ].filter(Boolean);

  setSubmitting(true);

  try {
    await api.createPayment({
      flatId,
      payer: payer.trim(),
      amount: totalAmount,
      breakdown,
      date,
      note: note.trim(),
    });
    onSuccess?.();
    onClose?.();
  } catch (err) {
    setError(err.message || "জমা সেভ করা যায়নি");
  } finally {
    setSubmitting(false);
  }
}

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-3">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl space-y-3"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">সার্ভিস চার্জ জমা নিন</h2>
          <button type="button" onClick={onClose} className="text-sm text-slate-500">
            বন্ধ
          </button>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </p>
        )}

        <select
          value={flatId}
          onChange={(e) => handleFlatChange(e.target.value)}
          className="w-full rounded-lg border px-3 py-2 text-sm"
        >
          {flats.map((f) => (
            <option key={f._id} value={f._id}>
              {f.place} — {f.owner} {f.vacant ? "(খালি)" : ""}
            </option>
          ))}
        </select>

        <input
          type="text"
          required
          placeholder="জমাদানকারীর নাম"
          value={payer}
          onChange={(e) => setPayer(e.target.value)}
          className="w-full rounded-lg border px-3 py-2 text-sm"
        />

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs text-slate-500 mb-1">পানি (৳)</label>
            <input
              type="number"
              min="0"
              required
              placeholder="500"
              value={waterAmount}
              onChange={(e) => setWaterAmount(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-500 mb-1">অন্যান্য (৳)</label>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={repairAmount}
              onChange={(e) => setRepairAmount(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>

        <input
          type="text"
          placeholder="নোট (ঐচ্ছিক)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full rounded-lg border px-3 py-2 text-sm"
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-medium text-white disabled:opacity-60"
        >
          {submitting ? "সেভ হচ্ছে..." : "জমা নিশ্চিত করুন"}
        </button>
      </form>
    </div>
  );
}