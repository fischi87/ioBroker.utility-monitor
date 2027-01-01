/**
 * Unit tests for billingHelper installment logic
 */

const { expect } = require('chai');
const billingHelper = require('../../lib/utils/billingHelper');

const mk = (y, m, d) => new Date(y, m, d, 12, 0, 0);

describe('billingHelper.calculateInstallmentsPaid()', () => {
    const contractStart = mk(2026, 11, 1); // 1.12.2026

    it('counts the first installment only from the configured first month (issue: 2 instead of 1)', () => {
        // First installment in January, 11 per year
        expect(billingHelper.calculateInstallmentsPaid(contractStart, mk(2026, 11, 1), 11, 1)).to.equal(0);
        expect(billingHelper.calculateInstallmentsPaid(contractStart, mk(2027, 0, 1), 11, 1)).to.equal(1);
        expect(billingHelper.calculateInstallmentsPaid(contractStart, mk(2027, 1, 1), 11, 1)).to.equal(2);
    });

    it('caps the number of installments at the configured yearly count', () => {
        expect(billingHelper.calculateInstallmentsPaid(contractStart, mk(2027, 10, 1), 11, 1)).to.equal(11);
        expect(billingHelper.calculateInstallmentsPaid(contractStart, mk(2027, 11, 1), 11, 1)).to.equal(11);
        // 12 installments, same dates
        expect(billingHelper.calculateInstallmentsPaid(contractStart, mk(2027, 11, 1), 12, 1)).to.equal(12);
    });

    it('defaults to the contract start month when no first month is given (backward compatible)', () => {
        expect(billingHelper.calculateInstallmentsPaid(contractStart, mk(2026, 11, 1), 12, 0)).to.equal(1);
        expect(billingHelper.calculateInstallmentsPaid(contractStart, mk(2027, 0, 1), 12, 0)).to.equal(2);
    });

    it('defaults the count to 12 when count is invalid or zero', () => {
        expect(billingHelper.calculateInstallmentsPaid(contractStart, mk(2028, 0, 1), 0, 0)).to.equal(12);
        expect(billingHelper.calculateInstallmentsPaid(contractStart, mk(2028, 0, 1), -5, 0)).to.equal(12);
    });

    it('returns 0 for an invalid or missing contract start', () => {
        expect(billingHelper.calculateInstallmentsPaid(null, mk(2027, 0, 1), 12, 0)).to.equal(0);
        expect(billingHelper.calculateInstallmentsPaid(new Date('invalid'), mk(2027, 0, 1), 12, 0)).to.equal(0);
    });

    it('returns 0 before the first installment month has been reached', () => {
        // Contract starts in June, first installment configured for January (next year)
        const juneStart = mk(2027, 5, 15);
        expect(billingHelper.calculateInstallmentsPaid(juneStart, mk(2027, 6, 1), 12, 1)).to.equal(0);
        // Reaches the first installment the following January
        expect(billingHelper.calculateInstallmentsPaid(juneStart, mk(2028, 0, 1), 12, 1)).to.equal(1);
    });
});
