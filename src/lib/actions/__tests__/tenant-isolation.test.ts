import { describe, it, expect, vi, beforeEach } from "vitest";

const mockPrisma = vi.hoisted(() => ({
  plan: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  expense: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    delete: vi.fn(),
  },
  equipment: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

const mockRequireTenant = vi.hoisted(() => vi.fn());

vi.mock("@/lib/prisma", () => ({
  prisma: mockPrisma,
  Prisma: { Decimal: Number },
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/security", () => ({
  requireTenant: mockRequireTenant,
  tenantWhere: (t: { role: string; organizationId: string | null }) =>
    t.role === "SUPER_ADMIN" && !t.organizationId
      ? {}
      : { organizationId: t.organizationId! },
}));

import { getPlansAction, deletePlanAction } from "../plans-actions";
import { getExpensesAction, deleteExpenseAction } from "../expenses-actions";
import { getEquipmentAction, deleteEquipmentAction } from "../inventory-actions";

describe("Multi-tenant isolation in Server Actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireTenant.mockResolvedValue({
      user: { id: "user-org-a", role: "ADMIN", organizationId: "org-a" },
      organizationId: "org-a",
      branchId: null,
      role: "ADMIN",
    });
  });

  it("getPlansAction siempre filtra por organizationId del tenant", async () => {
    mockPrisma.plan.findMany.mockResolvedValue([]);
    await getPlansAction();
    expect(mockPrisma.plan.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId: "org-a" },
      })
    );
  });

  it("deletePlanAction no elimina planes de otra organización", async () => {
    mockPrisma.plan.findFirst.mockResolvedValue(null);
    const res = await deletePlanAction("plan-from-org-b");
    expect(mockPrisma.plan.findFirst).toHaveBeenCalledWith({
      where: { id: "plan-from-org-b", organizationId: "org-a" },
    });
    expect(mockPrisma.plan.delete).not.toHaveBeenCalled();
    expect(res.success).toBe(false);
  });

  it("getExpensesAction siempre filtra por organizationId del tenant", async () => {
    mockPrisma.expense.findMany.mockResolvedValue([]);
    await getExpensesAction();
    expect(mockPrisma.expense.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId: "org-a" },
      })
    );
  });

  it("deleteExpenseAction no elimina egresos de otra organización", async () => {
    mockPrisma.expense.findFirst.mockResolvedValue(null);
    const res = await deleteExpenseAction("expense-from-org-b");
    expect(mockPrisma.expense.findFirst).toHaveBeenCalledWith({
      where: { id: "expense-from-org-b", organizationId: "org-a" },
    });
    expect(mockPrisma.expense.delete).not.toHaveBeenCalled();
    expect(res.success).toBe(false);
  });

  it("getEquipmentAction siempre filtra por organizationId del tenant", async () => {
    mockPrisma.equipment.findMany.mockResolvedValue([]);
    await getEquipmentAction();
    expect(mockPrisma.equipment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { organizationId: "org-a" },
      })
    );
  });

  it("deleteEquipmentAction no elimina equipos de otra organización", async () => {
    mockPrisma.equipment.findFirst.mockResolvedValue(null);
    const res = await deleteEquipmentAction("equip-from-org-b");
    expect(mockPrisma.equipment.findFirst).toHaveBeenCalledWith({
      where: { id: "equip-from-org-b", organizationId: "org-a" },
    });
    expect(mockPrisma.equipment.delete).not.toHaveBeenCalled();
    expect(res.success).toBe(false);
  });
});
