import { beforeEach, describe, expect, it, jest } from "@jest/globals";

const mockGetClient = jest.fn();

jest.unstable_mockModule("../src/config/database.js", () => ({
  default: {
    getClient: mockGetClient
  }
}));

const { resolveDispute } = await import("../src/services/dispute.service.js");

describe("resolveDispute", () => {
  beforeEach(() => {
    mockGetClient.mockReset();
  });

  it("requires a resolution note before starting a transaction", async () => {
    await expect(resolveDispute("dispute-id", "staff-id", {
      status: "resolved",
      resolution: " "
    })).rejects.toMatchObject({ statusCode: 400 });

    expect(mockGetClient).not.toHaveBeenCalled();
  });

  it("does not issue another refund for an already resolved dispute", async () => {
    const client = {
      query: jest.fn()
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ id: "dispute-id", status: "resolved" }] })
        .mockResolvedValueOnce({ rows: [] }),
      release: jest.fn()
    };
    mockGetClient.mockResolvedValue(client);

    await expect(resolveDispute("dispute-id", "staff-id", {
      status: "resolved",
      resolution: "Duplicate request"
    })).rejects.toMatchObject({ statusCode: 409 });

    expect(client.query).toHaveBeenCalledTimes(3);
    expect(client.query).toHaveBeenLastCalledWith("ROLLBACK");
    expect(client.query.mock.calls.some(([query]) => query.includes("UPDATE accounts"))).toBe(false);
    expect(client.release).toHaveBeenCalledTimes(1);
  });

  it("credits a charged transaction and records the refund in the audit log", async () => {
    const dispute = {
      id: "dispute-id",
      transaction_id: "transaction-id",
      customer_id: "customer-id",
      status: "resolved"
    };
    const client = {
      query: jest.fn(async (query) => {
        if (query === "BEGIN" || query === "COMMIT") return { rows: [] };
        if (query.includes("SELECT id, transaction_id, customer_id, status")) {
          return { rows: [{ ...dispute, status: "submitted" }] };
        }
        if (query.includes("UPDATE disputes")) return { rows: [dispute] };
        if (query.includes("SELECT account_id, amount, currency, status")) {
          return { rows: [{ account_id: "account-id", amount: "1500.00", currency: "INR", status: "completed" }] };
        }
        if (query.includes("UPDATE accounts")) return { rows: [{ id: "account-id" }] };
        if (query.includes("UPDATE transactions")) return { rows: [{ id: "transaction-id" }] };
        if (query.includes("SELECT c.user_id")) return { rows: [{ user_id: "customer-user-id" }] };
        return { rows: [] };
      }),
      release: jest.fn()
    };
    mockGetClient.mockResolvedValue(client);

    await expect(resolveDispute("dispute-id", "staff-id", {
      status: "resolved",
      resolution: "Customer's claim verified"
    })).resolves.toEqual(dispute);

    const accountUpdates = client.query.mock.calls.filter(([query]) => query.includes("UPDATE accounts"));
    expect(accountUpdates).toHaveLength(1);
    expect(client.query.mock.calls.some(([query]) => query.includes("SET status = 'reversed'"))).toBe(true);

    const auditCall = client.query.mock.calls.find(([query]) => query.includes("INSERT INTO audit_logs"));
    expect(JSON.parse(auditCall[1][2])).toMatchObject({
      status: "resolved",
      refundIssued: true
    });
    expect(client.release).toHaveBeenCalledTimes(1);
  });

  it("does not credit a blocked transaction when approving its dispute", async () => {
    const client = {
      query: jest.fn(async (query) => {
        if (query === "BEGIN" || query === "COMMIT") return { rows: [] };
        if (query.includes("SELECT id, transaction_id, customer_id, status")) {
          return { rows: [{ id: "dispute-id", transaction_id: "transaction-id", customer_id: "customer-id", status: "submitted" }] };
        }
        if (query.includes("UPDATE disputes")) {
          return { rows: [{ id: "dispute-id", transaction_id: "transaction-id", customer_id: "customer-id", status: "resolved" }] };
        }
        if (query.includes("SELECT account_id, amount, currency, status")) {
          return { rows: [{ account_id: "account-id", amount: "1500.00", currency: "INR", status: "blocked" }] };
        }
        if (query.includes("SELECT c.user_id")) return { rows: [{ user_id: "customer-user-id" }] };
        return { rows: [] };
      }),
      release: jest.fn()
    };
    mockGetClient.mockResolvedValue(client);

    await resolveDispute("dispute-id", "staff-id", {
      status: "resolved",
      resolution: "Claim accepted; transaction was blocked"
    });

    expect(client.query.mock.calls.some(([query]) => query.includes("UPDATE accounts"))).toBe(false);
    expect(client.query.mock.calls.some(([query]) => query.includes("UPDATE transactions"))).toBe(false);
    const notificationCall = client.query.mock.calls.find(([query]) => query.includes("INSERT INTO notifications"));
    expect(notificationCall[1][1]).toContain("No additional refund was issued");
  });
});
