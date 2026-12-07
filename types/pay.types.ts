import { TxStatus } from "@/types/general";

export enum PaymentMethods {
    USER = "USER",
    BANK = "BANK_TRANSFER",
    MOBILE_MONEY = "MOBILE_MONEY",
}

export type PayTransactionResponseItem = {
    id: string;
    icon: string;
    type:
    | "deposit"
    | "withdraw"
    | "debit"
    | "credit"
    | "send"
    | "request"
    | "receive"
    | "card_fund";
    title: string;
    sub: string;
    amountLocal: number;
    totalAmountLocal: number;
    fee: number;
    time: string;
    status: TxStatus;
    reference: string;
    date: string;
    method: string;
    currency?: string;
    direction?: string;
    formattedAmount?: string;
    symbol?: string;
    statusLabel?: string;
    hasReceipt?: boolean;
};

export type PayTransactionsPayload =
    | PayTransactionResponseItem[]
    | {
        transactions?: PayTransactionResponseItem[];
        data?: PayTransactionResponseItem[];
        items?: PayTransactionResponseItem[];
        docs?: PayTransactionResponseItem[];
        results?: PayTransactionResponseItem[];
    };


export interface RecipientCurrency {
    code: string;
    name: string;
    symbol: string;
    flag: string;
    rate?: number;
    sendTo?: string;
}

export interface PayoutRecipientInfo {
    firstName: string;
    lastName: string;
    otherName?: string | null;
    username: string;
    uid: string;
    id: string;
    countryCode: string;
    country: string;
    flag: string;
    currency: RecipientCurrency;
    verified: boolean;
    profileInitial: string;
    email?: string;
    phone?: string;
    accountType?: string;
}

