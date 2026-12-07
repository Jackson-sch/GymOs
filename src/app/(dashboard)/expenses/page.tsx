import React from "react";
import { getExpensesAction, getExpenseCategoriesAction } from "@/lib/actions/expenses-actions";
import { ExpensesClient } from "./ExpensesClient";

export default async function ExpensesPage() {
  const [expensesRes, categoriesRes] = await Promise.all([
    getExpensesAction(),
    getExpenseCategoriesAction(),
  ]);

  const expenses = expensesRes.success ? (expensesRes.data as any[]) : [];
  const categories = categoriesRes.success ? (categoriesRes.data as any[]) : [];

  return (
    <div className="space-y-6 pb-10">
      <ExpensesClient expenses={expenses} categories={categories} />
    </div>
  );
}
