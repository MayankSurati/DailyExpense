<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Workspace extends Model
{
    protected $fillable = ['name', 'currency'];

    protected $attributes = ['plan' => 'free', 'currency' => 'INR'];

    protected function casts(): array
    {
        return ['pro_expires_at' => 'datetime'];
    }

    /** Pro falls back to Free once the paid period ends. */
    public function currentPlan(): string
    {
        return $this->plan === 'pro' && $this->pro_expires_at?->isPast() ? 'free' : $this->plan;
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function categories(): HasMany
    {
        return $this->hasMany(Category::class);
    }

    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class);
    }

    /** @return array{name:string,price:int,expenses_per_month:?int,csv_export:bool} */
    public function planLimits(): array
    {
        return config("plans.plans.{$this->currentPlan()}", config('plans.plans.free'));
    }

    public function expensesAddedThisMonth(): int
    {
        return $this->expenses()->where('created_at', '>=', now()->startOfMonth())->count();
    }
}
