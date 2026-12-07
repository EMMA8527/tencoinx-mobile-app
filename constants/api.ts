/**
 * Backend API base URL.
 * Set EXPO_PUBLIC_API_URL in .env:
 * - Simulator: http://localhost:4001
 * - Physical device: http://YOUR_COMPUTER_IP:4001 (e.g. http://192.168.1.100:4001)
 * - Production: Your deployed backend URL
 */
// export const API_BASE_URL =
//   (typeof process !== 'undefined' && (process as { env?: Record<string, string> }).env?.EXPO_PUBLIC_API_URL) ||
//   'http://localhost:3000';

export const API_BASE_URL = "https://p0vm0g2w31ldztf9.r2j.lambda-web.us-east-1.on.aws"
