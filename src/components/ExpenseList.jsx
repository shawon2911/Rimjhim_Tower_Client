"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { formatBDT } from "@/lib/format";
import Image from "next/image";

export default function ExpenseList({
  expenses = [],
  isAdmin = false,
  onDeleted,
}) {
  const [previewUrl, setPreviewUrl] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");

  async function handleDelete(id) {
    if (!window.confirm("এই খরচটি মুছে ফেলতে চান?")) return;
    setError("");
    setDeletingId(String(id));
    try {
      await api.deleteExpense(id);
      onDeleted?.();
    } catch (err) {
      setError(err.message || "খরচ মুছে ফেলা যায়নি");
    } finally {
      setDeletingId("");
    }
  }

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm border border-slate-100 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">মাসিক খরচের বিবরণ</h2>
        <span className="text-xs text-slate-500">
          মোট এন্ট্রি: {expenses.length} টি
        </span>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      )}

      {expenses.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          এই মাসে কোনো খরচ যোগ করা হয়নি।
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {expenses.map((item) => (
            <div
              key={item._id}
              className="py-3 flex flex-wrap items-start justify-between gap-2"
            >
              <div className="space-y-0.5">
                <p className="text-sm font-medium">{item.title}</p>
                <p className="text-xs text-slate-500">
                  {item.category} • {item.date} • {item.method}
                  {item.txid ? ` • TxID: ${item.txid}` : ""}
                </p>
                {item.receiptImage && (
                  <button
                    type="button"
                    onClick={() => setPreviewUrl(item.receiptImage)}
                    className="text-xs font-medium text-sky-700 underline"
                  >
                    রশিদ দেখুন
                  </button>
                )}
              </div>

              <div className="text-right space-y-1">
                <p className="text-sm font-semibold text-rose-700">
                  {formatBDT(item.amount)}
                </p>
                {isAdmin && (
                  <button
                    type="button"
                    disabled={deletingId === String(item._id)}
                    onClick={() => handleDelete(item._id)}
                    className="text-xs text-slate-400 hover:text-rose-600"
                  >
                    {deletingId === String(item._id) ? "মুছছে..." : "মুছুন"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {previewUrl && (
        <div
          onClick={() => setPreviewUrl("")}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full rounded-2xl bg-white p-3 space-y-2"
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-sm font-medium">খরচের রশিদ</span>
              <button
                type="button"
                onClick={() => setPreviewUrl("")}
                className="text-sm text-slate-500"
              >
                বন্ধ
              </button>
            </div>
            <Image
                fill
              src={previewUrl}
              alt="Expense receipt"
              className="w-full max-h-[75vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </section>
  );
}