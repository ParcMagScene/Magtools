<?php

namespace Database\Factories;

use App\Models\PrepItem;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PrepItem>
 */
class PrepItemFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'reference' => strtoupper(fake()->unique()->bothify('REF-####')),
            'name' => 'Micro statique '.fake()->word(),
            'family' => 'Sonorisation',
            'category' => 'Micro',
            'kind' => 'Micro statique',
            'hidden' => false,
        ];
    }

    public function hidden(): static
    {
        return $this->state(fn (): array => ['hidden' => true]);
    }

    public function unclassified(): static
    {
        return $this->state(fn (): array => ['family' => null, 'category' => null, 'kind' => null]);
    }
}
