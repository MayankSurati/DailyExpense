<?php

namespace App\Models\Concerns;

use App\Models\Workspace;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Auth;

/**
 * Tenant isolation. Every read is limited to the signed-in user's workspace.
 * With no signed-in user it returns nothing (fails closed).
 */
trait BelongsToWorkspace
{
    protected static function bootBelongsToWorkspace(): void
    {
        static::addGlobalScope('workspace', function (Builder $query) {
            $query->where(
                $query->getModel()->qualifyColumn('workspace_id'),
                Auth::user()?->workspace_id ?? 0
            );
        });

        static::creating(function ($model) {
            $model->workspace_id ??= Auth::user()?->workspace_id;
        });
    }

    public function workspace(): BelongsTo
    {
        return $this->belongsTo(Workspace::class);
    }
}
