"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

function getTodayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function AdvanceConfigModal({
  isOpen,
  onClose,
  config,
  flats = [],
  initialTab = "advance",
  onSuccess,
}) {
  const [tab, setTab] = useState(initialTab); // "advance" | "config"
  const [flatId, setFlatId] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");

  const [buildingName, setBuildingName] = useState("");
  const [openingBalance, setOpeningBalance] = useState("0");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
     // eslint-disable-next-line react-hooks/set-state-in-effect
    setTab(initialTab);
    setError("");
    setFlatId("");
    setAmount("");
    setNote("");
    setDate(getTodayDate());
    setBuildingName(config?.buildingName || "রিমঝিম টাওয়ার");
    setOpeningBalance(String(config?.openingBalance ?? 0));
  }, [isOpen, config, initialTab]);

  if (!isOpen) return null;

  async function handleCreateAdvance(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.createAdvance({
        flatId,
        amount: Number(amount),
        date,
        note: note.trim(),
      });
      onSuccess?.();
      onClose?.();
    } catch (err) {
      setError(err.message || "অগ্রিম যোগ করা যায়নি");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveConfig(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.updateConfig({
        buildingName: buildingName.trim(),
        openingBalance: Number(openingBalance),
      });
      onSuccess?.();
      onClose?.();
    } catch (err) {
      setError(err.message || "সেটিংস সেভ করা যায়নি");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-3">
  <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xl space-y-4">
    {/* Header */}
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0F766E]/10 text-[#0F766E] text-sm">
          ⚙️
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-900 leading-tight truncate">
            অগ্রিম ও সেটিংস
          </h2>
          <p className="text-[11px] text-slate-500">
            নতুন অগ্রিম এন্ট্রি ও বিল্ডিং কনফিগারেশন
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

    {/* Tabs */}
    <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100/90 p-1 border border-slate-200/70">
      <button
        type="button"
        onClick={() => setTab("advance")}
        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
          tab === "advance"
            ? "bg-[#0F766E] text-white shadow-2xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        অগ্রিম হিসাব
      </button>
      <button
        type="button"
        onClick={() => setTab("config")}
        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
          tab === "config"
            ? "bg-[#0F766E] text-white shadow-2xs"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        শুরুর জের / সেটিংস
      </button>
    </div>

    {/* Error */}
    {error && (
      <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
        {error}
      </div>
    )}

    {tab === "advance" ? (
      <form onSubmit={handleCreateAdvance} className="space-y-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            ফ্ল্যাট / ইউনিট *
          </label>
          <select
            required
            value={flatId}
            onChange={(e) => setFlatId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
          >
            <option value="">ফ্ল্যাট নির্বাচন করুন</option>
            {flats.map((f) => (
              <option key={f._id} value={f._id}>
                {f.place} ({f.owner})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              অগ্রিম টাকা (৳) *
            </label>
            <input
              type="number"
              required
              min="1"
              placeholder="অগ্রিম টাকা (৳)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 tabular-nums outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              তারিখ *
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
            />
          </div>
        </div>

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

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-[#0F766E] py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0d645d] active:scale-[0.99] disabled:opacity-60"
        >
          {submitting ? "যোগ হচ্ছে..." : "অগ্রিম যোগ করুন"}
        </button>
      </form>
    ) : (
      <form onSubmit={handleSaveConfig} className="space-y-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            বিল্ডিংয়ের নাম *
          </label>
          <input
            type="text"
            required
            placeholder="বিল্ডিংয়ের নাম"
            value={buildingName}
            onChange={(e) => setBuildingName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            শুরুর জের / Opening Balance (৳) *
          </label>
          <input
            type="number"
            required
            placeholder="শুরুর জের / Opening Balance (৳)"
            value={openingBalance}
            onChange={(e) => setOpeningBalance(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 tabular-nums outline-none transition focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/15"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-[#0F766E] py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 active:scale-[0.99] disabled:opacity-60"
        >
          {submitting ? "সেভ হচ্ছে..." : "সেটিংস সংরক্ষণ করুন"}
        </button>
      </form>
    )}
  </div>
</div>
  );
}