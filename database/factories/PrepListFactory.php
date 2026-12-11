<?php

namespace Database\Factories;

use App\Models\PrepList;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PrepList>
 */
class PrepListFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => 'Festival '.fake()->city(),
            'dates' => '25-26/09/2026',
            'venue' => null,
            'prepared_by' => null,
            'comment' => null,
        ];
    }
}
