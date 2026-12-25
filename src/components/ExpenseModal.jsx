"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { uploadReceiptToImgBB } from "@/lib/uploadReceipt";

const METHODS = ["নগদ", "বিকাশ", "ব্যাংক", "অন্যান্য"];

export default function ExpenseModal({
  isOpen,
  onClose,
  categories = [],
  defaultMonth,
  onSuccess,
}) {
  const [category, setCategory] = useState(categories[0]?.name || "প্রিপেইড মিটার রিচার্জ");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(`${defaultMonth || "2026-12"}-01`);
  const [method, setMethod] = useState("নগদ");
  const [txid, setTxid] = useState("");
  const [receiptFile, setReceiptFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const receiptUrl = receiptFile
        ? await uploadReceiptToImgBB(receiptFile)
        : "";

      await api.createExpense({
        category,
        title: title.trim(),
        amount: Number(amount),
        date,
        method,
        txid: txid.trim(),
        receiptImage: receiptUrl,
      });

      setTitle("");
      setAmount("");
      setTxid("");
      setReceiptFile(null);
      onSuccess?.();
      onClose?.();
    } catch (err) {
      setError(err.message || "খরচ সেভ করা যায়নি");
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
          <h2 className="text-lg font-semibold">নতুন খরচ যোগ করুন</h2>
          <button type="button" onClick={onClose} className="text-sm text-gray-500">
            বন্ধ
          </button>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full rounded-lg border px-3 py-2 text-sm"
        >
          {categories.length > 0 ? (
            categories.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))
          ) : (
            <option value="প্রিপেইড মিটার রিচার্জ">প্রিপেইড মিটার রিচার্জ</option>
          )}
        </select>

        <input
          type="text"
          required
          placeholder="খরচের বিবরণ"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-lg border px-3 py-2 text-sm"
        />

        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            required
            min="1"
            placeholder="টাকা (৳)"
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

        <div className="grid grid-cols-2 gap-2">
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          >
            {METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="TxID (ঐচ্ছিক)"
            value={txid}
            onChange={(e) => setTxid(e.target.value)}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>

        <input
          type="file"
          accept="image/*"
          onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
          className="w-full text-sm text-gray-600"
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-medium text-white disabled:opacity-60"
        >
          {submitting ? "আপলোড ও সেভ হচ্ছে..." : "খরচ সেভ করুন"}
        </button>
      </form>
    </div>
  );
}