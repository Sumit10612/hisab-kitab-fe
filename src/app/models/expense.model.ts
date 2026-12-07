import { Timestamp } from "firebase/firestore";

export enum SplitType {
    Equally = "eq",
    ByShare = "share",
    ByPercentage = "%",
}

export interface FilterExpense {
    from: Date;
    to: Date;
}

export interface ExpenseBase {
    id: string;
    description: string;
    where?: string;
    amount: number;
    currentValue?: number | null;
    category?: number;
    paidBy: string;
    usersShare: Record<string, number>;
}

export interface Expense extends ExpenseBase {
    expenseDate: Date;
}

export interface FirestoreExpense extends ExpenseBase {
    expenseDate: Timestamp;
    timestamp: Timestamp;
}

// an investment without a current value is valued at what was invested
export const currentValueOf = (expense: ExpenseBase): number =>
    expense.currentValue ?? expense.amount;

export const toFirestoreModel = (expense: Expense): FirestoreExpense => {
    const base: ExpenseBase = expense;
    return {
        ...base,
        expenseDate: Timestamp.fromDate(expense.expenseDate),
        timestamp: Timestamp.now(),
    };
};

export const fromFirestoreModel = (expense: FirestoreExpense): Expense => {
    const base = expense;
    return {
        ...base,
        expenseDate: expense.expenseDate.toDate(),
    };
};
