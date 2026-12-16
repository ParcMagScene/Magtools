<?php

namespace App\Http\Controllers;

use Illuminate\View\View;

class HomeController extends Controller
{
    /**
     * Page d'accueil : présentation et outils rangés par famille.
     */
    public function __invoke(): View
    {
        return view('home', [
            'departments' => $this->departments(),
        ]);
    }

    /**
     * Outils affichés sur l'accueil, par famille.
     *
     * @return list<array{label: string, icon: string, tools: list<array{name: string, description: string, url: string}>}>
     */
    private function departments(): array
    {
        return [
            [
                'label' => 'Lumière',
                'icon' => 'light',
                'tools' => [
                    ['name' => 'Librairie Fixture', 'description' => 'Fiches et fichiers des machines', 'url' => route('outils.lumiere.fixture-library.index')],
                    ['name' => 'Répartition sur pont', 'description' => 'Cotes et écartements des machines', 'url' => route('outils.lumiere.truss-spacing')],
                    ['name' => 'Patch DMX', 'description' => 'Adressage des machines et feuille de patch', 'url' => route('outils.lumiere.dmx-patch')],
                    ['name' => 'Bloc', 'description' => 'Patch par emplacement et plan électrique', 'url' => route('outils.lumiere.bloc')],
                ],
            ],
            [
                'label' => 'Son',
                'icon' => 'sound',
                'tools' => [
                    ['name' => 'Rack Builder', 'description' => 'Plans de rack, faces avant / arrière et PDF', 'url' => route('outils.son.rack-builder')],
                ],
            ],
            [
                'label' => 'Vidéo',
                'icon' => 'video',
                'tools' => [
                    ['name' => 'Calcul ratio et mire', 'description' => 'Murs LED, zone vidéo et mire au bon format', 'url' => route('outils.video.ratio-calculator')],
                    ['name' => 'Calcul de projection', 'description' => 'Distance, taille d\'image et lumens', 'url' => route('outils.video.projection')],
                    ['name' => 'Débit des signaux', 'description' => 'SDI, HDMI et longueurs de câble', 'url' => route('outils.video.signal-bandwidth')],
                ],
            ],
            [
                'label' => 'Listes de préparation',
                'icon' => 'prep',
                'tools' => [
                    ['name' => 'Mes listes', 'description' => 'Listes de matériel partagées par l\'équipe', 'url' => route('prep-lists.index')],
                ],
            ],
        ];
    }
}
