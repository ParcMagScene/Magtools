<?php

namespace App\Enums;

/**
 * Onglets du tableau des câbles dans « Mes listes ».
 */
enum PrepCableCategory: string
{
    case Light = 'light';
    case Sound = 'son';
    case Structure = 'structure';
    case Video = 'video';
    case Power = 'elec';

    public function label(): string
    {
        return match ($this) {
            self::Light => 'Light',
            self::Sound => 'Son',
            self::Structure => 'Structure',
            self::Video => 'Vidéo',
            self::Power => 'Élec',
        };
    }

    /**
     * Onglet proposé d'après la famille MagPrep de la référence.
     */
    public static function fromFamily(?string $family): ?self
    {
        return match ($family) {
            'Éclairage' => self::Light,
            'Sonorisation', 'Backline' => self::Sound,
            'Structure', 'Motorisation', 'Accroche' => self::Structure,
            'Audiovisuel' => self::Video,
            'Distribution Électrique' => self::Power,
            default => null,
        };
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(fn (self $category): array => ['value' => $category->value, 'label' => $category->label()], self::cases());
    }
}
