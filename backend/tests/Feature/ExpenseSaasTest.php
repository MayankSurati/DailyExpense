<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Workspace;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ExpenseSaasTest extends TestCase
{
    use RefreshDatabase;

    /** @return array{User, int} user and one category id */
    private function member(): array
    {
        $workspace = Workspace::create(['name' => 'W']);
        $user = $workspace->users()->create([
            'name' => 'U', 'email' => fake()->unique()->safeEmail(), 'password' => 'secret123',
        ]);
        $category = $workspace->categories()->create(['name' => 'Food', 'color' => '#000000']);

        return [$user, $category->id];
    }

    private function payload(int $categoryId, array $extra = []): array
    {
        return $extra + [
            'title' => 'Lunch', 'amount' => '120.50', 'category_id' => $categoryId,
            'spent_on' => now()->toDateString(), 'payment_method' => 'upi',
        ];
    }

    public function test_registration_creates_workspace_with_default_categories(): void
    {
        $this->postJson('/api/v1/register', [
            'name' => 'Asha', 'workspace_name' => 'Home', 'email' => 'asha@example.com',
            'password' => 'secret123', 'password_confirmation' => 'secret123',
        ])->assertCreated()->assertJsonStructure(['token', 'user', 'workspace']);

        $this->assertDatabaseCount('categories', 6);
    }

    public function test_guests_are_rejected(): void
    {
        $this->getJson('/api/v1/expenses')->assertUnauthorized();
    }

    public function test_amount_is_stored_in_minor_units_and_shown_on_dashboard(): void
    {
        [$user, $categoryId] = $this->member();
        Sanctum::actingAs($user);

        $this->postJson('/api/v1/expenses', $this->payload($categoryId))->assertCreated();

        $this->assertDatabaseHas('expenses', ['amount_minor' => 12050]);
        $this->getJson('/api/v1/dashboard')->assertOk()->assertJsonPath('total', 120.5)->assertJsonPath('count', 1);
    }

    public function test_one_workspace_cannot_see_or_change_another(): void
    {
        [$alice, $aliceCategory] = $this->member();
        [$bob, $bobCategory] = $this->member();

        Sanctum::actingAs($alice);
        $id = $this->postJson('/api/v1/expenses', $this->payload($aliceCategory))->json('data.id');

        Sanctum::actingAs($bob);
        $this->getJson('/api/v1/expenses')->assertJsonCount(0, 'data');
        $this->putJson("/api/v1/expenses/{$id}", $this->payload($bobCategory))->assertNotFound();
        $this->deleteJson("/api/v1/expenses/{$id}")->assertNotFound();
        $this->postJson('/api/v1/expenses', $this->payload($aliceCategory))
            ->assertUnprocessable()->assertJsonValidationErrors('category_id');
    }

    public function test_free_plan_limit_and_pro_only_export(): void
    {
        config(['plans.plans.free.expenses_per_month' => 1]);
        [$user, $categoryId] = $this->member();
        Sanctum::actingAs($user);

        $this->postJson('/api/v1/expenses', $this->payload($categoryId))->assertCreated();
        $this->postJson('/api/v1/expenses', $this->payload($categoryId))->assertStatus(402);
        $this->getJson('/api/v1/expenses/export')->assertStatus(402);

        $user->workspace->forceFill(['plan' => 'pro'])->save();
        $this->postJson('/api/v1/expenses', $this->payload($categoryId, ['title' => '=1+1']))->assertCreated();

        $csv = $this->get('/api/v1/expenses/export')->assertOk()->streamedContent();
        $this->assertStringContainsString("'=1+1", $csv);
    }

    public function test_plan_switch_is_disabled_unless_demo_mode(): void
    {
        config(['plans.demo_switching' => false]);
        [$user] = $this->member();
        Sanctum::actingAs($user);

        $this->putJson('/api/v1/billing', ['plan' => 'pro'])->assertForbidden();
    }
}
