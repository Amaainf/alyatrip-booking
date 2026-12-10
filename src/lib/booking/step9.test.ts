import { afterEach, describe, expect, it } from "vitest";
import { acceptInvite, createInvite, previewInvite } from "@/lib/auth/invites";
import { hashPassword } from "@/lib/auth/password";
import { commitUserChange } from "@/lib/auth/users";
import { issueDocument } from "@/lib/booking/doc-store";
import { prisma } from "@/lib/prisma";

const legal = {
  name: process.env.AGENCY_LEGAL_NAME,
  address: process.env.AGENCY_ADDRESS,
  tax: process.env.AGENCY_TAX_ID,
  smtp: process.env.SMTP_HOST,
  dir: process.env.OFFICE_DATA_DIR,
};

afterEach(() => {
  process.env.AGENCY_LEGAL_NAME = legal.name;
  process.env.AGENCY_ADDRESS = legal.address;
  process.env.AGENCY_TAX_ID = legal.tax;
  process.env.SMTP_HOST = legal.smtp;
  process.env.OFFICE_DATA_DIR = legal.dir;
});

const draft = {
  guest: "Test Office",
  email: "office-test@example.com",
  title: "Séjour test",
  when: "2026-12-10",
  amount: 10,
  currency: "EUR",
  price: "10 EUR",
  status: "CONFIRMED",
  payment: "paid",
  reference: "step9",
};

describe("step 9 postgres guards", () => {
  it("gives twelve concurrent invoices twelve different numbers", async () => {
    delete process.env.OFFICE_DATA_DIR;
    process.env.AGENCY_LEGAL_NAME = "Alya Trip Test";
    process.env.AGENCY_ADDRESS = "Adresse de test";
    process.env.AGENCY_TAX_ID = "TEST-STEP9";
    const stamp = Date.now();
    const ids = Array.from({ length: 12 }, (_, index) => `step9-${stamp}-${index}`);
    try {
      const issued = await Promise.all(ids.map((bookingId) => issueDocument({
        kind: "invoice",
        product: "stay",
        bookingId,
        locale: "fr",
        draftInput: { ...draft, id: bookingId },
      })));
      const numbers = issued.map((row) => (row.ok ? row.doc.number : ""));
      expect(numbers.every((number) => /^AT-\d{4}-\d{4}$/.test(number))).toBe(true);
      expect(new Set(numbers).size).toBe(12);
    } finally {
      await prisma.officeDocument.deleteMany({ where: { bookingId: { startsWith: `step9-${stamp}-` } } });
    }
  });

  it("keeps one active admin when two demotions run together", async () => {
    const demo = await prisma.adminUser.findFirst({ where: { role: "ADMIN", active: true }, select: { id: true } });
    expect(demo?.id).toBeTruthy();
    const temp = await prisma.adminUser.create({
      data: {
        email: `step9-admin-${Date.now()}@alyatrip.local`,
        role: "ADMIN",
        active: true,
        passwordHash: "not-a-login-hash",
      },
      select: { id: true },
    });
    try {
      const self = await commitUserChange({
        actorId: demo!.id,
        targetId: demo!.id,
        nextRole: "SUPERVISOR",
        nextActive: true,
      });
      expect(self.ok).toBe(false);
      const [first, second] = await Promise.all([
        commitUserChange({ actorId: temp.id, targetId: demo!.id, nextRole: "AGENT", nextActive: true }),
        commitUserChange({ actorId: demo!.id, targetId: temp.id, nextRole: "AGENT", nextActive: true }),
      ]);
      const left = await prisma.adminUser.count({
        where: { role: "ADMIN", active: true, id: { in: [demo!.id, temp.id] } },
      });
      expect(left).toBe(1);
      expect([first.ok, second.ok].filter(Boolean)).toHaveLength(1);
    } finally {
      await prisma.adminUser.update({ where: { id: demo!.id }, data: { role: "ADMIN", active: true } });
      await prisma.adminUser.delete({ where: { id: temp.id } }).catch(() => undefined);
    }
  });

  it("accepts one invite and refuses the second use", async () => {
    delete process.env.OFFICE_DATA_DIR;
    process.env.SMTP_HOST = "smtp.example.test";
    const email = `step9-invite-${Date.now()}@alyatrip.local`;
    const created = await createInvite({ email, role: "AGENT" });
    expect(created.token).toBeTruthy();
    expect(created.invite.tokenHash).not.toBe(created.token);
    const preview = await previewInvite(created.token || "");
    expect(preview.ok).toBe(true);
    const user = await prisma.adminUser.create({
      data: { email, role: "AGENT", passwordHash: await hashPassword("step9-password-ok") },
      select: { id: true, role: true },
    });
    try {
      expect(user.role).toBe("AGENT");
      const accepted = await acceptInvite(created.token || "");
      expect(accepted.ok).toBe(true);
      const reused = await acceptInvite(created.token || "");
      expect(reused.ok).toBe(false);
      const expired = await createInvite({ email: `expired-${email}`, role: "AGENT", now: new Date("2020-01-01T00:00:00.000Z") });
      const late = await previewInvite(expired.token || "", new Date());
      expect(late.ok).toBe(false);
      if (expired.invite.id) await prisma.officeInvite.delete({ where: { id: expired.invite.id } }).catch(() => undefined);
    } finally {
      await prisma.adminUser.delete({ where: { id: user.id } }).catch(() => undefined);
      await prisma.officeInvite.deleteMany({ where: { email: { contains: "step9-invite-" } } });
    }
  });
});
