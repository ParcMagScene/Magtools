<?php

namespace App\Enums;

/**
 * Type de ligne attendu par le logiciel de location (1re colonne du fichier d'export).
 */
enum PrepLineType: int
{
    case Free = 0;
    case Rental = 2;
    case Service = 3;
    case Sale = 4;
    case RoomType = 10;

    public function label(): string
    {
        return match ($this) {
            self::Free => 'Libre',
            self::Rental => 'Location',
            self::Service => 'Prestation',
            self::Sale => 'Vente',
            self::RoomType => 'Type salle',
        };
    }

    /**
     * @return list<array{value: int, label: string}>
     */
    public static function options(): array
    {
        return array_map(fn (self $type): array => ['value' => $type->value, 'label' => $type->label()], self::cases());
    }
}
