import { AppUser, MeResponse } from "@/types/general";
import { VerificationStatus, VerificationData } from "@/types/context.types"

import {
    ArrowDownLeft,
    ArrowUpRight,
    Send,
    Download,
    HandCoins,
    CreditCard,
} from 'lucide-react-native';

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

export function getVerificationFromProfile(profile: MeResponse): VerificationData {
    return {
        status: normalizeVerificationStatus(
            profile?.profile?.kycStatus,
        ),
        identityVerified: Boolean(profile?.profile?.identityVerified),
    };
}

function getExpiryTimeMs(expiresAt?: string | null): number | null {
    if (!expiresAt) return null;

    const trimmed = expiresAt.trim();
    const numericValue = Number(trimmed);

    if (Number.isFinite(numericValue)) {
        return numericValue < 1_000_000_000_000
            ? numericValue * 1000
            : numericValue;
    }

    const parsedDate = Date.parse(trimmed);
    return Number.isNaN(parsedDate) ? null : parsedDate;
}

export function hasSessionExpired(expiresAt?: string | null): boolean {
    const expiryTime = getExpiryTimeMs(expiresAt);
    return expiryTime !== null && expiryTime <= Date.now();
}

export function getTypeIcon(type: string) {
    switch (type?.toLowerCase()) {
        case 'deposit':
        case 'credit':
            return ArrowDownLeft;
        case 'withdraw':
        case 'debit':
            return ArrowUpRight;
        case 'send':
            return Send;
        case 'request':
        case 'receive':
            return HandCoins;
        case 'card_fund':
            return CreditCard;
        default:
            return Download;
    }
}

