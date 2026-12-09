<?php
declare(strict_types=1);

namespace App\Repository;

use App\Support\Database;

/** The numbers and series behind the admin dashboard and each section's Overview cards. */
final class DashboardRepository
{
    public function __construct(
        private PostingRepository $postings = new PostingRepository(),
        private CustomerRepository $customers = new CustomerRepository(),
        private WithdrawalRepository $withdrawals = new WithdrawalRepository(),
        private RemittanceRepository $remittances = new RemittanceRepository(),
        private PackageRepository $packages = new PackageRepository(),
        private LoanRepository $loans = new LoanRepository(),
        private StaffRepository $staff = new StaffRepository(),
    ) {
    }

    /** @param 'days'|'month'|'year' $range */
    public function summary(string $range = 'month'): array
    {
        $today = date('Y-m-d');
        $series = $this->series($range);
        $collected = array_sum(array_column($series['points'], 'amount'));
        $paidOut = $this->withdrawals->paidThisMonth();

        return [
            'range'   => $range,
            'series'  => $series,
            'totals'  => [
                'collected'      => $collected,
                'collected_today' => $this->postings->totalFor($today),
                'paid_out'       => $paidOut,
                'held'           => $this->heldInSavings(),
                'package_held'   => $this->packages->heldForPackages(),
                'loans_out'      => $this->loans->outstanding(),
            ],
            'counts'  => [
                'customers'           => $this->customers->counts(),
                'pending_postings'    => $this->postings->pendingCount(),
                'pending_withdrawals' => $this->withdrawals->countsByStatus()['pending'],
                'pending_remittances' => $this->remittances->pendingCount(),
                'packages_ready'      => $this->packages->readyCount(),
                'loans'               => $this->loans->countsByStatus(),
            ],
            'collectors' => $this->staff->collectorPerformance($today),
            'recent'     => $this->postings->all(['limit' => 8]),
        ];
    }

    /** Sidebar badges: what is waiting for someone. */
    public function badges(): array
    {
        return [
            'onboarding'  => (int) Database::value("SELECT COUNT(*) FROM customers WHERE status = 'pending'"),
            'ledger'      => $this->postings->pendingCount(),
            'withdrawals' => $this->withdrawals->countsByStatus()['pending'],
            'remittance'  => $this->remittances->pendingCount(),
            'loans'       => $this->loans->countsByStatus()['pending'] ?? 0,
            'packages'    => $this->packages->readyCount(),
        ];
    }

    private function heldInSavings(): int
    {
        return (int) Database::value(
            "SELECT COALESCE(SUM(balance), 0) FROM accounts WHERE status IN ('active','matured')"
        );
    }

    /**
     * Points for the wave chart: the last 13 contribution days, the current month by day,
     * or the last 12 months.
     */
    private function series(string $range): array
    {
        if ($range === 'year') {
            $rows = $this->postings->monthlyTotals(12);
            $points = [];
            for ($i = 11; $i >= 0; $i--) {
                $month = date('Y-m', strtotime("-{$i} months"));
                $points[] = ['label' => date('M Y', strtotime($month . '-01')), 'amount' => 0, 'key' => $month];
            }
            foreach ($rows as $row) {
                foreach ($points as $index => $point) {
                    if ($point['key'] === $row['month']) {
                        $points[$index]['amount'] = $row['amount'];
                    }
                }
            }
            return ['unit' => 'month', 'points' => $points];
        }

        $days = $range === 'days' ? 13 : (int) date('j');
        $from = $range === 'days'
            ? date('Y-m-d', strtotime('-' . ($days - 1) . ' days'))
            : date('Y-m-01');
        $to = date('Y-m-d');
        $byDay = [];
        foreach ($this->postings->dailyTotals($from, $to) as $row) {
            $byDay[$row['date']] = $row['amount'];
        }
        $points = [];
        for ($day = strtotime($from); $day <= strtotime($to); $day = strtotime('+1 day', $day)) {
            $key = date('Y-m-d', $day);
            // Sunday is not a contribution day in the markets.
            if ((int) date('w', $day) === 0) {
                continue;
            }
            $points[] = ['label' => date('j M', $day), 'amount' => $byDay[$key] ?? 0, 'key' => $key];
        }
        return ['unit' => 'day', 'points' => $points];
    }
}
