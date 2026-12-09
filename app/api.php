<?php
declare(strict_types=1);

/**
 * Every /api endpoint. Read calls are GET; everything that changes data is POST or PATCH
 * and needs the X-CSRF-Token header (see GET /api/session).
 */

use App\Api\AccountController;
use App\Api\AuthController;
use App\Api\CollectorController;
use App\Api\CustomerController;
use App\Api\DashboardController;
use App\Api\GroupController;
use App\Api\LoanController;
use App\Api\MessageController;
use App\Api\PackageController;
use App\Api\PostingController;
use App\Api\ProductController;
use App\Api\RemittanceController;
use App\Api\SettingsController;
use App\Api\StaffController;
use App\Api\WithdrawalController;
use App\Http\Router;

$api = new Router();

// ---------- sign in ----------
$api->get('/api/session', [AuthController::class, 'session']);
$api->post('/api/login/admin', [AuthController::class, 'loginAdmin']);
$api->post('/api/login/collector', [AuthController::class, 'loginCollector']);
$api->post('/api/logout', [AuthController::class, 'logout']);
$api->post('/api/auth/forgot-password', [AuthController::class, 'forgotPassword']);
$api->post('/api/auth/reset-password', [AuthController::class, 'resetPassword']);
$api->post('/api/auth/confirm-collector-reset', [AuthController::class, 'confirmCollectorReset']);
$api->get('/api/bootstrap', [AuthController::class, 'bootstrap']);

// ---------- dashboard ----------
$api->get('/api/dashboard', [DashboardController::class, 'show']);
$api->get('/api/badges', [DashboardController::class, 'badges']);
$api->get('/api/audit', [DashboardController::class, 'audit']);

// ---------- savers ----------
$api->get('/api/customers', [CustomerController::class, 'index']);
$api->get('/api/customers/picker', [CustomerController::class, 'picker']);
$api->get('/api/customers/{id}', [CustomerController::class, 'show']);
$api->post('/api/customers', [CustomerController::class, 'store']);
$api->patch('/api/customers/{id}', [CustomerController::class, 'update']);
$api->post('/api/customers/{id}/verify', [CustomerController::class, 'verify']);
$api->post('/api/customers/{id}/decline', [CustomerController::class, 'decline']);
$api->post('/api/customers/{id}/status', [CustomerController::class, 'status']);
$api->post('/api/customers/{id}/kyc', [CustomerController::class, 'kyc']);

// ---------- the product catalogue ----------
// Rates are read-only: they are the agreement, and an account keeps the rate it
// opened on. Only `active`, the public blurb and the ordering can be changed.
$api->get('/api/products', [ProductController::class, 'index']);
$api->patch('/api/products/{id}', [ProductController::class, 'update']);
$api->get('/api/public/products', [ProductController::class, 'publicIndex']);
$api->get('/api/quote', [ProductController::class, 'quote']);

// ---------- accounts ----------
// What a saver or a group actually holds. Replaces the old savings cycles: a holder
// can have several at once, and each runs on its product's own term.
$api->get('/api/accounts', [AccountController::class, 'index']);
$api->get('/api/accounts/{id}', [AccountController::class, 'show']);
$api->post('/api/accounts', [AccountController::class, 'store']);
$api->patch('/api/accounts/{id}', [AccountController::class, 'update']);
$api->post('/api/accounts/{id}/close', [AccountController::class, 'close']);
$api->post('/api/accounts/{id}/roll-over', [AccountController::class, 'rollOver']);
$api->post('/api/accounts/{id}/cancel', [AccountController::class, 'cancel']);

// ---------- groups ----------
$api->get('/api/groups', [GroupController::class, 'index']);
$api->get('/api/groups/{id}', [GroupController::class, 'show']);
$api->post('/api/groups', [GroupController::class, 'store']);
$api->patch('/api/groups/{id}', [GroupController::class, 'update']);
$api->post('/api/groups/{id}/status', [GroupController::class, 'status']);
$api->post('/api/groups/{id}/members', [GroupController::class, 'addMember']);
$api->delete('/api/groups/{id}/members/{customerId}', [GroupController::class, 'removeMember']);

// ---------- staff ----------
$api->get('/api/staff', [StaffController::class, 'index']);
$api->get('/api/staff/{id}', [StaffController::class, 'show']);
$api->post('/api/staff', [StaffController::class, 'store']);
$api->post('/api/staff/{id}/activate', [StaffController::class, 'activate']);
$api->patch('/api/staff/{id}', [StaffController::class, 'update']);
$api->post('/api/staff/{id}/status', [StaffController::class, 'status']);
$api->post('/api/staff/{id}/credential', [StaffController::class, 'credential']);
$api->post('/api/staff/{id}/send-code', [StaffController::class, 'sendCode']);
$api->post('/api/staff/{id}/resend-code', [StaffController::class, 'resendCode']);
$api->delete('/api/staff/{id}', [StaffController::class, 'destroy']);

// ---------- markets ----------
$api->post('/api/markets', [StaffController::class, 'storeMarket']);
$api->delete('/api/markets/{id}', [StaffController::class, 'destroyMarket']);

// ---------- posting ledger ----------
$api->get('/api/postings', [PostingController::class, 'index']);
$api->post('/api/postings', [PostingController::class, 'store']);
$api->post('/api/postings/{id}/approve', [PostingController::class, 'approve']);
$api->post('/api/postings/{id}/decline', [PostingController::class, 'decline']);
$api->post('/api/postings/{id}/reverse', [PostingController::class, 'reverse']);

// ---------- money out ----------
$api->get('/api/withdrawals', [WithdrawalController::class, 'index']);
$api->post('/api/withdrawals', [WithdrawalController::class, 'store']);
$api->post('/api/withdrawals/{id}/approve', [WithdrawalController::class, 'approve']);
$api->post('/api/withdrawals/{id}/decline', [WithdrawalController::class, 'decline']);
$api->post('/api/withdrawals/{id}/pay', [WithdrawalController::class, 'pay']);
$api->post('/api/withdrawals/{id}/reopen', [WithdrawalController::class, 'reopen']);

// ---------- remittance ----------
$api->get('/api/remittances', [RemittanceController::class, 'index']);
$api->post('/api/remittances', [RemittanceController::class, 'store']);
$api->post('/api/remittances/{id}/decide', [RemittanceController::class, 'decide']);

// ---------- food baskets ----------
$api->get('/api/packages', [PackageController::class, 'index']);
$api->post('/api/packages', [PackageController::class, 'store']);
$api->patch('/api/packages/{id}', [PackageController::class, 'update']);
// A saver on a basket is an account, so these take an account id. Cash-out pays the
// full balance — there is no fee.
$api->post('/api/baskets', [PackageController::class, 'subscribe']);
$api->post('/api/baskets/{id}/deliver', [PackageController::class, 'deliver']);
$api->post('/api/baskets/{id}/cash-out', [PackageController::class, 'cashOut']);
$api->post('/api/baskets/{id}/cancel', [PackageController::class, 'cancel']);

// ---------- loans ----------
$api->get('/api/loans', [LoanController::class, 'index']);
$api->get('/api/loans/{id}', [LoanController::class, 'show']);
$api->post('/api/loans', [LoanController::class, 'store']);
$api->patch('/api/loans/{id}/kyc', [LoanController::class, 'saveKyc']);
$api->post('/api/loans/{id}/approve', [LoanController::class, 'approve']);
$api->post('/api/loans/{id}/decline', [LoanController::class, 'decline']);
$api->post('/api/loans/{id}/disburse', [LoanController::class, 'disburse']);
$api->post('/api/loans/{id}/repayment', [LoanController::class, 'repayment']);

// ---------- communication ----------
$api->get('/api/messages', [MessageController::class, 'index']);
$api->post('/api/messages', [MessageController::class, 'store']);
$api->post('/api/messages/audience', [MessageController::class, 'audience']);

// ---------- settings ----------
$api->get('/api/settings', [SettingsController::class, 'index']);
$api->patch('/api/settings', [SettingsController::class, 'update']);
$api->patch('/api/permissions', [SettingsController::class, 'permissions']);

// ---------- collector app ----------
$api->get('/api/collector/today', [CollectorController::class, 'today']);
$api->get('/api/collector/history', [CollectorController::class, 'history']);
$api->get('/api/collector/payouts', [CollectorController::class, 'payouts']);
$api->post('/api/collector/payouts/{id}/deliver', [CollectorController::class, 'deliverPayout']);
$api->post('/api/sync', [CollectorController::class, 'sync']);

return $api;
