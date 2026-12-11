<?php

namespace Database\Factories;

use App\Enums\RackDeviceCategory;
use App\Models\RackDevice;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<RackDevice>
 */
class RackDeviceFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $category = fake()->randomElement(RackDeviceCategory::cases());

        return [
            'category' => $category,
            'brand' => fake()->company(),
            'model' => strtoupper(fake()->bothify('??-###')),
            'description' => null,
            'rack_units' => fake()->numberBetween(1, 3),
            'half_width' => false,
            'depth_mm' => fake()->numberBetween(150, 450),
            'weight_kg' => fake()->randomFloat(1, 1, 15),
            'power_w' => fake()->numberBetween(10, 500),
            'color' => $category->defaultColor(),
        ];
    }

    public function halfWidth(): static
    {
        return $this->state(fn (): array => [
            'half_width' => true,
            'rack_units' => 1,
        ]);
    }
}
