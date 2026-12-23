<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * No workspace global scope: the webhook has no signed-in user.
 * Always filter by workspace_id in user-facing code.
 */
class Payment extends Model
{
    protected $fillable = ['workspace_id', 'order_id', 'amount_minor', 'currency'];

    protected function casts(): array
    {
        return ['amount_minor' => 'integer', 'paid_at' => 'datetime'];
    }
}
