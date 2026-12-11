<?php

namespace App\Enums;

enum RackDeviceCategory: string
{
    case Wireless = 'wireless';
    case InEarMonitor = 'iem';
    case Antenna = 'antenna';
    case Stagebox = 'stagebox';
    case Processing = 'processing';
    case Effects = 'effects';
    case Inserts = 'inserts';
    case Amplifier = 'amplifier';
    case Network = 'network';
    case Power = 'power';
    case Charger = 'charger';
    case Lighting = 'lighting';
    case Accessory = 'accessory';

    public function label(): string
    {
        return match ($this) {
            self::Wireless => 'Micros HF',
            self::InEarMonitor => 'Ears HF',
            self::Antenna => 'Distribution antenne',
            self::Stagebox => 'Console / Stagebox',
            self::Processing => 'Traitement',
            self::Effects => 'Effets',
            self::Inserts => 'Inserts (dynamique / EQ)',
            self::Amplifier => 'Amplification',
            self::Network => 'Réseau',
            self::Power => 'Électrique',
            self::Charger => 'Chargeurs',
            self::Lighting => 'Lumière',
            self::Accessory => 'Accessoires',
        };
    }

    /**
     * Couleur de façade proposée par défaut à la création d'un appareil.
     */
    public function defaultColor(): string
    {
        return match ($this) {
            self::Wireless, self::InEarMonitor, self::Antenna => '#1f2937',
            self::Stagebox => '#111827',
            self::Processing => '#334155',
            self::Effects => '#1e293b',
            self::Inserts => '#3f3f46',
            self::Amplifier => '#18181b',
            self::Network => '#1e3a5f',
            self::Power => '#3f3f46',
            self::Charger => '#1f2937',
            self::Lighting => '#18181b',
            self::Accessory => '#27272a',
        };
    }
}
