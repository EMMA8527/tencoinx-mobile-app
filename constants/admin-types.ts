export type KYCStatus = 'pending' | 'approved' | 'failed' | 'not_started';
export type AccountStatus = 'active' | 'suspended' | 'frozen';
export type TransactionType = 'crypto' | 'fiat' | 'card';
export type TransactionDirection = 'deposit' | 'withdrawal' | 'transfer' | 'conversion';
export type TransactionStatus = 'completed' | 'pending' | 'failed' | 'flagged';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type APIProvider = 'WhiteBIT' | 'Yellow Card' | 'Termii' | 'Dojah' | 'FlutterWave' | 'Bridge Cards' | 'Resend';
export type APIStatus = 'connected' | 'degraded' | 'disconnected';
export type AdminRole = 'super_admin' | 'admin_manager' | 'compliance' | 'finance' | 'support' | 'viewer';
export type VIPTier = 'bronze' | 'silver' | 'gold' | 'platinum';
export type RateMode = 'auto' | 'manual';

export interface AdminUser {
  id: string;
  name: string;
  role: AdminRole;
  avatar?: string;
}

export interface AppUser {
  id: string;
  firstName: string;
  lastName: string;
  otherName?: string;
  email: string;
  phone: string;
  country: string;
  kycStatus: KYCStatus;
  accountStatus: AccountStatus;
  registeredAt: string;
  lastLogin: string;
  deviceType: 'iOS' | 'Android';
  totalTransactions: number;
  totalVolume: number;
  riskScore: number;
  vipTier?: VIPTier;
}

export interface Transaction {
  id: string;
  date: string;
  userId: string;
  userName: string;
  type: TransactionType;
  direction: TransactionDirection;
  amount: number;
  currency: string;
  fee: number;
  status: TransactionStatus;
  bankName?: string;
  cryptoNetwork?: string;
  riskScore: RiskLevel;
  approvedBy?: string;
  senderName?: string;
  senderBank?: string;
  senderAccountNumber?: string;
  senderCountry?: string;
  receiverName?: string;
  receiverBank?: string;
  receiverAccountNumber?: string;
  receiverCountry?: string;
  walletAddress?: string;
  reference?: string;
  balanceBefore?: number;
  balanceAfter?: number;
  balanceCurrency?: string;
}

export interface APIIntegration {
  provider: APIProvider;
  status: APIStatus;
  mode: 'sandbox' | 'production';
  lastSync: string;
  errorCount: number;
  uptime: number;
}

export interface FeeConfig {
  id: string;
  name: string;
  description: string;
  value: number;
  type: 'percentage' | 'fixed';
  lastModified: string;
  modifiedBy: string;
  category: 'crypto' | 'fiat' | 'card' | 'general';
  countryOverrides?: Record<string, number>;
  vipOverrides?: Partial<Record<VIPTier, number>>;
}

export interface FeatureToggle {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  category: string;
}

export interface DashboardMetrics {
  totalUsers: number;
  activeUsers: number;
  newUsersToday: number;
  totalTransactions: number;
  transactionVolume: number;
  pendingKYC: number;
  pendingWithdrawals: number;
  totalRevenue: number;
  cryptoProfit: number;
  fiatProfit: number;
  cardProfit: number;
}

export interface ActivityLog {
  id: string;
  adminName: string;
  action: string;
  target: string;
  timestamp: string;
  ip: string;
}

export type AdminScreen = 'dashboard' | 'users' | 'transactions' | 'analytics' | 'fees' | 'fxrates' | 'conversions' | 'compliance' | 'treasury' | 'api' | 'features' | 'countryfeatures' | 'team' | 'audit' | 'cards' | 'notifications' | 'campaigns' | 'referrals' | 'security' | 'staking' | 'ip' | 'behavior' | 'news' | 'maintenance' | 'appupdate' | 'support' | 'withdraw';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: 'active' | 'suspended';
  lastActive: string;
  twoFactorEnabled: boolean;
  allowedScreens: AdminScreen[];
}

export interface FXRate {
  id: string;
  baseCurrency: string;
  targetCurrency: string;
  marketRate: number;
  buySpread: number;
  sellSpread: number;
  effectiveBuyRate: number;
  effectiveSellRate: number;
  mode: RateMode;
  source: string;
  lastUpdated: string;
  country: string;
  flag: string;
}

export interface ConversionFee {
  id: string;
  name: string;
  fromType: string;
  toType: string;
  feePercent: number;
  countryOverrides?: Record<string, number>;
  vipOverrides?: Partial<Record<VIPTier, number>>;
  lastModified: string;
  modifiedBy: string;
}

export interface CountryIntelligence {
  country: string;
  flag: string;
  currency: string;
  totalUsers: number;
  activeUsers: number;
  totalVolume: number;
  revenue: number;
  avgTransaction: number;
  fraudRate: number;
  kycApprovalRate: number;
  topTransaction: TransactionType;
  status: 'active' | 'restricted' | 'coming_soon';
  mobileMoney: string[];
}

export interface ComplianceRule {
  id: string;
  country: string;
  flag: string;
  kycLevel: number;
  dailyLimit: number;
  monthlyLimit: number;
  suspiciousThreshold: number;
  withdrawalLimit: number;
  currency: string;
  lastModified: string;
}

export interface TreasuryAsset {
  id: string;
  currency: string;
  type: 'crypto' | 'fiat';
  totalBalance: number;
  availableBalance: number;
  lockedBalance: number;
  change24h: number;
  walletType?: 'hot' | 'cold';
}

export interface TreasuryMetrics {
  totalAssets: number;
  totalLiabilities: number;
  netPosition: number;
  liquidityRatio: number;
  assets: TreasuryAsset[];
}

export interface VIPTierConfig {
  tier: VIPTier;
  label: string;
  color: string;
  feeDiscount: number;
  dailyLimit: number;
  monthlyLimit: number;
  withdrawalSpeed: string;
  userCount: number;
}

export type CardStatus = 'active' | 'frozen' | 'expired' | 'blocked';

export interface VirtualCard {
  id: string;
  userId: string;
  userName: string;
  last4: string;
  status: CardStatus;
  balance: number;
  spendingLimit: number;
  totalSpent: number;
  currency: string;
  createdAt: string;
  expiresAt: string;
  provider: string;
  country: string;
}

export interface NotificationTemplate {
  id: string;
  name: string;
  category: 'welcome' | 'kyc' | 'promo' | 'security' | 'system';
  channel: ('sms' | 'email' | 'push')[];
  subject: string;
  body: string;
  lastUsed: string;
  sendCount: number;
  isActive: boolean;
}

export interface Campaign {
  id: string;
  name: string;
  type: 'promo' | 'airdrop' | 'zero_fee' | 'cashback';
  status: 'active' | 'scheduled' | 'ended' | 'draft';
  targetSegment: string;
  targetCountries: string[];
  startDate: string;
  endDate: string;
  reach: number;
  conversions: number;
  budget: number;
  spent: number;
}

export interface ReferralStats {
  totalReferrals: number;
  activeReferrers: number;
  totalCommissions: number;
  commissionRate: number;
  fraudDetected: number;
  topReferrers: {
    userId: string;
    userName: string;
    referrals: number;
    earnings: number;
    country: string;
  }[];
}

export interface SecurityAlert {
  id: string;
  type: 'aml' | 'velocity' | 'blacklist' | 'multi_account' | 'geo_anomaly' | 'device_anomaly';
  severity: 'low' | 'medium' | 'high' | 'critical';
  userId?: string;
  userName?: string;
  description: string;
  timestamp: string;
  status: 'open' | 'investigating' | 'resolved' | 'dismissed';
  assignedTo?: string;
}

export interface StakingPool {
  id: string;
  currency: string;
  apy: number;
  lockPeriodDays: number;
  minStake: number;
  maxStake: number;
  totalStaked: number;
  totalStakers: number;
  rewardFrequency: 'daily' | 'weekly' | 'monthly';
  isActive: boolean;
  createdAt: string;
}

export interface WalletMonitor {
  id: string;
  currency: string;
  type: 'hot' | 'cold';
  address: string;
  balance: number;
  threshold: number;
  lastActivity: string;
  status: 'healthy' | 'warning' | 'critical';
  pendingTxns: number;
}

export interface CountryFeatureToggle {
  country: string;
  flag: string;
  features: {
    cryptoTrading: boolean;
    fiatDeposits: boolean;
    fiatWithdrawals: boolean;
    virtualCards: boolean;
    referralRewards: boolean;
    p2pTrading: boolean;
    mobileMoney: boolean;
    crossBorder: boolean;
    staking: boolean;
    promotions: boolean;
  };
  status: 'active' | 'restricted' | 'coming_soon';
  lastModified: string;
}

export interface AdminSessionLog {
  id: string;
  adminId: string;
  adminName: string;
  role: AdminRole;
  action: string;
  target: string;
  details: string;
  timestamp: string;
  ip: string;
  device: string;
  location: string;
  sessionId: string;
  pagesVisited: number;
  duration: string;
}

export interface IPRule {
  id: string;
  ip: string;
  type: 'whitelist' | 'blacklist';
  label: string;
  addedBy: string;
  addedAt: string;
  country: string;
  hitCount: number;
  lastHit: string;
  status: 'active' | 'expired';
}

export interface UserBehaviorEvent {
  id: string;
  userId: string;
  userName: string;
  event: string;
  category: 'login' | 'transaction' | 'kyc' | 'navigation' | 'security';
  details: string;
  timestamp: string;
  device: string;
  country: string;
  riskFlag: boolean;
}

export interface NewsUpdate {
  id: string;
  title: string;
  body: string;
  category: 'product' | 'security' | 'compliance' | 'market' | 'promo';
  status: 'draft' | 'published' | 'archived';
  author: string;
  createdAt: string;
  publishedAt?: string;
  targetCountries: string[];
  viewCount: number;
  pinned: boolean;
}

export interface MaintenanceWindow {
  id: string;
  title: string;
  description: string;
  status: 'scheduled' | 'active' | 'completed' | 'cancelled';
  startTime: string;
  endTime: string;
  affectedServices: string[];
  createdBy: string;
  notifyUsers: boolean;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export interface AppVersion {
  id: string;
  version: string;
  platform: 'iOS' | 'Android' | 'Both';
  releaseDate: string;
  status: 'latest' | 'supported' | 'deprecated' | 'forced_update';
  changelog: string[];
  minRequired: boolean;
  downloadCount: number;
  activeUsers: number;
  crashRate: number;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  subject: string;
  category: 'account' | 'transaction' | 'kyc' | 'card' | 'technical' | 'billing';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'waiting' | 'resolved' | 'closed';
  assignedTo?: string;
  createdAt: string;
  updatedAt: string;
  country: string;
  messageCount: number;
}

export type KYCDocType = 'passport' | 'drivers_license' | 'national_id';
export type VerificationStep = 'email' | 'phone' | 'id' | 'selfie' | 'address' | 'witness';
export type VerificationStatus = 'not_started' | 'pending' | 'verified' | 'rejected';

export interface KYCReviewItem {
  id: string;
  userId: string;
  userName: string;
  email: string;
  phone: string;
  country: string;
  submittedAt: string;
  documentType: KYCDocType;
  documentFront: string;
  documentBack?: string;
  selfieUrl: string;
  selfieMatchScore: number;
  ocrName: string;
  ocrDob: string;
  ocrExpiry: string;
  addressDocument?: string;
  addressType?: 'utility_bill' | 'bank_statement';
  riskScore: number;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  notes?: string;
}

export interface AdminVerificationState {
  email: VerificationStatus;
  phone: VerificationStatus;
  id: VerificationStatus;
  selfie: VerificationStatus;
  address: VerificationStatus;
  witness: VerificationStatus;
}

export interface TeamInvitation {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: AdminRole;
  allowedScreens: AdminScreen[];
  verificationState: AdminVerificationState;
  invitedBy: string;
  invitedAt: string;
  status: 'pending_verification' | 'verified' | 'active' | 'rejected';
  witnessName?: string;
  witnessPhone?: string;
  witnessEmail?: string;
  witnessIdNumber?: string;
  require2FA: boolean;
  deviceFingerprint?: string;
  lastLoginIP?: string;
  loginAlerts: boolean;
}

export interface EmergencyFreezeLog {
  id: string;
  action: 'freeze' | 'unfreeze';
  triggeredBy: string;
  reason: string;
  timestamp: string;
  affectedServices: string[];
  countriesAffected: string[];
  otpVerified: boolean;
  duration?: string;
}

export interface ReferralConfig {
  enabled: boolean;
  commissionRate: number;
  rewardPerReferral: number;
  rewardCurrency: string;
  minWithdrawal: number;
  maxTiersEnabled: boolean;
  tiers: ReferralTierConfig[];
  fraudDetectionEnabled: boolean;
  lastModified: string;
  modifiedBy: string;
}

export interface ReferralTierConfig {
  level: number;
  label: string;
  minReferrals: number;
  rewardPerRef: number;
  bonus: number;
}

export interface TransactionLimitsConfig {
  cryptoBuy: { min: number; max: number; currency: string };
  cryptoSell: { min: number; max: number; currency: string };
  cryptoSend: { min: number; max: number; currency: string };
  cryptoConvert: { min: number; max: number; currency: string };
  fiatDeposit: { min: number; max: number; currency: string };
  fiatWithdraw: { min: number; max: number; currency: string };
  fiatSend: { min: number; max: number; currency: string };
  cardFund: { min: number; max: number; currency: string };
  cardWithdraw: { min: number; max: number; currency: string };
  lastModified: string;
  modifiedBy: string;
}

export interface CardConfig {
  creationFeeUsd: number;
  fundingFeePercent: number;
  withdrawalFeePercent: number;
  monthlyMaintenanceFee: number;
  maxCardsPerUser: number;
  defaultDailyLimit: number;
  defaultMonthlyLimit: number;
  enabled: boolean;
  lastModified: string;
  modifiedBy: string;
}

export interface SavingsConfig {
  enabled: boolean;
  plans: SavingsPlanConfig[];
  lastModified: string;
  modifiedBy: string;
}

export interface SavingsPlanConfig {
  id: string;
  name: string;
  duration: string;
  lockDays: number;
  apy: number;
  minDeposit: number;
  maxDeposit: number;
  description: string;
  isActive: boolean;
  popular?: boolean;
}

export interface AppUpdateNotice {
  id: string;
  title: string;
  body: string;
  version: string;
  publishedAt: string;
  isActive: boolean;
  forceUpdate: boolean;
  createdBy: string;
}

export type AlertRecipientMode = 'individual' | 'country' | 'all' | 'global';

export interface AccountAlert {
  id: string;
  type: 'frozen' | 'suspended' | 'under_review' | 'restriction' | 'warning';
  title: string;
  message: string;
  isActive: boolean;
  createdAt: string;
  createdBy: string;
  recipientMode: AlertRecipientMode;
  targetUserId?: string;
  targetUserName?: string;
  targetCountry?: string;
  recipientCount?: number;
}

export interface UserProfileControl {
  accountStatus: 'active' | 'frozen' | 'suspended';
  accountStatusReason: string;
  verificationOverride: 'none' | 'approved' | 'rejected' | 'pending';
  verificationNote: string;
  kycLevel: number;
  withdrawalsEnabled: boolean;
  depositsEnabled: boolean;
  tradingEnabled: boolean;
  cardsEnabled: boolean;
  lastModified: string;
  modifiedBy: string;
}

export interface PlatformStats {
  cryptoProcessedToday: number;
  cryptoProcessedTotal: number;
  appStoreDownloads: number;
  playStoreDownloads: number;
  activeUsersToday: number;
  totalUsers: number;
  autoIncrementEnabled: boolean;
  cryptoIncrementPerMinute: number;
  downloadsIncrementPerHour: number;
  activeUsersBase: number;
  lastModified: string;
  modifiedBy: string;
}

export interface CryptoCoinConfig {
  id: string;
  symbol: string;
  name: string;
  logo: string;
  status: 'enabled' | 'disabled';
  note: string;
  depositEnabled: boolean;
  withdrawalEnabled: boolean;
  swapEnabled: boolean;
  lastModified: string;
  modifiedBy: string;
}

export interface FiatCurrencyConfig {
  id: string;
  country: string;
  flag: string;
  currencyName: string;
  currencyCode: string;
  symbol: string;
  status: 'enabled' | 'disabled';
  depositEnabled: boolean;
  withdrawEnabled: boolean;
  note: string;
  paymentMethods: ('bank_transfer' | 'mobile_money' | 'card')[];
  minDeposit: number;
  maxDeposit: number;
  minWithdraw: number;
  maxWithdraw: number;
  lastModified: string;
  modifiedBy: string;
}

export interface VirtualCardCountryConfig {
  country: string;
  flag: string;
  currencyCode: string;
  cardEnabled: boolean;
  maxBalance: number;
  dailySpendLimit: number;
  monthlySpendLimit: number;
  maxCardsPerUser: number;
  allowedCardTypes: ('visa' | 'mastercard')[];
  internationalPayments: boolean;
  note: string;
  lastModified: string;
  modifiedBy: string;
}

export interface CardTransaction {
  id: string;
  cardId: string;
  userId: string;
  userName: string;
  country: string;
  type: 'payment' | 'funding' | 'refund' | 'fee' | 'withdrawal';
  amount: number;
  currency: string;
  merchant: string;
  status: 'success' | 'failed' | 'pending' | 'reversed';
  date: string;
}

export interface ContactInfo {
  email: string;
  phone: string;
  whatsapp: string;
  headquarters: string;
  supportHours: string;
  website: string;
  facebook: string;
  instagram: string;
  twitter: string;
  linkedin: string;
  youtube: string;
  tiktok: string;
  lastModified: string;
  modifiedBy: string;
}
