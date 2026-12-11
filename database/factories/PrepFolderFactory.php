<?php

namespace Database\Factories;

use App\Models\PrepFolder;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PrepFolder>
 */
class PrepFolderFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->unique()->randomElement(['Festivals', 'Théâtre', 'Corporate', 'Tournées', 'Concerts', 'Salons']),
        ];
    }
}
