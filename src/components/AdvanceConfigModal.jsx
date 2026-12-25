"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { formatBDT } from "@/lib/format";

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
  onSuccess,
}) {
  const [tab, setTab] = useState("advance"); // "advance" | "config"
  const [advances, setAdvances] = useState([]);
  const [flatId, setFlatId] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [settleAmount, setSettleAmount] = useState("");

  const [buildingName, setBuildingName] = useState("");
  const [openingBalance, setOpeningBalance] = useState("0");

  const [loading, setLoading] = useState(false);    
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [showHistory, setShowHistory] = useState(false);


  useEffect(() => {
  if (!isOpen) return;
   // eslint-disable-next-line react-hooks/set-state-in-effect
  setDate(getTodayDate());
  // ...
}, [isOpen, config]);

  useEffect(() => {
    if (!isOpen) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setError("");
    setDate(getTodayDate());
    setBuildingName(config?.buildingName || "রিমঝিম টাওয়ার");
    setOpeningBalance(String(config?.openingBalance ?? 0));

    let active = true;
    async function loadAdvances() {
      setLoading(true);
      try {
        const res = await api.getAdvances();
        if (active) setAdvances(res.advances || []);
      } catch (err) {
        if (active) setError(err.message || "অগ্রিম তালিকা লোড করা যায়নি");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAdvances();
    return () => {
      active = false;
    };
  }, [isOpen, config]);

  if (!isOpen) return null;

  async function refreshAdvances() {
    const res = await api.getAdvances();
    setAdvances(res.advances || []);
  }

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
      setFlatId("");
      setAmount("");
      setDate(getTodayDate());
      setNote("");
      await refreshAdvances();
      setShowHistory(false);
      onSuccess?.();
    } catch (err) {
      setError(err.message || "অগ্রিম যোগ করা যায়নি");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSettle(id) {
    const val = Number(settleAmount);
    if (!val || val <= 0) {
      setError("সমন্বয়ের সঠিক টাকা লিখুন");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await api.settleAdvance(id, val);
      setSettleAmount("");
      await refreshAdvances();
      onSuccess?.();
    } catch (err) {
      setError(err.message || "অগ্রিম সমন্বয় করা যায়নি");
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


  const activeAdvances = advances.filter(
  (adv) => Number(adv.amount || 0) - Number(adv.settled || 0) > 0
);
const settledAdvances = advances.filter(
  (adv) => Number(adv.amount || 0) - Number(adv.settled || 0) <= 0
);
const displayedAdvances = showHistory ? settledAdvances : activeAdvances;


  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-3">
      <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-white p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">অগ্রিম ও সেটিংস</h2>
          <button type="button" onClick={onClose} className="text-sm text-slate-500">
            বন্ধ
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("advance")}
            className={`rounded-xl px-3 py-1.5 text-sm ${
              tab === "advance" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
            }`}
          >
            অগ্রিম হিসাব
          </button>
          <button
            type="button"
            onClick={() => setTab("config")}
            className={`rounded-xl px-3 py-1.5 text-sm ${
              tab === "config" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
            }`}
          >
            শুরুর জের / সেটিংস
          </button>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
        )}

        {tab === "advance" ? (
          <div className="space-y-4">
            <form onSubmit={handleCreateAdvance} className="space-y-2.5">
              <select
                required
                value={flatId}
                onChange={(e) => setFlatId(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm bg-white"
              >
                <option value="">ফ্ল্যাট নির্বাচন করুন</option>
                {flats.map((f) => (
                  <option key={f._id} value={f._id}>
                    {f.place} ({f.owner})
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="অগ্রিম টাকা (৳)"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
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
                className="w-full rounded-xl bg-slate-900 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {submitting ? "যোগ হচ্ছে..." : "অগ্রিম যোগ করুন"}
              </button>
            </form>

            <div className="flex gap-2 border-t pt-3">
                <button
                    type="button"
                    onClick={() => setShowHistory(false)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                    !showHistory ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                >
                    সক্রিয় ({activeAdvances.length})
                </button>
                <button
                    type="button"
                    onClick={() => setShowHistory(true)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                    showHistory ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                >
                    সম্পন্ন হিস্ট্রি ({settledAdvances.length})
                </button>
                </div>

            <div className="divide-y divide-slate-100 border-t pt-2">
              {loading ? (
                <p className="py-4 text-center text-xs text-slate-500">লোড হচ্ছে...</p>
              ) : displayedAdvances.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">
                  {showHistory
                    ? "কোনো সম্পন্ন অগ্রিম হিস্ট্রি নেই।"
                    : "কোনো সক্রিয় অগ্রিম রেকর্ড নেই।"}
                </p>
              ) : (
                displayedAdvances.map((adv) => {
                  const remaining = Math.max(
                    0,
                    Number(adv.amount || 0) - Number(adv.settled || 0)
                  );
                  return (
                    <div key={adv._id} className="py-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">
                          {adv.flatPlace || adv.flatLabel || "অগ্রিম"}
                        </span>
                        <span className="font-semibold text-emerald-700">
                          বাকি: {formatBDT(remaining)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        মোট: {formatBDT(adv.amount || 0)}
                        {adv.date ? ` • ${adv.date}` : ""}
                        {adv.note ? ` • ${adv.note}` : ""}
                      </p>
                      {remaining > 0 && (
                        <div className="flex gap-2">
                          <input
                            type="number"
                            min="1"
                            placeholder="সমন্বয় টাকা"
                            value={settleAmount}
                            onChange={(e) => setSettleAmount(e.target.value)}
                            className="w-32 rounded-lg border px-2.5 py-1 text-xs"
                          />
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleSettle(adv._id)}
                            className="rounded-lg bg-emerald-700 px-3 py-1 text-xs text-white"
                          >
                            সমন্বয় করুন
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveConfig} className="space-y-3">
            <input
              type="text"
              required
              placeholder="বিল্ডিংয়ের নাম"
              value={buildingName}
              onChange={(e) => setBuildingName(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <input
              type="number"
              required
              placeholder="শুরুর জের / Opening Balance (৳)"
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-medium text-white disabled:opacity-60"
            >
              {submitting ? "সেভ হচ্ছে..." : "সেটিংস সংরক্ষণ করুন"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}