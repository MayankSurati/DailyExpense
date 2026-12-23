<?php

return [
    // Lets a user switch plans without payment. For local demos only.
    'demo_switching' => (bool) env('BILLING_DEMO_MODE', false),

    'plans' => [
        'free' => ['name' => 'Free', 'price' => 0, 'expenses_per_month' => 50, 'csv_export' => false],
        'pro' => ['name' => 'Pro', 'price' => 299, 'expenses_per_month' => null, 'csv_export' => true],
    ],
];
