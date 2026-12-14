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

export const formatDate = (isoDate: string): string => {
  const date = new Date(isoDate);

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return `${day}-${month}-${year}`;
};

export const capitalizeFirst = (str?: string | null) => {
  if (!str) return "";
  return str?.charAt(0)?.toUpperCase() + str?.slice(1);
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

export function maskEmail(email: string): string {
  if (!email) return "";

  const [local, domain] = email?.split("@");

  if (!local || !domain) return email; // invalid email fallback

  if (local.length <= 2) {
    // If the email local-part is too short to mask
    return `${local[0]}*@${domain}`;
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
