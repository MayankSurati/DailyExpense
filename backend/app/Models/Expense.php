<?php

namespace App\Models;

use App\Models\Concerns\BelongsToWorkspace;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Expense extends Model
{
    use BelongsToWorkspace;

    public const PAYMENT_METHODS = ['cash', 'upi', 'card', 'bank'];

    protected $fillable = [
        'category_id', 'user_id', 'title', 'amount_minor', 'spent_on', 'payment_method', 'notes',
    ];

    protected function casts(): array
    {
        return ['spent_on' => 'date:Y-m-d', 'amount_minor' => 'integer'];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }
}
