<?php

namespace App\Models;

use App\Models\Concerns\BelongsToWorkspace;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    use BelongsToWorkspace;

    public const DEFAULTS = [
        'Food' => '#f97316',
        'Transport' => '#0ea5e9',
        'Bills' => '#8b5cf6',
        'Shopping' => '#ec4899',
        'Health' => '#10b981',
        'Other' => '#64748b',
    ];

    protected $fillable = ['name', 'color', 'monthly_budget_minor'];

    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class);
    }
}
