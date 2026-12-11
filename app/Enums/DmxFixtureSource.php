<?php

namespace App\Enums;

enum DmxFixtureSource: string
{
    case GdtfShare = 'gdtf';
    case OpenFixtureLibrary = 'ofl';
    case Admin = 'admin';
    case Proposal = 'proposal';

    public function label(): string
    {
        return match ($this) {
            self::GdtfShare => 'GDTF Share',
            self::OpenFixtureLibrary => 'Open Fixture Library',
            self::Admin => 'Ajout admin',
            self::Proposal => 'Proposition',
        };
    }
}
