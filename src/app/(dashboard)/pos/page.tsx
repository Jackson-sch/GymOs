import React from "react";
import { getPosDataAction } from "@/lib/actions/pos-actions";
import { PosClient } from "./PosClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function PosPage() {
  const res = await getPosDataAction();
  const payload =
    res.success && res.data
      ? res.data
      : {
          products: [],
          sales: [],
          members: [],
          kpis: {
            productCount: 0,
            lowStockCount: 0,
            todaySalesCount: 0,
            todayTotal: 0,
          },
        };

  return (
    <div className="pb-10">
      <PosClient
        initialProducts={payload.products as any[]}
        initialSales={payload.sales as any[]}
        members={payload.members as any[]}
        kpis={payload.kpis}
      />
    </div>
  );
}
