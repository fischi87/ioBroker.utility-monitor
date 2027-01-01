'use strict';

const calculator = require('../calculator');

/**
 * Shared billing and cost calculation logic
 */

/**
 * Calculates accumulated basic charges over a period
 *
 * @param {number} monthlyFee - Monthly basic charge
 * @param {number} annualFee - Fixed annual fee
 * @param {number} months - Number of months since contract start
 * @returns {object} { basicCharge, annualFee, total }
 */
function calculateAccumulatedCharges(monthlyFee, annualFee, months) {
    const basicCharge = (monthlyFee || 0) * months;
    const annual = annualFee || 0;
    return {
        basicCharge: calculator.roundToDecimals(basicCharge, 2),
        annualFee: calculator.roundToDecimals(annual, 2),
        total: calculator.roundToDecimals(basicCharge + annual, 2),
    };
}

/**
 * Calculates total paid and balance
 *
 * @param {number} monthlyAbschlag - Monthly installment
 * @param {number} months - Months since start
 * @param {number} totalCosts - Total costs calculated
 * @returns {object} { paid, balance }
 */
function calculateBalance(monthlyAbschlag, months, totalCosts) {
    const paid = (monthlyAbschlag || 0) * months;
    const balance = totalCosts > 0.01 || paid > 0.01 ? totalCosts - paid : 0;

    return {
        paid: calculator.roundToDecimals(paid, 2),
        balance: calculator.roundToDecimals(balance, 2),
    };
}

/**
 * Calculates how many monthly installments ("Abschläge") have been paid so far
 * within the current billing year.
 *
 * Honors a configurable first-installment month (the calendar month in which the
 * very first installment is due) and a cap on the number of installments per year
 * (e.g. 11 when one month is payment-free). The result is clamped to
 * [0, installmentCount].
 *
 * @param {Date} contractStart - Contract start date
 * @param {Date} now - Current date
 * @param {number} installmentCount - Installments per year (default 12 when <= 0)
 * @param {number} [firstMonth] - Calendar month 1-12 of the first installment; 0/undefined = contract start month
 * @returns {number} Installments paid so far (integer, 0..installmentCount)
 */
function calculateInstallmentsPaid(contractStart, now, installmentCount, firstMonth) {
    if (!contractStart || isNaN(contractStart.getTime())) {
        return 0;
    }
    const count = installmentCount > 0 ? Math.floor(installmentCount) : 12;

    // Date (month granularity) of the first installment.
    const startMonthFirst = new Date(contractStart.getFullYear(), contractStart.getMonth(), 1);
    const first = new Date(startMonthFirst.getTime());
    if (firstMonth && firstMonth >= 1 && firstMonth <= 12) {
        first.setMonth(firstMonth - 1);
        // A first-installment month before the contract's start month belongs to the next year.
        if (first.getTime() < startMonthFirst.getTime()) {
            first.setFullYear(first.getFullYear() + 1);
        }
    }

    // Months elapsed from the first installment month to now (0 in the first month).
    const monthsElapsed = calculator.getMonthsDifference(first, now);
    if (monthsElapsed < 0) {
        return 0; // first installment not due yet
    }
    return Math.min(count, monthsElapsed + 1);
}

/**
 * Calculates costs for HT/NT split
 *
 * @param {number} htQty - High tariff quantity
 * @param {number} htPrice - High tariff price
 * @param {number} ntQty - Low tariff quantity
 * @param {number} ntPrice - Low tariff price
 * @returns {object} { htCosts, ntCosts, total }
 */
function calculateHTNTCosts(htQty, htPrice, ntQty, ntPrice) {
    const ht = (htQty || 0) * (htPrice || 0);
    const nt = (ntQty || 0) * (ntPrice || 0);

    return {
        htCosts: calculator.roundToDecimals(ht, 2),
        ntCosts: calculator.roundToDecimals(nt, 2),
        total: calculator.roundToDecimals(ht + nt, 2),
    };
}

module.exports = {
    calculateAccumulatedCharges,
    calculateBalance,
    calculateInstallmentsPaid,
    calculateHTNTCosts,
};
