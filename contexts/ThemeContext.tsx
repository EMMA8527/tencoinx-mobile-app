import { useEffect, useState, useCallback, useMemo } from "react";
import { useColorScheme } from "react-native";
import secureStorage from "@/utils/secureStorage";
import createContextHook from "@nkzw/create-context-hook";
import { Colors, ThemeColors } from "@/constants/colors";
import {
  Currency,
  CurrencyInfo,
  DEFAULT_CURRENCY_CODE,
  findCurrency,
} from "@/constants/currencies";
import { getTranslation } from "@/constants/translations";

type ThemeMode = "dark" | "light";
/** What the customer chose. `system` follows the phone. */
export type ThemePreference = ThemeMode | "system";

const RATE_STORAGE_KEY = "tcx_usd_rate";
const BALANCE_VISIBLE_KEY = "tcx_balance_visible";

export const [ThemeProvider, useTheme] = createContextHook(() => {
  const [themePreference, setPreference] = useState<ThemePreference>("dark");
  const phoneScheme = useColorScheme();
  const mode: ThemeMode =
    themePreference === "system"
      ? phoneScheme === "light" ? "light" : "dark"
      : themePreference;
  const [currencyInfo, setCurrencyInfo] = useState<CurrencyInfo>(
    () => findCurrency(DEFAULT_CURRENCY_CODE)!,
  );
  // Local units per 1 USD from the backend; the last known value is kept until the overview reloads
  const [usdRate, setUsdRate] = useState<number>(0);
  const [balanceVisible, setBalanceVisible] = useState<boolean>(true);
  const [lockedFunds, setLockedFundsState] = useState<boolean>(false);
  const [language, setLanguageState] = useState<string>("en");

  useEffect(() => {
    const load = async () => {
      try {
        const [storedTheme, storedCurrency, storedLocked, storedRate, storedBalanceVisible] = await Promise.all([
          secureStorage.getItem("tcx_theme"),
          secureStorage.getItem("tcx_currency"),
          secureStorage.getItem("tcx_locked_funds"),
          secureStorage.getItem(RATE_STORAGE_KEY),
          secureStorage.getItem(BALANCE_VISIBLE_KEY),
        ]);
        // Hidden balances are remembered between sessions; shown is the default
        if (storedBalanceVisible === "false") setBalanceVisible(false);
        if (storedTheme === "light" || storedTheme === "dark" || storedTheme === "system")
          setPreference(storedTheme);
        const found = findCurrency(storedCurrency);
        if (found) setCurrencyInfo(found);
        if (storedRate) {
          const { code, rate } = JSON.parse(storedRate) as { code: string; rate: number };
          const activeCode = found?.code ?? DEFAULT_CURRENCY_CODE;
          if (code === activeCode && rate > 0) setUsdRate(rate);
        }
        if (storedLocked === "true") setLockedFundsState(true);
        const storedLang = await secureStorage.getItem("tcx_language");
        if (storedLang) setLanguageState(storedLang);
      } catch (e) {
        console.log("Failed to load theme settings:", e);
      }
    };
    void load();
  }, []);

  const setThemePreference = useCallback((next: ThemePreference) => {
    setPreference(next);
    void secureStorage.setItem("tcx_theme", next);
  }, []);

  /** Home's sun and moon button: the other one of the two, whatever is showing now. */
  const toggleTheme = useCallback(
    () => setThemePreference(mode === "dark" ? "light" : "dark"),
    [mode, setThemePreference],
  );

  const setCurrency = useCallback((c: CurrencyInfo) => {
    // A rate only applies to the currency it was fetched for
    if (c.code !== currencyInfo.code) setUsdRate(0);
    setCurrencyInfo(c);
    void secureStorage.setItem("tcx_currency", c.code);
  }, [currencyInfo.code]);

  /** Applies the wallet currency and USD rate reported by the backend overview. */
  const syncCurrencyRate = useCallback((code: string, rate: number) => {
    const found = findCurrency(code);
    if (!found || !(rate > 0)) return;
    setCurrencyInfo(found);
    setUsdRate(rate);
    void secureStorage.setItem("tcx_currency", found.code);
    void secureStorage.setItem(RATE_STORAGE_KEY, JSON.stringify({ code: found.code, rate }));
  }, []);

  const currency: Currency = useMemo(
    () => ({ ...currencyInfo, rate: currencyInfo.code === "USD" ? 1 : usdRate }),
    [currencyInfo, usdRate],
  );

  const toggleBalanceVisible = useCallback(() => {
    const next = !balanceVisible;
    setBalanceVisible(next);
    void secureStorage.setItem(BALANCE_VISIBLE_KEY, next ? "true" : "false");
  }, [balanceVisible]);

  const setLockedFunds = useCallback((val: boolean) => {
    setLockedFundsState(val);
    void secureStorage.setItem("tcx_locked_funds", val ? "true" : "false");
  }, []);

  const setLanguage = useCallback((lang: string) => {
    setLanguageState(lang);
    void secureStorage.setItem("tcx_language", lang);
  }, []);

  const t = useCallback(
    (key: string): string => {
      return getTranslation(language, key);
    },
    [language],
  );

  const colors: ThemeColors = Colors[mode];

  const formatAmount = useCallback(
    (usdAmount: number): string => {
      const converted = usdAmount * currency.rate;
      if (currency.code === "USD") {
        return `${converted.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      }
      return `${currency.symbol}${converted.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    },
    [currency],
  );

  const formatFiatAmount = useCallback(
    (fiatAmount: number): string => {
      if (!fiatAmount) return "0.00";
      return `${fiatAmount?.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    },
    [currency],
  );

  const formatUsd = useCallback((usdAmount: number): string => {
    return `${usdAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }, []);

  const formatLocal = useCallback(
    (localAmount: number): string => {
      if (!localAmount) return "0.00";
      return `${currency.symbol}${Math.abs(localAmount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    },
    [currency],
  );

  return useMemo(
    () => ({
      mode,
      themePreference,
      colors,
      currency,
      balanceVisible,
      lockedFunds,
      language,
      toggleTheme,
      setThemePreference,
      setCurrency,
      syncCurrencyRate,
      toggleBalanceVisible,
      setLockedFunds,
      setLanguage,
      t,
      formatAmount,
      formatFiatAmount,
      formatUsd,
      formatLocal,
    }),
    [
      mode,
      themePreference,
      colors,
      currency,
      balanceVisible,
      lockedFunds,
      language,
      toggleTheme,
      setThemePreference,
      setCurrency,
      syncCurrencyRate,
      toggleBalanceVisible,
      setLockedFunds,
      setLanguage,
      t,
      formatAmount,
      formatFiatAmount,
      formatUsd,
      formatLocal,
    ],
  );
});
