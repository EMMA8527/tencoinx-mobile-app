import { AppUser } from "@/types/general";
import { VerificationStatus } from "@/types/context.types"

export function normalizeUser(raw: any): AppUser {
    const legacyNameParts = typeof raw.fullName === "string"
        ? raw.fullName.trim().split(/\s+/).filter(Boolean)
        : [];
    return {
        id: raw.id ?? "",
        uid: raw.uid ?? "",
        firstName: raw.firstName ?? legacyNameParts[0] ?? "",
        lastName: raw.lastName ?? (legacyNameParts.slice(1).join(" ") || legacyNameParts[0] || ""),
        otherName: raw.otherName ?? null,
        username: raw.username ?? "",
        email: raw.email ?? "",
        phone: raw.phone ?? "",
        kycLevel: raw.kycLevel ?? 1,
        kycStatus: raw.kycStatus ?? "pending",
        userType: raw.userType ?? "Personal",
    };
}

export function formatUserName(user?: {
    firstName?: string | null;
    otherName?: string | null;
    lastName?: string | null;
} | null): string {
    return [user?.firstName, user?.otherName, user?.lastName]
        .map((part) => part?.trim())
        .filter((part): part is string => Boolean(part))
        .join(" ");
}

export function normalizeVerificationStatus(status?: string): VerificationStatus {
    const value = String(status || "").toLowerCase();
    if (
        value === "verified" ||
        value === "pending" ||
        value === "failed" ||
        value === "unverified"
    ) {
        return value;
    }
    return "unverified";
}
