// Server functions for database operations.
// These run on the server (Nitro) and are called from the client via RPC.

import { createServerFn } from "@tanstack/react-start";
import { readDb, writeDb, genId } from "./db";
import type {
  Student, FeeType, Payment, PaymentMethod, PaymentStatus,
  AuditLog, Role, User,
} from "./db";

// ─── Auth ────────────────────────────────────────────────────────────────────

export const loginFn = createServerFn({ method: "POST" })
  .validator((data: { email: string; password: string }) => data)
  .handler(async ({ data }) => {
    const db = readDb();
    const user = db.users.find(
      (u) => u.email === data.email && u.password === data.password
    );
    if (!user) {
      return { success: false as const, error: "Invalid email or password" };
    }
    return {
      success: true as const,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    };
  });

// ─── School ──────────────────────────────────────────────────────────────────

export const getSchool = createServerFn({ method: "GET" }).handler(async () => {
  const db = readDb();
  return db.school;
});

// ─── Students ────────────────────────────────────────────────────────────────

export const getStudents = createServerFn({ method: "GET" }).handler(async () => {
  const db = readDb();
  return db.students;
});

export const addStudent = createServerFn({ method: "POST" })
  .validator((data: Omit<Student, "id" | "pending" | "paid">) => data)
  .handler(async ({ data }) => {
    const db = readDb();
    const student: Student = {
      ...data,
      id: genId("stu"),
      pending: 0,
      paid: 0,
    };
    db.students.push(student);
    writeDb(db);
    return student;
  });

// ─── Fee Types ───────────────────────────────────────────────────────────────

export const getFeeTypes = createServerFn({ method: "GET" }).handler(async () => {
  const db = readDb();
  return db.feeTypes;
});

export const addFeeType = createServerFn({ method: "POST" })
  .validator((data: Omit<FeeType, "id">) => data)
  .handler(async ({ data }) => {
    const db = readDb();
    const fee: FeeType = { ...data, id: genId("fee") };
    db.feeTypes.push(fee);
    writeDb(db);
    return fee;
  });

export const deleteFeeType = createServerFn({ method: "POST" })
  .validator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const db = readDb();
    db.feeTypes = db.feeTypes.filter((f) => f.id !== data.id);
    writeDb(db);
    return { success: true };
  });

// ─── Payments ────────────────────────────────────────────────────────────────

export const getPayments = createServerFn({ method: "GET" }).handler(async () => {
  const db = readDb();
  return db.payments;
});

export const recordPayment = createServerFn({ method: "POST" })
  .validator(
    (data: {
      studentId: string;
      feeTypeId: string;
      amount: number;
      method: PaymentMethod;
      date: string;
      txnId?: string;
      chequeNo?: string;
      bank?: string;
    }) => data
  )
  .handler(async ({ data }) => {
    const db = readDb();
    const fee = db.feeTypes.find((f) => f.id === data.feeTypeId);
    const feeAmount = fee?.amount ?? data.amount;
    const status: PaymentStatus =
      data.amount >= feeAmount ? "Completed" : "Partial";
    const balance = Math.max(0, feeAmount - data.amount);

    const payment: Payment = {
      id: genId("pay"),
      receiptNo: `RCPT-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
      studentId: data.studentId,
      feeTypeId: data.feeTypeId,
      amount: data.amount,
      method: data.method,
      status,
      date: data.date || new Date().toISOString(),
      txnId: data.txnId,
      chequeNo: data.chequeNo,
      bank: data.bank,
      balance,
    };

    db.payments.push(payment);

    // Update student paid/pending
    const student = db.students.find((s) => s.id === data.studentId);
    if (student) {
      student.paid += data.amount;
      student.pending = Math.max(0, student.pending - data.amount);
    }

    writeDb(db);
    return payment;
  });

// ─── Audit Logs ──────────────────────────────────────────────────────────────

export const getAuditLogs = createServerFn({ method: "GET" }).handler(async () => {
  const db = readDb();
  return db.auditLogs;
});

export const addAuditLog = createServerFn({ method: "POST" })
  .validator((data: { user: string; role: Role; action: string; target: string }) => data)
  .handler(async ({ data }) => {
    const db = readDb();
    const log: AuditLog = {
      ...data,
      id: genId("log"),
      timestamp: new Date().toISOString(),
    };
    db.auditLogs.push(log);
    writeDb(db);
    return log;
  });

// ─── Reminder Templates ─────────────────────────────────────────────────────

export const getReminderTemplates = createServerFn({ method: "GET" }).handler(
  async () => {
    const db = readDb();
    return db.reminderTemplates;
  }
);

// ─── Dashboard Stats ─────────────────────────────────────────────────────────

export const getDashboardStats = createServerFn({ method: "GET" }).handler(
  async () => {
    const db = readDb();
    const totalRevenue = db.payments
      .filter((p) => p.status === "Completed" || p.status === "Partial")
      .reduce((s, p) => s + p.amount, 0);
    const pendingTotal = db.students.reduce((s, x) => s + x.pending, 0);
    const withPending = db.students.filter((s) => s.pending > 0).length;
    const today = new Date().toDateString();
    const todaysCollection = db.payments
      .filter((p) => new Date(p.date).toDateString() === today)
      .reduce((s, p) => s + p.amount, 0);

    const defaulters = [...db.students]
      .filter((s) => s.pending > 0)
      .sort((a, b) => b.pending - a.pending)
      .slice(0, 6);

    const recent = [...db.payments]
      .sort((a, b) => +new Date(b.date) - +new Date(a.date))
      .slice(0, 6);

    // Build method breakdown from actual payments
    const methodCounts: Record<string, number> = {};
    db.payments.forEach((p) => {
      methodCounts[p.method] = (methodCounts[p.method] || 0) + 1;
    });
    const totalPayments = db.payments.length || 1;
    const methodBreakdown = Object.entries(methodCounts).map(([name, count]) => ({
      name,
      value: Math.round((count / totalPayments) * 100),
    }));

    // Build fee type collection from actual data
    const feeTypeCollection = db.feeTypes.map((f) => {
      const paymentsForFee = db.payments.filter((p) => p.feeTypeId === f.id);
      const collected = paymentsForFee
        .filter((p) => p.status === "Completed" || p.status === "Partial")
        .reduce((s, p) => s + p.amount, 0);
      const pending = paymentsForFee
        .filter((p) => p.status === "Pending")
        .reduce((s, p) => s + p.balance, 0);
      return { name: f.name.replace(" Fee", ""), collected, pending };
    });

    // Build monthly revenue from actual payments
    const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const monthlyMap: Record<string, { revenue: number; pending: number }> = {};
    monthNames.forEach((m) => { monthlyMap[m] = { revenue: 0, pending: 0 }; });
    db.payments.forEach((p) => {
      const month = monthNames[new Date(p.date).getMonth()];
      if (p.status === "Completed" || p.status === "Partial") {
        monthlyMap[month].revenue += p.amount;
      }
      if (p.status === "Pending") {
        monthlyMap[month].pending += p.balance;
      }
    });
    const monthlyRevenue = monthNames.map((month) => ({
      month,
      revenue: monthlyMap[month].revenue,
      pending: monthlyMap[month].pending,
    }));

    return {
      totalRevenue,
      pendingTotal,
      withPending,
      todaysCollection,
      totalStudents: db.students.length,
      totalPaymentsCount: db.payments.length,
      defaulters,
      recent,
      methodBreakdown,
      feeTypeCollection,
      monthlyRevenue,
    };
  }
);
