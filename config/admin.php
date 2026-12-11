<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Admin Access Code
    |--------------------------------------------------------------------------
    |
    | Simple shared-code gate for the internal admin area (no user accounts).
    | Set ADMIN_ACCESS_CODE in the .env file — never hardcode it here.
    |
    */

    'access_code' => env('ADMIN_ACCESS_CODE'),

    /*
    |--------------------------------------------------------------------------
    | Code maître des listes de préparation
    |--------------------------------------------------------------------------
    |
    | Chaque liste a son code à 4 chiffres ; ce code-ci ouvre toutes les listes
    | (réservé aux admins). Set PREP_LISTS_MASTER_CODE in the .env file.
    |
    */

    'prep_lists_master_code' => env('PREP_LISTS_MASTER_CODE'),

];
