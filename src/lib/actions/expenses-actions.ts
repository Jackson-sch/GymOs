"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireTenant, tenantWhere } from "../security";

export async function getExpensesAction() {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const expenses = await prisma.expense.findMany({
      where: tenantWhere(tenant),
      include: {
        category: true,
      },
      orderBy: {
        date: "desc",
      },
    });

    // Serialize Decimal amounts to strings or floats for the client
    const serialized = expenses.map(expense => ({
      ...expense,
      amount: expense.amount.toNumber(),
    }));

    return { success: true, data: serialized };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

import { type ExpenseStatus } from "@prisma/client";

export interface ExpenseInput {
  amount: number | string;
  description: string;
  date?: string | Date;
  categoryId: string;
  reference?: string;
  status?: string;
}

export async function createExpenseAction(data: ExpenseInput) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const category = await prisma.expenseCategory.findFirst({
      where: { id: data.categoryId, ...tenantWhere(tenant) },
    });
    if (!category) return { success: false, error: "Categoría no encontrada" };

    const expense = await prisma.expense.create({
      data: {
        amount: typeof data.amount === 'string' ? parseFloat(data.amount) : data.amount,
        description: data.description,
        date: data.date ? new Date(data.date) : new Date(),
        categoryId: data.categoryId,
        reference: data.reference,
        status: (data.status as ExpenseStatus) || "COMPLETED",
        organizationId: tenant.organizationId ?? null,
      },
      include: {
        category: true,
      },
    });
    revalidatePath("/expenses");
    revalidatePath("/reports");
    revalidatePath("/dashboard");
    
    return { 
      success: true, 
      data: {
        ...expense,
        amount: expense.amount.toNumber(),
      }
    };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteExpenseAction(id: string) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const existing = await prisma.expense.findFirst({ where: { id, ...tenantWhere(tenant) } });
    if (!existing) return { success: false, error: "Egreso no encontrado" };

    await prisma.expense.delete({
      where: { id },
    });
    revalidatePath("/expenses");
    revalidatePath("/reports");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getExpenseCategoriesAction() {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const categories = await prisma.expenseCategory.findMany({
      where: tenantWhere(tenant),
      orderBy: { name: "asc" },
    });
    return { success: true, data: categories };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function createExpenseCategoryAction(data: { name: string; description?: string; color?: string }) {
  try {
    const tenant = await requireTenant(["ADMIN", "SUPER_ADMIN"]);
    const category = await prisma.expenseCategory.create({
      data: {
        ...data,
        organizationId: tenant.organizationId ?? null,
      },
    });
    return { success: true, data: category };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
