"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { formatBDT } from "@/lib/format";

export default function PaymentList({ payments = [], isAdmin = false, onEdit, onDeleted }) {
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");

  async function handleDelete(id) {
    if (!window.confirm("এই জমাটি মুছে ফেলতে চান?")) return;
    setError("");
    setDeletingId(String(id));
    try {
      await api.deletePayment(id);
      onDeleted?.();
    } catch (err) {
      setError(err.message || "জমা মুছে ফেলা যায়নি");
    } finally {
      setDeletingId("");
    }
  }

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">মাসিক জমার বিবরণ</h2>
        <span className="text-xs text-slate-500">মোট এন্ট্রি: {payments.length} টি</span>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
      )}

      {payments.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          এই মাসে কোনো জমা রেকর্ড করা হয়নি।
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {payments.map((item) => (
            <div key={item._id} className="py-3 flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-medium">{item.place || item.flatName || "ফ্ল্যাট"}</p>
                <p className="text-xs text-slate-500">
                  {item.payer} • {item.date}
                  {item.note ? ` • ${item.note}` : ""}
                </p>
              </div>
              <div className="text-right space-y-1">
                <p className="text-sm font-semibold text-emerald-700">
                  {formatBDT(item.amount)}
                </p>
                <div className="flex gap-3">
                  {isAdmin && onEdit && (
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      className="text-xs font-semibold text-[#0F766E] hover:underline"
                    >
                      এডিট
                    </button>
                  )}
                {isAdmin && (
                  <button
                    type="button"
                    disabled={deletingId === String(item._id)}
                    onClick={() => handleDelete(item._id)}
                    className="text-xs text-rose-700 hover:text-rose-600 hover:underline"
                  >
                    {deletingId === String(item._id) ? "মুছছে..." : "মুছুন"}
                  </button>
                )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}