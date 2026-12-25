const mongoose = require("mongoose");
const Matter = require("../models/matterModel");
const Invoice = require("../models/invoiceModel");
const Payment = require("../models/paymentModel");

const roundCurrency = (value) =>
  Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

const syncMatterBilling = async (matterId, firmId) => {
  if (!matterId) return null;

  const [invoiceSummary, paymentSummary, overdueSummary] =
    await Promise.all([
      Invoice.aggregate([
        {
          $match: {
            firmId: new mongoose.Types.ObjectId(firmId),
            matter: new mongoose.Types.ObjectId(matterId),
            isDeleted: { $ne: true },
            status: { $nin: ["draft", "cancelled", "void"] },
          },
        },
        {
          $group: {
            _id: null,
            billedAmount: { $sum: "$total" },
            amountPaid: { $sum: "$amountPaid" },
            outstandingBalance: { $sum: "$balance" },
            invoiceCount: { $sum: 1 },
          },
        },
      ]),
      Payment.aggregate([
        {
          $match: {
            firmId: new mongoose.Types.ObjectId(firmId),
            matter: new mongoose.Types.ObjectId(matterId),
            status: "completed",
          },
        },
        {
          $group: {
            _id: null,
            amountPaid: { $sum: "$amount" },
            paymentCount: { $sum: 1 },
            lastPaymentDate: { $max: "$paymentDate" },
          },
        },
      ]),
      Invoice.aggregate([
        {
          $match: {
            firmId: new mongoose.Types.ObjectId(firmId),
            matter: new mongoose.Types.ObjectId(matterId),
            isDeleted: { $ne: true },
            status: "overdue",
            balance: { $gt: 0 },
          },
        },
        {
          $group: {
            _id: null,
            overdueBalance: { $sum: "$balance" },
          },
        },
      ]),
    ]);

  const invoices = invoiceSummary[0] || {
    billedAmount: 0,
    amountPaid: 0,
    outstandingBalance: 0,
    invoiceCount: 0,
  };
  const payments = paymentSummary[0] || {
    amountPaid: 0,
    paymentCount: 0,
    lastPaymentDate: null,
  };
  const overdue = overdueSummary[0] || { overdueBalance: 0 };

  const billedAmount = roundCurrency(invoices.billedAmount);
  const invoicePaid = roundCurrency(invoices.amountPaid);
  const paymentPaid = roundCurrency(payments.amountPaid);
  const amountPaid = roundCurrency(Math.max(invoicePaid, paymentPaid));
  const outstandingBalance = roundCurrency(
    Math.max(0, billedAmount - amountPaid),
  );

  let status = "no_billing";
  if (overdue.overdueBalance > 0 && outstandingBalance > 0) {
    status = "overdue";
  } else if (billedAmount > 0 && amountPaid >= billedAmount) {
    status = "paid";
  } else if (amountPaid > 0) {
    status = "partially_paid";
  } else if (billedAmount > 0) {
    status = "unpaid";
  }

  const billingSummary = {
    billedAmount,
    amountPaid,
    outstandingBalance,
    invoiceCount: invoices.invoiceCount,
    paymentCount: payments.paymentCount,
    overdueBalance: roundCurrency(overdue.overdueBalance),
    status,
    lastPaymentDate: payments.lastPaymentDate || undefined,
    syncedAt: new Date(),
  };

  await Matter.findByIdAndUpdate(matterId, {
    $set: { billingSummary },
  });

  return billingSummary;
};

module.exports = { syncMatterBilling };
