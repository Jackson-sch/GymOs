import type { SaasPlanTier } from "@/lib/saas-plans";

export interface SuperAdminOrganization {
  id: string;
  name: string;
  slug: string;
  subdomain?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  logo?: string | null;
  isActive: boolean;
  planTier?: SaasPlanTier | string | null;
  monthlyPrice?: number | string | { toString(): string } | null;
  maxMembers?: number;
  maxTrainers?: number;
  createdAt: string | Date;
  _count?: {
    members: number;
    users: number;
    plans: number;
    trainers: number;
  };
  users?: Array<{ email: string; name: string }>;
}

export interface SuperAdminStats {
  totalOrganizations: number;
  activeOrganizations: number;
  totalMembers: number;
  totalUsers: number;
  totalRevenue: number;
  estimatedMRR: number;
}
