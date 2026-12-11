<?php

namespace Database\Factories;

use App\Enums\DmxFixtureSource;
use App\Enums\DmxFixtureStatus;
use App\Models\DmxFixture;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<DmxFixture>
 */
class DmxFixtureFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'manufacturer' => fake()->randomElement(['Robe', 'Martin', 'Clay Paky', 'Ayrton']),
            'model' => strtoupper(fake()->unique()->bothify('??-###')),
            'source' => DmxFixtureSource::Admin,
            'source_key' => null,
            'status' => DmxFixtureStatus::Approved,
            'edited_by_admin' => false,
        ];
    }

    public function pending(): static
    {
        return $this->state(fn (): array => [
            'source' => DmxFixtureSource::Proposal,
            'status' => DmxFixtureStatus::Pending,
        ]);
    }

    /**
     * @param  list<array{name: string, channels: int}>  $modes
     */
    public function withModes(array $modes = [['name' => 'Standard', 'channels' => 16]]): static
    {
        return $this->afterCreating(fn (DmxFixture $fixture) => $fixture->replaceModes($modes));
    }
}
