
export interface UserLocation {
  countryCode: string;
  countryName: string;
  state: string;
  city: string;
}

export type VerificationStatus =
  | "unverified"
  | "pending"
  | "verified"
  | "failed";

export interface VerificationData {
  status: VerificationStatus;
  country?: string;
  countryCode?: string;
  documentType?: string;
  submittedAt?: string;
  failReason?: string;
  verifiedName?: string;
  identityVerified?: boolean;
  session?: string | null;
}

export interface DeviceInfo {
  id: string;
  name: string;
  location: string;
  lastActive: string;
  isCurrent: boolean;
  platform: string;
}

