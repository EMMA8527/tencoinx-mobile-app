export function getCardStatus(blockStatus: string, cardStatus: string) {
  // Rule 1: If blockStatus is BLOCKED and cardStatus is FREEZE, return FROZEN
  if (cardStatus === "FREEZE") {
    return "FROZEN";
  }

  // Rule 2: If cardStatus is ACTIVE and blockStatus is BLOCKED, return BLOCKED
  if (cardStatus === "BLOCKED") {
    return "BLOCKED";
  }

  // Rule 3: Otherwise, return ACTIVE
  return "ACTIVE";
}

export const formatAmount = (raw: string): string => {
  if (!raw) return "";

  // Strip everything except digits and one decimal point
  let cleaned = raw.replace(/[^\d.]/g, "");

  // Allow only one decimal point
  const parts = cleaned.split(".");
  if (parts.length > 2) {
    cleaned = parts[0] + "." + parts.slice(1).join("");
  }

  const [whole, decimal] = cleaned.split(".");

  // Add commas to whole part
  const wholeFormatted = whole ? Number(whole).toLocaleString("en-NG") : "";

  // Limit kobo to 2 digits
  if (decimal !== undefined) {
    return `${wholeFormatted}.${decimal.slice(0, 2)}`;
  }

  return wholeFormatted;
};

export const parseAmount = (formatted: string): string => {
  return formatted.replace(/,/g, "");
};

export function formatTransactionDate(dateStr: string): string {
  // dateStr format: "DD/MM/YYYY HH:mm:ss"
  const [datePart, timePart] = dateStr.split(" ");
  const [day, month, year] = datePart.split("/").map(Number);
  const [hour, minute, second] = timePart.split(":").map(Number);

  // Build a proper JS Date object
  const dateObj = new Date(year, month - 1, day, hour, minute, second);

  const options: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "short",
    year: "numeric",
  };

  const dateFormatted = dateObj.toLocaleDateString("en-US", options);

  let hour12 = dateObj.getHours();
  const ampm = hour12 >= 12 ? "PM" : "AM";
  hour12 = hour12 % 12 || 12; // convert 0 to 12

  const minuteStr = String(dateObj.getMinutes()).padStart(2, "0");

  return `${dateFormatted}, ${hour12}:${minuteStr}${ampm}`;
}

export const sanitizePhoneNumber = (phone: string): string => {
  if (!phone) return "";

  let cleaned = phone.trim();

  const prefixes = ["+2340", "2340", "+234", "234", "0"];

  for (const prefix of prefixes) {
    if (cleaned.startsWith(prefix)) {
      cleaned = cleaned.slice(prefix.length);
      break;
    }
  }

  return cleaned;
};

export function currencyToNumber(value: string): number {
  return parseFloat(value.replace(/[^0-9.]/g, ""));
}

export type PinValidationResult = {
  isValid: boolean;
  message: string;
};

/**
 * Validates a PIN for security requirements
 * @param pin - The PIN string to validate
 * @returns Object containing validation status and message
 */
export function validatePin(pin: string): PinValidationResult {
  // Check if PIN is empty
  if (!pin || pin.trim() === "") {
    return {
      isValid: false,
      message: "PIN is required",
    };
  }

  // Check if PIN contains only digits
  if (!/^\d+$/.test(pin)) {
    return {
      isValid: false,
      message: "PIN must contain only numbers",
    };
  }

  // Check PIN length (typically 4-6 digits for banks)
  if (pin.length < 4 || pin.length > 6) {
    return {
      isValid: false,
      message: "PIN must be between 4 and 6 digits",
    };
  }

  // Check for repeated digits (all same digit)
  const allSameDigit = pin.split("").every((digit) => digit === pin[0]);
  if (allSameDigit) {
    return {
      isValid: false,
      message: "PIN cannot contain all repeated digits (e.g., 1111)",
    };
  }

  // Check for consecutive ascending digits (e.g., 1234, 5678)
  let isAscending = true;
  for (let i = 1; i < pin.length; i++) {
    const prev = parseInt(pin[i - 1]);
    const curr = parseInt(pin[i]);
    if (curr !== prev + 1) {
      isAscending = false;
      break;
    }
  }
  if (isAscending) {
    return {
      isValid: false,
      message: "PIN cannot contain consecutive ascending numbers (e.g., 1234)",
    };
  }

  // Check for consecutive descending digits (e.g., 4321, 8765)
  let isDescending = true;
  for (let i = 1; i < pin.length; i++) {
    const prev = parseInt(pin[i - 1]);
    const curr = parseInt(pin[i]);
    if (curr !== prev - 1) {
      isDescending = false;
      break;
    }
  }
  if (isDescending) {
    return {
      isValid: false,
      message: "PIN cannot contain consecutive descending numbers (e.g., 4321)",
    };
  }

  // PIN is valid
  return {
    isValid: true,
    message: "PIN is valid and secure",
  };
}

export function isMoreThan24HoursOld(dateString?: string): boolean {
  if (!dateString) return true;
  const inputDate = new Date(dateString);
  const now = new Date();
  const twentyFourHoursInMs = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

  const differenceInMs = now.getTime() - inputDate.getTime();

  return differenceInMs > twentyFourHoursInMs;
}

export const getTwoWeekDateRange = () => {
  const today = new Date();
  const twoWeeksAgo = new Date();
  twoWeeksAgo.setDate(today.getDate() - 14);

  const format = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  return {
    EndDate: format(today),
    StartDate: format(twoWeeksAgo),
  };
};

export const formatDate = (isoDate: string): string => {
  const date = new Date(isoDate);

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return `${day}-${month}-${year}`;
};

export function getDaysToMaturity(maturityDate: string): number {
  const today = new Date();
  const maturity = new Date(maturityDate);

  // Normalize both dates to remove time differences (important!)
  today.setHours(0, 0, 0, 0);
  maturity.setHours(0, 0, 0, 0);

  const diffInMs = maturity.getTime() - today.getTime();

  // Convert milliseconds to days
  const diffInDays = Math.ceil(diffInMs / (1000 * 60 * 60 * 24));

  return diffInDays;
}

export function formatDateString(dateString: string): string {
  const date = new Date(dateString);

  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function maskAccountNumber(value: any, visibleCount = 4): string {
  if (!value) return "";

  const str = String(value);
  if (str.length <= visibleCount) return str;
  const maskedPart = "*".repeat(str.length - visibleCount);
  const visiblePart = str.slice(-visibleCount);
  return maskedPart + visiblePart;
}

export function maskCreditCardNumber(cardNumber: string): string {
  if (cardNumber.length !== 16 || !/^\d{16}$/.test(cardNumber)) {
    throw new Error("Invalid credit card number: must be exactly 16 digits");
  }

  const first6 = cardNumber.slice(0, 6);
  const last4 = cardNumber.slice(-4);

  const group1 = first6.slice(0, 4);
  const group2 = first6.slice(4, 6);
  const maskedGroup3 = "**";
  const maskedGroup4 = "****";

  return `${group1} ${group2} ${maskedGroup3} ${maskedGroup4} ${last4}`;
}

export function formatCardPanNumber(cardNumber: string): string {
  return cardNumber.replace(/(.{4})/g, "$1 ").trim();
}

export const formatOtpCountDownTime = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${remainingSeconds < 10 ? `0${remainingSeconds}` : remainingSeconds}s`;
};

export const capitalizeFirst = (str?: string | null) => {
  if (!str) return "";
  return str?.charAt(0)?.toUpperCase() + str?.slice(1);
};

export const capitalizeWords = (str: string) => {
  if (!str) return "";
  return str
    .split(" ") // split into words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" "); // join back
};

export const normalizePhone = (phone: any) => {
  if (!phone) return;

  const str = String(phone);

  if (str.startsWith("234")) {
    return str.slice(3); // remove first 3 chars
  } else if (str.startsWith("0")) {
    return str.slice(1); // remove first char
  }
  return str; // unchanged if neither
};

export const normalizePhoneInternational = (
  phone: any,
  phoneCode: any,
): string => {
  if (!phone || !phoneCode) return "";

  const str = String(phone).trim();
  const code = String(phoneCode).trim();

  if (str.startsWith(code)) {
    return str.slice(code.length); // strip country code prefix (e.g. "234" → "")
  } else if (str.startsWith("0")) {
    return str.slice(1); // strip leading zero
  }

  return str;
};

export const combinePhoneNumWithPrefix = (
  countryPrefix: string,
  phoneNumber: string,
): string => {
  const formattedPhoneNumber = phoneNumber.replace(/^0+/, "");
  return `${countryPrefix}${formattedPhoneNumber}`;
};

type VerificationResult = {
  startsWith234: boolean;
  isValidLength: boolean;
};

export const verifyNigeriaPhoneNumber = (
  number: string,
): VerificationResult => {
  const startsWith234 = number.startsWith("234");
  const isValidLength = number.length === 13;

  return { startsWith234, isValidLength };
};

export const Currency = (currency?: string) => {
  const currencyUpper = currency?.toUpperCase();
  switch (currencyUpper) {
    case "NGN": {
      return "\u20A6";
    }
    case "USD": {
      return "\u0024";
    }
    case "EUR": {
      return "\u20AC";
    }
    case "GBP": {
      return "\u00A3";
    }
    case "GHC": {
      return "\u20B5";
    }
    default:
      return "";
  }
};

export function formatNumberWithCommas(number: {
  toString: () => string;
}): string {
  const numericString = number?.toString();
  if (numericString === "0") return "0";
  const trimmedString = numericString?.replace(/^0+/, "") || "0";
  return trimmedString.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export const formatMoney = (
  number?: string | number,
  symbol?: string | undefined,
  isKobo?: boolean,
): string => {
  if (number) {
    let copyNumber = number;
    if (isKobo) {
      const naira = Number(copyNumber) / 100;
      copyNumber = naira.toFixed(2);
    }
    const numberToString = copyNumber.toString();
    const newNumber = Number.parseFloat(numberToString) || 0;
    if (symbol) {
      return `${symbol} ${newNumber
        .toFixed(2)
        .replaceAll(/\d(?=(\d{3})+\.)/g, "$&,")}`; // 12,345.67
    }
    return newNumber.toFixed(2).replaceAll(/\d(?=(\d{3})+\.)/g, "$&,"); // 12,345.67
  }
  return "0.00";
};

export const formatterWithCurrency = (value?: string, currency?: string) => {
  try {
    if (value) {
      // Remove all non-digit characters
      const [whole, decimal = ""] = value.split(".");

      let numericValue = whole.replaceAll(/\D/g, "");

      // Remove leading zeros
      while (numericValue.startsWith("0") && numericValue.length > 1) {
        numericValue = numericValue.slice(1);
      }
      let formattedValue = "";
      let count = 0;
      for (let index = numericValue.length - 1; index >= 0; index--) {
        if (count !== 0 && count % 3 === 0) {
          formattedValue = `,${formattedValue}`;
        }
        formattedValue = numericValue[index] + formattedValue;
        count++;
      }

      formattedValue = `${formattedValue}${
        decimal ? `.${decimal.slice(0, 2)}` : ""
      }`;
      if (value.endsWith(".")) formattedValue += ".";
      formattedValue = formattedValue || "0";

      formattedValue = `${
        currency ? Currency(currency.toUpperCase()) : currency ? " " : ""
      }${formattedValue}`;

      return formattedValue;
    }
    return "";
  } catch {
    /* empty */
  }
  return "";
};

export function maskEmail(email: string): string {
  if (!email) return "";

  const [local, domain] = email?.split("@");

  if (!local || !domain) return email; // invalid email fallback

  if (local.length <= 2) {
    // If the email local-part is too short to mask
    return `${local[0]}'*@'${domain}`;
  }

  const first = local[0];
  const last = local[local.length - 1];
  const stars = "*".repeat(local.length - 2);

  return `${first}${stars}${last}@${domain}`;
}

export function maskNumber(str: string) {
  if (!str) return "";
  return "*".repeat(str.length - 4) + str.slice(-4);
}

export const convertToAmount = (text: any) => {
  if (!text) return "";
  // Keep only digits and decimal point
  let amt = text.replace(/[^0-9.]/g, "");

  // Handle multiple decimal points - keep only the first one
  const parts = amt.split(".");
  if (parts.length > 2) {
    amt = parts[0] + "." + parts.slice(1).join("");
  }

  return amt;
};
