<?php

namespace App\Enums;

enum DmxFixtureStatus: string
{
    /** Disponible pour tout le monde dans le patch. */
    case Approved = 'approved';

    /** Proposée par un utilisateur, en attente de validation par l'admin. */
    case Pending = 'pending';
}
