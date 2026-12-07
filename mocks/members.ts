export interface MemberProfile {
  id: string;
  uid: string;
  username: string;
  firstName: string;
  lastName: string;
  otherName?: string | null;
  email: string;
  phone: string;
  countryCode: string;
  countryName: string;
  flag: string;
  currencyCode: string;
  currencySymbol: string;
  avatar?: string;
  isVerified: boolean;
  accountType: "Personal" | "Business";
}

export const mockMembers: MemberProfile[] = [
  {
    id: "mbr-001",
    uid: "TCX-100001",
    username: "kwame_mensah",
    firstName: "Kwame",
    lastName: "Mensah",
    email: "kwame@email.com",
    phone: "+233241234567",
    countryCode: "GH",
    countryName: "Ghana",
    flag: "🇬🇭",
    currencyCode: "GHS",
    currencySymbol: "GH₵",
    isVerified: true,
    accountType: "Personal",
  },
  {
    id: "mbr-002",
    uid: "TCX-100002",
    username: "james_ng",
    firstName: "James",
    lastName: "Ngatia",
    email: "james.ng@email.com",
    phone: "+254712345678",
    countryCode: "KE",
    countryName: "Kenya",
    flag: "🇰🇪",
    currencyCode: "KES",
    currencySymbol: "KSh",
    isVerified: true,
    accountType: "Personal",
  },
  {
    id: "mbr-003",
    uid: "TCX-100003",
    username: "sarah_m",
    firstName: "Sarah",
    lastName: "Molefe",
    email: "sarah.m@email.com",
    phone: "+27821234567",
    countryCode: "ZA",
    countryName: "South Africa",
    flag: "🇿🇦",
    currencyCode: "ZAR",
    currencySymbol: "R",
    isVerified: true,
    accountType: "Personal",
  },
  {
    id: "mbr-004",
    uid: "TCX-100004",
    username: "david_k",
    firstName: "David",
    lastName: "Kofi",
    email: "david.k@email.com",
    phone: "+2348031234567",
    countryCode: "NG",
    countryName: "Nigeria",
    flag: "🇳🇬",
    currencyCode: "NGN",
    currencySymbol: "₦",
    isVerified: true,
    accountType: "Personal",
  },
  {
    id: "mbr-005",
    uid: "TCX-100005",
    username: "alice_k",
    firstName: "Alice",
    lastName: "Kamau",
    email: "alice.kamau@email.com",
    phone: "+255712345678",
    countryCode: "TZ",
    countryName: "Tanzania",
    flag: "🇹🇿",
    currencyCode: "TZS",
    currencySymbol: "TSh",
    isVerified: false,
    accountType: "Personal",
  },
  {
    id: "mbr-006",
    uid: "TCX-100006",
    username: "mike_o",
    firstName: "Mike",
    lastName: "Osei",
    email: "mike.osei@email.com",
    phone: "+256712345678",
    countryCode: "UG",
    countryName: "Uganda",
    flag: "🇺🇬",
    currencyCode: "UGX",
    currencySymbol: "USh",
    isVerified: true,
    accountType: "Business",
  },
  {
    id: "mbr-007",
    uid: "TCX-100007",
    username: "fatima_b",
    firstName: "Fatima",
    lastName: "Bello",
    email: "fatima.b@email.com",
    phone: "+212612345678",
    countryCode: "MA",
    countryName: "Morocco",
    flag: "🇲🇦",
    currencyCode: "MAD",
    currencySymbol: "MAD",
    isVerified: true,
    accountType: "Personal",
  },
  {
    id: "mbr-008",
    uid: "TCX-100008",
    username: "jahn_usa",
    firstName: "John",
    lastName: "Smith",
    email: "john.smith@email.com",
    phone: "+12025551234",
    countryCode: "US",
    countryName: "United States",
    flag: "🇺🇸",
    currencyCode: "USD",
    currencySymbol: "$",
    isVerified: true,
    accountType: "Personal",
  },
];

