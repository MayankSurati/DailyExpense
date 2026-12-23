<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\Workspace;
use Illuminate\Support\Facades\DB;

class ProUpgrade
{
    /**
     * Grants Pro for one captured payment. Safe to call many times:
     * both the browser callback and the webhook call it.
     */
    public function fulfill(string $orderId, string $paymentId): void
    {
        DB::transaction(function () use ($orderId, $paymentId) {
            $payment = Payment::where('order_id', $orderId)->lockForUpdate()->firstOrFail();

            if ($payment->status === 'paid') {
                return;
            }

            $payment->forceFill(['status' => 'paid', 'payment_id' => $paymentId, 'paid_at' => now()])->save();

            $workspace = Workspace::lockForUpdate()->findOrFail($payment->workspace_id);

            // Paying early adds days to the time already bought.
            $from = $workspace->pro_expires_at?->isFuture() ? $workspace->pro_expires_at : now();

            $workspace->forceFill([
                'plan' => 'pro',
                'pro_expires_at' => $from->copy()->addDays(config('razorpay.days_per_payment')),
            ])->save();
        });
    }
}
