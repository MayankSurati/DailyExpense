<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\User;
use App\Models\Workspace;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // The demo login has a public password, so never create it outside local development.
        if (! app()->environment('local') || User::where('email', 'demo@example.com')->exists()) {
            return;
        }

        $workspace = Workspace::create(['name' => 'Demo Home']);
        $user = $workspace->users()->create([
            'name' => 'Demo User', 'email' => 'demo@example.com', 'password' => 'password',
        ]);

        $samples = [
            'Food' => ['Groceries', 450], 'Transport' => ['Metro recharge', 200],
            'Bills' => ['Electricity bill', 1800], 'Shopping' => ['Clothes', 1200],
            'Health' => ['Pharmacy', 350], 'Other' => ['Gift', 500],
        ];

        foreach (Category::DEFAULTS as $name => $color) {
            $category = $workspace->categories()->create([
                'name' => $name, 'color' => $color, 'monthly_budget_minor' => 500000,
            ]);
            [$title, $amount] = $samples[$name];

            foreach ([0, 4, 9] as $daysAgo) {
                $workspace->expenses()->create([
                    'category_id' => $category->id,
                    'user_id' => $user->id,
                    'title' => $title,
                    'amount_minor' => ($amount + $daysAgo * 10) * 100,
                    'spent_on' => now()->subDays($daysAgo)->toDateString(),
                    'payment_method' => 'upi',
                ]);
            }
        }
    }
}
