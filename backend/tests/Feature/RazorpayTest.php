<?php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RazorpayTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'razorpay.key_id' => 'rzp_test_x',
            'razorpay.key_secret' => 'key-secret',
            'razorpay.webhook_secret' => 'hook-secret',
        ]);
        Http::preventStrayRequests();
    }

    private function member(): User
    {
        return Workspace::create(['name' => 'W'])->users()->create([
            'name' => 'U', 'email' => fake()->unique()->safeEmail(), 'password' => 'secret123',
        ]);
    }

    private function pendingPayment(User $user): Payment
    {
        return Payment::create([
            'workspace_id' => $user->workspace_id, 'order_id' => 'order_1',
            'amount_minor' => 29900, 'currency' => 'INR',
        ]);
    }

    private function captured(): array
    {
        return ['id' => 'pay_1', 'order_id' => 'order_1', 'status' => 'captured', 'amount' => 29900, 'currency' => 'INR'];
    }

    private function signed(?string $signature = null): array
    {
        return [
            'razorpay_order_id' => 'order_1',
            'razorpay_payment_id' => 'pay_1',
            'razorpay_signature' => $signature ?? hash_hmac('sha256', 'order_1|pay_1', 'key-secret'),
        ];
    }

    public function test_order_uses_the_server_price(): void
    {
        Http::fake(['api.razorpay.com/v1/orders' => Http::response(['id' => 'order_1'])]);
        Sanctum::actingAs($this->member());

        $this->postJson('/api/v1/billing/razorpay/order', ['amount' => 1])
            ->assertOk()->assertJsonPath('amount', 29900);

        $this->assertDatabaseHas('payments', ['order_id' => 'order_1', 'amount_minor' => 29900]);
    }

    public function test_bad_signature_is_rejected(): void
    {
        $user = $this->member();
        $this->pendingPayment($user);
        Sanctum::actingAs($user);

        $this->postJson('/api/v1/billing/razorpay/verify', $this->signed('wrong'))->assertStatus(422);
        $this->assertSame('free', $user->workspace()->first()->currentPlan());
    }

    public function test_another_workspace_cannot_claim_a_payment(): void
    {
        $this->pendingPayment($this->member());
        Sanctum::actingAs($this->member());

        $this->postJson('/api/v1/billing/razorpay/verify', $this->signed())->assertNotFound();
    }

    public function test_verify_and_webhook_grant_pro_only_once(): void
    {
        $this->freezeSecond();
        $user = $this->member();
        $this->pendingPayment($user);
        Http::fake(['api.razorpay.com/v1/payments/pay_1' => Http::response($this->captured())]);
        Sanctum::actingAs($user);

        $this->postJson('/api/v1/billing/razorpay/verify', $this->signed())->assertOk();

        $body = json_encode(['event' => 'payment.captured', 'payload' => ['payment' => ['entity' => $this->captured()]]]);
        $this->call('POST', '/api/v1/razorpay/webhook', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_RAZORPAY_SIGNATURE' => hash_hmac('sha256', $body, 'hook-secret'),
        ], $body)->assertOk();

        $workspace = $user->workspace()->first();
        $this->assertSame('pro', $workspace->currentPlan());
        $this->assertTrue($workspace->pro_expires_at->equalTo(now()->addDays(30)));

        $this->travel(31)->days();
        $this->assertSame('free', $workspace->currentPlan());
    }

    public function test_unsigned_webhook_is_rejected(): void
    {
        $this->postJson('/api/v1/razorpay/webhook', ['event' => 'payment.captured'])->assertStatus(400);
    }
}
