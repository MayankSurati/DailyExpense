<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CategoryRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:60', Rule::unique('categories', 'name')
                ->where('workspace_id', $this->user()->workspace_id)
                ->ignore($this->route('category'))],
            'color' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'monthly_budget' => ['nullable', 'numeric', 'decimal:0,2', 'gt:0', 'max:999999999'],
        ];
    }

    public function attributesForModel(): array
    {
        $data = $this->validated();
        $budget = $data['monthly_budget'] ?? null;
        unset($data['monthly_budget']);
        $data['monthly_budget_minor'] = $budget === null ? null : (int) round($budget * 100);

        return $data;
    }
}
