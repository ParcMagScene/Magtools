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
    case Consumables = 'conso';
    case Gelats = 'gelats';
    case Other = 'autres';

    public function label(): string
    {
        return match ($this) {
            self::Light => 'Light',
            self::Sound => 'Son',
            self::Structure => 'Structure',
            self::Video => 'Vidéo',
            self::Power => 'Élec',
            self::Consumables => 'Conso',
            self::Gelats => 'Gelats',
            self::Other => 'Autres',
        };
    }

    /**
     * Catégories présentes dans le PDF seulement : jamais dans l'export Locmat.
     */
    public function isPdfOnly(): bool
    {
        return in_array($this, [self::Consumables, self::Gelats, self::Other], true);
    }

    /**
     * Catégorie proposée pour classer une référence de la base. « Autres » est réservé aux
     * lignes libres saisies dans les listes.
     */
    public function isClassifiable(): bool
    {
        return $this !== self::Other;
    }

    /**
     * @return list<self>
     */
    public static function classifiableCases(): array
    {
        return array_values(array_filter(self::cases(), fn (self $category): bool => $category->isClassifiable()));
    }

    /**
     * Onglets gérés dans le tableau des câbles (Conso a sa propre page admin).
     *
     * @return list<self>
     */
    public static function cableCases(): array
    {
        return array_values(array_filter(self::classifiableCases(), fn (self $category): bool => $category !== self::Consumables));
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
        return array_map(fn (self $category): array => ['value' => $category->value, 'label' => $category->label(), 'pdfOnly' => $category->isPdfOnly()], self::cases());
    }
}
